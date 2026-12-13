import { VAL_COLUMNS, CLAIM_VAL_COLUMNS } from '../components/validation/validationConstants';

export const EDITABLE_FIELD_DEFS = [
  {
    key: 'TREATY_CODE',
    label: 'Treaty Code',
    type: 'treaty_code',
    category: 'BOTH',
    aliases: ['TREATY_CODE', 'TREATY CODE'],
    relatedRules: [
      'val_UW YEAR',
      'val_SPREADING VS LIMIT',
      'val_CEDED VS CEDED LIMIT',
      'val_MAXIMUM SURPLUS',
      'val_SPREADING QS VS LIMIT',
      'val_SPREADING SURPLUS VS LIMIT',
    ],
  },
  {
    key: 'PERIOD OF INSURANCE START',
    label: 'Period of Insurance Start',
    type: 'date',
    category: 'BOTH',
    aliases: ['PERIOD OF INSURANCE START', 'PERIOD_OF_INSURANCE_START', 'INCEPTION_DATE'],
    relatedRules: ['val_PERIOD OF INSURANCE', 'val_UW YEAR', 'val_DATE OF LOSS BETWEEN POI'],
  },
  {
    key: 'PERIOD OF INSURANCE END',
    label: 'Period of Insurance End',
    type: 'date',
    category: 'BOTH',
    aliases: ['PERIOD OF INSURANCE END', 'PERIOD_OF_INSURANCE_END', 'EXPIRY_DATE'],
    relatedRules: ['val_PERIOD OF INSURANCE', 'val_DATE OF LOSS BETWEEN POI'],
  },
  {
    key: 'UW YEAR',
    label: 'Underwriting Year (UW Year)',
    type: 'integer',
    category: 'BOTH',
    aliases: ['UW YEAR', 'UW_YEAR', 'UNDERWRITING_YEAR'],
    relatedRules: ['val_UW YEAR'],
  },
  {
    key: 'DATE OF LOSS',
    label: 'Date of Loss',
    type: 'date',
    category: 'KLAIM',
    aliases: ['DATE OF LOSS', 'DATE_OF_LOSS', 'DOL'],
    relatedRules: ['val_DATE OF LOSS BETWEEN POI'],
  },
  {
    key: 'OCCUPATION CODE',
    label: 'Occupation Code',
    type: 'text',
    category: 'BOTH',
    aliases: ['OCCUPATION CODE', 'OCCUPATION_CODE', 'KODE_OKUPASI'],
    relatedRules: ['val_OCCUPATION CODE'],
  },
  {
    key: 'OCCUPATION',
    label: 'Occupation Description',
    type: 'text',
    category: 'BOTH',
    aliases: ['OCCUPATION', 'OCCUPATION_DESC', 'OKUPASI'],
    relatedRules: ['val_OCCUPATION CODE'],
  },
  {
    key: '100% TSI',
    label: '100% TSI',
    type: 'number',
    category: 'BOTH',
    aliases: ['100% TSI', '_100_PCNT_TSI', '100%_TSI', 'TSI_100'],
    relatedRules: [
      'val_100% TSI VS BREAKDOWN OF SI',
      "val_100% TSI VS CEDANT'S SHARE",
      'val_100% CEDED PREMIUM',
      'val_INCURRED CLAIM VS TSI100%',
    ],
  },
  {
    key: 'BREAKDOWN OF SI MD BUILDING',
    label: 'Breakdown SI - MD/Building',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI MD BUILDING', 'BREAKDOWN OF SI MD/BUILDING', 'BREAKDOWN_OF_SI_MD_BUILDING'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: 'BREAKDOWN OF SI MACHINERY',
    label: 'Breakdown SI - Machinery',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI MACHINERY', 'BREAKDOWN_OF_SI_MACHINERY'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: 'BREAKDOWN OF SI STOCK',
    label: 'Breakdown SI - Stock',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI STOCK', 'BREAKDOWN_OF_SI_STOCK'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: 'BREAKDOWN OF SI TPL',
    label: 'Breakdown SI - TPL',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI TPL', 'BREAKDOWN_OF_SI_TPL'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: 'BREAKDOWN OF SI BI',
    label: 'Breakdown SI - BI',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI BI', 'BREAKDOWN_OF_SI_BI'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: 'BREAKDOWN OF SI OTHERS',
    label: 'Breakdown SI - Others',
    type: 'number',
    category: 'PREMI',
    aliases: ['BREAKDOWN OF SI OTHERS', 'BREAKDOWN OF SI OTHER', 'BREAKDOWN_OF_SI_OTHER'],
    relatedRules: ['val_100% TSI VS BREAKDOWN OF SI'],
  },
  {
    key: "CEDANT'S SHARE %",
    label: "Cedant's Share (%)",
    type: 'number',
    category: 'BOTH',
    aliases: ["CEDANT'S SHARE %", "CEDANT'S SHARE PERCENT", 'CEDANT_S_SHARE_PERCENT', 'CEDANT_S_SHARE_PCNT'],
    relatedRules: ["val_100% TSI VS CEDANT'S SHARE"],
  },
  {
    key: "CEDANT'S SHARE IN AMOUNT",
    label: "Cedant's Share In Amount",
    type: 'number',
    category: 'BOTH',
    aliases: ["CEDANT'S SHARE IN AMOUNT", 'CEDANT_S_SHARE_IN_AMOUNT'],
    relatedRules: [
      "val_100% TSI VS CEDANT'S SHARE",
      "val_CEDANT'S SHARE VS SPREADING",
      'val_CEDANT SHARE VS SPREADING',
      'val_PERSENTASE QS',
    ],
  },
  {
    key: 'SPREADING OF RISK OR',
    label: 'Spreading of Risk - OR',
    type: 'number',
    category: 'PREMI',
    aliases: ['SPREADING OF RISK OR', 'SPREADING_OF_RISK_OR'],
    relatedRules: ["val_CEDANT'S SHARE VS SPREADING", 'val_MAXIMUM SURPLUS'],
  },
  {
    key: 'SPREADING OF RISK QS',
    label: 'Spreading of Risk - QS',
    type: 'number',
    category: 'PREMI',
    aliases: ['SPREADING OF RISK QS', 'SPREADING_OF_RISK_QS'],
    relatedRules: [
      "val_CEDANT'S SHARE VS SPREADING",
      'val_100% CEDED PREMIUM',
      'val_SPREADING QS VS LIMIT',
      'val_PERSENTASE QS',
      'val_CEDED QS VS CEDED LIMIT',
    ],
  },
  {
    key: 'SPREADING OF RISK SURPLUS',
    label: 'Spreading of Risk - Surplus',
    type: 'number',
    category: 'PREMI',
    aliases: ['SPREADING OF RISK SURPLUS', 'SPREADING_OF_RISK_SURPLUS'],
    relatedRules: [
      "val_CEDANT'S SHARE VS SPREADING",
      'val_100% CEDED PREMIUM',
      'val_SPREADING SURPLUS VS LIMIT',
      'val_MAXIMUM SURPLUS',
      'val_CEDED SURPLUS LIMIT',
    ],
  },
  {
    key: 'SPREADING OF RISK OTHERS',
    label: 'Spreading of Risk - Others',
    type: 'number',
    category: 'PREMI',
    aliases: ['SPREADING OF RISK OTHERS', 'SPREADING_OF_RISK_OTHERS'],
    relatedRules: ["val_CEDANT'S SHARE VS SPREADING"],
  },
  {
    key: '100% PREMIUM',
    label: '100% Premium',
    type: 'number',
    category: 'PREMI',
    aliases: ['100% PREMIUM', '_100_PCNT_PREMIUM', '100%_PREMIUM'],
    relatedRules: ['val_100% CEDED PREMIUM'],
  },
  {
    key: 'PREMIUM 100% CEDED PREMIUM',
    label: '100% Ceded Premium (Bordero)',
    type: 'number',
    category: 'PREMI',
    aliases: ['PREMIUM 100% CEDED PREMIUM', '_100_CEDED_PREMIUM', '100% CEDED PREMIUM'],
    relatedRules: ['val_100% CEDED PREMIUM'],
  },
  {
    key: 'TOTAL INCURED CLAIM 100%',
    label: 'Total Incurred Claim 100%',
    type: 'number',
    category: 'KLAIM',
    aliases: ['TOTAL INCURRED CLAIM 100%', 'TOTAL INCURED CLAIM 100%', 'TOTAL_INCURRED_CLAIM_100'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%', 'val_INCURRED CLAIM VS TSI100%'],
  },
  {
    key: 'CLAIM 100% MD/BUILDING',
    label: 'Claim 100% - MD/Building',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% MD/BUILDING', 'CLAIM_100_MD_BUILDING'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% MACHINERY',
    label: 'Claim 100% - Machinery',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% MACHINERY', 'CLAIM_100_MACHINERY'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% STOCK',
    label: 'Claim 100% - Stock',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% STOCK', 'CLAIM_100_STOCK'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% TPL',
    label: 'Claim 100% - TPL',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% TPL', 'CLAIM_100_TPL'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% BI',
    label: 'Claim 100% - BI',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% BI', 'CLAIM_100_BI'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% OTHER',
    label: 'Claim 100% - Other',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% OTHER', 'CLAIM_100_OTHER'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'CLAIM 100% ADJUSTER FEE',
    label: 'Claim 100% - Adjuster Fee',
    type: 'number',
    category: 'KLAIM',
    aliases: ['CLAIM 100% ADJUSTER FEE', 'CLAIM_100_ADJUSTER_FEE'],
    relatedRules: ['val_TOTAL INCURED CLAIM 100%'],
  },
  {
    key: 'SPREADING OF CLAIM OR',
    label: 'Spreading of Claim - OR',
    type: 'number',
    category: 'KLAIM',
    aliases: ['SPREADING OF CLAIM OR', 'SPREADING_OF_CLAIM_OR'],
    relatedRules: ['val_CEDANT SHARE VS SPREADING', 'val_SPREADING VS LIMIT', 'val_MAXIMUM SURPLUS'],
  },
  {
    key: 'SPREADING OF CLAIM QS',
    label: 'Spreading of Claim - QS',
    type: 'number',
    category: 'KLAIM',
    aliases: ['SPREADING OF CLAIM QS', 'SPREADING_OF_CLAIM_QS'],
    relatedRules: [
      'val_CEDANT SHARE VS SPREADING',
      'val_SPREADING VS LIMIT',
      'val_CEDED VS CEDED LIMIT',
      'val_SPREADING QS VS LIMIT',
      'val_PERSENTASE QS',
      'val_CEDED QS VS CEDED LIMIT',
    ],
  },
  {
    key: 'SPREADING OF CLAIM SURPLUS',
    label: 'Spreading of Claim - Surplus',
    type: 'number',
    category: 'KLAIM',
    aliases: ['SPREADING OF CLAIM SURPLUS', 'SPREADING_OF_CLAIM_SURPLUS'],
    relatedRules: [
      'val_CEDANT SHARE VS SPREADING',
      'val_SPREADING VS LIMIT',
      'val_CEDED VS CEDED LIMIT',
      'val_SPREADING SURPLUS VS LIMIT',
      'val_MAXIMUM SURPLUS',
      'val_CEDED SURPLUS LIMIT',
    ],
  },
  {
    key: 'SPREADING OF CLAIM OTHERS',
    label: 'Spreading of Claim - Others',
    type: 'number',
    category: 'KLAIM',
    aliases: ['SPREADING OF CLAIM OTHERS', 'SPREADING_OF_CLAIM_OTHERS'],
    relatedRules: ['val_CEDANT SHARE VS SPREADING'],
  },
];

const FIELD_DEFS_BY_KEY = Object.fromEntries(EDITABLE_FIELD_DEFS.map((d) => [d.key, d]));

export function getEditableFieldsForCategory(category = 'PREMI') {
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  return EDITABLE_FIELD_DEFS.filter((d) => d.category === 'BOTH' || d.category === cat);
}

export function getRelatedEditableFieldsForRule(ruleKey, category = 'PREMI') {
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  return EDITABLE_FIELD_DEFS.filter(
    (d) => (d.category === 'BOTH' || d.category === cat) && d.relatedRules.includes(ruleKey)
  ).map((d) => d.key);
}

export function getFieldCorrectionMeta(row, fieldKey) {
  const corrs = row?.corrected_fields;
  if (!corrs || !fieldKey) return null;
  if (corrs[fieldKey]) return corrs[fieldKey];
  const def = FIELD_DEFS_BY_KEY[fieldKey];
  if (def) {
    for (const al of def.aliases) {
      if (corrs[al]) return corrs[al];
    }
  }
  const up = String(fieldKey).toUpperCase();
  for (const [k, meta] of Object.entries(corrs)) {
    if (k.toUpperCase() === up) return meta;
    const kDef = FIELD_DEFS_BY_KEY[k];
    if (kDef && kDef.aliases.some((a) => a.toUpperCase() === up)) return meta;
  }
  return null;
}

export function getFieldCorrectionTooltip(corrMeta) {
  if (!corrMeta) return '';
  return `Nilai Awal SAS: ${corrMeta.original_value || '(kosong)'} -> Koreksi: ${corrMeta.corrected_value} | Alasan: ${corrMeta.reason || '-'} | Oleh: ${corrMeta.updated_by || 'operator'}`;
}

export function getRowFieldValue(row, fieldKey) {
  if (!row || !fieldKey) return null;
  if (row[fieldKey] !== undefined && row[fieldKey] !== null && row[fieldKey] !== '') {
    return row[fieldKey];
  }
  const def = FIELD_DEFS_BY_KEY[fieldKey];
  if (def) {
    for (const al of def.aliases) {
      if (row[al] !== undefined && row[al] !== null && row[al] !== '') {
        return row[al];
      }
    }
  }
  return null;
}

export function toIsoDateInput(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (!s || s === '-' || s.toUpperCase() === 'NULL' || s.toUpperCase() === 'NONE') return '';
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function parseDateSafe(val) {
  const iso = toIsoDateInput(val);
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return isNaN(dt.getTime()) ? null : dt;
}

function parseNum(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  const cleaned = String(val).replace(/,/g, '').replace(/%/g, '').trim();
  if (!cleaned) return fallback;
  const n = Number(cleaned);
  return isNaN(n) ? fallback : n;
}

function fmtNum(val, dec = 2) {
  const n = parseNum(val);
  if (n === null) return '-';
  return n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtDateDisplay(val) {
  const iso = toIsoDateInput(val);
  if (!iso) return 'Kosong (NULL)';
  return iso;
}

function normValStatus(raw) {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === 'VALID' || s === '1' || s === 'TRUE' || s === 'PASSED') return 'VALID';
  if (s === 'INVALID' || s === 'ERROR' || s === '0' || s === 'FALSE' || s === 'FAILED') return 'INVALID';
  return '-';
}

function findRuleMeta(ruleKey, category) {
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  const list = cat === 'KLAIM' ? CLAIM_VAL_COLUMNS : VAL_COLUMNS;
  return (
    list.find((c) => c.dbKey === ruleKey || c.key === ruleKey) || {
      key: ruleKey,
      dbKey: ruleKey,
      label: ruleKey.replace(/^val_/, ''),
      title: ruleKey,
    }
  );
}

/**
 * Pure-JS Auto-Diagnostic Engine (0 DB queries):
 * Membangun alasan terstruktur dan tabel perbandingan nilai aktual vs referensi untuk 13 aturan PREMI dan 12 aturan KLAIM.
 */
export function buildRuleDiagnostic(row, ruleKey, category = 'PREMI') {
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  const meta = findRuleMeta(ruleKey, cat);
  const resolvedRuleKey = meta.dbKey || ruleKey;

  const rawStatus = row?.[meta.key] ?? row?.[resolvedRuleKey] ?? row?.[ruleKey];
  const effectiveStatus = normValStatus(rawStatus);

  const reEvalAudit = row?.re_evaluated_rules?.[resolvedRuleKey] || null;
  const overrideAudit = row?.overridden_rules?.[resolvedRuleKey] || null;
  const statusSource = overrideAudit
    ? 'MANUAL_OVERRIDE'
    : reEvalAudit
    ? 'USER_CORRECTED'
    : 'SAS_DEFAULT';

  const relatedEditableFields = getRelatedEditableFieldsForRule(resolvedRuleKey, cat);
  const correctionAudit = relatedEditableFields
    .map((fk) => {
      const m = getFieldCorrectionMeta(row, fk);
      return m ? { fieldKey: fk, ...m } : null;
    })
    .filter(Boolean);

  const poiStartRaw = getRowFieldValue(row, 'PERIOD OF INSURANCE START');
  const poiEndRaw = getRowFieldValue(row, 'PERIOD OF INSURANCE END');
  const poiStart = parseDateSafe(poiStartRaw);
  const poiEnd = parseDateSafe(poiEndRaw);
  const uwRaw = getRowFieldValue(row, 'UW YEAR');
  const uwYear = parseNum(uwRaw);
  const commRaw = row?.COMM_DATE ?? row?.['COMM DATE'];
  const expRaw = row?.EXP_DATE ?? row?.['EXP DATE'];
  const commDt = parseDateSafe(commRaw);
  const expDt = parseDateSafe(expRaw);
  const treatyCode =
    row?.TREATY_CODE ||
    [row?.TREATY_CODE_QS, row?.TREATY_CODE_SURPLUS].filter(Boolean).join(' / ') ||
    '-';

  let summaryText;
  const comparisons = [];

  if (resolvedRuleKey === 'val_UW YEAR') {
    const startYear = poiStart ? poiStart.getUTCFullYear() : null;
    comparisons.push(
      { label: 'UW YEAR', actual: uwYear != null ? String(Math.round(uwYear)) : 'Kosong', reference: 'Tahun Kontrak Treaty', diff: '-', status: uwYear != null ? 'OK' : 'ISSUE' },
      { label: 'Period of Insurance Start', actual: fmtDateDisplay(poiStartRaw), reference: startYear ? `Tahun ${startYear}` : 'Wajib terisi', diff: startYear && uwYear ? `${startYear - Math.round(uwYear)} thn` : '-', status: poiStart ? (startYear === Math.round(uwYear || 0) ? 'OK' : 'INFO') : 'ISSUE' },
      { label: 'Periode Kontrak Treaty (COMM - EXP)', actual: `${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}`, reference: `Treaty: ${treatyCode}`, diff: '-', status: commDt && expDt && poiStart ? (poiStart >= commDt && poiStart <= expDt ? 'OK' : 'ISSUE') : 'INFO' }
    );
    if (!uwYear || !poiStart) {
      summaryText = `Data tidak lengkap: ${!uwYear ? 'UW YEAR kosong' : ''}${!uwYear && !poiStart ? ' dan ' : ''}${!poiStart ? 'PERIOD OF INSURANCE START kosong' : ''} (PERIOD OF INSURANCE START: ${fmtDateDisplay(poiStartRaw)}, rentang kontrak treaty ${treatyCode}: ${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}).`;
    } else if (commDt && expDt && (poiStart < commDt || poiStart > expDt)) {
      summaryText = `Tanggal PERIOD OF INSURANCE START (${fmtDateDisplay(poiStartRaw)}) berada di luar rentang kontrak treaty ${treatyCode} (${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}) untuk UW YEAR ${Math.round(uwYear)}.`;
    } else if (startYear !== Math.round(uwYear)) {
      summaryText = `Tanggal PERIOD OF INSURANCE START (${fmtDateDisplay(poiStartRaw)}, tahun ${startYear}) tidak sama dengan UW YEAR (${Math.round(uwYear)}) terhadap rentang kontrak treaty ${treatyCode} (${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}).`;
    } else {
      summaryText = effectiveStatus === 'VALID'
        ? `Tanggal PERIOD OF INSURANCE START (${fmtDateDisplay(poiStartRaw)}) dan UW YEAR (${Math.round(uwYear)}) konsisten dengan rentang kontrak treaty ${treatyCode} (${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}).`
        : `Aturan UW YEAR ditandai INVALID untuk PERIOD OF INSURANCE START (${fmtDateDisplay(poiStartRaw)}) terhadap rentang kontrak treaty ${treatyCode} (${fmtDateDisplay(commRaw)} s/d ${fmtDateDisplay(expRaw)}).`;
    }
  } else if (resolvedRuleKey === 'val_PERIOD OF INSURANCE') {
    const startMissing = !poiStart;
    const endMissing = !poiEnd;
    const inverted = Boolean(poiStart && poiEnd && poiStart > poiEnd);
    comparisons.push(
      { label: 'PERIOD OF INSURANCE START', actual: fmtDateDisplay(poiStartRaw), reference: '<= END', diff: '-', status: startMissing ? 'ISSUE' : inverted ? 'ISSUE' : 'OK' },
      { label: 'PERIOD OF INSURANCE END', actual: fmtDateDisplay(poiEndRaw), reference: '>= START', diff: '-', status: endMissing ? 'ISSUE' : inverted ? 'ISSUE' : 'OK' }
    );
    if (startMissing || endMissing) {
      summaryText = `Tanggal pertanggungan tidak lengkap: ${startMissing ? 'START kosong (NULL)' : ''}${startMissing && endMissing ? ' & ' : ''}${endMissing ? 'END kosong (NULL)' : ''} — penyebab aktual kegagalan validasi POI.`;
    } else if (inverted) {
      summaryText = `PERIOD END (${fmtDateDisplay(poiEndRaw)}) mendahului PERIOD START (${fmtDateDisplay(poiStartRaw)}).`;
    } else {
      summaryText = `Periode pertanggungan valid: ${fmtDateDisplay(poiStartRaw)} s/d ${fmtDateDisplay(poiEndRaw)}.`;
    }
  } else if (resolvedRuleKey === 'val_100% TSI VS BREAKDOWN OF SI') {
    const tsi = parseNum(getRowFieldValue(row, '100% TSI'), 0);
    const md = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI MD BUILDING'), 0);
    const mach = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI MACHINERY'), 0);
    const stk = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI STOCK'), 0);
    const tpl = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI TPL'), 0);
    const bi = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI BI'), 0);
    const oth = parseNum(getRowFieldValue(row, 'BREAKDOWN OF SI OTHERS'), 0);
    const sumSi = md + mach + stk + tpl + bi + oth;
    const diff = row?.dif_TSI_BREAKDOWN_SI ?? row?.['dif_100% TSI VS BREAKDOWN OF SI'] ?? (tsi - sumSi);
    comparisons.push(
      { label: '100% TSI', actual: fmtNum(tsi), reference: 'Target Total SI', diff: '-', status: 'INFO' },
      { label: 'Total 6 Komponen Breakdown SI', actual: fmtNum(sumSi), reference: `MD ${fmtNum(md, 0)} + Mach ${fmtNum(mach, 0)} + Stock ${fmtNum(stk, 0)} + TPL ${fmtNum(tpl, 0)} + BI ${fmtNum(bi, 0)} + Oth ${fmtNum(oth, 0)}`, diff: fmtNum(diff), status: Math.abs(Number(diff || 0)) <= 1 ? 'OK' : 'ISSUE' }
    );
    summaryText = Math.abs(Number(diff || 0)) <= 1
      ? `100% TSI (${fmtNum(tsi)}) sesuai dengan total 6 komponen Breakdown of SI (${fmtNum(sumSi)}).`
      : `100% TSI (${fmtNum(tsi)}) tidak sama dengan total Breakdown of SI (${fmtNum(sumSi)}). Selisih: ${fmtNum(diff)}.`;
  } else if (resolvedRuleKey === 'val_OCCUPATION CODE') {
    const occCode = getRowFieldValue(row, 'OCCUPATION CODE') || '-';
    const occDesc = getRowFieldValue(row, 'OCCUPATION') || '-';
    comparisons.push(
      { label: 'OCCUPATION CODE', actual: String(occCode), reference: 'Kode Referensi OJK/DAI', diff: '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' },
      { label: 'OCCUPATION (Deskripsi)', actual: String(occDesc), reference: 'Deskripsi Okupasi', diff: '-', status: 'INFO' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Kode okupasi "${occCode}" kosong atau tidak ditemukan di tabel referensi okupasi.`
      : `Kode okupasi "${occCode}" (${occDesc}) valid.`;
  } else if (resolvedRuleKey === "val_100% TSI VS CEDANT'S SHARE") {
    const tsi = parseNum(getRowFieldValue(row, '100% TSI'), 0);
    const pctRaw = parseNum(getRowFieldValue(row, "CEDANT'S SHARE %"), 0);
    const pctFactor = Math.abs(pctRaw) <= 1 ? pctRaw : pctRaw / 100;
    const expectedAmt = tsi * pctFactor;
    const actualAmt = parseNum(getRowFieldValue(row, "CEDANT'S SHARE IN AMOUNT"), 0);
    const diff = row?.dif_TSI_CEDANT_SHARE ?? row?.["dif_100% TSI VS CEDANT'S SHARE"] ?? (expectedAmt - actualAmt);
    comparisons.push(
      { label: "100% TSI x CEDANT'S SHARE %", actual: fmtNum(expectedAmt), reference: `${fmtNum(tsi)} x ${(pctFactor * 100).toFixed(2)}%`, diff: '-', status: 'INFO' },
      { label: "CEDANT'S SHARE IN AMOUNT", actual: fmtNum(actualAmt), reference: fmtNum(expectedAmt), diff: fmtNum(diff), status: Math.abs(Number(diff || 0)) <= 1 ? 'OK' : 'ISSUE' }
    );
    summaryText = Math.abs(Number(diff || 0)) <= 1
      ? `Cedant's Share In Amount (${fmtNum(actualAmt)}) sesuai dengan 100% TSI x Share %.`
      : `Cedant's Share In Amount (${fmtNum(actualAmt)}) berbeda dengan estimasi 100% TSI x Share % (${fmtNum(expectedAmt)}). Selisih: ${fmtNum(diff)}.`;
  } else if (resolvedRuleKey === "val_CEDANT'S SHARE VS SPREADING" || resolvedRuleKey === 'val_CEDANT SHARE VS SPREADING') {
    const cedAmt = parseNum(getRowFieldValue(row, "CEDANT'S SHARE IN AMOUNT"), 0);
    const isC = cat === 'KLAIM';
    const vOr = parseNum(getRowFieldValue(row, isC ? 'SPREADING OF CLAIM OR' : 'SPREADING OF RISK OR'), 0);
    const vQs = parseNum(getRowFieldValue(row, isC ? 'SPREADING OF CLAIM QS' : 'SPREADING OF RISK QS'), 0);
    const vSpl = parseNum(getRowFieldValue(row, isC ? 'SPREADING OF CLAIM SURPLUS' : 'SPREADING OF RISK SURPLUS'), 0);
    const vOth = parseNum(getRowFieldValue(row, isC ? 'SPREADING OF CLAIM OTHERS' : 'SPREADING OF RISK OTHERS'), 0);
    const totalSp = vOr + vQs + vSpl + vOth;
    const diff = row?.dif_CEDANT_SHARE_SPREADING ?? row?.["dif_CEDANT'S SHARE VS SPREADING"] ?? row?.["dif CEDANT'S SHARE VS SPREADING"] ?? (cedAmt - totalSp);
    comparisons.push(
      { label: "CEDANT'S SHARE IN AMOUNT", actual: fmtNum(cedAmt), reference: 'Target Spreading', diff: '-', status: 'INFO' },
      { label: isC ? 'Total Spreading of Claim (OR+QS+SPL+Oth)' : 'Total Spreading of Risk (OR+QS+SPL+Oth)', actual: fmtNum(totalSp), reference: `OR ${fmtNum(vOr, 0)} + QS ${fmtNum(vQs, 0)} + SPL ${fmtNum(vSpl, 0)} + Oth ${fmtNum(vOth, 0)}`, diff: fmtNum(diff), status: Math.abs(Number(diff || 0)) <= 1 ? 'OK' : 'ISSUE' }
    );
    summaryText = Math.abs(Number(diff || 0)) <= 1
      ? `Total Spreading (${fmtNum(totalSp)}) cocok dengan Cedant's Share In Amount (${fmtNum(cedAmt)}).`
      : `Cedant's Share (${fmtNum(cedAmt)}) tidak sama dengan Total Spreading (${fmtNum(totalSp)}). Selisih: ${fmtNum(diff)}.`;
  } else if (resolvedRuleKey === 'val_100% CEDED PREMIUM') {
    const rep = parseNum(getRowFieldValue(row, 'PREMIUM 100% CEDED PREMIUM'), 0);
    const calc = parseNum(row?.PREMI_100_CEDED_PREMIUM_CALC ?? row?.['PREMI 100% CEDED PREMIUM CALC'], 0);
    const diff = rep - calc;
    comparisons.push(
      { label: 'PREMIUM 100% CEDED PREMIUM (Bordero)', actual: fmtNum(rep), reference: 'PREMI 100% CEDED PREMIUM CALC', diff: '-', status: 'INFO' },
      { label: 'PREMI 100% CEDED PREMIUM CALC (Formula)', actual: fmtNum(calc), reference: 'Toleransi selisih <= 1.00', diff: fmtNum(diff), status: Math.abs(diff) <= 1 ? 'OK' : 'ISSUE' }
    );
    summaryText = Math.abs(diff) <= 1
      ? `Nilai 100% Ceded Premium (${fmtNum(rep)}) cocok dengan hasil kalkulasi sistem (${fmtNum(calc)}) dalam toleransi <= 1.`
      : `100% Ceded Premium Bordero (${fmtNum(rep)}) tidak sesuai dengan hasil kalkulasi (${fmtNum(calc)}). Selisih Δ = ${fmtNum(diff)} (di luar toleransi <= 1).`;
  } else if (resolvedRuleKey === 'val_SPREADING QS VS LIMIT') {
    const spOr = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM OR' : 'SPREADING OF RISK OR'), 0);
    const spQs = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM QS' : 'SPREADING OF RISK QS'), 0);
    const lim = parseNum(cat === 'KLAIM' ? row?.['TREATY LIMIT QS'] : (row?.TREATY_LIMIT ?? row?.['TREATY LIMIT']));
    const used = spOr + spQs;
    const diff = lim != null ? used - lim : null;
    comparisons.push(
      { label: 'Spreading OR + QS', actual: fmtNum(used), reference: `OR ${fmtNum(spOr, 0)} + QS ${fmtNum(spQs, 0)}`, diff: '-', status: 'INFO' },
      { label: 'Treaty Limit (QS)', actual: fmtNum(lim), reference: 'Batas Maksimum Treaty QS', diff: diff != null ? fmtNum(diff) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Akumulasi Spreading OR + QS (${fmtNum(used)}) melebihi Treaty Limit (${fmtNum(lim)}).`
      : `Spreading QS berada dalam batas Treaty Limit (${fmtNum(lim)}).`;
  } else if (resolvedRuleKey === 'val_PERSENTASE QS') {
    const cedAmt = parseNum(getRowFieldValue(row, "CEDANT'S SHARE IN AMOUNT"), 0);
    const spQs = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM QS' : 'SPREADING OF RISK QS'), 0);
    const actualPct = cedAmt ? (spQs / cedAmt) * 100 : null;
    const tShareRaw = parseNum(cat === 'KLAIM' ? row?.['TREATY SHARE QS'] : (row?.TREATY_SHARE ?? row?.['TREATY SHARE']));
    const refPct = tShareRaw != null ? (Math.abs(tShareRaw) <= 1 ? tShareRaw * 100 : tShareRaw) : null;
    comparisons.push(
      { label: 'Rasio QS Aktual (QS / Cedant Share)', actual: actualPct != null ? `${actualPct.toFixed(2)}%` : '-', reference: `QS ${fmtNum(spQs, 0)} / Cedant ${fmtNum(cedAmt, 0)}`, diff: '-', status: 'INFO' },
      { label: 'Treaty Share Kontrak (QS)', actual: refPct != null ? `${refPct.toFixed(2)}%` : '-', reference: 'Persentase sesuai kontrak treaty', diff: actualPct != null && refPct != null ? `${(actualPct - refPct).toFixed(2)}%` : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Persentase QS aktual (${actualPct != null ? `${actualPct.toFixed(2)}%` : '-'}) tidak sesuai dengan Treaty Share kontrak (${refPct != null ? `${refPct.toFixed(2)}%` : '-'}).`
      : `Persentase QS sesuai dengan kontrak Treaty Share.`;
  } else if (resolvedRuleKey === 'val_CEDED QS VS CEDED LIMIT') {
    const spQs = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM QS' : 'SPREADING OF RISK QS'), 0);
    const cedLim = parseNum(cat === 'KLAIM' ? row?.['TREATY CEDED LIMIT QS'] : (row?.TREATY_CEDED_LIMIT ?? row?.['TREATY CEDED LIMIT']));
    comparisons.push(
      { label: 'Spreading QS (Ceded)', actual: fmtNum(spQs), reference: 'Nilai Ceded ke QS', diff: '-', status: 'INFO' },
      { label: 'Treaty Ceded Limit (QS)', actual: fmtNum(cedLim), reference: 'Batas Ceded Limit QS', diff: cedLim != null ? fmtNum(spQs - cedLim) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Ceded QS (${fmtNum(spQs)}) melebihi Treaty Ceded Limit QS (${fmtNum(cedLim)}).`
      : `Ceded QS (${fmtNum(spQs)}) tidak melebihi Ceded Limit (${fmtNum(cedLim)}).`;
  } else if (resolvedRuleKey === 'val_SPREADING SURPLUS VS LIMIT') {
    const spOr = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM OR' : 'SPREADING OF RISK OR'), 0);
    const spSpl = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM SURPLUS' : 'SPREADING OF RISK SURPLUS'), 0);
    const lim = parseNum(cat === 'KLAIM' ? row?.['TREATY LIMIT SURPLUS'] : (row?.TREATY_LIMIT ?? row?.['TREATY LIMIT']));
    const used = spOr + spSpl;
    comparisons.push(
      { label: 'Spreading OR + Surplus', actual: fmtNum(used), reference: `OR ${fmtNum(spOr, 0)} + SPL ${fmtNum(spSpl, 0)}`, diff: '-', status: 'INFO' },
      { label: 'Treaty Limit (Surplus)', actual: fmtNum(lim), reference: 'Batas Maksimum Treaty Surplus', diff: lim != null ? fmtNum(used - lim) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Akumulasi Spreading OR + Surplus (${fmtNum(used)}) melebihi Treaty Limit (${fmtNum(lim)}).`
      : `Spreading Surplus berada dalam batas Treaty Limit (${fmtNum(lim)}).`;
  } else if (resolvedRuleKey === 'val_MAXIMUM SURPLUS') {
    const spOr = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM OR' : 'SPREADING OF RISK OR'), 0);
    const spSpl = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM SURPLUS' : 'SPREADING OF RISK SURPLUS'), 0);
    const orLim = parseNum(
      cat === 'KLAIM'
        ? (row?.TREATY_OR_LIMIT ?? row?.['TREATY OR LIMIT'] ?? row?.['TREATY OR LIMIT SURPLUS'])
        : (row?.TREATY_OR_LIMIT ?? row?.['TREATY OR LIMIT'])
    );
    const maxLines = parseNum(row?.['MAXIMUM SURPLUS']);
    const multLines = parseNum(row?.['MULTIPLY SURPLUS LIMIT']);
    comparisons.push(
      { label: 'Spreading OR / Surplus', actual: `${fmtNum(spOr)} / ${fmtNum(spSpl)}`, reference: maxLines != null ? `Max ${maxLines} lines` : 'Rasio Lines Surplus vs OR', diff: multLines != null ? `Used: ${fmtNum(multLines, 2)}x` : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' },
      { label: 'Treaty OR Limit / Max Surplus', actual: `${fmtNum(orLim)} / ${fmtNum(maxLines)}`, reference: 'Kontrak Surplus Lines', diff: '-', status: 'INFO' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Spreading Surplus (${fmtNum(spSpl)}) melebihi batas Maximum Surplus Lines terhadap Retensi Sendiri / OR (${fmtNum(spOr)}).`
      : `Penempatan Surplus sesuai dengan batas Maximum Surplus Lines.`;
  } else if (resolvedRuleKey === 'val_SPREADING VS LIMIT') {
    const spOr = parseNum(getRowFieldValue(row, 'SPREADING OF CLAIM OR'), 0);
    const spQs = parseNum(getRowFieldValue(row, 'SPREADING OF CLAIM QS'), 0);
    const spSpl = parseNum(getRowFieldValue(row, 'SPREADING OF CLAIM SURPLUS'), 0);
    const tType = String(row?.TREATY_TYPE ?? row?.['TREATY TYPE'] ?? row?.['Kategori (QS/Surplus)'] ?? '').trim().toUpperCase();
    const isSpl = tType.includes('SURPLUS') && !tType.includes('QS');
    const usedFallback = spOr + (isSpl ? spSpl : spQs);
    const used = parseNum(row?.SPREADING_RISK_COMBINED ?? row?.['SPREADING RISK (OR + QS/SURPLUS)'], usedFallback);
    const lim = parseNum(row?.TREATY_LIMIT ?? row?.['TREATY LIMIT']);
    const diff = lim != null ? used - lim : null;
    comparisons.push(
      { label: `Kategori Treaty (${tType || 'Stacked'})`, actual: tType || '-', reference: `Spreading OR + ${isSpl ? 'Surplus' : 'QS'}`, diff: '-', status: 'INFO' },
      { label: 'Spreading Risk (OR + QS/Surplus)', actual: fmtNum(used), reference: `OR ${fmtNum(spOr, 0)} + ${isSpl ? `SPL ${fmtNum(spSpl, 0)}` : `QS ${fmtNum(spQs, 0)}`}`, diff: '-', status: 'INFO' },
      { label: 'Treaty Limit', actual: fmtNum(lim), reference: 'Maximum Treaty Limit', diff: diff != null ? fmtNum(diff) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Akumulasi Spreading Risk (${fmtNum(used)}) melebihi Treaty Limit (${fmtNum(lim)}).`
      : `Spreading Risk (${fmtNum(used)}) berada dalam batas Treaty Limit (${fmtNum(lim)}).`;
  } else if (resolvedRuleKey === 'val_CEDED VS CEDED LIMIT') {
    const spQs = parseNum(getRowFieldValue(row, 'SPREADING OF CLAIM QS'), 0);
    const spSpl = parseNum(getRowFieldValue(row, 'SPREADING OF CLAIM SURPLUS'), 0);
    const tType = String(row?.TREATY_TYPE ?? row?.['TREATY TYPE'] ?? row?.['Kategori (QS/Surplus)'] ?? '').trim().toUpperCase();
    const isSpl = tType.includes('SURPLUS') && !tType.includes('QS');
    const cededAmt = isSpl ? spSpl : spQs;
    const cedLim = parseNum(row?.TREATY_CEDED_LIMIT ?? row?.['TREATY CEDED LIMIT']);
    const diff = cedLim != null ? cededAmt - cedLim : null;
    comparisons.push(
      { label: `Ceded Claim (${isSpl ? 'Surplus' : 'QS'})`, actual: fmtNum(cededAmt), reference: `Kategori: ${tType || '-'}`, diff: '-', status: 'INFO' },
      { label: 'Treaty Ceded Limit', actual: fmtNum(cedLim), reference: 'Maximum Ceded Limit', diff: diff != null ? fmtNum(diff) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Nilai Ceded Claim (${fmtNum(cededAmt)}) melebihi Treaty Ceded Limit (${fmtNum(cedLim)}).`
      : `Nilai Ceded Claim (${fmtNum(cededAmt)}) berada dalam batas Treaty Ceded Limit (${fmtNum(cedLim)}).`;
  } else if (resolvedRuleKey === 'val_CEDED SURPLUS LIMIT') {
    const spSpl = parseNum(getRowFieldValue(row, cat === 'KLAIM' ? 'SPREADING OF CLAIM SURPLUS' : 'SPREADING OF RISK SURPLUS'), 0);
    const cedLim = parseNum(cat === 'KLAIM' ? row?.['TREATY CEDED LIMIT SURPLUS'] : (row?.TREATY_CEDED_LIMIT ?? row?.['TREATY CEDED LIMIT']));
    comparisons.push(
      { label: 'Spreading Surplus (Ceded)', actual: fmtNum(spSpl), reference: 'Nilai Ceded ke Surplus', diff: '-', status: 'INFO' },
      { label: 'Treaty Ceded Limit (Surplus)', actual: fmtNum(cedLim), reference: 'Batas Ceded Limit Surplus', diff: cedLim != null ? fmtNum(spSpl - cedLim) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Ceded Surplus (${fmtNum(spSpl)}) melebihi Treaty Ceded Limit Surplus (${fmtNum(cedLim)}).`
      : `Ceded Surplus (${fmtNum(spSpl)}) berada dalam batas Ceded Limit.`;
  } else if (resolvedRuleKey === 'val_DATE OF LOSS BETWEEN POI') {
    const dolRaw = getRowFieldValue(row, 'DATE OF LOSS');
    const dol = parseDateSafe(dolRaw);
    const dolOk = Boolean(dol && poiStart && poiEnd && dol >= poiStart && dol <= poiEnd);
    comparisons.push(
      { label: 'DATE OF LOSS', actual: fmtDateDisplay(dolRaw), reference: `${fmtDateDisplay(poiStartRaw)} s/d ${fmtDateDisplay(poiEndRaw)}`, diff: '-', status: dolOk ? 'OK' : 'ISSUE' },
      { label: 'PERIOD OF INSURANCE', actual: `${fmtDateDisplay(poiStartRaw)} - ${fmtDateDisplay(poiEndRaw)}`, reference: 'Rentang polis aktif', diff: '-', status: poiStart && poiEnd ? 'INFO' : 'ISSUE' }
    );
    summaryText = !dol || !poiStart || !poiEnd
      ? `Data tanggal tidak lengkap (Date of Loss: ${fmtDateDisplay(dolRaw)}, POI: ${fmtDateDisplay(poiStartRaw)} s/d ${fmtDateDisplay(poiEndRaw)}).`
      : dolOk
      ? `Date of Loss (${fmtDateDisplay(dolRaw)}) berada dalam periode polis (${fmtDateDisplay(poiStartRaw)} s/d ${fmtDateDisplay(poiEndRaw)}).`
      : `Date of Loss (${fmtDateDisplay(dolRaw)}) berada DI LUAR Period of Insurance (${fmtDateDisplay(poiStartRaw)} s/d ${fmtDateDisplay(poiEndRaw)}).`;
  } else if (resolvedRuleKey === 'val_TOTAL INCURED CLAIM 100%') {
    const totInc = parseNum(getRowFieldValue(row, 'TOTAL INCURED CLAIM 100%'), 0);
    const cSum =
      parseNum(getRowFieldValue(row, 'CLAIM 100% MD/BUILDING'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% MACHINERY'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% STOCK'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% TPL'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% BI'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% OTHER'), 0) +
      parseNum(getRowFieldValue(row, 'CLAIM 100% ADJUSTER FEE'), 0);
    const diff = row?.dif_TOTAL_INCURRED_CLAIM ?? row?.['dif_TOTAL INCURED CLAIM 100%'] ?? (totInc - cSum);
    comparisons.push(
      { label: 'TOTAL INCURRED CLAIM 100%', actual: fmtNum(totInc), reference: 'Target Total Klaim 100%', diff: '-', status: 'INFO' },
      { label: 'Total 7 Komponen Claim 100%', actual: fmtNum(cSum), reference: 'MD + Mach + Stock + TPL + BI + Other + Adj Fee', diff: fmtNum(diff), status: Math.abs(Number(diff || 0)) <= 1 ? 'OK' : 'ISSUE' }
    );
    summaryText = Math.abs(Number(diff || 0)) <= 1
      ? `Total Incurred Claim 100% (${fmtNum(totInc)}) sesuai dengan rincian 7 komponen klaim (${fmtNum(cSum)}).`
      : `Total Incurred Claim 100% (${fmtNum(totInc)}) tidak sama dengan rincian komponen klaim (${fmtNum(cSum)}). Selisih: ${fmtNum(diff)}.`;
  } else if (resolvedRuleKey === 'val_INCURRED CLAIM VS TSI100%') {
    const totInc = parseNum(getRowFieldValue(row, 'TOTAL INCURED CLAIM 100%'), 0);
    const tsi = parseNum(getRowFieldValue(row, '100% TSI'));
    comparisons.push(
      { label: 'TOTAL INCURRED CLAIM 100%', actual: fmtNum(totInc), reference: tsi != null ? `<= ${fmtNum(tsi)}` : 'Referensi 100% TSI', diff: tsi != null ? fmtNum(totInc - tsi) : '-', status: effectiveStatus === 'INVALID' ? 'ISSUE' : 'OK' }
    );
    summaryText = effectiveStatus === 'INVALID'
      ? `Total Incurred Claim 100% (${fmtNum(totInc)}) melebihi nilai pertanggungan 100% TSI.`
      : `Nilai Total Incurred Claim 100% (${fmtNum(totInc)}) wajar terhadap 100% TSI.`;
  } else {
    summaryText = `Status aturan ${meta.label}: ${effectiveStatus}.`;
  }

  return {
    ruleKey: resolvedRuleKey,
    ruleLabel: meta.label,
    ruleTitle: meta.title || meta.label,
    effectiveStatus,
    statusSource,
    summaryText,
    comparisons,
    sasErrorSnippet: String(row?.VALIDATION_ERROR || row?.['VALIDATION ERROR'] || row?.VALIDATION_NOTE || '').trim(),
    cedantNote: String(row?.NOTE || '').trim(),
    relatedEditableFields,
    correctionAudit,
    overrideAudit,
    reEvalAudit,
  };
}

/**
 * Live Preview client-side ketika user mengetik nilai koreksi di ValidationRowCorrectionModal.
 * Mensimulasikan hasil re-evaluasi deterministik sebelum menekan Simpan Koreksi.
 */
export function previewRowCorrectionEvaluation(row, draftFieldValues = {}, category = 'PREMI') {
  if (!row) return { changedRules: [], simulatedRow: row };
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  const sim = { ...row };
  const changedFields = [];

  for (const [fKey, val] of Object.entries(draftFieldValues)) {
    const def = FIELD_DEFS_BY_KEY[fKey];
    if (!def) continue;
    const rawStr = val === null || val === undefined ? '' : String(val).trim();
    if (!rawStr) continue;
    const origRaw = getRowFieldValue(row, fKey);
    const origStr = def.type === 'date' ? toIsoDateInput(origRaw) : String(origRaw ?? '');
    if (rawStr !== origStr) {
      changedFields.push(fKey);
    }
    const parsedVal = def.type === 'number' || def.type === 'integer' ? parseNum(rawStr, rawStr) : rawStr;
    sim[fKey] = parsedVal;
    for (const al of def.aliases) {
      sim[al] = parsedVal;
    }
  }

  if (changedFields.length === 0) {
    return { changedRules: [], simulatedRow: sim };
  }

  const affectedRuleKeys = new Set();
  changedFields.forEach((fk) => {
    FIELD_DEFS_BY_KEY[fk]?.relatedRules?.forEach((rk) => affectedRuleKeys.add(rk));
  });

  const changedRules = [];
  const evalRule = (rk, newStatus, detailText) => {
    if (!affectedRuleKeys.has(rk)) return;
    const prevStatus = normValStatus(row?.[rk]);
    changedRules.push({
      ruleKey: rk,
      ruleLabel: findRuleMeta(rk, cat).label,
      prevStatus,
      newStatus,
      changed: prevStatus !== newStatus,
      detailText,
    });
  };

  const poiStart = parseDateSafe(getRowFieldValue(sim, 'PERIOD OF INSURANCE START'));
  const poiEnd = parseDateSafe(getRowFieldValue(sim, 'PERIOD OF INSURANCE END'));
  evalRule(
    'val_PERIOD OF INSURANCE',
    poiStart && poiEnd && poiStart <= poiEnd ? 'VALID' : 'INVALID',
    `${fmtDateDisplay(getRowFieldValue(sim, 'PERIOD OF INSURANCE START'))} s/d ${fmtDateDisplay(getRowFieldValue(sim, 'PERIOD OF INSURANCE END'))}`
  );

  if (cat === 'PREMI') {
    const uw = parseNum(getRowFieldValue(sim, 'UW YEAR'));
    const commDt = parseDateSafe(sim?.COMM_DATE ?? sim?.['COMM DATE']);
    const expDt = parseDateSafe(sim?.EXP_DATE ?? sim?.['EXP DATE']);
    let uwValid = false;
    if (uw != null && poiStart) {
      const uwInt = Math.round(uw);
      uwValid = commDt && expDt
        ? (poiStart >= commDt && poiStart <= expDt && (uwInt === commDt.getUTCFullYear() || uwInt === poiStart.getUTCFullYear()))
        : poiStart.getUTCFullYear() === uwInt;
    }
    evalRule('val_UW YEAR', uwValid ? 'VALID' : 'INVALID', `UW Year ${uw ?? '-'} vs Start ${fmtDateDisplay(getRowFieldValue(sim, 'PERIOD OF INSURANCE START'))}`);

    const tsi = parseNum(getRowFieldValue(sim, '100% TSI'), 0);
    const siSum =
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI MD BUILDING'), 0) +
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI MACHINERY'), 0) +
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI STOCK'), 0) +
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI TPL'), 0) +
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI BI'), 0) +
      parseNum(getRowFieldValue(sim, 'BREAKDOWN OF SI OTHERS'), 0);
    const diffSi = tsi - siSum;
    evalRule('val_100% TSI VS BREAKDOWN OF SI', Math.abs(diffSi) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffSi)}`);

    const pctRaw = parseNum(getRowFieldValue(sim, "CEDANT'S SHARE %"), 0);
    const pctF = Math.abs(pctRaw) <= 1 ? pctRaw : pctRaw / 100;
    const cedAmt = parseNum(getRowFieldValue(sim, "CEDANT'S SHARE IN AMOUNT"), 0);
    const diffCs = tsi * pctF - cedAmt;
    evalRule("val_100% TSI VS CEDANT'S SHARE", Math.abs(diffCs) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffCs)}`);

    const spSum =
      parseNum(getRowFieldValue(sim, 'SPREADING OF RISK OR'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF RISK QS'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF RISK SURPLUS'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF RISK OTHERS'), 0);
    const diffSp = cedAmt - spSum;
    evalRule("val_CEDANT'S SHARE VS SPREADING", Math.abs(diffSp) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffSp)}`);

    const repCed = parseNum(getRowFieldValue(sim, 'PREMIUM 100% CEDED PREMIUM'), 0);
    const calcCed = parseNum(sim?.PREMI_100_CEDED_PREMIUM_CALC ?? sim?.['PREMI 100% CEDED PREMIUM CALC']);
    if (calcCed != null) {
      const diffCed = repCed - calcCed;
      evalRule('val_100% CEDED PREMIUM', Math.abs(diffCed) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffCed)}`);
    }
  } else {
    const dol = parseDateSafe(getRowFieldValue(sim, 'DATE OF LOSS'));
    evalRule(
      'val_DATE OF LOSS BETWEEN POI',
      dol && poiStart && poiEnd && dol >= poiStart && dol <= poiEnd ? 'VALID' : 'INVALID',
      `DOL ${fmtDateDisplay(getRowFieldValue(sim, 'DATE OF LOSS'))}`
    );

    const totInc = parseNum(getRowFieldValue(sim, 'TOTAL INCURED CLAIM 100%'), 0);
    const cSum =
      parseNum(getRowFieldValue(sim, 'CLAIM 100% MD/BUILDING'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% MACHINERY'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% STOCK'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% TPL'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% BI'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% OTHER'), 0) +
      parseNum(getRowFieldValue(sim, 'CLAIM 100% ADJUSTER FEE'), 0);
    const diffInc = totInc - cSum;
    evalRule('val_TOTAL INCURED CLAIM 100%', Math.abs(diffInc) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffInc)}`);

    const cedAmt = parseNum(getRowFieldValue(sim, "CEDANT'S SHARE IN AMOUNT"), 0);
    const spCSum =
      parseNum(getRowFieldValue(sim, 'SPREADING OF CLAIM OR'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF CLAIM QS'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF CLAIM SURPLUS'), 0) +
      parseNum(getRowFieldValue(sim, 'SPREADING OF CLAIM OTHERS'), 0);
    const diffCSp = cedAmt - spCSum;
    evalRule('val_CEDANT SHARE VS SPREADING', Math.abs(diffCSp) <= 1 ? 'VALID' : 'INVALID', `Selisih Δ = ${fmtNum(diffCSp)}`);
  }

  return { changedRules, simulatedRow: sim };
}
