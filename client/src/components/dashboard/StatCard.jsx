export default function StatCard({
  label,
  value,
  unit = '',
  helper,
  icon: Icon,
  tone = 'teal',
}) {
  const toneClasses = {
    teal: 'bg-teal-50 text-teal-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  const displayValue =
    value === null || value === undefined ? '—' : value;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-nums text-2xl font-semibold text-slate-900">
              {displayValue}
            </span>
            {unit && displayValue !== '—' && (
              <span className="text-xs font-medium text-slate-500">{unit}</span>
            )}
          </div>
          {helper && (
            <p className="mt-1 text-xs text-slate-500">{helper}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              toneClasses[tone] || toneClasses.teal
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </div>
  );
}
