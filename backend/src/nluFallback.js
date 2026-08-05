/**
 * Deterministic, DB-backed intent extraction.
 *
 * This is the safety net for the conversational assistant. The LLM step can
 * fail for reasons that have nothing to do with the user's message - a rate
 * limit, an expired key, no network, no key configured at all - and when it
 * does, the assistant must not tell the user "I didn't understand you". That
 * turns a provider outage into what looks like a broken product, and it
 * silently discards a question the rule engine could have answered.
 *
 * So this module answers the same question the LLM does ("which herb, which
 * drug, what is being asked?") using nothing but string matching against the
 * names already in the database. It is dumber than the model - it cannot
 * handle paraphrase or misspelling - but it never fails, costs nothing, and
 * covers the common phrasings ("can I take X with Y", "what is X used for").
 */

const db = require('./db');

const CACHE_TTL_MS = 5 * 60 * 1000;
let cache = { at: 0, herbs: [], drugs: [] };

const normalise = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

async function loadVocabulary() {
  if (Date.now() - cache.at < CACHE_TTL_MS && cache.herbs.length) return cache;

  const [{ rows: herbs }, { rows: drugs }] = await Promise.all([
    db.query('SELECT herb_name, local_name FROM herb'),
    db.query('SELECT drug_name, generic_name FROM drug'),
  ]);

  // One flat list of [searchable term -> canonical name] per entity type.
  const herbTerms = [];
  for (const h of herbs) {
    herbTerms.push({ term: normalise(h.herb_name), canonical: h.herb_name });
    if (h.local_name) herbTerms.push({ term: normalise(h.local_name), canonical: h.herb_name });
  }

  const drugTerms = [];
  for (const d of drugs) {
    drugTerms.push({ term: normalise(d.drug_name), canonical: d.drug_name });
    if (d.generic_name) drugTerms.push({ term: normalise(d.generic_name), canonical: d.drug_name });
  }

  // Longest terms first so "bitter leaf" wins over a bare "leaf", and
  // "african black pepper" wins over "black pepper".
  herbTerms.sort((a, b) => b.term.length - a.term.length);
  drugTerms.sort((a, b) => b.term.length - a.term.length);

  cache = { at: Date.now(), herbs: herbTerms, drugs: drugTerms };
  return cache;
}

function findTerm(haystack, terms) {
  for (const { term, canonical } of terms) {
    if (!term) continue;
    // Word-boundary match so "aloe" does not fire inside an unrelated word.
    const re = new RegExp(`(^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'u');
    if (re.test(haystack)) return canonical;
  }
  return null;
}

// A few Twi function words that are unlikely to appear in an English message.
const TWI_MARKERS = /\b(me|wo|ɛ|sɛ|pɛ|hunu|adu(ro|re)|bisa|yɛ|ne\s+ho)\b|[ɛɔ]/u;

const INFO_PHRASES = /\b(what is|what's|whats|tell me about|used for|good for|benefits?|info(rmation)?|describe)\b/;
const INTERACTION_PHRASES =
  /\b(with|and|plus|combine|combined|together|mix|mixing|safe|ok|okay|take|drink|interact)\b/;

/**
 * Mirrors the shape returned by the LLM extractor so callers can use either
 * interchangeably: { intent, herbName, drugName, language }.
 */
async function extractQueryDeterministic(message, priorSlots = {}) {
  const text = normalise(message);
  const { herbs, drugs } = await loadVocabulary();

  // const herbName = findTerm(text, herbs) || priorSlots.herbName || null;
  // const drugName = findTerm(text, drugs) || priorSlots.drugName || null;

  const detectedHerb = findTerm(text, herbs);
const detectedDrug = findTerm(text, drugs);

// Only reuse the previous herb/drug when the user is clearly continuing
// the previous conversation instead of typing a new name.
const followUp =
  /\b(and|what about|how about|with|plus|also|another|it|that|them)\b/i.test(message);

const herbName = detectedHerb || (followUp ? priorSlots.herbName : null);
const drugName = detectedDrug || (followUp ? priorSlots.drugName : null);
  const language = TWI_MARKERS.test(message) ? 'tw' : 'en';

  let intent;
  if (herbName && drugName) {
    intent = 'check_interaction';
  } else if (herbName && INFO_PHRASES.test(text) && !INTERACTION_PHRASES.test(text)) {
    intent = 'herb_info';
  } else if (drugName && INFO_PHRASES.test(text) && !INTERACTION_PHRASES.test(text)) {
    intent = 'drug_info';
  } else if (herbName || drugName) {
    // One slot filled and the phrasing suggests a combination question -
    // treat it as an interaction check so the route asks for the missing half.
    intent = INTERACTION_PHRASES.test(text) ? 'check_interaction' : herbName ? 'herb_info' : 'drug_info';
  } else {
    intent = 'unclear';
  }

  return { intent, herbName, drugName, language, source: 'deterministic' };
}

module.exports = { extractQueryDeterministic, normalise };
