export const FALLBACK_COMPANY_NAMES = {
  LT043: 'PT ASURANSI TRIPAKARTA',
  LC011: 'PT. ASURANSI CENTRAL ASIA',
  LC019: 'PT ASURANSI CANDI UTAMA',
  LB039: 'PT. ASURANSI BUANA INDEPENDENT',
  LB026: 'PT. ASURANSI BUANA INDEPENDENT',
  LB025: 'PT. ASURANSI BINTANG',
  LA029: 'ALLIANZ UTAMA',
  LA053: 'PT. ASURANSI ASEI INDONESIA',
  LB073: 'PT. ASURANSI SAHABAT ARTHA PROTEKSI (EX BESS)',
  LC097: 'PT. CHINA TAIPING EX CHINA INS',
  LL027: 'PT LIPPO GENERAL INSURANCE',
  LT031: 'PT.ASURANSI TOKIO MARINE INDONESIA',
  LW001: 'PT.ASURANSI WAHANA TATA',
  LY005: 'PT SOMPO INSURANCE INDONESIA',
  LB005: 'PT SOMPO INSURANCE INDONESIA',
  LR053: 'PT. ASURANSI RAKSA PRATIKARA',
  LA069: 'PT ASURANSI ASTRA BUANA',
  LJ005: 'JASA INDONESIA, PT',
  LS039: 'PT ASURANSI SINAR MAS',
  LJ049: 'PT.ASURANSI JASA RAHARJA PUTRA',
  LB001: 'PT.ASURANSI BANGUN ASKRIDA',
  LJ073: 'PT. JAMKRIDA JABAR',
  LJ007: 'JASA RAHARJA',
  LA059: 'PT ASURANSI KREDIT INDONESIA',
  LJ068: 'JAMKRINDO',
};

export const VAL_COLUMNS = [
  { key: 'val_UW_YEAR', dbKey: 'val_UW YEAR', label: 'Val UW Year', title: 'Underwriting Year Validity' },
  { key: 'val_POI', dbKey: 'val_PERIOD OF INSURANCE', label: 'Val POI', title: 'Period of Insurance Validity' },
  { key: 'val_TSI_BREAKDOWN_SI', dbKey: 'val_100% TSI VS BREAKDOWN OF SI', label: 'Val SI vs TSI', title: '100% TSI vs Breakdown SI Validity' },
  { key: 'val_OCCUPATION_CODE', dbKey: 'val_OCCUPATION CODE', label: 'Val Occupancy', title: 'Occupation Code Validity' },
  { key: 'val_CEDANT_SHARE', dbKey: "val_100% TSI VS CEDANT'S SHARE", label: 'Val Cedant Share', title: 'Cedant Share Validity' },
  { key: 'val_SPREADING', dbKey: "val_CEDANT'S SHARE VS SPREADING", label: 'Val Spreading', title: 'Spreading of Risk Validity' },
  { key: 'val_SPREADING_QS_LIMIT', dbKey: 'val_SPREADING QS VS LIMIT', label: 'Val QS Limit', title: 'Spreading QS vs Limit Validity' },
  { key: 'val_PERSENTASE_QS', dbKey: 'val_PERSENTASE QS', label: 'Val % QS', title: 'Persentase QS Validity' },
  { key: 'val_CEDED_QS_LIMIT', dbKey: 'val_CEDED QS VS CEDED LIMIT', label: 'Val Ceded QS', title: 'Ceded QS vs Ceded Limit Validity' },
  { key: 'val_SPREADING_SURPLUS_LIMIT', dbKey: 'val_SPREADING SURPLUS VS LIMIT', label: 'Val SPL Limit', title: 'Spreading Surplus vs Limit Validity' },
  { key: 'val_MAXIMUM_SURPLUS', dbKey: 'val_MAXIMUM SURPLUS', label: 'Val Max SPL', title: 'Maximum Surplus Validity' },
  { key: 'val_CEDED_SURPLUS_LIMIT', dbKey: 'val_CEDED SURPLUS LIMIT', label: 'Val Ceded SPL', title: 'Ceded Surplus Limit Validity' },
  { key: 'val_100_CEDED_PREMIUM', dbKey: 'val_100% CEDED PREMIUM', label: 'Val 100% Ceded', title: '100% Ceded Premium vs Calc Validity' },
];

export const CLAIM_VAL_COLUMNS = [
  { key: 'val_POI', dbKey: 'val_PERIOD OF INSURANCE', label: 'Val POI', title: 'Period of Insurance Validity' },
  { key: 'val_OCCUPATION_CODE', dbKey: 'val_OCCUPATION CODE', label: 'Val Occupancy', title: 'Occupation Code Validity' },
  { key: 'val_DOL_POI', dbKey: 'val_DATE OF LOSS BETWEEN POI', label: 'Val DOL vs POI', title: 'Date of Loss between POI Validity' },
  { key: 'val_TOTAL_INCURRED_CLAIM', dbKey: 'val_TOTAL INCURED CLAIM 100%', label: 'Val Incurred 100%', title: 'Total Incurred Claim 100% Validity' },
  { key: 'val_INCURRED_VS_TSI', dbKey: 'val_INCURRED CLAIM VS TSI100%', label: 'Val Incurred vs TSI', title: 'Incurred Claim vs 100% TSI Validity' },
  { key: 'val_CEDANT_SHARE_SPREADING', dbKey: 'val_CEDANT SHARE VS SPREADING', label: 'Val Spreading', title: 'Cedant Share vs Spreading Validity' },
  { key: 'val_SPREADING_VS_LIMIT', dbKey: 'val_SPREADING VS LIMIT', label: 'Val Spreading vs Limit', title: 'Spreading of Claim vs Treaty Limit Validity' },
  { key: 'val_CEDED_VS_CEDED_LIMIT', dbKey: 'val_CEDED VS CEDED LIMIT', label: 'Val Ceded vs Limit', title: 'Ceded Claim vs Treaty Ceded Limit Validity' },
  { key: 'val_MAXIMUM_SURPLUS', dbKey: 'val_MAXIMUM SURPLUS', label: 'Val Max SPL', title: 'Maximum Surplus Validity' },
];

export function cleanDiffNumber(val, tolerance = 1) {
  if (val === null || val === undefined || val === '') return 0;
  const num = Number(val);
  if (isNaN(num)) return 0;
  if (Math.abs(num) < tolerance || (num < 0 && num > -1)) {
    return 0;
  }
  if (Object.is(num, -0) || num === 0) return 0;
  return num;
}

export function formatCurrency(val) {
  if (val === null || val === undefined || val === '') return '-';
  let num = Number(val);
  if (isNaN(num)) return String(val);
  if (Math.abs(num) < 0.01 || Object.is(num, -0)) num = 0;
  const res = num.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return res === '-0' ? '0' : res;
}

export function formatCurrencyDecimals(val, decimals = 2) {
  if (val === null || val === undefined || val === '') return '-';
  let num = Number(val);
  if (isNaN(num)) return String(val);
  if (Math.abs(num) < 0.005 || Object.is(num, -0)) num = 0;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDate(val) {
  if (!val) return '-';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(val);
  }
}

export function formatPercent(val) {
  if (val === null || val === undefined || val === '') return '-';
  const str = String(val).trim();
  if (str.endsWith('%')) return str;
  const num = Number(val);
  if (isNaN(num)) return str;
  return `${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
}

export function extractCoreInsuredName(rawName) {
  const raw = String(rawName || '').trim();
  if (!raw || raw === '-') return '';
  let cleaned = raw;
  if (cleaned.toUpperCase().includes(' QQ ')) {
    const parts = cleaned.split(/\s+QQ\s+/i).map((s) => s.trim()).filter(Boolean);
    cleaned = parts[parts.length - 1] || cleaned;
  }
  cleaned = cleaned
    .replace(/^(PT\.?|CV\.?|UD\.?|YAYASAN|KOPERASI|BAPAK|BPK\.?|IBU|TN\.?|NY\.?|SDR\.?)\s+/i, '')
    .replace(/,\s*(PT\.?|CV\.?|TBK\.?)$/i, '')
    .replace(/\s+TBK\.?$/i, '')
    .trim();
  return cleaned.length >= 3 ? cleaned : raw;
}

export function classifyTreatyBucket(treatyType, treatyName = '', treatyCode = '') {
  const tt = String(treatyType || '').trim().toUpperCase();
  const tcTokens = String(treatyCode || '').trim().split(/\s+/).filter(Boolean);
  if (tt === 'BOTH' || tt.includes('BOTH') || tcTokens.length >= 2) return 'BOTH';
  if (tt) {
    if (tt.includes('QUOTA') || tt.startsWith('QS') || tt.startsWith('PQS')) return 'QS';
    if (tt.includes('SURPLUS') || tt.startsWith('S1') || tt.startsWith('PS1') || tt.startsWith('SPL')) return 'SPL';
  }
  const tn = String(treatyName || '').trim().toUpperCase();
  if (tn) {
    if (tn.includes('QUOTA') || tn.includes(' QS') || tn.startsWith('QS')) return 'QS';
    if (tn.includes('SURPLUS') || tn.includes(' SPL') || tn.startsWith('SPL')) return 'SPL';
  }
  return 'UNMAPPED';
}

export function parseStackedTreatyDisplay(rawCode, rawType = '', rawName = '') {
  const codeTrim = String(rawCode || '').trim();
  const typeTrim = String(rawType || '').trim();
  const nameTrim = String(rawName || '').trim();
  const tokens = codeTrim ? codeTrim.split(/\s+/).filter(Boolean) : [];
  const isDual = tokens.length >= 2;
  const bucket = classifyTreatyBucket(typeTrim, nameTrim, codeTrim);
  const isBoth = bucket === 'BOTH' || isDual;
  return {
    rawCode: codeTrim,
    tokens,
    isDual,
    isBoth,
    qsCode: isDual ? tokens[0] : '',
    splCode: isDual ? tokens[1] : '',
    bucket,
    displayType: isBoth ? 'BOTH' : (typeTrim || bucket),
    displayName: nameTrim || '-',
  };
}

export function buildRowCompositeIdentity(row, category = 'PREMI') {
  const cat = String(category || 'PREMI').trim().toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  const cedant_code = String(row?.CEDANT_CODE || '').trim().toUpperCase();
  const period = String(row?.PERIOD || row?.period || '').trim();
  const row_no = Number(row?.NO || 0);
  const policy_number = String(row?.POLICY_NUMBER || row?.['POLICY NUMBER'] || '').trim();
  const claim_no = String(row?.CLAIM_NO || row?.['CLAIM REFFERENCE NUMBER'] || '').trim();
  let treaty_code_qs = String(row?.TREATY_CODE_QS || '').trim();
  let treaty_code_surplus = String(row?.TREATY_CODE_SURPLUS || '').trim();
  const stackedCode = String(row?.TREATY_CODE || '').trim();
  if (stackedCode && !treaty_code_qs && !treaty_code_surplus) {
    const bucket = classifyTreatyBucket(
      row?.TREATY_TYPE ?? row?.['TREATY TYPE'] ?? row?.['Kategori (QS/Surplus)'],
      row?.TREATY_NAME
    );
    if (bucket === 'SPL') {
      treaty_code_surplus = stackedCode;
    } else {
      treaty_code_qs = stackedCode;
    }
  }
  const note_tag = String(row?.NOTE || '').trim();
  const rowKey = `${cat}|${cedant_code}|${period}|${row_no}|${policy_number}|${claim_no}|${treaty_code_qs}|${treaty_code_surplus}|${note_tag}`;
  return {
    rowKey,
    category: cat,
    cedant_code,
    period,
    row_no,
    policy_number,
    claim_no,
    treaty_code_qs,
    treaty_code_surplus,
    note_tag,
  };
}

/**
 * Mengembalikan informasi label & styling yang jelas untuk kolom NOTE:
 * - 'DUMMY DATA CLEAN' -> badge hijau/biru muda penanda data clean simulasi
 * - Kode catatan asli cedant (misal '02', '06', '09') -> 'Cedant Note: 06'
 */
export function getNoteBadgeMeta(rawNote) {
  const str = String(rawNote || '').trim();
  if (!str) return null;
  const up = str.toUpperCase();
  if (up === 'DUMMY DATA CLEAN') {
    return {
      isDummyClean: true,
      label: 'DUMMY DATA CLEAN',
      tooltip: 'Sampel data bersih (Valid Satu Bordero)',
    };
  }
  return {
    isDummyClean: false,
    label: `Cedant Note: ${str}`,
    tooltip: `Catatan asli dari data Ceding Company (${str})`,
  };
}

