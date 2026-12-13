/**
 * chartTheme.js — Sistem Desain & Palet Warna Grafik Enterprise IndoreETL
 * Menjamin konsistensi warna semantik, tipografi, dan skala di seluruh visualisasi Recharts.
 */

export const SERIES = {
  // Primary Business Categories
  premi: {
    key: 'premi',
    label: 'Premium',
    color: '#0556B5', // Canonical Indonesia Re Royal Navy
    colorDark: '#3B82F6',
  },
  klaim: {
    key: 'klaim',
    label: 'Claims',
    color: '#17365D', // Canonical Indonesia Re Slate Steel Navy
    colorDark: '#93C5FD',
  },
  series1: {
    key: 'series1',
    label: 'Premium',
    color: '#0556B5',
  },
  series2: {
    key: 'series2',
    label: 'Claims',
    color: '#17365D',
  },
  series3: {
    key: 'series3',
    label: 'Secondary',
    color: '#0284C7', // Sky Blue
  },
  series4: {
    key: 'series4',
    label: 'Tertiary',
    color: '#475569', // Slate
  },

  // Semantic Quality & Audit States
  valid: {
    key: 'valid',
    label: 'Valid / Compliant',
    color: '#16A34A', // Muted Emerald Green
    colorDark: '#22C55E',
  },
  warning: {
    key: 'warning',
    label: 'Warning / Review',
    color: '#D97706', // Warm Amber
    colorDark: '#F59E0B',
  },
  danger: {
    key: 'danger',
    label: 'Failed / Discrepancy',
    color: '#DC2626', // Crimson
    colorDark: '#EF4444',
  },
  info: {
    key: 'info',
    label: 'Informational',
    color: '#0284C7',
  },
  neutral: {
    key: 'neutral',
    label: 'Unclassified',
    color: '#94A3B8', // Neutral Slate
  },
};

export const AXIS = {
  tick: {
    fontSize: 11,
    fill: 'var(--color-ink-muted)',
    fontFamily: 'inherit',
  },
  tickLine: false,
  axisLine: {
    stroke: 'var(--color-line)',
    strokeWidth: 1,
  },
};

export const GRID = {
  strokeDasharray: '3 3',
  vertical: false,
  horizontal: true,
  stroke: 'var(--color-line)',
  strokeOpacity: 0.4,
};

export const CHART_HEIGHTS = {
  sm: 180,
  md: 260,
  lg: 340,
};
