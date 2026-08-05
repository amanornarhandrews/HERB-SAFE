const express = require('express');
const cors = require('cors');
require('dotenv').config();

const herbsRouter = require('./routes/herbs');
const drugsRouter = require('./routes/drugs');
const interactionsRouter = require('./routes/interactions');
const chatRouter = require('./routes/chat');
const authRouter = require('./routes/auth');
const historyRouter = require('./routes/history');

const app = express();

/**
 * CORS_ORIGIN is a comma-separated allowlist, e.g.
 *   CORS_ORIGIN=https://herbsafe.vercel.app,http://localhost:5173
 * When it is unset (local development) every origin is allowed, which is
 * convenient but must not be the behaviour of a deployed API - set the variable
 * in the hosting environment.
 */
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!allowedOrigins.length) return callback(null, true);
      // Same-origin and non-browser callers (curl, health checks) send no Origin.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      // Withhold the CORS headers rather than throwing: the browser blocks the
      // response either way, and this keeps rejected origins out of the error log.
      return callback(null, false);
    },
  })
);

app.use(express.json());

const aiAssistant = require('./src/aiAssistant');

app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    service: 'HerbSafe API',
    // Surfaced so a misconfigured or absent key is obvious at a glance rather
    // than showing up later as an assistant that "does not understand".
    assistant: { provider: aiAssistant.provider, model: aiAssistant.model },
  })
);

app.use('/api/herbs', herbsRouter);
app.use('/api/drugs', drugsRouter);
app.use('/api/interactions', interactionsRouter);
app.use('/api/chat', chatRouter);
app.use('/api/auth', authRouter);
app.use('/api/history', historyRouter);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`HerbSafe API listening on port ${PORT}`));
