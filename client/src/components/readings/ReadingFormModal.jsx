import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { extractErrorMessage } from '../../services/api';
import { createReading, updateReading } from '../../services/readingService';
import { getTodayDateString } from '../../utils/dateUtils';
import { READING_SLOTS } from '../../utils/slotUtils';
import Alert from '../common/Alert';
import Button from '../common/Button';
import Input from '../common/Input';

export default function ReadingFormModal({
  isOpen,
  reading = null,
  initialDate,
  initialSlot = 'MORNING',
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(reading);

  const [readingDate, setReadingDate] = useState(
    initialDate || getTodayDateString()
  );
  const [timeSlot, setTimeSlot] = useState(initialSlot);
  const [glucoseValue, setGlucoseValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (reading) {
      setReadingDate(reading.reading_date);
      setTimeSlot(reading.time_slot);
      setGlucoseValue(String(reading.glucose_value));
    } else {
      setReadingDate(initialDate || getTodayDateString());
      setTimeSlot(initialSlot || 'MORNING');
      setGlucoseValue('');
    }
    setError('');
  }, [isOpen, reading, initialDate, initialSlot]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      reading_date: readingDate,
      time_slot: timeSlot,
      glucose_value: glucoseValue === '' ? '' : Number(glucoseValue),
    };

    try {
      if (isEditing) {
        const res = await updateReading(reading.id, payload);
        onSuccess(res.message || 'Reading updated successfully.');
      } else {
        const res = await createReading(payload);
        onSuccess(res.message || 'Reading added successfully.');
      }
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2
              id="reading-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {isEditing ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Record one reading per time slot (up to 4 readings per day).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <Alert variant="error" message={error} />

          <Input
            id="reading-date"
            label="Date"
            type="date"
            max={getTodayDateString()}
            value={readingDate}
            onChange={(e) => setReadingDate(e.target.value)}
            required
          />

          <div>
            <label
              htmlFor="reading-slot"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Time Slot
            </label>
            <select
              id="reading-slot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
            >
              {READING_SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="glucose-value"
            label="Glucose Value (mg/dL)"
            type="number"
            step="1"
            min="40"
            max="600"
            placeholder="e.g. 118"
            helperText="Enter a whole number between 40 and 600 mg/dL."
            value={glucoseValue}
            onChange={(e) => setGlucoseValue(e.target.value)}
          />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditing ? 'Save Changes' : 'Save Reading'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
