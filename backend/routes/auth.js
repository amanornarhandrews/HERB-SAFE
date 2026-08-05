const express = require('express');
const router = express.Router();
const auth = require('../src/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

function validateCredentials(email, password) {
  if (!email || !EMAIL_RE.test(String(email).trim())) return 'Please enter a valid email address.';
  if (!password || String(password).length < MIN_PASSWORD) {
    return `Password must be at least ${MIN_PASSWORD} characters.`;
  }
  return null;
}

// POST /api/auth/register { email, password, displayName? }
router.post('/register', async (req, res) => {
  const { email, password, displayName } = req.body || {};

  const problem = validateCredentials(email, password);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const existing = await auth.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with that email already exists. Try signing in instead.' });
    }

    const user = await auth.createUser({ email, password, displayName });
    const token = auth.sign({ sub: String(user.user_id), email: user.email });
    return res.status(201).json({ token, user: auth.publicUser(user) });
  } catch (err) {
    // The unique index is the real guard against a race between the check above
    // and the insert; translate its error rather than returning a 500.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    console.error('register failed:', err.message);
    return res.status(500).json({ error: 'Could not create the account. Please try again.' });
  }
});

// POST /api/auth/login { email, password }
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  try {
    const user = await auth.findUserByEmail(email);
    // Same message and roughly the same work either way, so the response does
    // not reveal whether an address is registered.
    const ok = user ? await auth.verifyPassword(password, user.password_hash) : false;
    if (!user || !ok) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    const token = auth.sign({ sub: String(user.user_id), email: user.email });
    return res.json({ token, user: auth.publicUser(user) });
  } catch (err) {
    console.error('login failed:', err.message);
    return res.status(500).json({ error: 'Could not sign in. Please try again.' });
  }
});

// GET /api/auth/me - who the current token belongs to
router.get('/me', auth.requireAuth, async (req, res) => {
  try {
    const user = await auth.findUserByEmail(req.user.email);
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    return res.json({ user: auth.publicUser(user) });
  } catch (err) {
    console.error('me failed:', err.message);
    return res.status(500).json({ error: 'Could not load the account.' });
  }
});

module.exports = router;
