import { Activity, ArrowDown, ArrowUp, Hash } from 'lucide-react';
import StatCard from '../dashboard/StatCard';

export default function ReportSummaryCards({ summary }) {
  const hasData = summary && summary.totalReadings > 0;
  const formattedAverage =
    hasData && summary.average !== null && summary.average !== undefined
      ? Number(summary.average).toFixed(1)
      : null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Highest Reading"
        value={hasData ? summary.highest : null}
        unit="mg/dL"
        helper={hasData ? 'Peak recorded value' : 'No readings in period'}
        icon={ArrowUp}
        tone="amber"
      />
      <StatCard
        label="Lowest Reading"
        value={hasData ? summary.lowest : null}
        unit="mg/dL"
        helper={hasData ? 'Minimum recorded value' : 'No readings in period'}
        icon={ArrowDown}
        tone="emerald"
      />
      <StatCard
        label="Average Glucose"
        value={formattedAverage}
        unit="mg/dL"
        helper={hasData ? 'Rounded to 1 decimal place' : 'No readings in period'}
        icon={Activity}
        tone="teal"
      />
      <StatCard
        label="Total Readings"
        value={summary?.totalReadings ?? 0}
        helper={
          hasData ? 'Included in this report' : 'Log readings to build report'
        }
        icon={Hash}
        tone="slate"
      />
    </div>
  );
}
