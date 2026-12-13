/**
 * Exact Decimal String Formatter (Lossless — tanpa melewati IEEE-754 JS Number()).
 * Mencegah hilangnya presisi pada nominal triliunan rupiah (> 15 digit, mis. 156,589,707,786,104.92)
 * maupun pemotongan desimal kecil pada rate/tarif (mis. 0.001127).
 */

const NUMERIC_STR_RE = /^([+-]?)(\d+)(?:\.(\d+))?$/;

function normalizeRawNumericString(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return null;
    return String(val);
  }
  const s = String(val).trim().replace(/,/g, '');
  if (!s) return null;
  // Tangani notasi ilmiah kecil/besar bila ada
  if (/[eE]/.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n)) return null;
    return n.toFixed(6).replace(/\.?0+$/, '') || '0';
  }
  return s;
}

/**
 * Memformat angka desimal presisi tinggi secara eksak dengan pemisah ribuan koma (',')
 * dan pemisah desimal titik ('.'), tanpa kehilangan digit terakhir.
 */
export function formatExactDecimal(
  val,
  { minDecimals = 2, maxDecimals = 6, emptyFallback = '0.00' } = {}
) {
  const raw = normalizeRawNumericString(val);
  if (raw === null) return emptyFallback;

  const match = raw.match(NUMERIC_STR_RE);
  if (!match) return String(val);

  const sign = match[1] === '-' ? '-' : '';
  const intPartRaw = match[2].replace(/^0+(?=\d)/, '') || '0';
  let fracPart = match[3] || '';

  // Potong/pertahankan hingga maxDecimals
  if (fracPart.length > maxDecimals) {
    fracPart = fracPart.slice(0, maxDecimals);
  }

  // Buang trailing zero di atas minDecimals agar tampilan rapi (mis. 100.000000 -> 100.00, 0.001127 -> 0.001127)
  if (fracPart.length > minDecimals) {
    let end = fracPart.length;
    while (end > minDecimals && fracPart[end - 1] === '0') {
      end -= 1;
    }
    fracPart = fracPart.slice(0, end);
  }

  if (fracPart.length < minDecimals) {
    fracPart = fracPart.padEnd(minDecimals, '0');
  }

  const groupedInt = intPartRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const isAllZero = intPartRaw === '0' && (!fracPart || /^0+$/.test(fracPart));
  const finalSign = isAllZero ? '' : sign;

  return fracPart.length > 0 ? `${finalSign}${groupedInt}.${fracPart}` : `${finalSign}${groupedInt}`;
}

export function isZeroDecimal(val) {
  const raw = normalizeRawNumericString(val);
  if (raw === null) return true;
  const match = raw.match(NUMERIC_STR_RE);
  if (!match) return false;
  const intPart = match[2].replace(/^0+/, '');
  const fracPart = (match[3] || '').replace(/0+$/, '');
  return intPart === '' && fracPart === '';
}

export function isNegativeDecimal(val) {
  const raw = normalizeRawNumericString(val);
  if (raw === null) return false;
  return raw.startsWith('-') && !isZeroDecimal(raw);
}
