const { pool, query } = require('../config/db');
const { isValidDateString } = require('../utils/dateUtils');
const {
  VALID_SLOTS,
  validateReadingInput,
  getDuplicateSlotMessage,
} = require('../utils/validators');

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
    ELSE 5
  END
`;

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const id = Number.parseInt(rawId, 10);
  return id > 0 ? id : null;
}

async function getReadings(req, res, next) {
  try {
    const { date, startDate, endDate, slot, page, limit } = req.query;
    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (date !== undefined) {
      if (!isValidDateString(date)) {
        return res.status(400).json({
          message: 'Invalid date format. Expected YYYY-MM-DD.',
        });
      }
      params.push(date);
      conditions.push(`reading_date = $${params.length}`);
    }

    if (startDate !== undefined) {
      if (!isValidDateString(startDate)) {
        return res.status(400).json({
          message: 'Invalid startDate format. Expected YYYY-MM-DD.',
        });
      }
      params.push(startDate);
      conditions.push(`reading_date >= $${params.length}`);
    }

    if (endDate !== undefined) {
      if (!isValidDateString(endDate)) {
        return res.status(400).json({
          message: 'Invalid endDate format. Expected YYYY-MM-DD.',
        });
      }
      params.push(endDate);
      conditions.push(`reading_date <= $${params.length}`);
    }

    if (slot !== undefined && slot !== '') {
      if (!VALID_SLOTS.includes(slot)) {
        return res.status(400).json({ message: 'Invalid time slot filter.' });
      }
      params.push(slot);
      conditions.push(`time_slot = $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');

    // Optional pagination when page or limit query params are explicitly provided
    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
      const limitNum = Math.min(
        100,
        Math.max(1, Number.parseInt(limit, 10) || 20)
      );
      const offset = (pageNum - 1) * limitNum;

      const countResult = await query(
        `SELECT COUNT(*)::int AS total FROM glucose_readings WHERE ${whereClause}`,
        params
      );
      const total = countResult.rows[0].total;

      const dataResult = await query(
        `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
         FROM glucose_readings
         WHERE ${whereClause}
         ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limitNum, offset]
      );

      return res.status(200).json({
        readings: dataResult.rows,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      });
    }

    const result = await query(
      `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
       FROM glucose_readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC`,
      params
    );

    return res.status(200).json({ readings: result.rows });
  } catch (error) {
    return next(error);
  }
}

async function getReadingById(req, res, next) {
  try {
    const readingId = parsePositiveId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ message: 'Invalid reading ID.' });
    }

    const result = await query(
      `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
       FROM glucose_readings
       WHERE id = $1`,
      [readingId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }

    const reading = result.rows[0];
    if (reading.user_id !== req.user.id) {
      return res.status(403).json({
        message: 'You do not have permission to access this reading.',
      });
    }

    return res.status(200).json({ reading });
  } catch (error) {
    return next(error);
  }
}

async function createReading(req, res, next) {
  const client = await pool.connect();

  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Invalid request body.' });
    }

    const validationError = validateReadingInput(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const readingDate = req.body.reading_date;
    const timeSlot = req.body.time_slot;
    const glucoseValue = Number.parseInt(
      String(req.body.glucose_value).trim(),
      10
    );

    await client.query('BEGIN');

    const dayReadingsResult = await client.query(
      `SELECT id, time_slot
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2`,
      [req.user.id, readingDate]
    );

    if (dayReadingsResult.rows.length >= 4) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'You can add only 4 readings per day.',
      });
    }

    const duplicateSlot = dayReadingsResult.rows.find(
      (row) => row.time_slot === timeSlot
    );
    if (duplicateSlot) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: getDuplicateSlotMessage(timeSlot),
      });
    }

    const insertResult = await client.query(
      `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
      [req.user.id, readingDate, timeSlot, glucoseValue]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Reading added successfully.',
      reading: insertResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      return res.status(409).json({
        message: getDuplicateSlotMessage(req.body.time_slot),
      });
    }
    return next(error);
  } finally {
    client.release();
  }
}

async function updateReading(req, res, next) {
  const client = await pool.connect();

  try {
    const readingId = parsePositiveId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ message: 'Invalid reading ID.' });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Invalid request body.' });
    }

    await client.query('BEGIN');

    const existingResult = await client.query(
      `SELECT id, user_id, reading_date, time_slot, glucose_value
       FROM glucose_readings
       WHERE id = $1`,
      [readingId]
    );

    if (existingResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Reading not found.' });
    }

    const existingReading = existingResult.rows[0];
    if (existingReading.user_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        message: 'You do not have permission to update this reading.',
      });
    }

    const validationError = validateReadingInput(req.body);
    if (validationError) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: validationError });
    }

    const readingDate = req.body.reading_date;
    const timeSlot = req.body.time_slot;
    const glucoseValue = Number.parseInt(
      String(req.body.glucose_value).trim(),
      10
    );

    const otherDayReadingsResult = await client.query(
      `SELECT id, time_slot
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [req.user.id, readingDate, readingId]
    );

    if (otherDayReadingsResult.rows.length >= 4) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'You can add only 4 readings per day.',
      });
    }

    const duplicateSlot = otherDayReadingsResult.rows.find(
      (row) => row.time_slot === timeSlot
    );
    if (duplicateSlot) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: getDuplicateSlotMessage(timeSlot),
      });
    }

    const updateResult = await client.query(
      `UPDATE glucose_readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
      [readingDate, timeSlot, glucoseValue, readingId, req.user.id]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Reading updated successfully.',
      reading: updateResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      return res.status(409).json({
        message: getDuplicateSlotMessage(req.body.time_slot),
      });
    }
    return next(error);
  } finally {
    client.release();
  }
}

async function deleteReading(req, res, next) {
  try {
    const readingId = parsePositiveId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ message: 'Invalid reading ID.' });
    }

    const existingResult = await query(
      `SELECT id, user_id FROM glucose_readings WHERE id = $1`,
      [readingId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }

    if (existingResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        message: 'You do not have permission to delete this reading.',
      });
    }

    await query(
      `DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2`,
      [readingId, req.user.id]
    );

    return res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReadings,
  getReadingById,
  createReading,
  updateReading,
  deleteReading,
};
