const { isValidDateString, isFutureDate } = require('./dateUtils');

const VALID_SLOTS = [
  'MORNING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

const SLOT_DUPLICATE_LABELS = {
  MORNING: 'a Morning',
  AFTER_BREAKFAST: 'an After breakfast',
  AFTER_LUNCH: 'an After lunch',
  AFTER_DINNER: 'an After dinner',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistrationInput({ name, email, password }) {
  if (!name || typeof name !== 'string' || !name.trim()) {
    return 'Full name is required.';
  }

  if (name.trim().length > 120) {
    return 'Full name must be 120 characters or fewer.';
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return 'Please enter a valid email address.';
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }

  return null;
}

function validateLoginInput({ email, password }) {
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return 'Please enter a valid email address.';
  }

  if (!password || typeof password !== 'string') {
    return 'Password is required.';
  }

  return null;
}

function validateReadingInput({ reading_date, time_slot, glucose_value }) {
  if (!reading_date || typeof reading_date !== 'string') {
    return 'Please select a reading date.';
  }

  if (!isValidDateString(reading_date)) {
    return 'Invalid date format. Expected YYYY-MM-DD.';
  }

  if (isFutureDate(reading_date)) {
    return 'Date cannot be in the future.';
  }

  if (!time_slot || !VALID_SLOTS.includes(time_slot)) {
    return 'Please select a valid time slot.';
  }

  if (
    glucose_value === undefined ||
    glucose_value === null ||
    glucose_value === ''
  ) {
    return 'Please enter a glucose value.';
  }

  if (typeof glucose_value === 'boolean' || Array.isArray(glucose_value)) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  let parsedValue;
  if (typeof glucose_value === 'number') {
    if (!Number.isInteger(glucose_value)) {
      return 'Value must be between 40 and 600 mg/dl.';
    }
    parsedValue = glucose_value;
  } else if (typeof glucose_value === 'string') {
    const trimmed = glucose_value.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return 'Value must be between 40 and 600 mg/dl.';
    }
    parsedValue = Number.parseInt(trimmed, 10);
  } else {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (parsedValue < 40 || parsedValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  return null;
}

function getDuplicateSlotMessage(timeSlot) {
  const slotPhrase = SLOT_DUPLICATE_LABELS[timeSlot] || 'a';
  return `You already have ${slotPhrase} reading for this date.`;
}

module.exports = {
  VALID_SLOTS,
  validateRegistrationInput,
  validateLoginInput,
  validateReadingInput,
  getDuplicateSlotMessage,
};
