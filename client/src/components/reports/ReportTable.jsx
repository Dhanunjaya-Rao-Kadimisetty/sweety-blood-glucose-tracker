import ReadingTable from '../readings/ReadingTable';

export default function ReportTable({ readings, periodLabel }) {
  return (
    <ReadingTable
      readings={readings}
      emptyTitle="No readings for this report period"
      emptyDescription={`There are no blood glucose readings recorded for ${periodLabel}.`}
    />
  );
}
