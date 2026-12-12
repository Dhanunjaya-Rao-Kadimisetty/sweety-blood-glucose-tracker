const path = require('path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { pool } = require('../src/config/db');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEMO_USER = {
  name: 'Alex Morgan (Demo Patient)',
  email: 'demo@sweety.health',
  password: 'DemoPassword123!',
};

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysAgo(n) {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return formatDate(date);
}

function buildSampleReadings() {
  const today = new Date();
  const prevMonthYear =
    today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const prevMonth = today.getMonth() === 0 ? 12 : today.getMonth();
  const pad = (v) => String(v).padStart(2, '0');
  const prevMonthPrefix = `${prevMonthYear}-${pad(prevMonth)}`;

  // Ensure all dates are strictly today or in the past
  const readings = [
    // Today (3 of 4 slots filled so user can also test adding After Dinner on dashboard)
    { date: daysAgo(0), slot: 'MORNING', value: 96 },
    { date: daysAgo(0), slot: 'AFTER_BREAKFAST', value: 134 },
    { date: daysAgo(0), slot: 'AFTER_LUNCH', value: 142 },

    // Yesterday (all 4 slots)
    { date: daysAgo(1), slot: 'MORNING', value: 92 },
    { date: daysAgo(1), slot: 'AFTER_BREAKFAST', value: 128 },
    { date: daysAgo(1), slot: 'AFTER_LUNCH', value: 139 },
    { date: daysAgo(1), slot: 'AFTER_DINNER', value: 124 },

    // 2 days ago
    { date: daysAgo(2), slot: 'MORNING', value: 101 },
    { date: daysAgo(2), slot: 'AFTER_BREAKFAST', value: 146 },
    { date: daysAgo(2), slot: 'AFTER_DINNER', value: 131 },

    // 4 days ago
    { date: daysAgo(4), slot: 'MORNING', value: 94 },
    { date: daysAgo(4), slot: 'AFTER_LUNCH', value: 152 },
    { date: daysAgo(4), slot: 'AFTER_DINNER', value: 118 },

    // Previous calendar month samples (for Previous Monthly Report)
    { date: `${prevMonthPrefix}-05`, slot: 'MORNING', value: 99 },
    { date: `${prevMonthPrefix}-05`, slot: 'AFTER_BREAKFAST', value: 141 },
    { date: `${prevMonthPrefix}-12`, slot: 'MORNING', value: 91 },
    { date: `${prevMonthPrefix}-12`, slot: 'AFTER_LUNCH', value: 158 },
    { date: `${prevMonthPrefix}-19`, slot: 'AFTER_DINNER', value: 126 },
    { date: `${prevMonthPrefix}-25`, slot: 'MORNING', value: 95 },
    { date: `${prevMonthPrefix}-25`, slot: 'AFTER_BREAKFAST', value: 133 },
  ];

  return readings;
}

async function seed() {
  try {
    const saltRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10;
    const passwordHash = await bcrypt.hash(DEMO_USER.password, saltRounds);

    await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING`,
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );

    const userResult = await pool.query(
      'SELECT id, email FROM users WHERE email = $1',
      [DEMO_USER.email]
    );
    const userId = userResult.rows[0].id;

    const sampleReadings = buildSampleReadings();
    let insertedCount = 0;

    for (const item of sampleReadings) {
      const result = await pool.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
        [userId, item.date, item.slot, item.value]
      );
      insertedCount += result.rowCount;
    }

    console.log(
      `Seed complete for demo account (${DEMO_USER.email}). Inserted ${insertedCount} new reading(s).`
    );
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
