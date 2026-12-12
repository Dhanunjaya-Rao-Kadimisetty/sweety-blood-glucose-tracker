const request = require('supertest');
const {
  app,
  pool,
  ensureSchema,
  resetDatabase,
  registerAndLoginUser,
} = require('./helpers');
const { getTodayDateString } = require('../src/utils/dateUtils');

function getTomorrowDateString() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Readings CRUD & Validation API (/api/readings)', () => {
  let token;
  const today = getTodayDateString();

  beforeAll(async () => {
    await ensureSchema();
  });

  beforeEach(async () => {
    await resetDatabase();
    const auth = await registerAndLoginUser({
      name: 'Patient One',
      email: 'patient1@example.com',
    });
    token = auth.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('creates a valid glucose reading', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 98,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.reading).toEqual(
      expect.objectContaining({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 98,
      })
    );
  });

  test('rejects missing glucose value with exact error message', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value.');
  });

  test('rejects glucose value below 40', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 39,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects glucose value above 600', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 601,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects decimal glucose values', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 112.5,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects duplicate slot on the same date with slot-specific message', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'AFTER_LUNCH',
        glucose_value: 138,
      });

    const dupRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'AFTER_LUNCH',
        glucose_value: 145,
      });

    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('enforces maximum of 4 readings per day', async () => {
    const slots = [
      'MORNING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ];

    for (const slot of slots) {
      const r = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          reading_date: today,
          time_slot: slot,
          glucose_value: 115,
        });
      expect(r.statusCode).toBe(201);
    }

    const fifthRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 120,
      });

    expect(fifthRes.statusCode).toBe(400);
    expect(fifthRes.body.message).toBe('You can add only 4 readings per day.');
  });

  test('rejects future dates', async () => {
    const tomorrow = getTomorrowDateString();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: tomorrow,
        time_slot: 'MORNING',
        glucose_value: 105,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('updates and deletes an owned reading', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 95,
      });

    const readingId = createRes.body.reading.id;

    const updateRes = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'AFTER_BREAKFAST',
        glucose_value: 128,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.reading.time_slot).toBe('AFTER_BREAKFAST');
    expect(updateRes.body.reading.glucose_value).toBe(128);

    const deleteRes = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.statusCode).toBe(200);

    const fetchRes = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(fetchRes.statusCode).toBe(404);
  });

  test('prevents users from accessing, updating, or deleting another user reading', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 102,
      });

    const readingId = createRes.body.reading.id;

    const otherUser = await registerAndLoginUser({
      name: 'Patient Two',
      email: 'patient2@example.com',
    });

    const listRes = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${otherUser.token}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.readings).toHaveLength(0);

    const getRes = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${otherUser.token}`);
    expect(getRes.statusCode).toBe(403);

    const putRes = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${otherUser.token}`)
      .send({
        reading_date: today,
        time_slot: 'MORNING',
        glucose_value: 110,
      });
    expect(putRes.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${otherUser.token}`);
    expect(delRes.statusCode).toBe(403);
  });
});
