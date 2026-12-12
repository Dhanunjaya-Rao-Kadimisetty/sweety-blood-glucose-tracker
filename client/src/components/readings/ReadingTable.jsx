import { ClipboardList, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate } from '../../utils/dateUtils';
import { getGlucoseStatus, getSlotLabel } from '../../utils/slotUtils';

export default function ReadingTable({
  readings,
  onEdit,
  onDelete,
  emptyTitle = 'No readings found',
  emptyDescription = 'Log a blood glucose reading to see it listed here.',
}) {
  if (!readings || readings.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <ClipboardList className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          {emptyTitle}
        </h3>
        <p className="mt-1 text-sm text-slate-500">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Desktop / Tablet Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Time Slot</th>
              <th className="px-5 py-3.5">Glucose</th>
              <th className="px-5 py-3.5">Range</th>
              {(onEdit || onDelete) && (
                <th className="px-5 py-3.5 text-right">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {readings.map((reading) => {
              const status = getGlucoseStatus(reading.glucose_value);
              return (
                <tr key={reading.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                    {formatDisplayDate(reading.reading_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {getSlotLabel(reading.time_slot)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="tabular-nums font-semibold text-slate-900">
                      {reading.glucose_value}
                    </span>{' '}
                    <span className="text-xs text-slate-500">mg/dL</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    {status && (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    )}
                  </td>
                  {(onEdit || onDelete) && (
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(reading)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(reading)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="divide-y divide-slate-100 sm:hidden">
        {readings.map((reading) => {
          const status = getGlucoseStatus(reading.glucose_value);
          return (
            <div key={reading.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {getSlotLabel(reading.time_slot)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDisplayDate(reading.reading_date)}
                  </p>
                </div>
                {status && (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}
                  >
                    {status.label}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div>
                  <span className="tabular-nums text-xl font-semibold text-slate-900">
                    {reading.glucose_value}
                  </span>{' '}
                  <span className="text-xs text-slate-500">mg/dL</span>
                </div>

                {(onEdit || onDelete) && (
                  <div className="flex items-center gap-2">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(reading)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(reading)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
