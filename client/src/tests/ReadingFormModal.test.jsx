import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ReadingFormModal from '../components/readings/ReadingFormModal';
import * as readingService from '../services/readingService';

vi.mock('../services/readingService', () => ({
  createReading: vi.fn(),
  updateReading: vi.fn(),
}));

describe('ReadingFormModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('displays backend validation error messages cleanly in alert banner', async () => {
    const user = userEvent.setup();
    readingService.createReading.mockRejectedValueOnce({
      response: { data: { message: 'Please enter a glucose value.' } },
    });

    render(
      <ReadingFormModal
        isOpen={true}
        initialDate="2026-10-15"
        initialSlot="AFTER_LUNCH"
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter a glucose value.'
    );

    readingService.createReading.mockRejectedValueOnce({
      response: {
        data: {
          message: 'You already have an After lunch reading for this date.',
        },
      },
    });

    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  test('submits new reading and invokes onSuccess and onClose', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    readingService.createReading.mockResolvedValueOnce({
      message: 'Reading added successfully.',
      reading: { id: 10 },
    });

    render(
      <ReadingFormModal
        isOpen={true}
        initialDate="2026-10-15"
        initialSlot="MORNING"
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '98');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(readingService.createReading).toHaveBeenCalledWith({
      reading_date: '2026-10-15',
      time_slot: 'MORNING',
      glucose_value: 98,
    });
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('Reading added successfully.');
      expect(onClose).toHaveBeenCalled();
    });
  });
});
