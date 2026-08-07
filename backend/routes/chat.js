const express = require('express');
const router = express.Router();
const ruleEngine = require('../src/ruleEngine');
const ai = require('../src/aiAssistant');
const db = require('../src/db');
const { optionalAuth } = require('../src/auth');

/**
 * Chat persistence.
 *
 * Signed-in users get their conversations saved; guests get exactly the same
 * assistant, just nothing written down. Every function here is a no-op without
 * a user, and all of them swallow their own errors - a storage problem must
 * never cost the user the answer they already have.
 */

/** First user message becomes the thread title, as in most chat apps. */
function deriveTitle(message) {
  const text = String(message || '').replace(/\s+/g, ' ').trim();
  if (!text) return 'New chat';
  return text.length > 60 ? `${text.slice(0, 57)}...` : text;
}

async function ensureConversation(user, conversationId, firstMessage) {
  if (!user) return null;
  try {
    if (conversationId) {
      // Confirm the thread belongs to this account before writing into it.
      const { rows } = await db.query(
        'SELECT conversation_id FROM conversation WHERE conversation_id = $1 AND user_id = $2',
        [conversationId, user.userId]
      );
      if (rows.length) return Number(rows[0].conversation_id);
    }
    const { rows } = await db.query(
      'INSERT INTO conversation (user_id, title) VALUES ($1, $2) RETURNING conversation_id',
      [user.userId, deriveTitle(firstMessage)]
    );
    return Number(rows[0].conversation_id);
  } catch (err) {
    console.error('Could not open conversation:', err.message);
    return null;
  }
}

async function saveMessage(conversationId, role, content, extra = {}) {
  if (!conversationId) return;
  try {
    await db.query(
      `INSERT INTO message (conversation_id, role, content, result, suggestions)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        conversationId,
        role,
        content ?? '',
        extra.result ? JSON.stringify(extra.result) : null,
        extra.suggestions?.length ? JSON.stringify(extra.suggestions) : null,
      ]
    );
    await db.query('UPDATE conversation SET updated_at = NOW() WHERE conversation_id = $1', [conversationId]);
  } catch (err) {
    console.error('Could not save message:', err.message);
  }
}

// Lightweight in-memory session slot store keyed by sessionId.
// Fine for an academic prototype / single-instance deployment; swap for
// Redis or a DB-backed store before any multi-instance production use.
const sessions = new Map();
const SESSION_TTL_MS = 30 * 60 * 1000;

function getSession(sessionId) {
  const existing = sessions.get(sessionId);
  if (existing && Date.now() - existing.updatedAt < SESSION_TTL_MS) return existing;
  const fresh = { slots: {}, updatedAt: Date.now() };
  sessions.set(sessionId, fresh);
  return fresh;
}

// POST /api/chat  { sessionId, message, conversationId? }
router.post('/', optionalAuth, async (req, res) => {
  // const { sessionId = 'default', message, conversationId: requestedConversationId } = req.body;

//   const { 
//   sessionId = 'default', 
//   message, 
//   conversationId: requestedConversationId,
//   language
// } = req.body;


const {
 sessionId = 'default',
 message,
 conversationId: requestedConversationId,
 language = 'en'
} = req.body;


  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'message is required.' });
  }

  const session = getSession(sessionId);

  // Null for guests, which makes every save below a no-op.
  const conversationId = await ensureConversation(req.user, requestedConversationId, message);
  let userTurnSaved = false;

  /**
   * Single exit point for successful replies: persists the exchange (when
   * signed in) and echoes the conversation id so the client can continue the
   * same thread on its next turn.
   */
  const respond = async (payload) => {
    if (conversationId) {
      if (!userTurnSaved) {
        await saveMessage(conversationId, 'user', message);
        userTurnSaved = true;
      }
      await saveMessage(conversationId, 'assistant', payload.reply, {
        result: payload.result,
        suggestions: payload.suggestions,
      });
    }
    return res.json({ ...payload, conversationId });
  };

  try {
    // Core Function 1/2: NLU + slot-filling (merges with any herb/drug already known this session)
    // const extracted = await ai.extractQuery(message, session.slots);
    
    const extracted = await ai.extractQuery(
  message,
  session.slots,
  language
);
    session.slots = { herbName: extracted.herbName, drugName: extracted.drugName };
    extracted.language = language || 'en';
    session.updatedAt = Date.now();



// Handle common greetings naturally.
const greeting = message.trim().toLowerCase();

if (
  [
    'hi',
    'hello',
    'hey',
    'good morning',
    'good afternoon',
    'good evening',
    'good day'
  ].includes(greeting)
) {
  return respond({
    reply:
      "Hello! 👋 Welcome to HerbSafe. I'm here to help you check herb–drug interactions or answer questions about herbs and medications commonly used in Ghana.\n\nHow can I help you today?",
    slots: session.slots,
  });
}

if (
  [
    'thanks', 'thank you', 'thank you very much', 'thank u',
    'nice', 'great', 'awesome',
    'okay',
    'alright', 'cool'

  ].includes(greeting)
) {
  return respond({
    reply:
      "You're very welcome! 😊 I'm glad I could help. If you'd like to check another herb or medication, just let me know.",
    slots: session.slots,
  });
}

if (
  [
    'bye', 'goodbye',
    'see you', 'see you later',
    'good night'
  ].includes(greeting)
) {
  return respond({
    reply:
      "Goodbye! 👋 Take care, and remember to consult a qualified healthcare professional before making changes to your medication or herbal treatment.",
    slots: session.slots,
  });
}





    // Only give up when there is genuinely nothing to work with. If either slot
    // was recognised, fall through to the interaction path so the user is asked
    // for the missing half instead of being told the message was not understood.
    // Greetings and general questions land here too - asking "which herb and
    // which medication?" in reply to "hello" reads as a non-sequitur.
    const nothingToWorkWith = !extracted.herbName && !extracted.drugName;
    if (nothingToWorkWith && (extracted.intent === 'unclear' || extracted.intent === 'general_question')) {
      return respond({
        reply:
          "I can help you check whether a herb and a medication are safe together, or explain what a herb or drug does. Try something like \"Can I take Moringa with Metformin?\"",
        slots: session.slots,
      });
    }

    if (extracted.intent === 'herb_info') {
      if (!extracted.herbName) {
        return respond({ reply: 'Which herb would you like to know about?', slots: session.slots });
      }
      const herb = await ruleEngine.getHerbInfo(extracted.herbName);

      if (!herb) {
        const suggestions = await ruleEngine.suggestHerbs(extracted.herbName);
      /*const msg = suggestions.length ? `I couldn't find "${extracted.herbName}". Did you mean "${suggestions[0].herb_name}"?` : `I couldn't find "${extracted.herbName}" in the database.`;
       return respond({ reply: msg, suggestions, slots: session.slots });*/

      const msg = suggestions.length
      ? `I couldn't find **"${extracted.herbName}"**.\n\nDid you mean **${suggestions[0].herb_name}**?\n\nJust reply **"yes"** or type **"${suggestions[0].herb_name}"**, and I'll continue.`
      : `Sorry, I couldn't find "${extracted.herbName}" in the HerbSafe database. Please check the spelling or try another herb.`;

    return respond({
      reply: msg,
      suggestions,
      slots: session.slots,
    });

      }
      const reply = await ai.explainEntityInfo(herb, 'herb', extracted.language);
      return respond({ reply, entity: herb, slots: session.slots });
    }

    if (extracted.intent === 'drug_info') {
      if (!extracted.drugName) {
        return respond({ reply: 'Which medication would you like to know about?', slots: session.slots });
      }
      const drug = await ruleEngine.getDrugInfo(extracted.drugName);
      if (!drug) {
        const suggestions = await ruleEngine.suggestDrugs(extracted.drugName);
        /*const msg = suggestions.length ? `I couldn't find "${extracted.drugName}". Did you mean "${suggestions[0].drug_name}"?` : `I couldn't find "${extracted.drugName}" in the database.`;        
        return respond({ reply: msg, suggestions, slots: session.slots });*/

      const msg = suggestions.length
      ? `I couldn't find **"${extracted.drugName}"**.\n\nDid you mean **${suggestions[0].drug_name}**?\n\nJust reply **"yes"** or type **"${suggestions[0].drug_name}"**, and I'll continue.`
      : `Sorry, I couldn't find "${extracted.drugName}" in the HerbSafe database. Please check the spelling or try another drug.`;

      return respond({
        reply: msg,
        suggestions,
        slots: session.slots,
      });

      }
      const reply = await ai.explainEntityInfo(drug, 'drug', extracted.language);
      return respond({ reply, entity: drug, slots: session.slots });
    }

    // intent === 'check_interaction' (default assumption for two-slot flows)
    const clarification = ai.clarifyMissingSlot(session.slots);
    if (clarification) {
      return respond({ reply: clarification, slots: session.slots });
    }

    // Both slots present -> hand off to the Rule-Based Interaction Engine (Rules 1-4)
    const result = await ruleEngine.checkInteraction(session.slots.herbName, session.slots.drugName);

    let reply;
    if (result.status === 'NOT_FOUND') {
      reply = ai.notFoundSuggestionMessage(result);
    } else {
      reply = await ai.explainInteractionResult(result, extracted.language);
    }

    // slots consumed - reset for next question in the conversation
    // session.slots = {};

    const lastHerb = session.slots.herbName;

session.slots = {
  herbName: lastHerb
};

    return respond({ reply, result, slots: session.slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'The assistant encountered an error processing your message.' });
  }
});

module.exports = router;
