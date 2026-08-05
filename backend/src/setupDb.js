const fs = require('fs');
const path = require('path');
const { createPool } = require('./db');
require('dotenv').config();

const pool = createPool();

async function setup() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  try {
    await pool.query(sql);
    console.log('Schema applied successfully.');
  } catch (err) {
    console.error('Schema setup failed:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

setup();
