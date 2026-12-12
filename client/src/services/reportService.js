import api from './api';

export async function getDailyReport(date) {
  const response = await api.get('/reports/daily', {
    params: date ? { date } : {},
  });
  return response.data;
}

export async function getMonthToDateReport(date) {
  const response = await api.get('/reports/month-to-date', {
    params: date ? { date } : {},
  });
  return response.data;
}

export async function getPreviousMonthlyReport(date) {
  const response = await api.get('/reports/monthly', {
    params: date ? { date } : {},
  });
  return response.data;
}
