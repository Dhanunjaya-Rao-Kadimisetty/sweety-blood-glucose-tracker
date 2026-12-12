const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');

async function ensureSchema() {
  const schemaPath = path.resolve(__dirname, '../src/db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);
}

async function resetDatabase() {
  await pool.query(
    'TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE'
  );
}

async function registerAndLoginUser({
  name = 'Test Patient',
  email = 'patient@example.com',
  password = 'Password123!',
} = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });

  return {
    token: res.body.token,
    user: res.body.user,
  };
}

module.exports = {
  app,
  pool,
  ensureSchema,
  resetDatabase,
  registerAndLoginUser,
};
