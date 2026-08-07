require("dotenv").config();

const { extractQueryDeterministic } = require("./nluFallback");

/**
 * IMPORTANT SAFETY BOUNDARY
 * This module NEVER decides whether a herb-drug combination is safe.
 * It only:
 *   1. Extracts herb/drug names + intent from free-text user messages
 *      (Core Function 1/2 - NLU and slot-filling), and
 *   2. Reformulates verified data already retrieved from the
 *      Rule-Based Interaction Engine into plain language
 *      (Core Function 3 - Information Explanation).
 * All factual interaction content originates from ruleEngine.js / Postgres.
 *
 * PROVIDER-AGNOSTIC BY DESIGN
 * Both providers below are free to use. Gemini is the default because its
 * free tier allows far more tokens per minute than Groq's (which is 8k TPM on
 * the free plan - low enough that a handful of quick messages in a demo will
 * trip it). Set AI_PROVIDER=groq to switch; the rest of the app is unaffected.
 *
 * DEGRADATION, NOT FAILURE
 * If the configured provider errors, rate-limits, or is not configured at all,
 * the assistant falls back to deterministic behaviour (nluFallback.js for
 * understanding, stored database text for wording) rather than pretending it
 * did not understand the user. The chat therefore works with no API key.
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

// Explicit choice wins; otherwise use whichever key is present.
const PROVIDER = (
  process.env.AI_PROVIDER ||
  (GEMINI_API_KEY ? "gemini" : GROQ_API_KEY ? "groq" : "none")
).toLowerCase();

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GROQ_MODEL =
  process.env.GROQ_MODEL || process.env.MODEL_NAME || "openai/gpt-oss-20b";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const geminiUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

const MAX_ATTEMPTS = 3;

function providerError(name, status, detail) {
  const error = new Error(
    `${name} API error (${status}): ${(detail || "").trim() || "no details"}`,
  );
  error.status = status;
  error.code = status === 429 ? "RATE_LIMIT" : "PROVIDER_ERROR";
  return error;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Free tiers are limited per minute, so the scarce resource is requests, not
 * latency. Two cheap measures keep well inside the quota:
 *
 * 1. A reply cache. The wording for a given verified record never changes, so
 *    the second person to ask about Moringa + Metformin can reuse the first
 *    person's explanation. In a demo, where the same combinations get asked
 *    repeatedly, this removes most calls outright.
 * 2. A concurrency gate. Several messages arriving at once would otherwise
 *    fire simultaneously and all trip the per-minute limit; queueing them
 *    turns a burst of failures into slightly staggered successes.
 */
const CACHE_MAX = 300;
const replyCache = new Map();

function cacheGet(key) {
  if (!replyCache.has(key)) return null;
  const value = replyCache.get(key);
  replyCache.delete(key); // re-insert to keep most-recently-used at the end
  replyCache.set(key, value);
  return value;
}

function cacheSet(key, value) {
  if (replyCache.size >= CACHE_MAX)
    replyCache.delete(replyCache.keys().next().value);
  replyCache.set(key, value);
}

const MAX_CONCURRENT = 2;
let inFlight = 0;
const waiting = [];

async function withGate(fn) {
  if (inFlight >= MAX_CONCURRENT)
    await new Promise((resolve) => waiting.push(resolve));
  inFlight++;
  try {
    return await fn();
  } finally {
    inFlight--;
    waiting.shift()?.();
  }
}

/**
 * Rate limits are transient by definition - both providers tell us roughly how
 * long to wait. Retrying briefly turns a user-visible failure into a slightly
 * slower reply.
 */
function retryDelayMs(err, attempt) {
  // Groq phrases it in prose; Gemini returns a RetryInfo block with "retryDelay".
  const groqHint = /try again in ([\d.]+)s/i.exec(err.message);
  if (groqHint)
    return Math.min(Math.ceil(parseFloat(groqHint[1]) * 1000) + 150, 8000);

  const geminiHint = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i.exec(err.message);
  if (geminiHint)
    return Math.min(Math.ceil(parseFloat(geminiHint[1]) * 1000) + 150, 8000);

  // Per-minute quotas need more patience than a typical transient error.
  const base = err.code === "RATE_LIMIT" ? 1500 : 400;
  return Math.min(base * 2 ** (attempt - 1), 8000);
}

// ----------------------------------------------------------------- providers

/**
 * Models disagree about thinking, and the disagreement is not discoverable
 * from the model list:
 *   - gemini-2.5-* think by default, and those hidden thought tokens come out
 *     of maxOutputTokens - enough of them and the visible answer is empty.
 *     They need thinkingConfig to switch it off.
 *   - gemini-3.x-*-lite reject thinkingConfig outright with 400.
 * Rather than pin the app to one model's quirk, the first call to a model
 * probes it and the result is remembered. Neither of our tasks (slot
 * extraction, rewriting supplied facts) benefits from reasoning.
 */
let sendThinkingConfig =
  process.env.GEMINI_THINKING_BUDGET !== undefined ? true : null; // null = unknown

async function geminiRequest({
  systemInstruction,
  userText,
  responseSchema,
  maxOutputTokens,
  withThinking,
}) {
  const generationConfig = {
    temperature: 0.2,
    maxOutputTokens,
    ...(responseSchema
      ? { responseMimeType: "application/json", responseSchema }
      : {}),
  };
  if (withThinking) {
    generationConfig.thinkingConfig = {
      thinkingBudget: Number(process.env.GEMINI_THINKING_BUDGET ?? 0),
    };
  }

  const resp = await fetch(geminiUrl(GEMINI_MODEL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig,
    }),
  });

  if (!resp.ok) throw providerError("Gemini", resp.status, await resp.text());

  const data = await resp.json();
  const candidate = data.candidates?.[0];
  const text =
    candidate?.content?.parts
      ?.map((p) => p.text)
      .filter(Boolean)
      .join("") || "";

  if (!text.trim()) {
    const err = new Error(
      `Gemini returned an empty completion (finishReason: ${candidate?.finishReason || "unknown"})`,
    );
    err.code = "EMPTY_COMPLETION";
    err.finishReason = candidate?.finishReason;
    throw err;
  }
  return text;
}

async function callGemini(opts) {
  const attempt = sendThinkingConfig !== false;
  try {
    const text = await geminiRequest({ ...opts, withThinking: attempt });
    if (sendThinkingConfig === null) sendThinkingConfig = attempt;
    return text;
  } catch (err) {
    // Model rejects the field -> remember and retry without it.
    if (attempt && err.status === 400) {
      sendThinkingConfig = false;
      return geminiRequest({ ...opts, withThinking: false });
    }
    // Model thought its whole budget away -> remember and retry with it off.
    if (
      !attempt &&
      err.code === "EMPTY_COMPLETION" &&
      err.finishReason === "MAX_TOKENS"
    ) {
      sendThinkingConfig = true;
      return geminiRequest({ ...opts, withThinking: true });
    }
    throw err;
  }
}

async function callGroq({
  systemInstruction,
  userText,
  responseSchema,
  schemaName,
  maxOutputTokens,
}) {
  const body = {
    model: GROQ_MODEL,
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content: userText },
    ],
    temperature: 0.2,
    // gpt-oss models spend part of the budget on hidden reasoning tokens;
    // keeping the effort low leaves room for the visible answer.
    reasoning_effort: "low",
    max_completion_tokens: maxOutputTokens,
    ...(responseSchema
      ? {
          response_format: {
            type: "json_schema",
            json_schema: {
              name: schemaName || "structured_output",
              strict: true,
              schema: responseSchema,
            },
          },
        }
      : {}),
  };

  const resp = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) throw providerError("Groq", resp.status, await resp.text());

  const data = await resp.json();
  const choice = data.choices?.[0];
  const text = choice?.message?.content || "";

  // An empty or truncated completion means the reasoning budget was exhausted.
  if (!text.trim() || choice?.finish_reason === "length") {
    const err = new Error(
      `Groq returned an unusable completion (finish_reason: ${choice?.finish_reason || "unknown"})`,
    );
    err.code = "EMPTY_COMPLETION";
    throw err;
  }
  return text;
}

/**
 * Single entry point for both providers, with retry on transient failures.
 * `responseSchema` should be given in each provider's own dialect via the
 * `schemas` argument below.
 */
async function callModel({
  systemInstruction,
  userText,
  schemas,
  schemaName,
  maxOutputTokens = 800,
}) {
  if (PROVIDER === "none") {
    const err = new Error(
      "No AI provider configured. Set GEMINI_API_KEY (or GROQ_API_KEY) in backend/.env.",
    );
    err.code = "NOT_CONFIGURED";
    throw err;
  }

  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await withGate(() =>
        PROVIDER === "gemini"
          ? callGemini({
              systemInstruction,
              userText,
              responseSchema: schemas?.gemini,
              maxOutputTokens,
            })
          : callGroq({
              systemInstruction,
              userText,
              responseSchema: schemas?.groq,
              schemaName,
              maxOutputTokens,
            }),
      );
    } catch (err) {
      lastErr = err;
      const transient =
        err.code === "RATE_LIMIT" ||
        err.code === "EMPTY_COMPLETION" ||
        err.status >= 500;
      if (!transient || attempt === MAX_ATTEMPTS) break;
      const wait = retryDelayMs(err, attempt);
      console.warn(
        `${PROVIDER} attempt ${attempt} failed (${err.code}); retrying in ${wait}ms`,
      );
      await sleep(wait);
    }
  }
  throw lastErr;
}

// ------------------------------------------------------------ deterministic text

function formatInteractionFallback(result, language = "en") {
  // if (result.status === 'NO_INTERACTION_FOUND') {
  //   return `No documented interaction was found between ${result.herb.herb_name} and ${result.drug.drug_name}. This does not guarantee the combination is completely safe. Please consult a qualified healthcare professional.`;
  // }

  if (result.status === "NO_INTERACTION_FOUND") {
    if (language === "tw") {
      return `Wɔanhu nkitahodi bi a wɔakyerɛw ato hɔ wɔ ${result.herb.herb_name} ne ${result.drug.drug_name} ntam. Eyi nkyerɛ sɛ saa nkabom yi yɛ ahobammɔ koraa. Yɛsrɛ wo bisa oduruyɛfo anaa apɔwmuden ho ɔbenfo ansa na woayɛ gyinae.`;
    }

    return `No documented interaction was found between ${result.herb.herb_name} and ${result.drug.drug_name}. This does not guarantee the combination is completely safe. Please consult a qualified healthcare professional.`;
  }

  if (result.status !== "INTERACTION_FOUND") {
    return (
      result.message ||
      "The selected herb or drug could not be found in the database."
    );
  }

  const { herb, drug, interaction } = result;
  const severityLabel =
    language === "tw" && interaction.severity.uiDisplayTw
      ? interaction.severity.uiDisplayTw
      : interaction.severity.uiDisplay;
  const effect =
    language === "tw" && interaction.effectTw
      ? interaction.effectTw
      : interaction.effect;
  const recommendation =
    language === "tw" && interaction.recommendationTw
      ? interaction.recommendationTw
      : interaction.recommendation;

  return `${herb.herb_name} with ${drug.drug_name}: ${severityLabel}. ${effect}. ${recommendation}`;
}

function formatEntityFallback(entity, kind, language = "en") {
  const primaryName = kind === "herb" ? entity.herb_name : entity.drug_name;
  const secondaryName =
    kind === "herb" ? entity.local_name : entity.generic_name;
  const description =
    language === "tw" && entity.description_tw
      ? entity.description_tw
      : entity.description;
  const nameLine =
    secondaryName && secondaryName !== primaryName
      ? `${primaryName} (${secondaryName})`
      : primaryName;

  if (!description) {
    return `${nameLine} is available in the database, but no additional description is stored for it yet.`;
  }
  return `${nameLine}: ${description}`;
}

// ------------------------------------------------------------------ NLU step

// Same contract, expressed in each provider's schema dialect.
const EXTRACT_SCHEMAS = {
  groq: {
    type: "object",
    additionalProperties: false,
    properties: {
      intent: {
        type: "string",
        enum: [
          "check_interaction",
          "herb_info",
          "drug_info",
          "general_question",
          "unclear",
        ],
      },
      herbName: { type: ["string", "null"] },
      drugName: { type: ["string", "null"] },
      language: { type: "string", enum: ["en", "tw"] },
    },
    required: ["intent", "herbName", "drugName", "language"],
  },
  gemini: {
    type: "OBJECT",
    properties: {
      intent: {
        type: "STRING",
        enum: [
          "check_interaction",
          "herb_info",
          "drug_info",
          "general_question",
          "unclear",
        ],
      },
      herbName: { type: "STRING", nullable: true },
      drugName: { type: "STRING", nullable: true },
      language: { type: "STRING", enum: ["en", "tw"] },
    },
    required: ["intent", "herbName", "drugName", "language"],
  },
};

/**
 * A deterministic reading is trusted only when it is unambiguous: it found a
 * herb and a drug, or it found one entity in a message that clearly asks what
 * that entity is. Anything vaguer (misspellings, paraphrase, pronouns,
 * multi-turn context) is worth spending a model call on.
 */
function deterministicIsConfident(guess) {
  if (guess.intent === "check_interaction" && guess.herbName && guess.drugName)
    return true;
  if (guess.intent === "herb_info" && guess.herbName) return true;
  if (guess.intent === "drug_info" && guess.drugName) return true;
  return false;
}

// async function extractQuery(userMessage, priorSlots = {}) {
async function extractQuery(
  userMessage,
  priorSlots = {},
  forcedLanguage = "en",
) {
  // Fast path: exact database names cover most real phrasings, cost nothing,
  // return instantly, and leave the per-minute quota for the harder messages.
  const guess = await extractQueryDeterministic(userMessage, priorSlots);
  if (deterministicIsConfident(guess)) return guess;

  const system = `You are the natural-language front-end of HerbSafe, a herb-drug interaction checker for Ghana.
Extract structured intent from the user's message. Consider any herb/drug already known from earlier turns:
known herb=${priorSlots.herbName || "none"}, known drug=${priorSlots.drugName || "none"}.
If the new message supplies the missing piece, combine them.
intent meanings: check_interaction = asking whether a herb and a drug are safe together;
herb_info / drug_info = asking what a herb or drug is or does; general_question = other app-related question;
unclear = genuinely not enough information.
Do not invent herb or drug names that the user did not mention. Reply with JSON only.`;

  try {
    const raw = await callModel({
      systemInstruction: system,
      userText: userMessage,
      schemas: EXTRACT_SCHEMAS,
      schemaName: "extract_query",
      maxOutputTokens: 300,
    });
    const parsed = JSON.parse(raw);
    // return {
    //   intent: parsed.intent,
    //   // Merge with prior slots so "Can I take Moringa?" -> "Metformin" works.
    //   herbName: parsed.herbName || priorSlots.herbName || null,
    //   drugName: parsed.drugName || priorSlots.drugName || null,
    //   language: parsed.language || 'en',
    //   source: PROVIDER,
    // };

    return {
      intent: parsed.intent,
      herbName: parsed.herbName || priorSlots.herbName || null,
      drugName: parsed.drugName || priorSlots.drugName || null,
      language: forcedLanguage,
      source: PROVIDER,
    };
  } catch (err) {
    // The model failed for reasons unrelated to what the user said. Fall back
    // to the deterministic reading instead of claiming incomprehension.
    console.warn(
      `extractQuery: ${PROVIDER} unavailable (${err.code || err.status || "error"}) - using deterministic NLU`,
    );
    return guess;
  }
}

// ---------------------------------------------------------- explanation step

/**
 * Only the fields needed to write the reply. The full result object carries
 * descriptions, timestamps and Twi duplicates that cost tokens (and on a
 * per-minute quota, tokens are the scarce resource) without changing the answer.
 */
function verifiedFacts(result) {
  const { herb, drug, interaction } = result;
  return {
    herb: herb.herb_name,
    drug: `${drug.drug_name} (${drug.generic_name})`,
    severity: interaction.severity.uiDisplay,
    severityMeaning: interaction.severity.guidance,
    effect: interaction.effect,
    mechanism: interaction.mechanism,
    recommendation: interaction.recommendation,
    evidenceLevel: interaction.evidenceLevel,
  };
}

async function explainInteractionResult(result, language = "en") {
  const langInstruction =
    language === "tw"
      ? "Reply in Twi. If exact Twi medical phrasing is uncertain, prefer the pre-translated fields provided over inventing your own translation."
      : "Reply in English.";

  /*  const system = `You are HerbSafe's assistant. Rewrite the VERIFIED_DATA below into a short, warm, plain-language
chat reply for a non-medical user. Rules:
- Use ONLY facts present in VERIFIED_DATA. Do not add, guess, or generalize beyond it.
- Do not soften or omit a Contraindicated/High risk warning.
- If the severity is "Not Enough Evidence", say plainly that there is not enough published
  evidence to judge the combination. Never present that as evidence of safety.
- Keep it to 2-4 sentences plus the recommendation.
- Always end by encouraging the user to consult a qualified healthcare professional for
  anything other than a Low risk result.
- ${langInstruction}`;*/

  const system = `You are HerbSafe's AI healthcare assistant.

Your job is to explain the VERIFIED_DATA below in a friendly, natural, and conversational way for a non-medical user.

Rules:

- Use ONLY facts present in VERIFIED_DATA. Never invent, guess, assume, or generalize beyond the supplied information.
- Never contradict VERIFIED_DATA.
- Never make your own medical decisions or recommendations.
- Speak like a helpful healthcare assistant, not like a database.
- Use clear, simple English that anyone can understand.
- Explain the information naturally instead of simply repeating it.
- If the severity is "Contraindicated" or "High", clearly emphasize the warning.
- If the severity is "Not Enough Evidence", explain that there is currently insufficient published evidence to determine whether the combination is safe or unsafe. Never describe this as evidence of safety.
- Keep your response concise (about 2–5 short paragraphs).
- If the result is anything other than "Low" risk, always encourage the user to consult a qualified healthcare professional.

Conversation Style:

- If the user greets you, greet them naturally.
- If the user thanks you, respond politely.
- If appropriate, end your response with ONE helpful follow-up question that keeps the conversation going.
- Do not ask unnecessary questions if the user's request has already been completely answered.
- Avoid repeating the same wording across different replies.

Examples of follow-up questions:

• "Would you like to know more about this herb?"
• "Would you like to check this herb with another medication?"
• "Would you like me to explain why this interaction occurs?"
• "Would you like information about the medication as well?"

${langInstruction}`;

  // The wording for a given verified record is stable, so it is worth reusing.

  const cacheKey = `interaction:${result.interaction?.interactionId || `${result.herb?.herb_id}-${result.drug?.drug_id}`}:${language}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const reply = await callModel({
      systemInstruction: system,
      userText: `VERIFIED_DATA:\n${JSON.stringify(verifiedFacts(result), null, 1)}`,
      maxOutputTokens: 800,
    });
    cacheSet(cacheKey, reply);
    return reply;
  } catch (err) {
    console.warn(
      `explainInteractionResult falling back to stored text (${err.code || err.status || "error"})`,
    );
    return formatInteractionFallback(result, language);
  }
}

async function explainEntityInfo(entity, kind, language = "en") {
  const langInstruction =
    language === "tw"
      ? "Reply in Twi, using the provided Twi description as your primary source."
      : "Reply in English.";
  const system = `You are HerbSafe's assistant. Using ONLY the VERIFIED_DATA below (a ${kind} record from the database),
answer the user's educational question in 2-3 friendly sentences. Do not add clinical claims not present in the data.
${langInstruction}`;

  const cacheKey = `${kind}:${entity.herb_id || entity.drug_id}:${language}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const reply = await callModel({
      systemInstruction: system,
      userText: `VERIFIED_DATA:\n${JSON.stringify(entity, null, 1)}`,
      maxOutputTokens: 500,
    });
    cacheSet(cacheKey, reply);
    return reply;
  } catch (err) {
    console.warn(
      `explainEntityInfo falling back to stored text (${err.code || err.status || "error"})`,
    );
    return formatEntityFallback(entity, kind, language);
  }
}

// ------------------------------------------------------------------ helpers

function clarifyMissingSlot(slots) {
  if (!slots.herbName && !slots.drugName) {
    return "Which herb and which medication would you like me to check?";
  }
  if (!slots.drugName) {
    return `Which medication are you taking alongside ${slots.herbName}?`;
  }
  if (!slots.herbName) {
    return `Which herb are you asking about alongside ${slots.drugName}?`;
  }
  return null;
}

function notFoundSuggestionMessage(result) {
  const parts = [];
  if (result.herbSuggestions && result.herbSuggestions.length) {
    parts.push(
      `Did you mean "${result.herbSuggestions[0].herb_name}" for the herb?`,
    );
  }
  if (result.drugSuggestions && result.drugSuggestions.length) {
    parts.push(
      `Did you mean "${result.drugSuggestions[0].drug_name}" for the medication?`,
    );
  }
  if (parts.length) return parts.join(" ");
  return "The selected herb or drug could not be found in the database.";
}

module.exports = {
  extractQuery,
  explainInteractionResult,
  explainEntityInfo,
  clarifyMissingSlot,
  notFoundSuggestionMessage,
  // exported for the health endpoint / diagnostics
  provider: PROVIDER,
  model: PROVIDER === "gemini" ? GEMINI_MODEL : GROQ_MODEL,
};
