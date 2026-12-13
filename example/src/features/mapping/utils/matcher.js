// frontend/src/features/mapping/utils/matcher.js

import { CLAIM_REFERENCE as FIRE_CLAIM_REFERENCE, CLAIM_SOURCE_ALIASES as FIRE_CLAIM_SOURCE_ALIASES } from '../../../data/claimReference.js';
import { PREMIUM_REFERENCE } from '../../../data/premiumReference.js';
import { isVerifiedPremiumField, PREMIUM_VARIANT_BY_CEDANT } from '../../../data/premiumMappingRules.js';
import { findCedant } from '../../../constants/data.js';

/**
 * Normalisasi string standar: lowercase, ganti simbol/tanda baca jadi underscore,
 * hilangkan underscore berulang dan di ujung string.
 */
export function cleanString(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Normalisasi string kompak: hanya huruf dan angka (tanpa spasi/underscore/simbol).
 */
export function compactString(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Normalisasi nama kanonikal IPR:
 * Mengonversi % menjadi _percent, menyelaraskan 100% / 100 percent,
 * dan membersihkan spasi/tanda baca.
 */
export function normalizeCanonicalName(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/%/g, '_percent')
    .replace(/\b100\s*_?percent\b/g, '100_percent')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Memeriksa apakah berkas sumber menggunakan nama kolom IPR / hasil export sistem.
 */
export function isCanonicalIprSource(sourceColumns = [], targetSchema = []) {
  if (!Array.isArray(sourceColumns) || sourceColumns.length === 0) return false;
  if (!Array.isArray(targetSchema) || targetSchema.length === 0) return false;

  const sourceNormalized = new Set(sourceColumns.map(normalizeCanonicalName));
  const sourceClean = new Set(sourceColumns.map(cleanString));
  const sourceCompact = new Set(sourceColumns.map(compactString));

  // Anchor fields spesifik yang hanya muncul pada berkas hasil export / standar IPR
  const iprSpecificAnchors = [
    'tsi_100_percent', 'premium_100_percent', 'cedant_share_percent',
    'cedant_share_amount', 'claim_ref_number', 'claim_amount_100_percent',
    'paid_claims_100_percent', 'paid_claims_reins_share', 'os_claims_reins_share',
    'period_start', 'period_end', 'date_of_loss', 'cedant_name',
    'debitur_name', 'plafon_kredit'
  ];

  let specificAnchorCount = 0;
  for (const anchor of iprSpecificAnchors) {
    const norm = normalizeCanonicalName(anchor);
    const clean = cleanString(anchor);
    const comp = compactString(anchor);
    if (sourceNormalized.has(norm) || sourceClean.has(clean) || sourceCompact.has(comp)) {
      specificAnchorCount++;
    }
  }

  // Jika minimal 3 kolom spesifik IPR cocok persis, berkas terbukti hasil export / IPR standar
  if (specificAnchorCount >= 3) return true;

  // Cek total kecocokan terhadap seluruh skema target (minimal 5 kolom dan >= 50% skema)
  let totalMatch = 0;
  for (const target of targetSchema) {
    if (target.dbField === 'period') continue;
    const normDb = normalizeCanonicalName(target.dbField);
    const cleanDb = cleanString(target.dbField);
    const compDb = compactString(target.dbField);
    const normLabel = normalizeCanonicalName(target.iprLabel);
    const cleanLabel = cleanString(target.iprLabel);
    const compLabel = compactString(target.iprLabel);

    if (
      sourceNormalized.has(normDb) || sourceNormalized.has(normLabel) ||
      sourceClean.has(cleanDb) || sourceClean.has(cleanLabel) ||
      sourceCompact.has(compDb) || sourceCompact.has(compLabel)
    ) {
      totalMatch++;
    }
  }

  const minRequired = Math.max(4, Math.ceil(targetSchema.length * 0.5));
  return totalMatch >= minRequired;
}

/**
 * Sanitasi nama kolom agar valid sebagai identifier SQL PostgreSQL
 */
export function sanitizeDbFieldName(rawName) {
  // Nama ini dikirim sebagai dbField dan menjadi nama kolom fisik saat ETL.
  // Singkatan berlaku hanya untuk kolom tambahan, bukan field IPR resmi.
  let clean = cleanString(rawName)
    .replace(/(^|_)quota_share(?=_|$)/g, '$1qs')
    .replace(/(^|_)surplus(?=_|$)/g, '$1spl')
    .replace(/(^|_)outstanding(?=_|$)/g, '$1os');
  if (/^[0-9]/.test(clean)) {
    clean = `col_${clean}`;
  }
  if (['premium_qs', 'premi_quota_share', 'premium_quota_share'].includes(clean)) {
    clean = 'premi_qs';
  } else if (['premium_spl', 'premi_surplus', 'premium_surplus'].includes(clean)) {
    clean = 'premi_spl';
  }
  return clean || 'custom_field';
}

const DUAL_PREMI_QS_SYNONYMS = new Set([
  'premi_qs',
  'premium_qs',
  'premi_quota_share',
  'premium_quota_share',
  'spreading_of_risk_premi_qs',
  'spreading_of_risk_premium_qs',
]);

const DUAL_PREMI_SPL_SYNONYMS = new Set([
  'premi_spl',
  'premium_spl',
  'premi_surplus',
  'premium_surplus',
  'spreading_of_risk_premi_spl',
  'spreading_of_risk_premium_spl',
  'spreading_of_risk_premi_surplus',
  'spreading_of_risk_premium_surplus',
]);

/**
 * Mendeteksi apakah daftar kolom sumber memiliki pasangan kolom premi terpisah (premi_qs & premi_spl).
 * Berlaku generik lintas seluruh cedant.
 */
export function detectDualCededPremiumColumns(sourceColumns = []) {
  if (!Array.isArray(sourceColumns) || sourceColumns.length === 0) {
    return { hasDualColumns: false, qsSourceCol: null, splSourceCol: null };
  }
  let qsSourceCol = null;
  let splSourceCol = null;

  for (const col of sourceColumns) {
    const cl = cleanString(col);
    const san = sanitizeDbFieldName(col);
    if (!qsSourceCol && (san === 'premi_qs' || DUAL_PREMI_QS_SYNONYMS.has(cl))) {
      qsSourceCol = col;
    } else if (!splSourceCol && (san === 'premi_spl' || DUAL_PREMI_SPL_SYNONYMS.has(cl))) {
      splSourceCol = col;
    }
  }

  return {
    hasDualColumns: Boolean(qsSourceCol && splSourceCol && qsSourceCol !== splSourceCol),
    qsSourceCol: qsSourceCol && splSourceCol ? qsSourceCol : null,
    splSourceCol: qsSourceCol && splSourceCol ? splSourceCol : null,
  };
}

/**
 * Prediksi tipe data SQL berdasarkan pola nama kolom
 */
export function suggestSqlType(colName) {
  const clean = cleanString(colName);

  if (clean === 'period' || clean.includes('period')) {
    return 'TEXT';
  }

  // 1. Auto-detect NUMERIC(28, 6) untuk rate, persentase, tarif, atau share % agar aman dari overflow
  const percentKeywords = ['rate', 'pct', 'percent', 'persen', 'tarif', 'share_pct', 'komisi_pct'];
  if (percentKeywords.some((kw) => clean.includes(kw))) {
    return 'NUMERIC(28, 6)';
  }

  // 2. Geografis
  if (['latitude', 'longitude', 'eq_zone', 'lat', 'long'].some((kw) => clean.includes(kw))) {
    return 'NUMERIC(28, 6)';
  }
  
  // 3. Auto-detect NUMERIC(28, 6) untuk Nominal Uang Besar
  const moneyKeywords = [
    'amount', 'claim', 'premi', 'premium', 'tsi', 'suminsured', 'sum_insured',
    'share', 'comm', 'netto', 'incurred', 'loss', 'paid', 'exposure',
    'fee', 'nilai', 'plafond', 'plafon', 'biaya', 'saldo'
  ];
  const textKeywords = [
    'desc', 'note', 'type', 'name', 'nama', 'cause', 'event', 'occupation',
    'alamat', 'lokasi', 'location', 'policy', 'polis', 'keterangan', 'bank'
  ];

  if (moneyKeywords.some((kw) => clean.includes(kw)) && !textKeywords.some((tx) => clean.includes(tx))) {
    return 'NUMERIC(28, 6)';
  }

  if (['no', 'id', 'year', 'tahun', 'tenor', 'bulan', 'age', 'usia', 'seq', 'uw_year'].some((kw) => clean === kw || clean.endsWith(`_${kw}`))) {
    return 'BIGINT';
  }

  return 'TEXT';
}

const COMMON_FIELD_SYNONYMS = {
  policy_number: [
    'policy_number', 'policy_no', 'policyno', 'policy_nr', 'no_polis', 'nomor_polis', 'no_pol_ttg', 'policy', 'polis',
  ],
  insured_name: [
    'insured_name', 'the_insured', 'insured', 'nama_tertanggung', 'tertanggung', 'nm_ttg', 'name_of_original_insured_s',
  ],
  claim_ref_number: [
    'claim_refference_number', 'claim_reference_number', 'claim_reff_no', 'claim_ref_no', 'claim_no', 'claimno', 'no_klaim', 'nomor_klaim',
  ],
  tsi_100_percent: [
    '100_tsi', '100_percent_tsi', 'tsi_100', 'tsi_100_percent', 'sum_insured_100', 'sum_insured_100_percent',
    'sum_insured', 'suminsured', 'tsi', 'tsi_100_idr', 'tsi_100_percent_idr', 'nilai_pertanggungan', 'harga_pertanggungan',
    'nilai_tsi', 'nilai_tsi_100', 'nilai_tsi_100_percent',
  ],
  premium_100_percent: [
    '100_premium', '100_percent_premium', 'premium_100', 'premium_100_percent', 'premi_100', 'premi_100_percent',
  ],
  total_incurred_claim_100: [
    'total_incurred_claim_100', 'total_incurred_claim_100_percent', 'claim_100', 'claim_100_percent', 'klaim_100', 'klaim_100_percent',
  ],
  occupation_code: ['occupation_code', 'occupancy_code', 'occupation_kode', 'kode_okupasi', 'occ_code'],
  occupation: ['occupation', 'occupancy', 'occupation_description', 'okupasi'],
  location: ['location', 'risk_location', 'lokasi', 'lokasi_risiko', 'alamat_risiko'],
  zip_code: ['zip_code', 'postal_code', 'kode_pos', 'kodepos'],
  period_start: [
    'periode_inception', 'period_inception', 'periode_start', 'period_start',
    'period_start_date', 'periode_start_date',
    'period_of_insurance_start', 'period_of_insurance_start_date',
    'period_of_insurance_inception', 'period_of_insurance_from',
    'period_of_insurance_incept', 'period_of_insurance_eff',
    'periode_of_insurance_start', 'periode_of_insurance_inception', 'periode_of_insurance_from',
    'period_inception_date', 'periode_inception_date',
    'periode_pertanggungan_mulai', 'periode_pertanggungan_awal', 'periode_asuransi_mulai',
    'masa_pertanggungan_mulai', 'masa_pertanggungan_awal', 'jangka_waktu_mulai', 'jangka_waktu_awal',
    'policy_start', 'policy_start_date', 'policy_inception', 'policy_effective',
    'cover_start', 'cover_start_date', 'coverage_start', 'insurance_start', 'risk_start',
    'inception', 'inception_date', 'incept', 'incept_date', 'inception_dt', 'start_period', 'start_date', 'sdate',
    'effective_date', 'effective_from', 'valid_from', 'eff_date', 'eff', 'comm_date', 'commencement_date', 'commencement',
    'period_from', 'periode_from', 'premium_period_from', 'tgl_mulai', 'tanggal_mulai', 'tgl_awal', 'tanggal_awal',
    'tgl_mulai_polis', 'tanggal_mulai_polis', 'tgl_incept', 'tgl_eff',
    'periode_awal', 'periode_mulai', 'mulai_pertanggungan', 'awal_pertanggungan', 'tgl_mul_ptg',
    'periode_dari', 'period_dari', 'periode_eff', 'period_eff', 'periode_effective',
    'start', 'mulai', 'awal', 'from', 'dari',
  ],
  period_end: [
    'periode_expiry', 'period_expiry', 'periode_end', 'period_end',
    'period_end_date', 'periode_end_date',
    'period_of_insurance_end', 'period_of_insurance_end_date',
    'period_of_insurance_expiry', 'period_of_insurance_to',
    'period_of_insurance_exp',
    'periode_of_insurance_end', 'periode_of_insurance_expiry', 'periode_of_insurance_to',
    'period_expiry_date', 'periode_expiry_date',
    'periode_pertanggungan_berakhir', 'periode_pertanggungan_berkahir', 'periode_pertanggungan_akhir', 'periode_asuransi_akhir',
    'masa_pertanggungan_akhir', 'masa_pertanggungan_berakhir', 'jangka_waktu_akhir', 'jangka_waktu_berakhir',
    'policy_end', 'policy_end_date', 'policy_expiry', 'policy_expiration',
    'cover_end', 'cover_end_date', 'coverage_end', 'insurance_end', 'risk_end',
    'expiry', 'expiry_date', 'expired_date', 'expired', 'expiration', 'expiration_date', 'exp', 'exp_date', 'expiry_dt',
    'end_period', 'end_date', 'edate', 'effective_to', 'valid_to', 'period_to', 'periode_to', 'premium_period_to',
    'tgl_akhir', 'tanggal_akhir', 'tgl_berakhir', 'tanggal_berakhir', 'periode_akhir', 'periode_berakhir',
    'tgl_akhir_polis', 'tanggal_akhir_polis', 'tgl_exp', 'tgl_expired',
    'akhir_pertanggungan', 'berakhir_pertanggungan', 'tgl_akh_ptg', 'tgl_selesai', 'tanggal_selesai',
    'periode_sampai', 'period_sampai', 'periode_hingga', 'period_hingga', 'periode_exp', 'period_exp', 'periode_expired',
    'end', 'akhir', 'berakhir', 'berkahir', 'selesai', 'to', 'sampai', 'hingga', 'termination',
  ],
  risk_or: [
    'spreading_of_risk_or', 'spreading_of_risks_or', 'spreading_risk_or', 'spreading_risks_or', 'spreading_or',
    'spreading_of_risk_own_retention', 'spreading_of_risks_own_retention', 'spreading_risk_own_retention', 'spreading_own_retention',
    'pembagian_risiko_or', 'pembagian_risiko_retensi_sendiri', 'distribusi_risiko_or',
    'or_tsi', 'si_or', 'tsi_or', 'sum_insured_or', 'risk_or', 'own_retention', 'retensi_sendiri', 'retensi',
    'or_amount', 'or_idr', 'or', 'o_r',
  ],
  risk_qs: [
    'spreading_of_risk_qs', 'spreading_of_risks_qs', 'spreading_risk_qs', 'spreading_risks_qs', 'spreading_qs',
    'spreading_of_risk_quota_share', 'spreading_of_risks_quota_share', 'spreading_risk_quota_share', 'spreading_quota_share',
    'pembagian_risiko_qs', 'pembagian_risiko_quota_share', 'distribusi_risiko_qs',
    'qs_tsi', 'si_qs', 'si_quota', 'si_quota_share', 'tsi_qs', 'tsi_quota_share', 'sum_insured_qs', 'sum_insured_quota_share', 'risk_qs',
    'reinsurance_share_quota_share', 'quota_share', 'quota', 'qs_amount', 'qs_idr', 'qs', 'q_s',
  ],
  risk_spl: [
    'spreading_of_risk_surplus', 'spreading_of_risks_surplus', 'spreading_risk_surplus', 'spreading_risks_surplus', 'spreading_surplus',
    'spreading_of_risk_spl', 'spreading_of_risks_spl', 'spreading_risk_spl', 'spreading_spl',
    'pembagian_risiko_surplus', 'pembagian_risiko_spl', 'distribusi_risiko_surplus',
    'surplus_tsi', 'spl_tsi', 'si_surplus', 'si_spl', 'tsi_surplus', 'tsi_spl', 'sum_insured_surplus', 'risk_surplus', 'risk_spl',
    'reinsurance_share_surplus', 'surplus', 'spl', 'surplus_1', 'surplus_i', 'surplus_amount', 'surplus_idr', 'spl_amount', 'spl_idr',
  ],
  risk_others: [
    'spreading_of_risk_others', 'spreading_of_risks_others', 'spreading_risk_others', 'spreading_risks_others', 'spreading_others',
    'spreading_of_risk_other', 'spreading_of_risks_other', 'spreading_risk_other', 'spreading_other',
    'spreading_of_risks_bppdan_facultative', 'spreading_of_risk_bppdan_facultative', 'spreading_of_risk_facultative', 'spreading_facultative', 'spreading_fac',
    'spreading_of_risk_konsorsium', 'spreading_risk_konsorsium', 'spreading_konsorsium',
    'pembagian_risiko_others', 'pembagian_risiko_lainnya', 'pembagian_risiko_facultative', 'pembagian_risiko_konsorsium',
    'others_tsi', 'other_tsi', 'si_others', 'si_fac', 'tsi_others', 'tsi_fac', 'risk_others', 'bppdan_facultative', 'facultative', 'fac', 'xol',
    'konsorsium', 'pool', 'reinsurer_share', 'ceding_share',
  ],
  claim_or: [
    'spreading_of_claim_or', 'spreading_of_claims_or', 'spreading_claim_or', 'spreading_claims_or',
    'spreading_of_claim_own_retention', 'spreading_claim_own_retention',
    'spreading_of_risk_or', 'spreading_of_risks_or', 'spreading_risk_or', 'spreading_or',
    'claim_or', 'klaim_or', 'own_retention', 'retensi_sendiri', 'retensi', 'or', 'o_r',
  ],
  claim_qs: [
    'spreading_of_claim_qs', 'spreading_of_claims_qs', 'spreading_claim_qs', 'spreading_claims_qs',
    'spreading_of_claim_quota_share', 'spreading_claim_quota_share',
    'spreading_of_risk_qs', 'spreading_of_risks_qs', 'spreading_risk_qs', 'spreading_qs',
    'claim_qs', 'klaim_qs', 'claim_quota_share', 'quota_share', 'qs', 'q_s',
  ],
  claim_spl: [
    'spreading_of_claim_surplus', 'spreading_of_claims_surplus', 'spreading_claim_surplus', 'spreading_claims_surplus',
    'spreading_of_claim_spl', 'spreading_claim_spl',
    'spreading_of_risk_surplus', 'spreading_of_risks_surplus', 'spreading_risk_surplus', 'spreading_surplus', 'spreading_spl',
    'claim_surplus', 'claim_spl', 'klaim_surplus', 'klaim_spl', 'surplus', 'spl',
  ],
  claim_others: [
    'spreading_of_claim_others', 'spreading_of_claims_others', 'spreading_claim_others', 'spreading_claims_others',
    'spreading_of_claim_other', 'spreading_claim_other',
    'spreading_of_risk_others', 'spreading_of_risks_others', 'spreading_risk_others', 'spreading_others', 'spreading_other',
    'spreading_of_claim_konsorsium', 'spreading_claim_konsorsium',
    'claim_others', 'claim_other', 'klaim_others', 'klaim_lainnya', 'facultative', 'fac', 'bppdan_facultative', 'konsorsium', 'pool',
  ],
  si_md_building: [
    'breakdown_of_si_md_building', 'breakdown_of_si_building', 'breakdown_si_md_building', 'breakdown_si_building',
    'breakdown_of_si_material_damage', 'sum_insured_material_damage', 'sum_insured_building',
    'si_building', 'si_md_building', 'md_building', 'building',
  ],
  si_machinery: [
    'breakdown_of_si_machinery', 'breakdown_of_si_mb', 'breakdown_si_machinery', 'breakdown_si_mb',
    'sum_insured_machinery', 'sum_insured_mb', 'si_machinery', 'si_mb', 'machinery', 'mb',
  ],
  si_stock: [
    'breakdown_of_si_stock', 'breakdown_si_stock', 'sum_insured_stock', 'si_stock', 'stock',
  ],
  si_tpl: [
    'breakdown_of_si_tpl', 'breakdown_si_tpl', 'sum_insured_tpl', 'si_tpl', 'tpl',
  ],
  si_bi: [
    'breakdown_of_si_bi', 'breakdown_si_bi', 'sum_insured_bi', 'si_bi', 'si_loss_of_profit', 'bi',
  ],
  si_others: [
    'breakdown_of_si_others', 'breakdown_of_si_other', 'breakdown_si_others', 'breakdown_si_other',
    'sum_insured_others', 'sum_insured_other', 'si_others', 'si_other',
  ],
  claim_md_building: [
    'claim_100_md_building', 'claim_100_percent_md_building', 'claim_100_building', 'claim_md_building',
  ],
  claim_machinery: [
    'claim_100_machinery', 'claim_100_percent_machinery', 'claim_100_mb', 'claim_100_percent_mb', 'claim_machinery', 'claim_mb',
  ],
  claim_stock: [
    'claim_100_stock', 'claim_100_percent_stock', 'claim_stock',
  ],
  claim_tpl: [
    'claim_100_tpl', 'claim_100_percent_tpl', 'claim_tpl',
  ],
  claim_bi: [
    'claim_100_bi', 'claim_100_percent_bi', 'claim_bi',
  ],
  claim_other: [
    'claim_100_other', 'claim_100_others', 'claim_100_percent_other', 'claim_100_percent_others', 'claim_other',
  ],
  claim_adjuster_fee: [
    'claim_100_adjuster_fee', 'claim_100_percent_adjuster_fee', 'claim_adjuster_fee', 'adjuster_fee',
  ],
  cedant_share_percent: [
    'cedant_s_share_percent', 'cedants_share_percent', 'cedant_share_percent',
    'cedant_s_share_in_percent', 'cedants_share_in_percent', 'cedant_share_in_percent',
    'share_percent',
  ],
  cedant_share_amount: [
    'cedant_s_share_in_amount', 'cedants_share_in_amount', 'cedant_share_in_amount',
    'cedant_s_share_amount', 'cedants_share_amount', 'cedant_share_amount',
    'tsi_ownshare',
  ],
  premium_gross_rate: [
    'premium_gross_rate', 'premium_rate', 'premi_rate', 'gross_rate', 'rate', 'rate_percent', 'tarif_premi',
  ],
  source_business: [
    'source_business', 'source_direct_inward', 'source_direct_coins_inward_fac', 'source_direct_coins_inward', 'direct_coins_inward', 'source',
  ],
  latitude: ['coordinates_latitude', 'coordinate_latitude', 'latitude', 'lintang'],
  longitude: ['coordinates_longitude', 'coordinate_longitude', 'longitude', 'bujur'],
  date_of_loss: ['dol', 'date_of_loss', 'tgl_kejadian', 'tanggal_kejadian', 'loss_date'],
  settled_date: ['settled_date', 'settlement_date', 'date_settled', 'tgl_penyelesaian', 'tanggal_penyelesaian'],
  currency: ['curr', 'currency', 'ccy', 'curr_si', 'mata_uang', 'original_currency', 'valuta'],
  uw_year: ['uw_year', 'uwyear', 'u_w_year', 'underwriting_year', 'treaty_year', 'treatyyear', 'treaty_uw_year', 'tahun_uw', 'uy', 'ty', 'uw'],
  note: ['note', 'notes', 'remark', 'remarks', 'keterangan', 'catatan'],
};

const PERIOD_SINGLE_FALLBACK_SYNONYMS = new Set([
  'periode', 'period_of_insurance', 'periode_pertanggungan', 'periode_asuransi',
  'masa_pertanggungan', 'jangka_waktu', 'jangka_waktu_pertanggungan', 'insurance_period', 'policy_period',
]);

function matchesTokenPattern(sourceClean, targetField) {
  if (!sourceClean || !targetField) return false;

  // 1. Pattern Period Start / End (mendukung header 1-row maupun multi-row)
  const isNonPolicyDate =
    sourceClean.includes('credit') ||
    sourceClean.includes('kredit') ||
    sourceClean.includes('endorse') ||
    sourceClean.includes('loss') ||
    sourceClean.includes('settle') ||
    sourceClean.includes('birth') ||
    sourceClean.includes('booking');
  if (targetField === 'period_start' && !isNonPolicyDate) {
    if (
      (
        /(^|_)(period|periode|masa_pertanggungan|jangka_waktu|pertanggungan|asuransi|insurance|policy|pol|ptg|cover|coverage|risk)(_|$)/.test(sourceClean) &&
        /(^|_)(start|inception|incept|mulai|awal|from|effective|eff|commencement|dari)(_|$)/.test(sourceClean)
      ) ||
      /(^|_)(inception|incept|effective_from|valid_from|commencement|period_start|start_date|tgl_mulai|tanggal_mulai|tgl_awal|tanggal_awal)(_|$)/.test(sourceClean)
    ) {
      return true;
    }
  }
  if (targetField === 'period_end' && !isNonPolicyDate) {
    if (
      (
        /(^|_)(period|periode|masa_pertanggungan|jangka_waktu|pertanggungan|asuransi|insurance|policy|pol|ptg|cover|coverage|risk)(_|$)/.test(sourceClean) &&
        /(^|_)(end|expiry|expired|expiration|exp|akhir|berakhir|berkahir|selesai|to|sampai|hingga)(_|$)/.test(sourceClean)
      ) ||
      /(^|_)(expiry|expired|expiration|effective_to|valid_to|termination|period_end|end_date|tgl_akhir|tanggal_akhir|tgl_berakhir|tanggal_berakhir|tgl_selesai|tanggal_selesai)(_|$)/.test(sourceClean)
    ) {
      return true;
    }
  }

  // 2. Pattern Spreading of Risk (TSI / SI)
  const isPremOrComm = /(^|_)(premi|premium|prm|comm|commission|com|komisi|kms|net|netto|rate|tarif|pct|percent|persen|claim|klaim|loss)(_|$)/.test(sourceClean);
  const hasRiskSpreadContext = /(^|_)(spreading|pembagian|distribusi|tsi|si|sum_insured|risk|risiko|reinsurance_share|treaty)(_|$)/.test(sourceClean);

  if (targetField === 'risk_or' && !isPremOrComm && hasRiskSpreadContext) {
    return /(^|_)(or|o_r|own_retention|retensi_sendiri|retensi)(_|$)/.test(sourceClean);
  }
  if (targetField === 'risk_qs' && !isPremOrComm && hasRiskSpreadContext) {
    return /(^|_)(qs|q_s|quota_share|quota)(_|$)/.test(sourceClean);
  }
  if (targetField === 'risk_spl' && !isPremOrComm && hasRiskSpreadContext) {
    return /(^|_)(surplus|spl)(_|$)/.test(sourceClean);
  }
  if (targetField === 'risk_others' && !isPremOrComm && hasRiskSpreadContext) {
    return /(^|_)(others|other|facultative|fac|bppdan|xol|lainnya|konsorsium|pool)(_|$)/.test(sourceClean);
  }

  // 3. Pattern Spreading of Claim
  const isReinsShareCol = /(^|_)(marsh|marein|reinsurer|reins|indonesia_re|inre|ri_share|os|outstanding)(_|$)/.test(sourceClean);
  const hasClaimSpreadContext = /(^|_)(spreading|pembagian|distribusi|claim|klaim|risk|risiko)(_|$)/.test(sourceClean);

  if (targetField === 'claim_or' && !isReinsShareCol && hasClaimSpreadContext) {
    return /(^|_)(or|o_r|own_retention|retensi_sendiri|retensi)(_|$)/.test(sourceClean);
  }
  if (targetField === 'claim_qs' && !isReinsShareCol && hasClaimSpreadContext) {
    return /(^|_)(qs|q_s|quota_share|quota)(_|$)/.test(sourceClean);
  }
  if (targetField === 'claim_spl' && !isReinsShareCol && hasClaimSpreadContext) {
    return /(^|_)(surplus|spl)(_|$)/.test(sourceClean);
  }
  if (targetField === 'claim_others' && !isReinsShareCol && hasClaimSpreadContext) {
    return /(^|_)(others|other|facultative|fac|bppdan|xol|lainnya|konsorsium|pool)(_|$)/.test(sourceClean);
  }

  // 4. Pattern Breakdown of SI
  if (targetField.startsWith('si_') && /(^|_)(breakdown|sum_insured|si|tsi)(_|$)/.test(sourceClean)) {
    if (targetField === 'si_md_building') return /(^|_)(md|building|material_damage|bangunan)(_|$)/.test(sourceClean);
    if (targetField === 'si_machinery') return /(^|_)(mb|machinery|machineries|mesin)(_|$)/.test(sourceClean);
    if (targetField === 'si_stock') return /(^|_)(stock|stocks|stok)(_|$)/.test(sourceClean);
    if (targetField === 'si_tpl') return /(^|_)(tpl|third_party|content|contents)(_|$)/.test(sourceClean);
    if (targetField === 'si_bi') return /(^|_)(bi|business_interruption|loss_of_profit)(_|$)/.test(sourceClean);
    if (targetField === 'si_others') return /(^|_)(other|others|lainnya)(_|$)/.test(sourceClean);
  }

  return false;
}

function fillCommonDateAndMetaSynonyms(matched, sourceColumns = [], targetSchema = [], blockedTargets = new Set()) {
  const allowedTargets = new Set(targetSchema.map((item) => item.dbField));
  const usedSources = new Set(Object.values(matched));

  for (const [targetField, synonyms] of Object.entries(COMMON_FIELD_SYNONYMS)) {
    if (!allowedTargets.has(targetField) || matched[targetField] || blockedTargets.has(targetField)) continue;
    const found = sourceColumns.find((col) => {
      if (usedSources.has(col)) return false;
      const cl = cleanString(col);
      return synonyms.includes(cl) || matchesTokenPattern(cl, targetField);
    });
    if (found) {
      matched[targetField] = found;
      usedSources.add(found);
    }
  }

  // Fallback jika berkas hanya memiliki satu kolom "PERIODE" / "PERIOD OF INSURANCE"
  if (allowedTargets.has('period_start') && !matched.period_start && !blockedTargets.has('period_start')) {
    const fallbackPeriod = sourceColumns.find((col) => {
      if (usedSources.has(col)) return false;
      return PERIOD_SINGLE_FALLBACK_SYNONYMS.has(cleanString(col));
    });
    if (fallbackPeriod) {
      matched.period_start = fallbackPeriod;
      usedSources.add(fallbackPeriod);
    }
  }
}

/** Exact source names and common period/date synonyms; cedant-specific matches come from reviewed workbook references. */
export function computeSimilarity(sourceCol, targetItem) {
  if (!sourceCol || !targetItem || targetItem.dbField === 'period') return 0;
  
  const sourceNorm = normalizeCanonicalName(sourceCol);
  const targetDbNorm = normalizeCanonicalName(targetItem.dbField);
  const targetLabelNorm = normalizeCanonicalName(targetItem.iprLabel);

  if (sourceNorm && (sourceNorm === targetDbNorm || sourceNorm === targetLabelNorm)) {
    return 1;
  }

  const sourceClean = cleanString(sourceCol);
  const targetDbClean = cleanString(targetItem.dbField);
  const targetLabelClean = cleanString(targetItem.iprLabel);

  if (sourceClean && (sourceClean === targetDbClean || sourceClean === targetLabelClean)) {
    return 0.99;
  }

  const fieldSyns = COMMON_FIELD_SYNONYMS[targetItem.dbField];
  if (fieldSyns && fieldSyns.includes(sourceClean)) {
    // Berikan skor 0.985 untuk sinonim spesifik multi-kata dan 0.96 untuk singkatan pendek (or, qs, spl, start, end)
    const isShortToken = ['or', 'o_r', 'qs', 'q_s', 'spl', 'surplus', 'start', 'end', 'mulai', 'akhir', 'awal', 'selesai', 'from', 'to', 'building', 'machinery', 'mb', 'stock', 'tpl', 'bi'].includes(sourceClean);
    return isShortToken ? 0.96 : 0.985;
  }

  if (matchesTokenPattern(sourceClean, targetItem.dbField)) {
    return 0.975;
  }

  if (targetItem.dbField === 'period_start' && PERIOD_SINGLE_FALLBACK_SYNONYMS.has(sourceClean)) {
    return 0.95;
  }

  const sourceComp = compactString(sourceCol);
  const targetDbComp = compactString(targetItem.dbField);
  const targetLabelComp = compactString(targetItem.iprLabel);

  if (sourceComp && (sourceComp === targetDbComp || sourceComp === targetLabelComp)) {
    return 0.955;
  }

  return 0;
}

/**
 * Algoritma Auto-Matching Global (Maximum Weight Bipartite Matching)
 * Memastikan pasangan dengan skor tertinggi dipasangkan lebih dulu,
 * mencegah exact match terserobot oleh match substring kolom lain.
 */
export function getFireClaimReferenceVariant(sourceColumns = [], cedant = '', sheetName = '') {
  const sourceKeys = new Set(sourceColumns.map(cleanString));
  const cedantKey = cleanString(cedant);
  if (/(^|_)aca(_|$)|asuransi_central_asia/.test(cedantKey) &&
      (sourceKeys.has('claimno') || sourceKeys.has('claim_no')) &&
      (sourceKeys.has('start_period') || sourceKeys.has('object_info_1'))) return 'aca_claim';
  if (cedantKey.includes('tripakarta') &&
      (sourceKeys.has('claim_quota_share') || sourceKeys.has('claim_qs_marsh_re_share'))) return 'tripakarta_claim';
  if (cedantKey.includes('buana') && sourceKeys.has('claim_reff_no')) {
    return /spl|surplus/.test(cleanString(sheetName))
      ? 'buanaindependent_claim_spl' : 'buanaindependent_claim_qs';
  }
  return null;
}

export function getPremiumReferenceVariant(sourceColumns = [], cedant = '') {
  const cedantObj = findCedant(cedant);
  const cedantCode = cedantObj?.code;
  if (!cedantCode) return null;

  const candidateVariants = Object.keys(PREMIUM_REFERENCE).filter((variantKey) => {
    return variantKey.startsWith(cedantCode) || PREMIUM_VARIANT_BY_CEDANT[cedantCode] === variantKey;
  });

  if (candidateVariants.length === 0) return null;
  const sourceKeys = new Set(sourceColumns.map(cleanString));

  let bestVariant = null;
  let maxMatches = 0;

  for (const variant of candidateVariants) {
    const matches = new Set(
      Object.values(PREMIUM_REFERENCE[variant]).filter((label) => sourceKeys.has(cleanString(label)))
    );
    const minimumMatches = ['tripakarta_1', 'buanaindependent_1'].includes(variant) ? 5 : 2;
    if (matches.size >= minimumMatches && matches.size > maxMatches) {
      maxMatches = matches.size;
      bestVariant = variant;
    }
  }

  return bestVariant || null;
}

export function autoMatchColumns(sourceColumns = [], targetSchema = [], cedant = '', sheetName = '', schemaKey = '') {
  const matched = {};
  if (targetSchema.length > 0 && targetSchema.every((field) => field.verified === false)) {
    return matched;
  }

  // PASS 0: File terstandardisasi IPR / hasil export database langsung di-match 100%
  const isStandardized = isCanonicalIprSource(sourceColumns, targetSchema);
  if (isStandardized) {
    const sourceLookup = new Map();
    sourceColumns.forEach((col) => {
      const norm = normalizeCanonicalName(col);
      if (norm && !sourceLookup.has(norm)) sourceLookup.set(norm, col);

      const clean = cleanString(col);
      if (clean && !sourceLookup.has(clean)) sourceLookup.set(clean, col);

      const comp = compactString(col);
      if (comp && !sourceLookup.has(comp)) sourceLookup.set(comp, col);
    });

    targetSchema.forEach((target) => {
      if (target.dbField === 'period') {
        if (sourceLookup.has('period')) {
          matched.period = sourceLookup.get('period');
        }
        return;
      }

      const normDb = normalizeCanonicalName(target.dbField);
      const cleanDb = cleanString(target.dbField);
      const compDb = compactString(target.dbField);

      const normLabel = normalizeCanonicalName(target.iprLabel);
      const cleanLabel = cleanString(target.iprLabel);
      const compLabel = compactString(target.iprLabel);

      let foundSource = null;
      if (sourceLookup.has(normDb)) foundSource = sourceLookup.get(normDb);
      else if (sourceLookup.has(cleanDb)) foundSource = sourceLookup.get(cleanDb);
      else if (sourceLookup.has(compDb)) foundSource = sourceLookup.get(compDb);
      else if (sourceLookup.has(normLabel)) foundSource = sourceLookup.get(normLabel);
      else if (sourceLookup.has(cleanLabel)) foundSource = sourceLookup.get(cleanLabel);
      else if (sourceLookup.has(compLabel)) foundSource = sourceLookup.get(compLabel);

      if (foundSource) {
        matched[target.dbField] = foundSource;
      }
    });

    fillCommonDateAndMetaSynonyms(matched, sourceColumns, targetSchema);

    Object.defineProperty(matched, 'isStandardizedIpr', {
      enumerable: false,
      configurable: true,
      value: true,
    });
    Object.defineProperty(matched, 'mapping', {
      enumerable: false,
      configurable: true,
      get: () => matched,
    });
    return matched;
  }

  const usedSourceCols = new Set();
  const usedTargetKeys = new Set();
  const blockedVariantTargets = new Set();
  const isAca = /(^|[^a-z])aca([^a-z]|$)|asuransi central asia/i.test(String(cedant));
  const acaSheet = cleanString(sheetName);

  // Apply the validated Fire Claim workbook before generic similarity rules.
  // Intentional duplicate sources (for example ACA Object_Info_1) are kept.
  const isFireClaim = schemaKey === 'FIRE_CLAIM' || (
    targetSchema.some((item) => item.dbField === 'claim_ref_number') &&
    targetSchema.some((item) => item.dbField === 'paid_claims_reins_share')
  );
  if (isFireClaim) {
    const variant = getFireClaimReferenceVariant(sourceColumns, cedant, sheetName);
    if (variant) {
      const allowedTargets = new Set(targetSchema.map((item) => item.dbField));
      for (const [target, sourceLabel] of Object.entries(FIRE_CLAIM_REFERENCE[variant])) {
        if (!allowedTargets.has(target)) continue;
        const choices = [sourceLabel, ...(FIRE_CLAIM_SOURCE_ALIASES[sourceLabel] || [])];
        const source = sourceColumns.find((col) => choices.some((choice) => cleanString(col) === cleanString(choice)));
        if (source) {
          matched[target] = source;
          usedTargetKeys.add(target);
          usedSourceCols.add(source);
        }
      }
      if (variant === 'aca_claim') {
        Object.defineProperty(matched, 'mapping', { enumerable: false, get: () => matched });
        return matched;
      }
    }
  }

  const isFirePremium = schemaKey === 'FIRE_PREMIUM' || (
    targetSchema.some((item) => item.dbField === 'premium_100_percent') &&
    targetSchema.some((item) => item.dbField === 'risk_or')
  );
  const dualPremiInfo = detectDualCededPremiumColumns(sourceColumns);

  if (isFirePremium) {
    const variant = getPremiumReferenceVariant(sourceColumns, cedant);
    if (variant) {
      const allowedTargets = new Set(targetSchema.map((item) => item.dbField));
      for (const [field, label] of Object.entries(PREMIUM_REFERENCE[variant])) {
        if (!allowedTargets.has(field)) continue;
        if (!isVerifiedPremiumField(variant, field)) {
          blockedVariantTargets.add(field);
          continue;
        }
        const source = sourceColumns.find((col) => cleanString(col) === cleanString(label));
        if (source) {
          if (
            field === 'ceded_premium_100' &&
            dualPremiInfo.hasDualColumns &&
            (source === dualPremiInfo.qsSourceCol || source === dualPremiInfo.splSourceCol)
          ) {
            continue;
          }
          matched[field] = source;
          usedTargetKeys.add(field);
          usedSourceCols.add(source);
        }
      }
    }
  }

  // ACA variant 1 follows the IPR comparison supplied by the business team.
  // Two IPR fields intentionally read ObjekInfo01; calculated fields remain empty.
  if (!isFireClaim && isAca && sourceColumns.some((col) => cleanString(col) === 'reinsurer_id') &&
      sourceColumns.some((col) => cleanString(col) === 'reinsurer_name')) {
    const acaFields = {
      cob: 'class_of_business', policy_number: 'policyno',
      insured_affiliation: 'reinsured', period_start: 'sdate', period_end: 'edate',
      uw_year: 'treatyyear', policy_type: 'type_of_cover', currency: 'currency',
      tsi_100_percent: 'tsi_100', is_endorsement: 'endorsement',
      cedant_share_amount: 'ourshare', risk_others: 'exposure',
      premium_100_percent: 'premium',
    };
    if (acaSheet === 'property') {
      acaFields.occupation_code = 'objekinfo01';
      acaFields.occupation = 'objekinfo01';
      acaFields.location = 'objekinfo02';
    } else if (acaSheet === 'mv') {
      acaFields.location = 'objekinfo01';
    }
    const availableTargets = new Set(targetSchema.map((item) => item.dbField));
    for (const [target, sourceKey] of Object.entries(acaFields)) {
      const source = sourceColumns.find((col) => cleanString(col) === sourceKey);
      if (source && availableTargets.has(target)) matched[target] = source;
    }
    Object.defineProperty(matched, 'mapping', { enumerable: false, get: () => matched });
    return matched;
  }

  // 1. Kumpulkan seluruh kemungkinan pasangan (targetItem, sourceCol, score)
  const candidatePairs = [];

  targetSchema.forEach((targetItem) => {
    // Kolom period selalu terisi dari input custom UI / metadata, di-skip dari auto-matcher
    if (
      targetItem.dbField === 'period' ||
      usedTargetKeys.has(targetItem.dbField) ||
      blockedVariantTargets.has(targetItem.dbField)
    ) {
      return;
    }

    sourceColumns.forEach((sourceCol) => {
      if (usedSourceCols.has(sourceCol)) return;
      const sourceKey = cleanString(sourceCol);
      let score = computeSimilarity(sourceCol, targetItem);
      if (isAca) {
        if (['objekinfo01', 'objek_info_01', 'object_info_1', 'objekinfo1'].includes(sourceKey) &&
            ['occupation', 'location'].includes(targetItem.dbField)) {
          score = acaSheet === 'property' && targetItem.dbField === 'occupation' ? 0.99
            : acaSheet === 'mv' && targetItem.dbField === 'location' ? 0.99 : 0;
        }
        if (['objekinfo02', 'objek_info_02', 'object_info_2', 'objekinfo2'].includes(sourceKey) &&
            ['occupation', 'location'].includes(targetItem.dbField)) {
          score = acaSheet === 'property' && targetItem.dbField === 'location' ? 0.99 : 0;
        }
        // ACA's ID/Name identify the reinsurer, not the insured. The sample
        // bordero also stores Ourshare as an amount (often equal to TSI),
        // while Exposure is another amount, never a percentage.
        if ((['id', 'reinsurer_id'].includes(sourceKey) && targetItem.dbField === 'no') ||
            (['name', 'reinsurer_name'].includes(sourceKey) && targetItem.dbField === 'insured_name') ||
            (sourceKey === 'reinsured' && targetItem.dbField === 'insured_affiliation') ||
            (sourceKey === 'sdate_master_policy' && targetItem.dbField === 'endorsement_effective_date') ||
            (sourceKey === 'treaty_id' && targetItem.dbField === 'policy_type') ||
            (['ourshare', 'exposure'].includes(sourceKey) && targetItem.dbField === 'cedant_share_percent') ||
            (sourceKey === 'exposure' && targetItem.dbField === 'cedant_share_amount') ||
            (sourceKey === 'commission' && targetItem.dbField === 'discount') ||
            (sourceKey === 'net' && targetItem.dbField === 'premium_net_rate')) {
          score = 0;
        }
        if (sourceKey === 'ourshare' && targetItem.dbField === 'cedant_share_amount') {
          score = 0.99;
        }
      }
      if (score >= 0.95) {
        candidatePairs.push({
          targetKey: targetItem.dbField,
          sourceCol: sourceCol,
          score: score,
        });
      }
    });
  });

  // 2. Urutkan seluruh kandidat dari skor tertinggi ke terendah
  candidatePairs.sort((a, b) => b.score - a.score);

  // 3. Pasangkan secara greedy berbobot tinggi (Global Best-First)
  for (const pair of candidatePairs) {
    if (!usedTargetKeys.has(pair.targetKey) && !usedSourceCols.has(pair.sourceCol)) {
      matched[pair.targetKey] = pair.sourceCol;
      usedTargetKeys.add(pair.targetKey);
      usedSourceCols.add(pair.sourceCol);
    }
  }

  // 4. Lengkapi field tanggal/periode/spreading umum yang masih kosong
  fillCommonDateAndMetaSynonyms(matched, sourceColumns, targetSchema, blockedVariantTargets);

  if (
    dualPremiInfo.hasDualColumns &&
    (matched.ceded_premium_100 === dualPremiInfo.qsSourceCol ||
      matched.ceded_premium_100 === dualPremiInfo.splSourceCol)
  ) {
    delete matched.ceded_premium_100;
  }

  // Compatibility getter
  Object.defineProperty(matched, 'mapping', {
    enumerable: false,
    configurable: true,
    get() {
      return matched;
    },
  });

  return matched;
}

/**
 * Menerapkan Adaptive Mapping Knowledge Base khusus untuk cedant yang sama (Cedant-Specific)
 * secara Bipartite Best-First pada kolom yang belum terpetakan.
 * Riwayat lintas cedant (global_knowledge) sengaja tidak diterapkan agar tidak salah memetakan kolom antar cedant.
 */
export function applyKnowledgeBaseMatch(
  sourceColumns = [],
  targetSchema = [],
  knowledgeData = null,
  existingMapping = {}
) {
  const updatedMapping = { ...(existingMapping || {}) };
  const learnedOrigins = {};
  let cedantLearnedCount = 0;
  let globalLearnedCount = 0;

  if (!knowledgeData || !Array.isArray(sourceColumns) || sourceColumns.length === 0) {
    return {
      mapping: updatedMapping,
      learnedOrigins,
      learnedCount: 0,
      cedantLearnedCount: 0,
      globalLearnedCount: 0,
    };
  }

  const exactLookup = new Map();
  const cleanLookup = new Map();
  const compactLookup = new Map();

  sourceColumns.forEach((col) => {
    const raw = String(col || '');
    if (!exactLookup.has(raw)) exactLookup.set(raw, col);
    const cl = cleanString(raw);
    if (cl && !cleanLookup.has(cl)) cleanLookup.set(cl, col);
    const cp = compactString(raw);
    if (cp && !compactLookup.has(cp)) compactLookup.set(cp, col);
  });

  const resolveSourceColumn = (candidateColName) => {
    if (!candidateColName) return null;
    if (exactLookup.has(candidateColName)) return exactLookup.get(candidateColName);
    const cl = cleanString(candidateColName);
    if (cl && cleanLookup.has(cl)) return cleanLookup.get(cl);
    const cp = compactString(candidateColName);
    if (cp && compactLookup.has(cp)) return compactLookup.get(cp);
    return null;
  };

  const dualPremiInfo = detectDualCededPremiumColumns(sourceColumns);
  if (
    dualPremiInfo.hasDualColumns &&
    (updatedMapping.ceded_premium_100 === dualPremiInfo.qsSourceCol ||
      updatedMapping.ceded_premium_100 === dualPremiInfo.splSourceCol)
  ) {
    delete updatedMapping.ceded_premium_100;
  }
  const usedTargetFields = new Set(
    Object.keys(updatedMapping).filter((k) => k !== 'period' && Boolean(updatedMapping[k]))
  );
  if (
    dualPremiInfo.hasDualColumns &&
    !updatedMapping.ceded_premium_100
  ) {
    usedTargetFields.add('ceded_premium_100');
  }
  const usedSourceCols = new Set(
    Object.entries(updatedMapping)
      .filter(([k, v]) => k !== 'period' && Boolean(v))
      .map(([, v]) => v)
  );

  const cedantKnowledge = knowledgeData.cedant_knowledge || {};
  const candidates = [];

  targetSchema.forEach((targetItem) => {
    const field = targetItem.dbField;
    if (!field || field === 'period') return;

    // Hanya gunakan Cedant-Specific Learned Synonyms (cedant yang sama)
    const cedantSyns = cedantKnowledge[field] || [];
    cedantSyns.forEach((entry) => {
      const matchedCol = resolveSourceColumn(entry.source);
      if (matchedCol) {
        candidates.push({
          targetKey: field,
          sourceCol: matchedCol,
          score: 1000 + Number(entry.score || 10),
          origin: 'cedant_learned',
          count: Number(entry.count || 1),
        });
      }
    });
  });

  candidates.sort((a, b) => b.score - a.score);

  for (const cand of candidates) {
    if (usedTargetFields.has(cand.targetKey)) {
      if (updatedMapping[cand.targetKey] === cand.sourceCol && !learnedOrigins[cand.targetKey]) {
        learnedOrigins[cand.targetKey] = cand.origin;
      }
      continue;
    }
    if (usedSourceCols.has(cand.sourceCol)) continue;

    updatedMapping[cand.targetKey] = cand.sourceCol;
    usedTargetFields.add(cand.targetKey);
    usedSourceCols.add(cand.sourceCol);
    learnedOrigins[cand.targetKey] = cand.origin;

    if (cand.origin === 'cedant_learned') {
      cedantLearnedCount += 1;
    } else {
      globalLearnedCount += 1;
    }
  }

  return {
    mapping: updatedMapping,
    learnedOrigins,
    learnedCount: cedantLearnedCount + globalLearnedCount,
    cedantLearnedCount,
    globalLearnedCount,
  };
}
