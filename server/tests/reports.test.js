const request = require('supertest');
const {
  app,
  pool,
  ensureSchema,
  resetDatabase,
  registerAndLoginUser,
} = require('./helpers');

describe('Reports API (/api/reports)', () => {
  let token;
  let userId;

  beforeAll(async () => {
    await ensureSchema();
  });

  beforeEach(async () => {
    await resetDatabase();
    const auth = await registerAndLoginUser({
      name: 'Report Tester',
      email: 'reports@example.com',
    });
    token = auth.token;
    userId = auth.user.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('calculates daily report statistics accurately and rounds average to 1 decimal', async () => {
    const entries = [
      { reading_date: '2026-10-15', time_slot: 'MORNING', glucose_value: 96 },
      {
        reading_date: '2026-10-15',
        time_slot: 'AFTER_BREAKFAST',
        glucose_value: 148,
      },
      {
        reading_date: '2026-10-15',
        time_slot: 'AFTER_LUNCH',
        glucose_value: 123,
      },
    ];

    for (const entry of entries) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
    }

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.summary).toEqual({
      highest: 148,
      lowest: 96,
      average: 122.3,
      totalReadings: 3,
    });
    expect(res.body.readings).toHaveLength(3);
    expect(res.body.readings[0].time_slot).toBe('MORNING');
    expect(res.body.readings[1].time_slot).toBe('AFTER_BREAKFAST');
    expect(res.body.readings[2].time_slot).toBe('AFTER_LUNCH');
  });

  test('returns null stats instead of misleading zeros for empty reports', async () => {
    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      totalReadings: 0,
    });
    expect(res.body.readings).toEqual([]);
  });

  test('calculates month-to-date range accurately and excludes readings after selected date', async () => {
    await pool.query(
      `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
       VALUES
         ($1, '2026-10-01', 'MORNING', 100),
         ($1, '2026-10-15', 'AFTER_LUNCH', 140),
         ($1, '2026-10-18', 'MORNING', 200)`,
      [userId]
    );

    const res = await request(app)
      .get('/api/reports/month-to-date?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.startDate).toBe('2026-10-01');
    expect(res.body.endDate).toBe('2026-10-15');
    expect(res.body.summary).toEqual({
      highest: 140,
      lowest: 100,
      average: 120,
      totalReadings: 2,
    });
  });

  test('calculates previous monthly report across year boundary and leap-year February', async () => {
    // Year boundary: January 2026 -> December 2025
    await pool.query(
      `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
       VALUES
         ($1, '2025-12-01', 'MORNING', 90),
         ($1, '2025-12-31', 'AFTER_DINNER', 150),
         ($1, '2026-01-05', 'MORNING', 250)`,
      [userId]
    );

    const janRes = await request(app)
      .get('/api/reports/monthly?date=2026-01-15')
      .set('Authorization', `Bearer ${token}`);

    expect(janRes.statusCode).toBe(200);
    expect(janRes.body.startDate).toBe('2025-12-01');
    expect(janRes.body.endDate).toBe('2025-12-31');
    expect(janRes.body.summary).toEqual({
      highest: 150,
      lowest: 90,
      average: 120,
      totalReadings: 2,
    });

    // Leap year February: March 2024 -> Feb 1 to Feb 29, 2024
    const leapRes = await request(app)
      .get('/api/reports/monthly?date=2024-03-10')
      .set('Authorization', `Bearer ${token}`);

    expect(leapRes.statusCode).toBe(200);
    expect(leapRes.body.startDate).toBe('2024-02-01');
    expect(leapRes.body.endDate).toBe('2024-02-29');
  });

  test('isolates report data strictly to the authenticated user', async () => {
    const otherUser = await registerAndLoginUser({
      name: 'Other Patient',
      email: 'other-reports@example.com',
    });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${otherUser.token}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'MORNING',
        glucose_value: 280,
      });

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.summary.totalReadings).toBe(0);
  });
});
