/**
 * Date utility helpers using pure YYYY-MM-DD calendar strings
 * to prevent local-to-UTC timezone drift.
 */

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, '0');
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

function isFutureDate(dateStr) {
  return dateStr > getTodayDateString();
}

function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-');
  return {
    startDate: `${year}-${month}-01`,
    endDate: dateStr,
  };
}

function getPreviousMonthRange(dateStr) {
  const [yearNum, monthNum] = dateStr.split('-').map(Number);

  // Month 0 of (yearNum, monthNum - 1) gives the last day of the previous month.
  const prevYear = monthNum === 1 ? yearNum - 1 : yearNum;
  const prevMonth = monthNum === 1 ? 12 : monthNum - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  return {
    startDate: `${prevYear}-${pad2(prevMonth)}-01`,
    endDate: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`,
  };
}

module.exports = {
  getTodayDateString,
  isValidDateString,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
};
