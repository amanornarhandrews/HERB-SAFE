const crypto = require('crypto');
const db = require('./db');
require('dotenv').config();

/**
 * Authentication primitives.
 *
 * Passwords use scrypt and tokens use HMAC-SHA256, both from Node's built-in
 * crypto module - no dependency to install, audit, or rebuild on the host.
 *
 * Tokens are sent in an Authorization header rather than a cookie because the
 * frontend and API are on different origins (Vercel and Render). A cross-site
 * cookie would need SameSite=None, and browsers are increasingly hostile to
 * those. The trade-off is that the token lives in localStorage and is therefore
 * readable by any script that manages to run on the page - acceptable here
 * because the app has no user-generated HTML, but worth stating plainly.
 */

const SCRYPT_N = 16384; // CPU/memory cost
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

// A missing secret must not silently produce forgeable tokens in production.
const JWT_SECRET = process.env.JWT_SECRET || '';
if (!JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET must be set in production.');
}
const SECRET = JWT_SECRET || 'herbsafe-development-secret-do-not-use-in-production';

// ------------------------------------------------------------------ passwords

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16);
    crypto.scrypt(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }, (err, derived) => {
      if (err) return reject(err);
      resolve(`scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('base64')}$${derived.toString('base64')}`);
    });
  });
}

function verifyPassword(password, stored) {
  return new Promise((resolve) => {
    const parts = String(stored || '').split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return resolve(false);
    const [, n, r, p, saltB64, hashB64] = parts;
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(hashB64, 'base64');

    crypto.scrypt(password, salt, expected.length, { N: +n, r: +r, p: +p }, (err, derived) => {
      if (err) return resolve(false);
      // Constant-time compare so a wrong password cannot be narrowed by timing.
      resolve(derived.length === expected.length && crypto.timingSafeEqual(derived, expected));
    });
  });
}

// --------------------------------------------------------------------- tokens

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function sign(payload) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS })
  );
  const signature = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verify(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;

  const expected = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------- middleware

function readToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

/**
 * Attaches req.user when a valid token is present, and does nothing otherwise.
 * Used on routes that work for guests but do more when signed in - which is
 * most of this application.
 */
async function optionalAuth(req, res, next) {
  const payload = verify(readToken(req));
  if (payload?.sub) {
    req.user = { userId: Number(payload.sub), email: payload.email };
  }
  next();
}

/** Rejects the request unless a valid token is present. */
function requireAuth(req, res, next) {
  const payload = verify(readToken(req));
  if (!payload?.sub) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  req.user = { userId: Number(payload.sub), email: payload.email };
  next();
}

// ---------------------------------------------------------------------- users

async function createUser({ email, password, displayName }) {
  const passwordHash = await hashPassword(password);
  const { rows } = await db.query(
    `INSERT INTO app_user (email, password_hash, display_name)
     VALUES ($1, $2, $3)
     RETURNING user_id, email, display_name, created_at`,
    [email.trim(), passwordHash, displayName?.trim() || null]
  );
  return rows[0];
}

async function findUserByEmail(email) {
  const { rows } = await db.query('SELECT * FROM app_user WHERE LOWER(email) = LOWER($1)', [String(email || '').trim()]);
  return rows[0] || null;
}

const publicUser = (row) => ({
  userId: Number(row.user_id),
  email: row.email,
  displayName: row.display_name,
  createdAt: row.created_at,
});

module.exports = {
  hashPassword,
  verifyPassword,
  sign,
  verify,
  optionalAuth,
  requireAuth,
  createUser,
  findUserByEmail,
  publicUser,
  TOKEN_TTL_SECONDS,
};
