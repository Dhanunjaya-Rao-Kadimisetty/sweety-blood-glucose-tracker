const request = require('supertest');
const {
  app,
  pool,
  ensureSchema,
  resetDatabase,
} = require('./helpers');

describe('Authentication API (/api/auth)', () => {
  beforeAll(async () => {
    await ensureSchema();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await pool.end();
  });

  test('registers a new user and hashes password in PostgreSQL', async () => {
    const plainPassword = 'SecurePassword123!';
    const res = await request(app).post('/api/auth/register').send({
      name: 'Maya Patel',
      email: 'Maya@Example.com',
      password: plainPassword,
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        name: 'Maya Patel',
        email: 'maya@example.com',
      })
    );
    expect(res.body.user.password_hash).toBeUndefined();

    const dbRes = await pool.query(
      'SELECT password_hash FROM users WHERE email = $1',
      ['maya@example.com']
    );
    expect(dbRes.rows).toHaveLength(1);
    expect(dbRes.rows[0].password_hash).not.toBe(plainPassword);
    expect(dbRes.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPLICATE@example.com',
      password: 'Password456!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Arjun Rao',
      email: 'arjun@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'arjun@example.com',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('arjun@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('rejects login with invalid password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Arjun Rao',
      email: 'arjun@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'arjun@example.com',
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('protects /api/auth/me when token is missing or valid', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.statusCode).toBe(401);

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe('priya@example.com');
  });
});
