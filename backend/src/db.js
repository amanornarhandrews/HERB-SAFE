const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || '';

// Managed Postgres (Neon, Render, Supabase...) requires TLS; a local
// development server generally has it switched off. Detecting from the host
// keeps one connection string working in both places without extra config.
const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])/.test(connectionString) || !connectionString.includes('@');

const poolConfig = {
  connectionString,
  ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
};

const pool = new Pool(poolConfig);

/**
 * The one-shot CLI scripts (setupDb, seed, importXlsx) need their own pool so
 * they can close it and exit, but they must connect on the same terms as the
 * server - otherwise they work locally and fail against managed Postgres.
 */
function createPool() {
  return new Pool(poolConfig);
}

pool.on('error', (err) => {
  console.error('Unexpected error on idle Postgres client', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  createPool,
};
