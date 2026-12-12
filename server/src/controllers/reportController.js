const { query } = require('../config/db');
const {
  getTodayDateString,
  isValidDateString,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/dateUtils');

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
    ELSE 5
  END
`;

async function generateReport({
  userId,
  reportType,
  selectedDate,
  startDate,
  endDate,
}) {
  const statsResult = await query(
    `SELECT
       COUNT(*)::int AS total_readings,
       MAX(glucose_value)::int AS highest,
       MIN(glucose_value)::int AS lowest,
       ROUND(AVG(glucose_value)::numeric, 1)::float AS average
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const readingsResult = await query(
    `SELECT id, reading_date, time_slot, glucose_value, created_at, updated_at
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC`,
    [userId, startDate, endDate]
  );

  const stats = statsResult.rows[0];
  const hasReadings = stats.total_readings > 0;

  return {
    reportType,
    selectedDate,
    startDate,
    endDate,
    summary: {
      highest: hasReadings ? stats.highest : null,
      lowest: hasReadings ? stats.lowest : null,
      average: hasReadings ? stats.average : null,
      totalReadings: stats.total_readings,
    },
    readings: readingsResult.rows,
  };
}

function resolveRequestedDate(req, res) {
  const requestedDate = req.query.date || getTodayDateString();
  if (!isValidDateString(requestedDate)) {
    res.status(400).json({
      message: 'Invalid date format. Expected YYYY-MM-DD.',
    });
    return null;
  }
  return requestedDate;
}

async function getDailyReport(req, res, next) {
  try {
    const selectedDate = resolveRequestedDate(req, res);
    if (!selectedDate) return;

    const report = await generateReport({
      userId: req.user.id,
      reportType: 'daily',
      selectedDate,
      startDate: selectedDate,
      endDate: selectedDate,
    });

    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

async function getMonthToDateReport(req, res, next) {
  try {
    const selectedDate = resolveRequestedDate(req, res);
    if (!selectedDate) return;

    const { startDate, endDate } = getMonthToDateRange(selectedDate);

    const report = await generateReport({
      userId: req.user.id,
      reportType: 'month-to-date',
      selectedDate,
      startDate,
      endDate,
    });

    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

async function getPreviousMonthlyReport(req, res, next) {
  try {
    const selectedDate = resolveRequestedDate(req, res);
    if (!selectedDate) return;

    const { startDate, endDate } = getPreviousMonthRange(selectedDate);

    const report = await generateReport({
      userId: req.user.id,
      reportType: 'monthly',
      selectedDate,
      startDate,
      endDate,
    });

    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthlyReport,
};
