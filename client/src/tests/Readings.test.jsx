import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import Readings from '../pages/Readings';
import * as readingService from '../services/readingService';

vi.mock('../services/readingService', () => ({
  getReadings: vi.fn(),
  createReading: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}));

describe('Readings page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders reading history and confirms before deleting a reading', async () => {
    const user = userEvent.setup();

    readingService.getReadings.mockResolvedValue({
      readings: [
        {
          id: 42,
          reading_date: '2026-12-12',
          time_slot: 'MORNING',
          glucose_value: 98,
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    readingService.deleteReading.mockResolvedValue({
      message: 'Reading deleted successfully.',
    });

    render(
      <ToastProvider>
        <Readings />
      </ToastProvider>
    );

    expect(await screen.findAllByText('98')).not.toHaveLength(0);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    expect(
      await screen.findByText(/delete glucose reading\?/i)
    ).toBeInTheDocument();
    expect(readingService.deleteReading).not.toHaveBeenCalled();

    const modal = await screen.findByRole('dialog');
    await user.click(within(modal).getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(readingService.deleteReading).toHaveBeenCalledWith(42);
    });
  });
});
