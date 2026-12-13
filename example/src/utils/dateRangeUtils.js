const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatDateShort(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function computePresetRange(presetId) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (presetId) {
    case 'today':
      return {
        id: 'today',
        label: 'Today',
        startDate: todayStart,
        endDate: todayEnd,
        displayLabel: `Today: ${formatDateShort(todayStart)}`,
      };
    case '7d':
    case 'last_7_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 6);
      return {
        id: 'last_7_days',
        label: 'Last 7 Days',
        startDate: s,
        endDate: todayEnd,
        displayLabel: `${formatDateShort(s)} – ${formatDateShort(todayEnd)}`,
      };
    }
    case '30d':
    case 'last_30_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 29);
      return {
        id: 'last_30_days',
        label: 'Last 30 Days',
        startDate: s,
        endDate: todayEnd,
        displayLabel: `${formatDateShort(s)} – ${formatDateShort(todayEnd)}`,
      };
    }
    case '90d':
    case 'last_90_days': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 89);
      return {
        id: 'last_90_days',
        label: 'Last 90 Days',
        startDate: s,
        endDate: todayEnd,
        displayLabel: `${formatDateShort(s)} – ${formatDateShort(todayEnd)}`,
      };
    }
    case '12m':
    case 'last_12_months': {
      const s = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 0, 0, 0, 0);
      return {
        id: 'last_12_months',
        label: 'Last 12 Months',
        startDate: s,
        endDate: todayEnd,
        displayLabel: `${formatDateShort(s)} – ${formatDateShort(todayEnd)}`,
      };
    }
    case 'this_month': {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const e = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return {
        id: 'this_month',
        label: 'This Month',
        startDate: s,
        endDate: e,
        displayLabel: `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`,
      };
    }
    case 'last_month': {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return {
        id: 'last_month',
        label: 'Last Month',
        startDate: s,
        endDate: e,
        displayLabel: `${MONTH_NAMES[s.getMonth()]} ${s.getFullYear()}`,
      };
    }
    case 'all':
    default:
      return {
        id: 'all',
        label: 'All Time',
        startDate: null,
        endDate: null,
        displayLabel: 'All Time',
      };
  }
}
