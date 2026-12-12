import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import Reports from '../pages/Reports';
import * as reportService from '../services/reportService';

vi.mock('../services/reportService', () => ({
  getDailyReport: vi.fn(),
  getMonthToDateReport: vi.fn(),
  getPreviousMonthlyReport: vi.fn(),
}));

describe('Reports page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('switches between Daily, Month-to-Date, and Previous Monthly reports and handles empty state', async () => {
    const user = userEvent.setup();

    reportService.getDailyReport.mockResolvedValue({
      reportType: 'daily',
      selectedDate: '2026-10-15',
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      summary: { highest: 148, lowest: 96, average: 122.3, totalReadings: 3 },
      readings: [
        {
          id: 1,
          reading_date: '2026-10-15',
          time_slot: 'MORNING',
          glucose_value: 96,
        },
      ],
    });

    reportService.getMonthToDateReport.mockResolvedValue({
      reportType: 'month-to-date',
      selectedDate: '2026-10-15',
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      summary: { highest: 165, lowest: 91, average: 128.0, totalReadings: 12 },
      readings: [],
    });

    reportService.getPreviousMonthlyReport.mockResolvedValue({
      reportType: 'monthly',
      selectedDate: '2026-10-15',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      summary: { highest: null, lowest: null, average: null, totalReadings: 0 },
      readings: [],
    });

    render(<Reports />);

    expect(await screen.findByText('122.3')).toBeInTheDocument();
    expect(screen.getByText('148')).toBeInTheDocument();
    expect(screen.getAllByText('96').length).toBeGreaterThanOrEqual(1);

    await user.click(
      screen.getByRole('tab', { name: /month-to-date report/i })
    );
    expect(await screen.findByText('128.0')).toBeInTheDocument();

    await user.click(
      screen.getByRole('tab', { name: /previous monthly report/i })
    );
    expect(
      await screen.findByText(/no readings for this report period/i)
    ).toBeInTheDocument();
  });
});
