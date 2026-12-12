const path = require('path');
const { Pool, types } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// OID 1082 is PostgreSQL's DATE type. Returning it as a plain 'YYYY-MM-DD' string
// prevents node-postgres from converting calendar dates into local JS Date objects
// and shifting dates across timezones.
types.setTypeParser(1082, (value) => value);

const isTest = process.env.NODE_ENV === 'test';
const connectionString = isTest
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;

if (!connectionString) {
  const envKey = isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  throw new Error(`Missing required environment variable: ${envKey}`);
}

const pool = new Pool({
  connectionString,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

const query = (text, params) => pool.query(text, params);

module.exports = {
  pool,
  query,
};
