const express = require('express');
const router = express.Router();
const ruleEngine = require('../src/ruleEngine');

// GET /api/herbs - list all herbs
router.get('/', async (req, res) => {
  try {
    const herbs = await ruleEngine.listHerbs();
    res.json({ herbs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch herbs.' });
  }
});

// GET /api/herbs/search/:term - fuzzy suggestions for autocomplete (must precede /:identifier)
router.get('/search/:term', async (req, res) => {
  try {
    const term = req.params.term;
    const exact = await ruleEngine.findHerbByIdentifier(term);
    const suggestions = await ruleEngine.suggestHerbs(term, 6);
    res.json({ match: exact, suggestions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to search herbs.' });
  }
});

// GET /api/herbs/:identifier - single herb by id or name
router.get('/:identifier', async (req, res) => {
  try {
    const herb = await ruleEngine.getHerbInfo(req.params.identifier);
    if (!herb) {
      const suggestions = await ruleEngine.suggestHerbs(req.params.identifier);
      return res.status(404).json({ error: 'Herb not found.', suggestions });
    }
    res.json({ herb });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch herb.' });
  }
});

module.exports = router;
