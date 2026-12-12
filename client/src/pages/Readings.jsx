import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, RotateCcw } from 'lucide-react';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import ConfirmModal from '../components/common/ConfirmModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ReadingFormModal from '../components/readings/ReadingFormModal';
import ReadingTable from '../components/readings/ReadingTable';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/api';
import { deleteReading, getReadings } from '../services/readingService';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { READING_SLOTS } from '../utils/slotUtils';

export default function Readings() {
  const { showToast } = useToast();

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingReading, setDeletingReading] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getReadings({
        date: dateFilter,
        slot: slotFilter,
        page,
        limit: 10,
      });
      setReadings(data.readings || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, slotFilter, page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const handleClearFilters = () => {
    setDateFilter('');
    setSlotFilter('');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deletingReading) return;
    setDeleteLoading(true);
    try {
      const res = await deleteReading(deletingReading.id);
      showToast(res.message || 'Reading deleted.');
      setDeletingReading(null);
      await loadReadings();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to delete reading.'), 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Reading History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View, filter, edit, or delete your recorded blood glucose readings.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingReading(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Reading
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="filter-date"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Filter by date
          </label>
          <input
            id="filter-date"
            type="date"
            max={getTodayDateString()}
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="flex-1">
          <label
            htmlFor="filter-slot"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Filter by time slot
          </label>
          <select
            id="filter-slot"
            value={slotFilter}
            onChange={(e) => {
              setSlotFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          >
            <option value="">All slots</option>
            {READING_SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </div>

        {(dateFilter || slotFilter) && (
          <Button variant="secondary" onClick={handleClearFilters}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>

      <Alert variant="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Loading reading history..." />
      ) : (
        <>
          <ReadingTable
            readings={readings}
            onEdit={(reading) => {
              setEditingReading(reading);
              setModalOpen(true);
            }}
            onDelete={setDeletingReading}
            emptyTitle="No matching readings"
            emptyDescription={
              dateFilter || slotFilter
                ? 'Try clearing your filters or selecting another date.'
                : 'You have not logged any glucose readings yet.'
            }
          />

          {pagination.total > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex-row">
              <span>
                Showing page{' '}
                <strong className="text-slate-900">{pagination.page}</strong> of{' '}
                <strong className="text-slate-900">
                  {pagination.totalPages}
                </strong>{' '}
                ({pagination.total} total readings)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ReadingFormModal
        isOpen={modalOpen}
        reading={editingReading}
        initialDate={dateFilter || getTodayDateString()}
        initialSlot={slotFilter || 'MORNING'}
        onClose={() => setModalOpen(false)}
        onSuccess={(message) => {
          showToast(message);
          loadReadings();
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deletingReading)}
        title="Delete glucose reading?"
        message={
          deletingReading
            ? `This will permanently remove the ${deletingReading.glucose_value} mg/dL reading on ${formatDisplayDate(
                deletingReading.reading_date
              )}.`
            : ''
        }
        loading={deleteLoading}
        onCancel={() => setDeletingReading(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
