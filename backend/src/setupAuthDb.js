const fs = require('fs');
const path = require('path');
const { createPool } = require('./db');
require('dotenv').config();

const pool = createPool();

/**
 * Applies schemaAuth.sql, which is idempotent - safe to run on every deploy and
 * safe to run after `db:rebuild` has reloaded the herb dataset. It never drops
 * anything, so accounts and saved history survive.
 */
async function setup() {
  const sql = fs.readFileSync(path.join(__dirname, 'schemaAuth.sql'), 'utf8');
  try {
    await pool.query(sql);
    const { rows } = await pool.query('SELECT count(*)::int AS users FROM app_user');
    console.log(`Auth schema applied. Existing accounts: ${rows[0].users}`);
  } catch (err) {
    console.error('Auth schema setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

setup();
