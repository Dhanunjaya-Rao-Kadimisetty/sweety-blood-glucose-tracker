import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Dashboard from '../pages/Dashboard';
import * as readingService from '../services/readingService';
import * as reportService from '../services/reportService';

vi.mock('../services/reportService', () => ({
  getDailyReport: vi.fn(),
  getMonthToDateReport: vi.fn(),
  getPreviousMonthlyReport: vi.fn(),
}));

vi.mock('../services/readingService', () => ({
  getReadings: vi.fn(),
  createReading: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}));

function renderDashboard() {
  return render(
    <ToastProvider>
      <AuthContext.Provider
        value={{
          user: { id: 1, name: 'Alex Morgan', email: 'demo@sweety.health' },
          loading: false,
          isAuthenticated: true,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>
  );
}

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders user greeting, daily stats, all 4 slots, and opens Add Reading modal', async () => {
    const user = userEvent.setup();

    reportService.getDailyReport.mockResolvedValue({
      reportType: 'daily',
      selectedDate: '2026-12-12',
      summary: { highest: 142, lowest: 96, average: 124, totalReadings: 3 },
      readings: [
        {
          id: 1,
          reading_date: '2026-12-12',
          time_slot: 'MORNING',
          glucose_value: 96,
        },
        {
          id: 2,
          reading_date: '2026-12-12',
          time_slot: 'AFTER_BREAKFAST',
          glucose_value: 134,
        },
        {
          id: 3,
          reading_date: '2026-12-12',
          time_slot: 'AFTER_LUNCH',
          glucose_value: 142,
        },
      ],
    });

    readingService.getReadings.mockResolvedValue({
      readings: [
        {
          id: 1,
          reading_date: '2026-12-12',
          time_slot: 'MORNING',
          glucose_value: 96,
        },
      ],
    });

    renderDashboard();

    expect(await screen.findByText(/Alex/i)).toBeInTheDocument();
    expect(screen.getByText('3 / 4')).toBeInTheDocument();
    expect(screen.getByText('124.0')).toBeInTheDocument();
    expect(
      screen.getAllByText('Morning (Fasting)').length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText('After Breakfast').length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('After Lunch').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('After Dinner').length).toBeGreaterThanOrEqual(
      1
    );
    expect(screen.getByText('Not logged')).toBeInTheDocument();

    const addButtons = screen.getAllByRole('button', { name: /add reading/i });
    await user.click(addButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });
});
