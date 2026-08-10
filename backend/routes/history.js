const express = require('express');
const router = express.Router();
const db = require('../src/db');
const { requireAuth } = require('../src/auth');

// Everything below belongs to a signed-in account. Guests get 401 and the
// frontend simply does not call these routes for them.
router.use(requireAuth);

const toConversation = (row) => ({
  id: Number(row.conversation_id),
  title: row.title,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  messageCount: row.message_count !== undefined ? Number(row.message_count) : undefined,
});

const toMessage = (row) => ({
  id: Number(row.message_id),
  role: row.role,
  text: row.content,
  result: row.result || null,
  suggestions: row.suggestions || [],
  createdAt: row.created_at,
});

// ------------------------------------------------------------- conversations

// GET /api/history/conversations
router.get('/conversations', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, count(m.message_id) AS message_count
         FROM conversation c
         LEFT JOIN message m ON m.conversation_id = c.conversation_id
        WHERE c.user_id = $1
        GROUP BY c.conversation_id
        ORDER BY c.updated_at DESC
        LIMIT 100`,
      [req.user.userId]
    );
    res.json({ conversations: rows.map(toConversation) });
  } catch (err) {
    next(err);
  }
});

// GET /api/history/conversations/:id - full transcript
router.get('/conversations/:id', async (req, res, next) => {
  try {
    // Ownership is enforced in the WHERE clause, not assumed from the id.
    const { rows: convo } = await db.query(
      'SELECT * FROM conversation WHERE conversation_id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    if (!convo.length) return res.status(404).json({ error: 'Conversation not found.' });

    const { rows: messages } = await db.query(
      'SELECT * FROM message WHERE conversation_id = $1 ORDER BY created_at, message_id',
      [req.params.id]
    );

    res.json({ conversation: toConversation(convo[0]), messages: messages.map(toMessage) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/conversations/:id
router.delete('/conversations/:id', async (req, res, next) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM conversation WHERE conversation_id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Conversation not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/history/conversations/:id { title }
router.patch('/conversations/:id', async (req, res, next) => {
  const title = String(req.body?.title || '').trim().slice(0, 120);
  if (!title) return res.status(400).json({ error: 'A title is required.' });
  try {
    const { rows } = await db.query(
      `UPDATE conversation SET title = $3, updated_at = NOW()
        WHERE conversation_id = $1 AND user_id = $2
        RETURNING *`,
      [req.params.id, req.user.userId, title]
    );
    if (!rows.length) return res.status(404).json({ error: 'Conversation not found.' });
    res.json({ conversation: toConversation(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// ------------------------------------------------------------------- checks

// GET /api/history/checks - recent interaction checks
router.get('/checks', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM check_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.user.userId]
    );
    res.json({
      checks: rows.map((r) => ({
        id: Number(r.check_id),
        herbId: r.herb_id,
        drugId: r.drug_id,
        herbName: r.herb_name,
        drugName: r.drug_name,
        status: r.status,
        severityId: r.severity_id,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/checks - clear the list
router.delete('/checks', async (req, res, next) => {
  try {
    await db.query('DELETE FROM check_history WHERE user_id = $1', [req.user.userId]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/checks/:id - remove a single check record
router.delete('/checks/:id', async (req, res, next) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM check_history WHERE check_id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Check not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
