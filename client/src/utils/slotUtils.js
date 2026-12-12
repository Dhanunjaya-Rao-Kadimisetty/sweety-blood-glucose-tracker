export const READING_SLOTS = [
  {
    value: 'MORNING',
    label: 'Morning (Fasting)',
    shortLabel: 'Morning',
    helper: 'Before breakfast',
  },
  {
    value: 'AFTER_BREAKFAST',
    label: 'After Breakfast',
    shortLabel: 'After Breakfast',
    helper: '1–2 hrs post-meal',
  },
  {
    value: 'AFTER_LUNCH',
    label: 'After Lunch',
    shortLabel: 'After Lunch',
    helper: '1–2 hrs post-meal',
  },
  {
    value: 'AFTER_DINNER',
    label: 'After Dinner',
    shortLabel: 'After Dinner',
    helper: '1–2 hrs post-meal',
  },
];

export function getSlotMeta(slotValue) {
  return (
    READING_SLOTS.find((slot) => slot.value === slotValue) || {
      value: slotValue,
      label: slotValue,
      shortLabel: slotValue,
      helper: '',
    }
  );
}

export function getSlotLabel(slotValue) {
  return getSlotMeta(slotValue).label;
}

export function getGlucoseStatus(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (value < 70) {
    return {
      label: 'Low',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }

  if (value <= 140) {
    return {
      label: 'In Target',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }

  if (value <= 180) {
    return {
      label: 'Elevated',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }

  return {
    label: 'High',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  };
}
