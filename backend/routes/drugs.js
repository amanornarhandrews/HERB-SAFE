const express = require('express');
const router = express.Router();
const ruleEngine = require('../src/ruleEngine');

// GET /api/drugs - list all drugs
router.get('/', async (req, res) => {
  try {
    const drugs = await ruleEngine.listDrugs();
    res.json({ drugs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch drugs.' });
  }
});

// GET /api/drugs/search/:term - fuzzy suggestions for autocomplete (must precede /:identifier)
router.get('/search/:term', async (req, res) => {
  try {
    const term = req.params.term;
    const exact = await ruleEngine.findDrugByIdentifier(term);
    const suggestions = await ruleEngine.suggestDrugs(term, 6);
    res.json({ match: exact, suggestions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to search drugs.' });
  }
});

// GET /api/drugs/:identifier - single drug by id or name
router.get('/:identifier', async (req, res) => {
  try {
    const drug = await ruleEngine.getDrugInfo(req.params.identifier);
    if (!drug) {
      const suggestions = await ruleEngine.suggestDrugs(req.params.identifier);
      return res.status(404).json({ error: 'Drug not found.', suggestions });
    }
    res.json({ drug });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch drug.' });
  }
});

module.exports = router;
