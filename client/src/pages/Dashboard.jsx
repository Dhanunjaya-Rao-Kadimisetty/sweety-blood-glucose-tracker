import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Calendar,
  Droplets,
  Plus,
} from 'lucide-react';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import ConfirmModal from '../components/common/ConfirmModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import SlotOverviewCard from '../components/dashboard/SlotOverviewCard';
import StatCard from '../components/dashboard/StatCard';
import ReadingFormModal from '../components/readings/ReadingFormModal';
import ReadingTable from '../components/readings/ReadingTable';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/api';
import { deleteReading, getReadings } from '../services/readingService';
import { getDailyReport } from '../services/reportService';
import {
  formatDisplayDate,
  getTimeGreeting,
  getTodayDateString,
} from '../utils/dateUtils';
import { READING_SLOTS } from '../utils/slotUtils';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [dailyReport, setDailyReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & delete state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultSlot, setDefaultSlot] = useState('MORNING');
  const [deletingReading, setDeletingReading] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [reportData, recentData] = await Promise.all([
        getDailyReport(selectedDate),
        getReadings({ page: 1, limit: 5 }),
      ]);
      setDailyReport(reportData);
      setRecentReadings(recentData.readings || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';
  const summary = dailyReport?.summary;
  const dayReadings = dailyReport?.readings || [];
  const hasDayReadings = (summary?.totalReadings ?? 0) > 0;

  const findSlotReading = (slotValue) =>
    dayReadings.find((item) => item.time_slot === slotValue) || null;

  const openAddModal = (slotValue = 'MORNING') => {
    setEditingReading(null);
    setDefaultSlot(slotValue);
    setModalOpen(true);
  };

  const openEditModal = (reading) => {
    setEditingReading(reading);
    setDefaultSlot(reading.time_slot);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingReading) return;
    setDeleteLoading(true);
    try {
      const res = await deleteReading(deletingReading.id);
      showToast(res.message || 'Reading deleted.');
      setDeletingReading(null);
      await loadDashboardData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to delete reading.'), 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {getTimeGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daily overview for{' '}
            <span className="font-medium text-slate-900">
              {formatDisplayDate(selectedDate)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="date"
              aria-label="Select dashboard date"
              max={getTodayDateString()}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <Link to="/reports">
            <Button variant="secondary">
              <BarChart3 className="h-4 w-4" />
              Reports
            </Button>
          </Link>

          <Button onClick={() => openAddModal('MORNING')}>
            <Plus className="h-4 w-4" />
            Add Reading
          </Button>
        </div>
      </div>

      <Alert variant="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Loading daily overview..." />
      ) : (
        <>
          {/* Summary KPI Row */}
          <section aria-label="Daily glucose statistics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Readings Logged"
                value={`${summary?.totalReadings ?? 0} / 4`}
                helper={
                  selectedDate === getTodayDateString()
                    ? 'Today’s daily target'
                    : 'Selected day count'
                }
                icon={Droplets}
                tone="teal"
              />
              <StatCard
                label="Highest Reading"
                value={hasDayReadings ? summary.highest : null}
                unit="mg/dL"
                helper={hasDayReadings ? 'Peak for selected date' : 'No readings yet'}
                icon={ArrowUp}
                tone="amber"
              />
              <StatCard
                label="Lowest Reading"
                value={hasDayReadings ? summary.lowest : null}
                unit="mg/dL"
                helper={hasDayReadings ? 'Lowest for selected date' : 'No readings yet'}
                icon={ArrowDown}
                tone="emerald"
              />
              <StatCard
                label="Average Glucose"
                value={
                  hasDayReadings && summary.average !== null
                    ? Number(summary.average).toFixed(1)
                    : null
                }
                unit="mg/dL"
                helper={hasDayReadings ? 'Daily mean' : 'No readings yet'}
                icon={Activity}
                tone="slate"
              />
            </div>
          </section>

          {/* Four Daily Slots */}
          <section aria-label="Daily reading slots" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Daily Reading Slots
              </h2>
              <span className="text-xs text-slate-500">
                1 reading allowed per slot
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {READING_SLOTS.map((slot) => (
                <SlotOverviewCard
                  key={slot.value}
                  slot={slot}
                  reading={findSlotReading(slot.value)}
                  onAddSlot={openAddModal}
                  onEdit={openEditModal}
                  onDelete={setDeletingReading}
                />
              ))}
            </div>
          </section>

          {/* Recent Readings */}
          <section aria-label="Recent reading history" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Reading History
              </h2>
              <Link
                to="/readings"
                className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ReadingTable
              readings={recentReadings}
              onEdit={openEditModal}
              onDelete={setDeletingReading}
              emptyTitle="No readings logged yet"
              emptyDescription="Click Add Reading above to record your first blood glucose measurement."
            />
          </section>
        </>
      )}

      <ReadingFormModal
        isOpen={modalOpen}
        reading={editingReading}
        initialDate={selectedDate}
        initialSlot={defaultSlot}
        onClose={() => setModalOpen(false)}
        onSuccess={(message) => {
          showToast(message);
          loadDashboardData();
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
