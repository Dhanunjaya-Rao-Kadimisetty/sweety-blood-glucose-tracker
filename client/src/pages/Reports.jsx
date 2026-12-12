import { useCallback, useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import Alert from '../components/common/Alert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ReportSummaryCards from '../components/reports/ReportSummaryCards';
import ReportTable from '../components/reports/ReportTable';
import { extractErrorMessage } from '../services/api';
import {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthlyReport,
} from '../services/reportService';
import {
  formatDateRange,
  formatDisplayDate,
  getTodayDateString,
} from '../utils/dateUtils';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Report' },
  { id: 'month-to-date', label: 'Month-to-Date Report' },
  { id: 'monthly', label: 'Previous Monthly Report' },
];

export default function Reports() {
  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let data;
      if (reportType === 'daily') {
        data = await getDailyReport(selectedDate);
      } else if (reportType === 'month-to-date') {
        data = await getMonthToDateReport(selectedDate);
      } else {
        data = await getPreviousMonthlyReport(selectedDate);
      }
      setReportData(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load glucose report.'));
    } finally {
      setLoading(false);
    }
  }, [reportType, selectedDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const periodLabel = reportData
    ? reportType === 'daily'
      ? formatDisplayDate(reportData.selectedDate)
      : formatDateRange(reportData.startDate, reportData.endDate)
    : formatDisplayDate(selectedDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Glucose Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review daily, month-to-date, and previous calendar month summaries.
          </p>
        </div>

        <div className="relative flex items-center self-start sm:self-auto">
          <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="date"
            aria-label="Select report reference date"
            max={getTodayDateString()}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Report type"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
        >
          {REPORT_TABS.map((tab) => {
            const isActive = reportType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setReportType(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-teal-200/80 bg-teal-50/70 px-3.5 py-2 text-xs font-medium text-teal-900">
          Report Period: <span className="font-semibold">{periodLabel}</span>
        </div>
      </div>

      <Alert variant="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Calculating report..." />
      ) : (
        <>
          <ReportSummaryCards summary={reportData?.summary} />

          <section aria-label="Readings in report" className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Readings Included ({reportData?.summary?.totalReadings ?? 0})
            </h2>
            <ReportTable
              readings={reportData?.readings || []}
              periodLabel={periodLabel}
            />
          </section>
        </>
      )}
    </div>
  );
}
