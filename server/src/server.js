const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const { pool } = require('./config/db');

const PORT = Number.parseInt(process.env.PORT, 10) || 5000;

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to PostgreSQL database.');

    app.listen(PORT, () => {
      console.log(`Sweety API server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to PostgreSQL on startup:', error.message);
    process.exit(1);
  }
}

startServer();
