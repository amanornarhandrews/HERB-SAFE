const express = require('express');
const router = express.Router();
const ruleEngine = require('../src/ruleEngine');
const db = require('../src/db');
const { optionalAuth } = require('../src/auth');

/**
 * Records a check against the signed-in account. Guests are simply skipped -
 * the check itself has already been answered by the time this runs, so a
 * failure here must never turn a successful lookup into an error.
 */
async function recordCheck(user, result) {
  if (!user) return;
  try {
    const herbName = result.herb?.herb_name || result.requestedHerb || 'Unknown';
    const drugName = result.drug?.drug_name || result.requestedDrug || 'Unknown';
    await db.query(
      `INSERT INTO check_history (user_id, herb_id, drug_id, herb_name, drug_name, status, severity_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user.userId,
        result.herb?.herb_id || null,
        result.drug?.drug_id || null,
        herbName,
        drugName,
        result.status,
        result.interaction?.severity?.id || null,
      ]
    );
  } catch (err) {
    console.error('Could not save check history:', err.message);
  }
}

// GET /api/interactions/check?herb=Moringa&drug=Metformin
// Direct, deterministic path used by the Search Interface (no AI in the loop).
router.get('/check', optionalAuth, async (req, res) => {
  const { herb, drug } = req.query;
  if (!herb || !drug) {
    return res.status(400).json({ error: 'Both herb and drug query parameters are required.' });
  }
  try {
    const result = await ruleEngine.checkInteraction(herb, drug);
    // Only successful lookups are worth remembering.
    if (result.status === 'INTERACTION_FOUND' || result.status === 'NO_INTERACTION_FOUND') {
      await recordCheck(req.user, result);
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check interaction.' });
  }
});

module.exports = router;
