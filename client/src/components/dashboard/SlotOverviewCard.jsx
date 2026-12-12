import { Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { getGlucoseStatus } from '../../utils/slotUtils';

export default function SlotOverviewCard({
  slot,
  reading,
  onAddSlot,
  onEdit,
  onDelete,
}) {
  const status = reading ? getGlucoseStatus(reading.glucose_value) : null;

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
        reading
          ? 'border-slate-200 bg-white shadow-sm'
          : 'border-dashed border-slate-300 bg-slate-50/70'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {slot.label}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">{slot.helper}</p>
          </div>
          {status ? (
            <span
              className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}
            >
              {status.label}
            </span>
          ) : (
            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <Clock className="h-3 w-3" />
              Not logged
            </span>
          )}
        </div>

        <div className="mt-4">
          {reading ? (
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums text-3xl font-semibold text-slate-900">
                {reading.glucose_value}
              </span>
              <span className="text-sm font-medium text-slate-500">mg/dL</span>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No reading recorded for this slot.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
        {reading ? (
          <>
            <button
              type="button"
              onClick={() => onEdit(reading)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(reading)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onAddSlot(slot.value)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Add reading
          </button>
        )}
      </div>
    </div>
  );
}
