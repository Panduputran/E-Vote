/**
 * formatters.js — Standard numeric, currency, percentage, and duration formatters (en-US)
 */

/**
 * Format compact numbers in international English notation
 * Example: 12,400 -> "12.4K", 3,400,000 -> "3.4M", 2,100,000,000 -> "2.1B"
 * @param {number|string} val
 * @param {number} decimals
 * @returns {string}
 */
export function formatCompact(val, decimals = 1) {
  if (val === undefined || val === null || val === '') return '0';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0';

  const absNum = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (absNum >= 1e12) {
    const formatted = (absNum / 1e12).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
    return `${sign}${formatted}T`;
  }
  if (absNum >= 1e9) {
    const formatted = (absNum / 1e9).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
    return `${sign}${formatted}B`;
  }
  if (absNum >= 1e6) {
    const formatted = (absNum / 1e6).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
    return `${sign}${formatted}M`;
  }
  if (absNum >= 1e3) {
    const formatted = (absNum / 1e3).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
    return `${sign}${formatted}K`;
  }

  return num.toLocaleString('en-US');
}

/**
 * Format Indonesian Rupiah (IDR) currency values
 * @param {number|string} val
 * @param {boolean} compact
 * @returns {string}
 */
export function formatRupiah(val, compact = false) {
  if (val === undefined || val === null || val === '') return 'Rp 0';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return 'Rp 0';

  if (compact) {
    return `Rp ${formatCompact(num)}`;
  }

  const absFormatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Format percentage values
 * @param {number|string} val - Proportion value (0.854 or 85.4)
 * @param {boolean} isDecimalRatio - True if input is 0..1 scale, False if 0..100
 * @param {number} decimals
 * @returns {string}
 */
export function formatPersen(val, isDecimalRatio = false, decimals = 1) {
  if (val === undefined || val === null || val === '') return '0%';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0%';

  const percentage = isDecimalRatio ? num * 100 : num;
  const formatted = percentage.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });

  return `${formatted}%`;
}

/**
 * Format elapsed duration in milliseconds
 * @param {number} ms - Duration in milliseconds
 * @returns {string}
 */
export function formatDurasi(ms) {
  if (ms === undefined || ms === null || isNaN(ms)) return '0ms';
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  }
  const seconds = ms / 1000;
  if (seconds < 60) {
    return `${seconds.toLocaleString('en-US', { maximumFractionDigits: 1 })}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remSeconds}s`;
}
