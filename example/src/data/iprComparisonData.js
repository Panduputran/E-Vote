/**
 * Matriks Perbandingan Format IPR vs Kolom Sumber Masing-Masing Cedant
 * Menyajikan padanan kolom baku IPR (Individual Policy Record) 
 * terhadap struktur berkas mentah masing-masing ceding company.
 */

import { CEDANTS } from '../constants/data.js';
import { CLAIM_REFERENCE as FIRE_CLAIM_REFERENCE, ACA_CLAIM_VALIDATION_FIELDS } from './claimReference.js';
import { PREMIUM_REFERENCE } from './premiumReference.js';
import { getPremiumReferenceLabel } from './premiumMappingRules.js';
import { getIprSchema } from './iprMasterData.js';

export const FIRE_CEDANTS = CEDANTS.filter(c => c.defaultCob === 'FIRE').map(c => ({
  id: c.code,
  label: c.shortName,
  fullName: c.name,
  comp_code: c.comp_code
}));

export const CREDIT_CEDANTS = CEDANTS.filter(c => c.defaultCob === 'CREDIT').map(c => ({
  id: c.code,
  label: c.shortName,
  fullName: c.name,
  comp_code: c.comp_code
}));

export const CEDANTS_COMPARISON_LIST = [
  ...FIRE_CEDANTS,
  ...CREDIT_CEDANTS
];

export function getCedantsBySheet(sheetId = 'FIRE_PREMIUM') {
  if (String(sheetId).toUpperCase().startsWith('FIRE')) {
    return FIRE_CEDANTS;
  }
  return CREDIT_CEDANTS;
}

// =========================================================================
// Cedant Original Excel Bordero Variations (ACA 1 & 2, Tripa 1 & 2, etc.)
// =========================================================================
export const EXCEL_VARIATIONS_FIRE_PREMIUM = [
  {
    id: 'wahanatata_premi', cedantCode: 'wahanatata', label: 'ASWATA Premium',
    shortLabel: 'ASWATA', cedantGroup: 'wahanatata', comp_code: 'LW001',
    sourceQuarter: 'Q3 2025', description: 'Premium mapping columns H:I (26 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'tokiomarine_premi', cedantCode: 'tokiomarine', label: 'Tokio Marine Premium',
    shortLabel: 'Tokio Marine', cedantGroup: 'tokiomarine', comp_code: 'LT031',
    sourceQuarter: 'Q1-Q4 2025', description: 'Premium mapping columns J (26 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'chinains_premi', cedantCode: 'chinains', label: 'China Taiping Premium',
    shortLabel: 'China Taiping', cedantGroup: 'chinains', comp_code: 'LC097',
    sourceQuarter: 'Q1-Q2 2025', description: 'Premium mapping columns K & S (16 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'lippo_premi', cedantCode: 'lippo', label: 'Lippo Premium',
    shortLabel: 'Lippo', cedantGroup: 'lippo', comp_code: 'LL027',
    sourceQuarter: 'Q1 2026', description: 'Premium mapping columns L:M (27 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'bintang_premi', cedantCode: 'bintang', label: 'Bintang Premium (Standard)',
    shortLabel: 'Bintang (Std)', cedantGroup: 'bintang', comp_code: 'LB025',
    sourceQuarter: 'Q2 2025', description: 'Premium mapping columns N:O (24 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'bintang_2025_premi', cedantCode: 'bintang', label: 'Bintang Premium 2025',
    shortLabel: 'Bintang 2025', cedantGroup: 'bintang', comp_code: 'LB025',
    sourceQuarter: 'PTY Q2 2025', description: 'Primary PTY Q2 2025 mapping (24 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'zurich_premi', cedantCode: 'zurich', label: 'Zurich Premium',
    shortLabel: 'Zurich', cedantGroup: 'zurich', comp_code: 'LA149',
    description: 'Premium mapping columns P (10 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'sompo_premi', cedantCode: 'sompo', label: 'Sompo Premium',
    shortLabel: 'Sompo', cedantGroup: 'sompo', comp_code: 'LB005',
    description: 'Premium mapping columns Q (12 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'brins_premi', cedantCode: 'brins', label: 'BRINS Premium',
    shortLabel: 'BRINS', cedantGroup: 'brins', comp_code: 'LB033',
    sourceQuarter: 'Q1 2025', description: 'Premium mapping columns R (10 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'allianz_2025_premi', cedantCode: 'allianz', label: 'Allianz Premium 2025',
    shortLabel: 'Allianz 2025', cedantGroup: 'allianz', comp_code: 'LA029',
    description: 'Premium mapping columns T:U (6 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'arthagraha_premi', cedantCode: 'arthagraha', label: 'Artha Graha Premium 2025',
    shortLabel: 'Artha Graha', cedantGroup: 'arthagraha', comp_code: 'LA089',
    sourceQuarter: 'Q1-Q3 2025', description: 'Premium mapping columns V:W (18 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'asei_premi', cedantCode: 'asei', label: 'ASEI (JBBODA) Premium 2025',
    shortLabel: 'ASEI 2025', cedantGroup: 'asei', comp_code: 'LA053',
    sourceQuarter: 'Q2-Q4 2025', description: 'Premium mapping columns X:Y (28 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'avrist_premi', cedantCode: 'avrist', label: 'Avrist Premium 2025',
    shortLabel: 'Avrist 2025', cedantGroup: 'avrist', comp_code: 'LS005',
    sourceQuarter: 'Q1-Q3 2025', description: 'Premium mapping columns Z:AA (5 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'bess_premi', cedantCode: 'bess', label: 'BESS Premium 2025',
    shortLabel: 'BESS (Sahabat)', cedantGroup: 'bess', comp_code: 'LB073',
    description: 'Premium mapping columns AB:AC (29 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'bhakti_premi', cedantCode: 'bhakti', label: 'Bhakti Premium 2025',
    shortLabel: 'Bhakti 2025', cedantGroup: 'bhakti', comp_code: 'LB003',
    sourceQuarter: 'Q3-Q4 2025', description: 'Premium mapping columns AD:AE (9 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'binadana_premi', cedantCode: 'binadana', label: 'Bina Dana (Oona) Premium 2025',
    shortLabel: 'Bina Dana (Oona)', cedantGroup: 'binadana', comp_code: 'LD015',
    description: 'Premium mapping columns AF:AG (9 mapped columns)', badgeTone: 'neutral'
  },
  {
    id: 'cakrawala_premi',
    cedantCode: 'cakrawala',
    label: 'Cakrawala Proteksi Premium',
    shortLabel: 'Cakrawala',
    cedantGroup: 'cakrawala',
    comp_code: 'LC134',
    sourceQuarter: '2025',
    description: 'Premium mapping columns AN:AO (29 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'candiutama_premi',
    cedantCode: 'candiutama',
    label: 'Candi Utama Premium',
    shortLabel: 'Candi Utama',
    cedantGroup: 'candiutama',
    comp_code: 'LC019',
    sourceQuarter: '2025',
    description: 'Premium mapping columns AP:AQ (28 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'bcainsurance_premi',
    cedantCode: 'bcainsurance',
    label: 'BCA Insurance (CSI) Premium',
    shortLabel: 'BCA Insurance',
    cedantGroup: 'bcainsurance',
    comp_code: 'LT118',
    sourceQuarter: '2025',
    description: 'Premium mapping columns AV:AW (19 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'sinarmas_premi',
    cedantCode: 'sinarmas',
    label: 'Sinar Mas Premium',
    shortLabel: 'Sinar Mas',
    cedantGroup: 'sinarmas',
    comp_code: 'LS039',
    sourceQuarter: '2025',
    description: 'Premium mapping columns AX:AY (20 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'jasindo_premi',
    cedantCode: 'jasindo',
    label: 'Jasindo Premium',
    shortLabel: 'Jasindo',
    cedantGroup: 'jasindo',
    comp_code: 'LJ005',
    sourceQuarter: 'Q2 2025',
    description: 'Premium mapping columns AZ:BA (24 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'jasaraharjaputera_premi',
    cedantCode: 'jasaraharjaputera',
    label: 'Jasaraharja Putera Premium',
    shortLabel: 'Jasa R.P',
    cedantGroup: 'jasaraharjaputera',
    comp_code: 'LJ049',
    sourceQuarter: '2025',
    description: 'Premium mapping columns BB:BC (21 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'etiqa_premi',
    cedantCode: 'etiqa',
    label: 'Etiqa Premium',
    shortLabel: 'Etiqa',
    cedantGroup: 'etiqa',
    comp_code: 'LA061',
    sourceQuarter: 'Q2 2025',
    description: 'Premium mapping columns BD:BE (19 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'fpg_premi',
    cedantCode: 'fpg',
    label: 'FPG Insurance Premium',
    shortLabel: 'FPG',
    cedantGroup: 'fpg',
    comp_code: 'LI023',
    sourceQuarter: 'Q3 2025',
    description: 'Premium mapping columns BF:BG (10 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'gegii_premi',
    cedantCode: 'gegii',
    label: 'Great Eastern Premium',
    shortLabel: 'Great Eastern',
    cedantGroup: 'gegii',
    comp_code: 'LG077',
    sourceQuarter: '2025',
    description: 'Premium mapping columns BH:BI (10 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'hartaaman_premi',
    cedantCode: 'hartaaman',
    label: 'Harta Aman Pratama Premium',
    shortLabel: 'Harta Aman',
    cedantGroup: 'hartaaman',
    comp_code: 'LH007',
    sourceQuarter: '2025',
    description: 'Premium mapping columns BJ:BK (28 mapped columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'tripakarta_1',
    cedantCode: 'tripakarta',
    label: 'Tripakarta Variant 1',
    shortLabel: 'Tripa (Var 1)',
    cedantGroup: 'tripakarta',
    comp_code: 'LT043',
    sourceQuarter: 'Q2 & Q4 2025',
    description: 'Source Bordereau: Q2 2025 & Q4 2025 (Standard 37 Columns)',
    badgeTone: 'brand'
  },
  {
    id: 'tripakarta_2',
    cedantCode: 'tripakarta',
    label: 'Tripakarta Variant 2',
    shortLabel: 'Tripa (Var 2)',
    cedantGroup: 'tripakarta',
    comp_code: 'LT043',
    sourceQuarter: 'Q3 2025',
    description: 'Source Bordereau: Q3 2025 (Empty Column #5 after POLICY NUMBER)',
    badgeTone: 'brand'
  },
  {
    id: 'aca_1',
    cedantCode: 'aca',
    label: 'ACA Variant 1',
    shortLabel: 'ACA (Var 1)',
    cedantGroup: 'aca',
    comp_code: 'LC011',
    sourceQuarter: 'Q1, Q2, Q3 2024',
    description: 'Source Bordereau: Q1, Q2, Q3 2024 (21 Standard Core Columns)',
    badgeTone: 'neutral'
  },
  {
    id: 'aca_2',
    cedantCode: 'aca',
    label: 'ACA Variant 2',
    shortLabel: 'ACA (Var 2)',
    cedantGroup: 'aca',
    comp_code: 'LC011',
    sourceQuarter: 'Q4 2024',
    description: 'Source Bordereau: Q4 2024 (22 Columns - Renamed Headers & Trailing BLANK)',
    badgeTone: 'neutral'
  },
  {
    id: 'buanaindependent_premi_qs',
    cedantCode: 'buanaindependent',
    label: 'Buana Indep Premium (Sheet QS)',
    shortLabel: 'Buana (Sheet QS)',
    cedantGroup: 'buanaindependent',
    comp_code: 'LB039',
    sourceSheet: 'Sheet QS',
    description: 'Premium Bordereau: Sheet QS (Quota Share Treaty - premium_reinsurer_share_qs)',
    badgeTone: 'neutral'
  },
  {
    id: 'buanaindependent_premi_spl',
    cedantCode: 'buanaindependent',
    label: 'Buana Indep Premium (Sheet SPL)',
    shortLabel: 'Buana (Sheet SPL)',
    cedantGroup: 'buanaindependent',
    comp_code: 'LB039',
    sourceSheet: 'Sheet SPL / Surplus',
    description: 'Premium Bordereau: Sheet SPL (Surplus Treaty - premium_reinsurer_share_spl)',
    badgeTone: 'neutral'
  },
  {
    id: 'askrida_1',
    cedantCode: 'askrida',
    label: 'Askrida 1 (Standard)',
    shortLabel: 'Askrida 1 (Std)',
    cedantGroup: 'askrida',
    comp_code: 'LA015',
    description: 'Standard Policy Underwriting Format (Askrida)',
    badgeTone: 'neutral'
  },
  {
    id: 'askrida_2',
    cedantCode: 'askrida',
    label: 'Askrida 2 (Consortium)',
    shortLabel: 'Askrida 2 (Kon)',
    cedantGroup: 'askrida',
    comp_code: 'LA015',
    description: 'Consortium Policy Summary Format (Askrida)',
    badgeTone: 'neutral'
  },
  {
    id: 'marsh_re',
    cedantCode: 'marsh',
    label: 'Marsh Re (Broker Slip)',
    shortLabel: 'Marsh Re',
    cedantGroup: 'marsh',
    comp_code: 'BR002',
    description: 'Marsh Re Broker Bordereau Slip Format',
    badgeTone: 'neutral'
  }
];

export const EXCEL_VARIATIONS_FIRE_CLAIM = [
  {
    id: 'tripakarta_claim',
    cedantCode: 'tripakarta',
    label: 'Tripakarta Claims (2025)',
    shortLabel: 'Tripa Claims',
    cedantGroup: 'tripakarta',
    comp_code: 'LT043',
    sourceQuarter: '2025',
    description: 'IPR Claim Mapping: Tripakarta Q4 2025; REGISTER NO. retained as Non-IPR',
    badgeTone: 'brand'
  },
  {
    id: 'aca_claim',
    cedantCode: 'aca',
    label: 'ACA Claims',
    shortLabel: 'ACA Claims',
    cedantGroup: 'aca',
    comp_code: 'LC011',
    sourceQuarter: '2024',
    description: 'IPR Claim Mapping: ACA Q4 2024; reinsurer share populated via validation',
    badgeTone: 'neutral'
  },
  {
    id: 'buanaindependent_claim_qs',
    cedantCode: 'buanaindependent',
    label: 'Buana Indep Claims (Sheet QS)',
    shortLabel: 'Buana Claims (QS)',
    cedantGroup: 'buanaindependent',
    comp_code: 'LB039',
    sourceSheet: 'Sheet QS',
    description: 'Claim Bordereau: Sheet QS (spreading_of_claim_qs, treaty_type=QS)',
    badgeTone: 'neutral'
  },
  {
    id: 'buanaindependent_claim_spl',
    cedantCode: 'buanaindependent',
    label: 'Buana Indep Claims (Sheet SPL)',
    shortLabel: 'Buana Claims (SPL)',
    cedantGroup: 'buanaindependent',
    comp_code: 'LB039',
    sourceSheet: 'Sheet SPL / Surplus',
    description: 'Claim Bordereau: Sheet SPL (spreading_of_claim_surplus, treaty_type=SPL)',
    badgeTone: 'neutral'
  },
  {
    id: 'askrida_claim',
    cedantCode: 'askrida',
    label: 'Askrida Claims',
    shortLabel: 'Askrida Claims',
    cedantGroup: 'askrida',
    comp_code: 'LA015',
    description: 'Askrida Claim Bordereau (claim_reff_number, paid_claims_indore_share)',
    badgeTone: 'neutral'
  }
];

export const EXCEL_VARIATIONS_CREDIT_PREMIUM = [];
export const EXCEL_VARIATIONS_CREDIT_CLAIM = [];

// Backwards compatibility aliases
export const EXCEL_VARIATIONS_FIRE = EXCEL_VARIATIONS_FIRE_PREMIUM;
export const EXCEL_VARIATIONS_CREDIT = EXCEL_VARIATIONS_CREDIT_PREMIUM;

export function getExcelVariationsBySheet(sheetId = 'FIRE_PREMIUM') {
  const normalized = String(sheetId || '').toUpperCase().trim();
  if (normalized === 'FIRE_PREMIUM') return EXCEL_VARIATIONS_FIRE_PREMIUM;
  if (normalized === 'FIRE_CLAIM') return EXCEL_VARIATIONS_FIRE_CLAIM;
  if (normalized === 'CREDIT_PREMIUM') return EXCEL_VARIATIONS_CREDIT_PREMIUM;
  if (normalized === 'CREDIT_CLAIM') return EXCEL_VARIATIONS_CREDIT_CLAIM;
  
  if (normalized.startsWith('FIRE')) return EXCEL_VARIATIONS_FIRE_PREMIUM;
  return EXCEL_VARIATIONS_CREDIT_PREMIUM;
}

const FIRE_VARIATION_SPECIALIZATIONS = {
  aca_2: {
    no: "ID",
    cob: "Class of Business",
    policy_number: "PolicyNo",
    certificate_number: "ID",
    insured_name: "Name",
    insured_affiliation: "REINSURED",
    period_start: "Sdate",
    period_end: "EDate",
    uw_year: "TreatyYear",
    coverage: "SubClass",
    policy_type: "TreatyType",
    currency: "Currency",
    tsi_100_percent: "TSI 100%",
    cedant_share_percent: "Ourshare",
    cedant_share_amount: "Exposure",
    premium_100_percent: "Premium",
    discount: "Commission",
    premium_net_rate: "Net",
    occupation: "ObjekInfo01",
    location: "ObjekInfo02",
    is_endorsement: "Endorsement",
    endorsement_effective_date: "SDATE Master Policy",
  },
  tripakarta_2: {
    no: "No",
    cob: "COB",
    policy_number: "POLICY NUMBER",
    insured_affiliation: "REINSURED",
    insured_name: "INSURED NAME",
    uw_year: "UW YEAR",
    currency: "CURRENCY",
    si_md_building: "BREAKDOWN OF SI - MD/Building",
    si_machinery: "BREAKDOWN OF SI - MB",
    si_stock: "BREAKDOWN OF SI - STOCK",
    si_tpl: "BREAKDOWN OF SI - TPL",
    si_bi: "BREAKDOWN OF SI - BI",
    si_others: "BREAKDOWN OF SI - OTHER",
    tsi_100_percent: "100% TSI",
    basis_of_indemnity: "BASIS OF INDEMNITY",
    occupation_code: "OCCUPATION CODE",
    occupation: "OCCUPATION",
    location: "LOCATION",
    period_start: "PERIOD OF INSURANCE - START",
    period_end: "PERIOD OF INSURANCE - END",
    source_business: "SOURCE (DIRECT/COINS/INWARD FAC.)",
    cedant_share_percent: "CEDANT'S SHARE",
    risk_or: "SPREADING OF RISK - OR",
    risk_qs: "SPREADING OF RISK - QS",
    risk_spl: "SPREADING OF RISK - SURPLUS",
    risk_others: "SPREADING OF RISK - OTHERS",
    premium_100_percent: "100% Premium",
    premium_gross_rate: "Premium Rate",
    ceded_premium_100: "Premi QS",
    discount: "Comm QS",
    our_share_percent: "% Marsh Re",
    our_share_premium: "Premium QS (Marsh Re Share)",
    indonesia_re_share_premium: "Premium QS (Marsh Re Share)",
    note: "NOTE",
    special_acceptance_desc: "REMARKS",
    claim_amount: "CLAIM 100%",
    our_share_claim: "CLAIM (MARSH RE SHARE)",
    date_of_loss: "DATE OF LOSS",
    cause_of_loss: "CAUSE OF LOSS"
  },
  buanaindependent_premi_qs: {
    policy_type: "Sheet QS",
    ceded_premium_100: "premium_reinsurer_share_qs",
    indonesia_re_share_premium: "premium_reinsurer_share_qs",
    risk_qs: "spreading_of_risk_qs",
    risk_spl: "-"
  },
  buanaindependent_premi_spl: {
    policy_type: "Sheet SPL / Surplus",
    ceded_premium_100: "-",
    indonesia_re_share_premium: "premium_reinsurer_share_spl",
    risk_qs: "-",
    risk_spl: "spreading_of_risk_surplus"
  },
  buanaindependent_2: {
    no: "no_urut",
    cob: "lini_bisnis",
    policy_number: "nomor_polis",
    insured_name: "nama_tertanggung",
    period_start: "tgl_mulai",
    period_end: "tgl_akhir",
    sum_insured: "nilai_pertanggungan",
    gross_premium: "premi_bruto",
    our_share_percentage: "porsi_reasuransi",
    our_share_tsi: "tsi_reasuransi",
    our_share_premium: "premi_reasuransi",
    interest_insured: "objek_pertanggungan",
    location: "lokasi_risiko",
    city: "kota",
    postal_code: "kode_pos",
    claim_amount: "nilai_klaim_bruto",
    our_share_claim: "klaim_reasuransi",
    date_of_loss: "tgl_kejadian",
    cause_of_loss: "penyebab_klaim"
  },
  askrida_2: {
    no: "no_urut",
    cob: "okupasi",
    policy_number: "no_polis",
    certificate_number: "no_sertifikat",
    insured_name: "nama_peserta",
    period_start: "awal_pertanggungan",
    period_end: "akhir_pertanggungan",
    sum_insured: "uang_pertanggungan",
    gross_premium: "premi_pokok",
    our_share_percentage: "persen_share",
    our_share_tsi: "up_reasuransi",
    our_share_premium: "premi_reasuransi",
    interest_insured: "keterangan_okupasi",
    location: "alamat_objek",
    city: "kota_objek",
    postal_code: "kodepos",
    claim_amount: "beban_klaim",
    our_share_claim: "beban_klaim_reas",
    date_of_loss: "tgl_kerugian",
    cause_of_loss: "sebab_kerusakan"
  },
  marsh_re: {
    no: "No",
    cob: "COB",
    policy_number: "POLICY NUMBER",
    insured_name: "INSURED NAME",
    period_start: "PERIOD OF INSURANCE - START",
    period_end: "PERIOD OF INSURANCE - END",
    sum_insured: "TSI 100%",
    gross_premium: "PREMIUM 100%",
    our_share_percentage: "SHARE %",
    our_share_tsi: "MARSH RE SHARE - TSI",
    our_share_premium: "MARSH RE SHARE - PREMIUM",
    interest_insured: "INTEREST INSURED",
    location: "RISK LOCATION",
    city: "CITY",
    postal_code: "POSTAL CODE",
    original_currency: "CURRENCY",
    claim_amount: "CLAIM AMOUNT 100%",
    our_share_claim: "MARSH RE SHARE - CLAIM",
    date_of_loss: "DATE OF LOSS",
    cause_of_loss: "CAUSE OF LOSS",
  }
};

const FIRE_CLAIM_VARIATION_SPECIALIZATIONS = {
  buanaindependent_claim_qs: {
    claim_qs: "spreading_of_claim_qs",
    claim_spl: "-",
    paid_claims_indore_share: "paid_claims_treaty_share",
    os_claims_indore_share: "outstanding_claims_treaty_share",
    type_of_loss: "Sheet QS",
    policy_type: "QS"
  },
  buanaindependent_claim_spl: {
    claim_qs: "-",
    claim_spl: "spreading_of_claim_surplus",
    paid_claims_indore_share: "paid_claims_treaty_share",
    os_claims_indore_share: "outstanding_claims_treaty_share",
    type_of_loss: "Sheet SPL",
    policy_type: "SPL"
  },
  tripakarta_claim: {
    claim_md_building: "BREAKDOWN OF CLAIM - MD/Building",
    claim_machinery: "BREAKDOWN OF CLAIM - MB",
    claim_stock: "BREAKDOWN OF CLAIM - STOCK",
    claim_tpl: "BREAKDOWN OF CLAIM - TPL",
    claim_bi: "BREAKDOWN OF CLAIM - BI",
    claim_other: "BREAKDOWN OF CLAIM - OTHER",
    claim_others: "spreading_of_claim_others",
    paid_claims_reins_share: "claim_qs_marsh_re_share",
    os_claims_reins_share: "os_claims_marsh_re_share",
    remarks: "note"
  },
  aca_claim: {
    coverage_affected: "class_of_business",
    type_of_loss: "claim_event",
    paid_claims_reins_share: "reinsurance_claim",
    object_info_1: "object_info_1",
    object_info_2: "object_info_2"
  }
};

export function getExcelColumnForVariation(row, variationId, sheetId = 'FIRE_PREMIUM') {
  if (!row) return '-';
  if (String(sheetId).toUpperCase().trim() === 'FIRE_PREMIUM' && PREMIUM_REFERENCE[variationId]) {
    return getPremiumReferenceLabel(variationId, row.dbField);
  }
  if (String(sheetId).toUpperCase().trim() === 'FIRE_CLAIM' && FIRE_CLAIM_REFERENCE[variationId]) {
    if (variationId === 'aca_claim' && ACA_CLAIM_VALIDATION_FIELDS.has(row.dbField)) return '';
    return FIRE_CLAIM_REFERENCE[variationId][row.dbField] || '-';
  }
  if (row.excelVariations && row.excelVariations[variationId]) {
    return row.excelVariations[variationId];
  }

  const normSheet = String(sheetId || '').toUpperCase().trim();
  const isClaim = normSheet.includes('CLAIM');
  const isCredit = normSheet.startsWith('CREDIT');
  if (isCredit) return '-';
  const fieldKey = row.dbField ? String(row.dbField).toLowerCase() : '';

  // 1. Cek Spesialisasi berdasarkan kuadran
  if (!isCredit && !isClaim) {
    if (FIRE_VARIATION_SPECIALIZATIONS[variationId]?.[fieldKey]) {
      return FIRE_VARIATION_SPECIALIZATIONS[variationId][fieldKey];
    }
  } else if (!isCredit && isClaim) {
    if (FIRE_CLAIM_VARIATION_SPECIALIZATIONS[variationId]?.[fieldKey]) {
      return FIRE_CLAIM_VARIATION_SPECIALIZATIONS[variationId][fieldKey];
    }
  }

  // 2. Direct Variation Mappings for FIRE - PREMIUM
  if (variationId === 'tripakarta_1' || variationId === 'tripakarta_2') {
    return row.cedants?.tripakarta || '-';
  }
  if (variationId === 'aca_1') return row.cedants?.aca || '-';
  if (variationId === 'aca_2') return FIRE_VARIATION_SPECIALIZATIONS.aca_2?.[fieldKey] || row.cedants?.aca || '-';
  if (variationId === 'buanaindependent_premi_qs' || variationId === 'buanaindependent_premi_spl' || variationId === 'buanaindependent_1' || variationId === 'buanaindependent_2') {
    return row.cedants?.buanaindependent || '-';
  }
  if (variationId === 'askrida_1' || variationId === 'askrida_2') {
    return FIRE_VARIATION_SPECIALIZATIONS.askrida_2?.[fieldKey] || row.cedants?.askrida || '-';
  }
  if (variationId === 'marsh_re') {
    return FIRE_VARIATION_SPECIALIZATIONS.marsh_re?.[fieldKey] || (row.cedants?.tripakarta ? (row.iprLabel || '-') : '-');
  }

  // 3. Direct Variation Mappings for FIRE - CLAIM
  if (variationId === 'tripakarta_claim') {
    return row.cedants?.tripakarta || '-';
  }
  if (variationId === 'aca_claim') {
    return row.cedants?.aca || '-';
  }
  if (variationId === 'buanaindependent_claim_qs' || variationId === 'buanaindependent_claim_spl') {
    return row.cedants?.buanaindependent || '-';
  }
  if (variationId === 'askrida_claim') {
    return row.cedants?.askrida || '-';
  }

  return row.cedants?.[variationId] || '-';
}

const IPR_COMPARISON_ROWS = {
  // =========================================================================
  // 1. FIRE - PREMIUM (51 Standard Attributes)
  // =========================================================================
  FIRE_PREMIUM: [
    {
      no: 1,
      dbField: "no",
      description: "Sequential record registration number",
      cedants: {
        aca: "id",
        tripakarta: "no",
        buanaindependent: "no",
        askrida: "no",
        jamkridajabar: "no",
        jakrejabar: "no"
      }
    },
    {
      no: 2,
      dbField: "cob",
      description: "Class of Business (Insurance line / occupancy category)",
      cedants: {
        aca: "class_of_business",
        tripakarta: "cob",
        buanaindependent: "cob_type_of_cover",
        askrida: "cob",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 3,
      dbField: "policy_number",
      description: "Master insurance policy number",
      cedants: {
        aca: "policyno",
        tripakarta: "policy_number",
        buanaindependent: "policy_number",
        askrida: "policy_number",
        jamkridajabar: "nomor_sp",
        jakrejabar: "nomor_sp"
      }
    },
    {
      no: 4,
      dbField: "certificate_number",
      description: "Certificate or participant identification number",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "nomor_pengajuan",
        jakrejabar: "nomor_pengajuan"
      }
    },
    {
      no: 5,
      dbField: "insured_name",
      description: "Full name of the insured or borrower",
      cedants: {
        aca: "name",
        tripakarta: "insured_name",
        buanaindependent: "insured_name",
        askrida: "insured_name",
        jamkridajabar: "nama",
        jakrejabar: "nama"
      }
    },
    {
      no: 6,
      dbField: "insured_affiliation",
      description: "Insured affiliation or lending bank name",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "nama_bank_tertanggung",
        jamkridajabar: "bank",
        jakrejabar: "bank"
      }
    },
    {
      no: 7,
      dbField: "period_start",
      description: "Policy inception date",
      cedants: {
        aca: "sdate",
        tripakarta: "period_of_insurance_start",
        buanaindependent: "period_of_insurance_start",
        askrida: "period_of_insurance_start",
        jamkridajabar: "tgl_realisasi",
        jakrejabar: "tgl_realisasi"
      }
    },
    {
      no: 8,
      dbField: "period_end",
      description: "Policy expiry date",
      cedants: {
        aca: "edate",
        tripakarta: "period_of_insurance_end",
        buanaindependent: "period_of_insurance_end",
        askrida: "period_of_insurance_end",
        jamkridajabar: "tgl_jatuh_tempo",
        jakrejabar: "tgl_jatuh_tempo"
      }
    },
    {
      no: 9,
      dbField: "uw_year",
      description: "Underwriting year / treaty year",
      cedants: {
        aca: "treatyyear",
        tripakarta: "uw_year",
        buanaindependent: "uw_year",
        askrida: "uw_year",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 10,
      dbField: "coverage",
      description: "Coverage type or insurance scheme",
      cedants: {
        aca: "type_of_cover",
        tripakarta: "cob",
        buanaindependent: "cob_type_of_cover",
        askrida: "cob",
        jamkridajabar: "skim",
        jakrejabar: "skim"
      }
    },
    {
      no: 11,
      dbField: "policy_type",
      description: "Treaty arrangement or policy type",
      cedants: {
        aca: "treatytype",
        tripakarta: "-",
        buanaindependent: "treaty_type (QS / SPL)",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 12,
      dbField: "currency",
      description: "Transaction currency (IDR, USD, etc.)",
      cedants: {
        aca: "currency",
        tripakarta: "currency",
        buanaindependent: "currency",
        askrida: "currency",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 13,
      dbField: "si_md_building",
      description: "Sum insured for building / material damage",
      cedants: {
        aca: "-",
        tripakarta: "breakdown_of_si_md_building",
        buanaindependent: "breakdown_of_si_md_building",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 14,
      dbField: "si_machinery",
      description: "Sum insured for machinery and equipment",
      cedants: {
        aca: "-",
        tripakarta: "mb",
        buanaindependent: "mb",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 15,
      dbField: "si_stock",
      description: "Sum insured for inventory and stock",
      cedants: {
        aca: "-",
        tripakarta: "stock",
        buanaindependent: "stock",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 16,
      dbField: "si_tpl",
      description: "Sum insured for third-party liability (TPL)",
      cedants: {
        aca: "-",
        tripakarta: "tpl",
        buanaindependent: "tpl",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 17,
      dbField: "si_bi",
      description: "Sum insured for business interruption (BI)",
      cedants: {
        aca: "-",
        tripakarta: "bi",
        buanaindependent: "bi",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 18,
      dbField: "si_others",
      description: "Sum insured for other insured interests",
      cedants: {
        aca: "-",
        tripakarta: "other",
        buanaindependent: "other",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 19,
      dbField: "tsi_100_percent",
      description: "100% Total Sum Insured (TSI) or credit limit",
      cedants: {
        aca: "tsi_100",
        tripakarta: "tsi_100",
        buanaindependent: "tsi_100",
        askrida: "nilai_pertanggungan",
        jamkridajabar: "plafond_kredit",
        jakrejabar: "plafond_kredit"
      }
    },
    {
      no: 20,
      dbField: "basis_of_indemnity",
      description: "Basis of indemnity or guaranteed coverage basis",
      cedants: {
        aca: "-",
        tripakarta: "basis_of_indemnity",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "nilai_penjaminan",
        jakrejabar: "nilai_penjaminan"
      }
    },
    {
      no: 21,
      dbField: "pml_amount",
      description: "Probable / Estimated Maximum Loss (PML/EML) amount",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "100_reinsurer_sum_insured",
        jamkridajabar: "nilai_penjaminan_regaransi",
        jakrejabar: "nilai_penjaminan_regaransi"
      }
    },
    {
      no: 22,
      dbField: "pml_percentage",
      description: "Probable Maximum Loss percentage (PML %)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "persentase_premi_disesikan_qs",
        jakrejabar: "persentase_premi_disesikan_qs"
      }
    },
    {
      no: 23,
      dbField: "eq_zone",
      description: "Earthquake risk zone",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 24,
      dbField: "occupation_code",
      description: "Occupancy risk code (regulatory tariff schedule)",
      cedants: {
        aca: "-",
        tripakarta: "occupation_code",
        buanaindependent: "occupation_code",
        askrida: "-",
        jamkridajabar: "sektor",
        jakrejabar: "sektor"
      }
    },
    {
      no: 25,
      dbField: "occupation",
      description: "Occupancy description or business activity",
      cedants: {
        aca: "objekinfo01",
        tripakarta: "occupation",
        buanaindependent: "occupation",
        askrida: "-",
        jamkridajabar: "sektor",
        jakrejabar: "sektor"
      }
    },
    {
      no: 26,
      dbField: "location",
      description: "Insured risk address or physical location",
      cedants: {
        aca: "objekinfo02",
        tripakarta: "location",
        buanaindependent: "location",
        askrida: "-",
        jamkridajabar: "alamat",
        jakrejabar: "alamat"
      }
    },
    {
      no: 27,
      dbField: "zip_code",
      description: "Postal / ZIP code of the insured risk",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "zip_code",
        askrida: "-",
        jamkridajabar: "kota",
        jakrejabar: "kota"
      }
    },
    {
      no: 28,
      dbField: "latitude",
      description: "Latitude coordinate of the risk location",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 29,
      dbField: "longitude",
      description: "Longitude coordinate of the risk location",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 30,
      dbField: "construction_class",
      description: "Building construction class (Class 1, 2, or 3)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 31,
      dbField: "source_business",
      description: "Business source (Direct, Co-insurance, or Inward Facultative)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "source_direct_coins_inward_fac",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 32,
      dbField: "is_endorsement",
      description: "Policy endorsement indicator (Yes / No)",
      cedants: {
        aca: "endorsement",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 33,
      dbField: "endorsement_effective_date",
      description: "Effective date of policy endorsement",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 34,
      dbField: "endorsement_description",
      description: "Endorsement amendment description",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 35,
      dbField: "cedant_share_percent",
      description: "Ceding company retention share (%)",
      cedants: {
        aca: "ourshare",
        tripakarta: "cedant_s_share",
        buanaindependent: "cedants_share",
        askrida: "-",
        jamkridajabar: "persentase_premi_riureins",
        jakrejabar: "persentase_premi_riureins"
      }
    },
    {
      no: 36,
      dbField: "cedant_share_amount",
      description: "Ceding company share exposure amount",
      cedants: {
        aca: "exposure",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 37,
      dbField: "total_coinsurance_panels",
      description: "Co-insurance panel breakdown",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 38,
      dbField: "risk_or",
      description: "Own Retention (OR) risk allocation",
      cedants: {
        aca: "-",
        tripakarta: "spreading_of_risk_or",
        buanaindependent: "spreading_of_risk_or",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 39,
      dbField: "risk_qs",
      description: "Quota Share (QS) treaty risk allocation",
      cedants: {
        aca: "-",
        tripakarta: "qs",
        buanaindependent: "spreading_of_risk_qs",
        askrida: "-",
        jamkridajabar: "persentase_premi_disesikan_qs",
        jakrejabar: "persentase_premi_disesikan_qs"
      }
    },
    {
      no: 40,
      dbField: "risk_spl",
      description: "Surplus (SPL) treaty risk allocation",
      cedants: {
        aca: "-",
        tripakarta: "surplus",
        buanaindependent: "spreading_of_risk_surplus",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 41,
      dbField: "risk_others",
      description: "Other facility or facultative risk allocation",
      cedants: {
        aca: "-",
        tripakarta: "others",
        buanaindependent: "spreading_of_risk_others",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 42,
      dbField: "premium_100_percent",
      description: "100% gross original premium",
      cedants: {
        aca: "premium",
        tripakarta: "premium_100",
        buanaindependent: "premium_100",
        askrida: "premi_original",
        jamkridajabar: "ijp",
        jakrejabar: "ijp"
      }
    },
    {
      no: 43,
      dbField: "premium_gross_rate",
      description: "Gross premium rate",
      cedants: {
        aca: "-",
        tripakarta: "premium_rate",
        buanaindependent: "premium_rate",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 44,
      dbField: "discount",
      description: "Reinsurance commission or discount",
      cedants: {
        aca: "commission",
        tripakarta: "comm_qs",
        buanaindependent: "-",
        askrida: "100_reinsurer_ri_comm",
        jamkridajabar: "fee_agenbroker",
        jakrejabar: "fee_agenbroker"
      }
    },
    {
      no: 45,
      dbField: "first_loss_scale",
      description: "First-loss scale (when applicable)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 46,
      dbField: "premium_net_rate",
      description: "Net premium rate",
      cedants: {
        aca: "net",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "100_reinsurer_netto",
        jamkridajabar: "ijp_netto",
        jakrejabar: "ijp_netto"
      }
    },
    {
      no: 47,
      dbField: "ceded_premium_100",
      description: "100% ceded treaty premium",
      cedants: {
        aca: "production",
        tripakarta: "-",
        buanaindependent: "premium_reinsurer_share_qs",
        askrida: "premi_reinsurer_share",
        jamkridajabar: "ijp_regaransi",
        jakrejabar: "ijp_regaransi"
      },
      mappingRule: {
        tripakarta: "Dikosongkan pada kolom IPR (ceded_premium_100 = NULL); nilai premi treaty dipisahkan secara eksklusif ke kolom Non-IPR premi_qs atau premi_spl sesuai jenis sesi per baris."
      }
    },
    {
      no: 48,
      dbField: "indonesia_re_share_premium",
      description: "Ceded premium — Indonesia Re share",
      cedants: {
        aca: "-",
        tripakarta: "marsh_re",
        buanaindependent: "premium_reinsurer_share_spl",
        askrida: "premi_indore_share",
        jamkridajabar: "ijp_riu",
        jakrejabar: "ijp_riu"
      }
    },
    {
      no: 49,
      dbField: "special_acceptance",
      description: "Special acceptance indicator (Yes / No)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "new_renewal",
        askrida: "-",
        jamkridajabar: "checker",
        jakrejabar: "checker"
      }
    },
    {
      no: 50,
      dbField: "special_acceptance_desc",
      description: "Special acceptance reason or subjectivities",
      cedants: {
        aca: "-",
        tripakarta: "remarks",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "bordero",
        jakrejabar: "bordero"
      }
    },
    {
      no: 51,
      dbField: "note",
      description: "Additional bordereau transaction notes",
      cedants: {
        aca: "-",
        tripakarta: "note",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    }
  ],

  // =========================================================================
  // 2. FIRE - CLAIM (43 Standard Attributes)
  // =========================================================================
  FIRE_CLAIM: [
    {
      no: 1,
      dbField: "no",
      description: "Sequential claim registration number",
      cedants: {
        aca: "claim_no",
        tripakarta: "no",
        buanaindependent: "no",
        askrida: "no",
        jamkridajabar: "no",
        jakrejabar: "no"
      }
    },
    {
      no: 2,
      dbField: "cob",
      description: "Lini Bisnis Objek Claims (Property / Fire)",
      cedants: {
        aca: "class_of_business",
        tripakarta: "cob",
        buanaindependent: "cob_type_of_cover",
        askrida: "cob",
        jamkridajabar: "cob_type_of_cover",
        jakrejabar: "cob_type_of_cover"
      }
    },
    {
      no: 3,
      dbField: "claim_ref_number",
      description: "Cedant claim reference or dossier number",
      cedants: {
        aca: "claim_no",
        tripakarta: "register_no",
        buanaindependent: "claim_reff_no",
        askrida: "claim_reff_number",
        jamkridajabar: "id_terjamin",
        jakrejabar: "id_terjamin"
      }
    },
    {
      no: 4,
      dbField: "policy_number",
      description: "Underlying master policy number",
      cedants: {
        aca: "policy_number",
        tripakarta: "policy_number",
        buanaindependent: "policy_number",
        askrida: "policy_number",
        jamkridajabar: "policy_number",
        jakrejabar: "policy_number"
      }
    },
    {
      no: 5,
      dbField: "certificate_number",
      description: "Participant certificate number",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "reff_of_no_bordereaux",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 6,
      dbField: "reff_bordereaux_premium",
      description: "Reference number of the underlying premium bordereau",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "reff_of_no_bordereaux",
        jamkridajabar: "cession_period",
        jakrejabar: "cession_period"
      }
    },
    {
      no: 7,
      dbField: "insured_name",
      description: "Name of the insured claimant",
      cedants: {
        aca: "-",
        tripakarta: "insured_name",
        buanaindependent: "insured_name",
        askrida: "insured_name",
        jamkridajabar: "insured_name",
        jakrejabar: "insured_name"
      }
    },
    {
      no: 8,
      dbField: "period_start",
      description: "Policy coverage start date",
      cedants: {
        aca: "period_of_insurance_start",
        tripakarta: "period_of_insurance_start",
        buanaindependent: "period_of_insurance_start",
        askrida: "period_of_insurance_start",
        jamkridajabar: "period_of_insurance_start",
        jakrejabar: "period_of_insurance_start"
      }
    },
    {
      no: 9,
      dbField: "period_end",
      description: "Policy coverage end date",
      cedants: {
        aca: "period_of_insurance_end",
        tripakarta: "period_of_insurance_end",
        buanaindependent: "period_of_insurance_end",
        askrida: "period_of_insurance_end",
        jamkridajabar: "period_of_insurance_end",
        jakrejabar: "period_of_insurance_end"
      }
    },
    {
      no: 10,
      dbField: "uw_year",
      description: "Underwriting / treaty year",
      cedants: {
        aca: "treaty_year",
        tripakarta: "uw_year",
        buanaindependent: "uw_year",
        askrida: "uw_year",
        jamkridajabar: "uw_year",
        jakrejabar: "uw_year"
      }
    },
    {
      no: 11,
      dbField: "occupation_code",
      description: "Occupancy code of the claimed risk",
      cedants: {
        aca: "-",
        tripakarta: "occupation_code",
        buanaindependent: "occupation_code",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 12,
      dbField: "occupation",
      description: "Occupancy description of the claimed risk",
      cedants: {
        aca: "object_info_1",
        tripakarta: "occupation",
        buanaindependent: "occupation",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 13,
      dbField: "location",
      description: "Physical location of the loss event",
      cedants: {
        aca: "object_info_2",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 14,
      dbField: "zip_code",
      description: "Postal / ZIP code of the loss location",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "zip_code",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 15,
      dbField: "latitude",
      description: "Latitude coordinate of the risk location",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 16,
      dbField: "longitude",
      description: "Longitude coordinate of the risk location",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 17,
      dbField: "date_of_loss",
      description: "Date of loss (DOL)",
      cedants: {
        aca: "date_of_loss",
        tripakarta: "dol",
        buanaindependent: "dol",
        askrida: "date_of_loss",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 18,
      dbField: "settled_date",
      description: "Claim settlement / payment date",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 19,
      dbField: "proximate_cause",
      description: "Proximate cause of loss",
      cedants: {
        aca: "claim_event",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 20,
      dbField: "cause_of_loss",
      description: "Cause of loss (Fire, Flood, Earthquake, etc.)",
      cedants: {
        aca: "cause_of_loss",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "cause_of_loss",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 21,
      dbField: "coverage_affected",
      description: "Coverage section affected by the loss",
      cedants: {
        aca: "class_of_business",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 22,
      dbField: "currency",
      description: "Claim settlement currency",
      cedants: {
        aca: "-",
        tripakarta: "curr",
        buanaindependent: "curr",
        askrida: "currency",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 23,
      dbField: "claim_md_building",
      description: "Claim breakdown — Material Damage / Building",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 24,
      dbField: "claim_machinery",
      description: "Claim breakdown — Machinery Breakdown",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 25,
      dbField: "claim_stock",
      description: "Claim breakdown — Stock / Inventory",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 26,
      dbField: "claim_tpl",
      description: "Claim breakdown — Third-Party Liability (TPL)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 27,
      dbField: "claim_bi",
      description: "Claim breakdown — Business Interruption (BI)",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 28,
      dbField: "claim_other",
      description: "Claim breakdown — Other insured items",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 29,
      dbField: "claim_adjuster_fee",
      description: "Loss adjuster fee",
      cedants: {
        aca: "-",
        tripakarta: "-",
        buanaindependent: "-",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 30,
      dbField: "total_incurred_claim_100",
      description: "100% total incurred claim amount",
      cedants: {
        aca: "claim_amount_100",
        tripakarta: "claim_100",
        buanaindependent: "claim_100",
        askrida: "total_incurred_claim",
        jamkridajabar: "claim_amount_100",
        jakrejabar: "claim_amount_100"
      }
    },
    {
      no: 31,
      dbField: "cedant_share_percent",
      description: "Ceding company share (%)",
      cedants: {
        aca: "our_share_percent",
        tripakarta: "cedants_share_percent",
        buanaindependent: "cedants_share_percent",
        askrida: "-",
        jamkridajabar: "our_share_percent",
        jakrejabar: "our_share_percent"
      }
    },
    {
      no: 32,
      dbField: "cedant_share_amount",
      description: "Ceding company share amount",
      cedants: {
        aca: "-",
        tripakarta: "cedants_share_in_amount",
        buanaindependent: "cedants_share_in_amount",
        askrida: "-",
        jamkridajabar: "our_share_amount",
        jakrejabar: "our_share_amount"
      }
    },
    {
      no: 33,
      dbField: "claim_or",
      description: "Claim allocation — Own Retention (OR)",
      cedants: {
        aca: "-",
        tripakarta: "spreading_of_claim_or",
        buanaindependent: "spreading_of_claim_or",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 34,
      dbField: "claim_qs",
      description: "Claim allocation — Quota Share (QS)",
      cedants: {
        aca: "-",
        tripakarta: "spreading_of_claim_qs",
        buanaindependent: "spreading_of_claim_qs",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 35,
      dbField: "claim_spl",
      description: "Claim allocation — Surplus Treaty (SPL)",
      cedants: {
        aca: "-",
        tripakarta: "spreading_of_claim_spl",
        buanaindependent: "spreading_of_claim_surplus",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 36,
      dbField: "claim_others",
      description: "Claim allocation — Other facilities / Facultative",
      cedants: {
        aca: "-",
        tripakarta: "spreading_of_claim_others",
        buanaindependent: "spreading_of_claim_others",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 37,
      dbField: "type_of_loss",
      description: "Loss classification (Risk / Catastrophe)",
      cedants: {
        aca: "claim_event",
        tripakarta: "source_direct_coins_fac",
        buanaindependent: "treaty_type",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 38,
      dbField: "paid_claims_reins_share",
      description: "Paid claims — 100% Reinsurer Treaty Share",
      cedants: {
        aca: "reinsurance_claim",
        tripakarta: "claim_qs_marsh_re_share",
        buanaindependent: "paid_claims_treaty_share",
        askrida: "paid_claims_reins_share",
        jamkridajabar: "reinsurance_claim",
        jakrejabar: "reinsurance_claim"
      }
    },
    {
      no: 39,
      dbField: "os_claims_reins_share",
      description: "Outstanding claim reserve — 100% Reinsurer Share",
      cedants: {
        aca: "-",
        tripakarta: "os_claims_marsh_re_share",
        buanaindependent: "outstanding_claims_treaty_share",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 40,
      dbField: "paid_claims_indore_share",
      description: "Paid claims — Indonesia Re share",
      cedants: {
        aca: "reinsurance_claim",
        tripakarta: "claim_qs_marsh_re_share",
        buanaindependent: "paid_claims_treaty_share",
        askrida: "paid_claims_indore_share",
        jamkridajabar: "paid_claim_indore",
        jakrejabar: "paid_claim_indore"
      }
    },
    {
      no: 41,
      dbField: "os_claims_indore_share",
      description: "Outstanding claim reserve — Indonesia Re share",
      cedants: {
        aca: "-",
        tripakarta: "os_claims_marsh_re_share",
        buanaindependent: "outstanding_claims_treaty_share",
        askrida: "-",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 42,
      dbField: "note",
      description: "Additional claim notes",
      cedants: {
        aca: "-",
        tripakarta: "note",
        buanaindependent: "note",
        askrida: "note",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    },
    {
      no: 43,
      dbField: "remarks",
      description: "Claim investigation or follow-up remarks",
      cedants: {
        aca: "-",
        tripakarta: "note",
        buanaindependent: "note",
        askrida: "note",
        jamkridajabar: "-",
        jakrejabar: "-"
      }
    }
  ],

  // =========================================================================
  // 3. CREDIT - PREMIUM (11 Standard Attributes)
  // =========================================================================
  CREDIT_PREMIUM: [],
  CREDIT_CLAIM: []
};

// IPR labels, required flags, and SQL types are owned by iprMasterData. The
// comparison rows add business descriptions and legacy cedant examples only.
export const IPR_COMPARISON_MATRIX = Object.fromEntries(
  Object.entries(IPR_COMPARISON_ROWS).map(([key, rows]) => {
    const [cob, category] = key.split('_');
    const sourceFields = getIprSchema(cob, category).filter((field) => !field.isAutoGenerated);
    if (key === 'CREDIT_PREMIUM' || key === 'CREDIT_CLAIM') {
      return [key, sourceFields.map((field, index) => ({
        no: index + 1,
        dbField: field.dbField,
        iprLabel: field.iprLabel,
        required: field.required,
        sqlType: field.sqlType,
        description: '',
        cedants: {},
      }))];
    }
    const schema = new Map(sourceFields.map((field) => [field.dbField, field]));
    return [key, rows.filter((row) => schema.has(row.dbField)).map((row) => ({
      ...row,
      iprLabel: schema.get(row.dbField).iprLabel,
      required: schema.get(row.dbField)?.required ?? row.required ?? false,
      sqlType: schema.get(row.dbField)?.sqlType || 'TEXT',
    }))];
  }),
);

// =========================================================================
// Real Source Ground Truth: Tripakarta Quarterly Comparison (Q2 vs Q3 vs Q4 2025)
// =========================================================================
export const TRIPAKARTA_QUARTERLY_COMPARISON = [
  { no: 1, q2: "No", q3: "No", q4: "No", perbandingan: "Identical", status: "match" },
  { no: 2, q2: "COB", q3: "COB", q4: "COB", perbandingan: "Identical", status: "match" },
  { no: 3, q2: "REINSURED", q3: "REINSURED", q4: "REINSURED", perbandingan: "Identical", status: "match" },
  { no: 4, q2: "POLICY NUMBER", q3: "POLICY NUMBER", q4: "POLICY NUMBER", perbandingan: "Identical", status: "match" },
  { no: 5, q2: "INSURED NAME", q3: "Blank / empty column", q4: "INSURED NAME", perbandingan: "Q3 inserts an empty column after POLICY NUMBER", status: "blank" },
  { no: 6, q2: "UW YEAR", q3: "INSURED NAME", q4: "UW YEAR", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 7, q2: "CURRENCY", q3: "UW YEAR", q4: "CURRENCY", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 8, q2: "BREAKDOWN OF SI - MD/Building", q3: "CURRENCY", q4: "BREAKDOWN OF SI - MD/Building", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 9, q2: "BREAKDOWN OF SI - MB", q3: "BREAKDOWN OF SI - MD/Building", q4: "BREAKDOWN OF SI - MB", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 10, q2: "BREAKDOWN OF SI - STOCK", q3: "BREAKDOWN OF SI - MB", q4: "BREAKDOWN OF SI - STOCK", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 11, q2: "BREAKDOWN OF SI - TPL", q3: "BREAKDOWN OF SI - STOCK", q4: "BREAKDOWN OF SI - TPL", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 12, q2: "BREAKDOWN OF SI - BI", q3: "BREAKDOWN OF SI - TPL", q4: "BREAKDOWN OF SI - BI", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 13, q2: "BREAKDOWN OF SI - OTHER", q3: "BREAKDOWN OF SI - BI", q4: "BREAKDOWN OF SI - OTHER", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 14, q2: "100% TSI", q3: "BREAKDOWN OF SI - OTHER", q4: "100% TSI", perbandingan: "Shifted +1 column in Q3", status: "shifted" },
  { no: 15, q2: "BASIS OF INDEMNITY", q3: "100% TSI", q4: "BASIS OF INDEMNITY", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 16, q2: "OCCUPATION CODE", q3: "BASIS OF INDEMNITY", q4: "OCCUPATION CODE", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 17, q2: "OCCUPATION", q3: "OCCUPATION CODE", q4: "OCCUPATION", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 18, q2: "LOCATION", q3: "OCCUPATION", q4: "LOCATION", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 19, q2: "PERIOD OF INSURANCE - START", q3: "LOCATION", q4: "PERIOD OF INSURANCE - START", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 20, q2: "PERIOD OF INSURANCE - END", q3: "PERIOD OF INSURANCE - START", q4: "PERIOD OF INSURANCE - END", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 21, q2: "SOURCE (DIRECT/COINS/INWARD FAC.)", q3: "PERIOD OF INSURANCE - END", q4: "SOURCE (DIRECT/COINS/INWARD FAC.)", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 22, q2: "CEDANT'S SHARE", q3: "SOURCE (DIRECT/COINS/INWARD FAC.)", q4: "CEDANT'S SHARE", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 23, q2: "SPREADING OF RISK - OR", q3: "CEDANT'S SHARE", q4: "SPREADING OF RISK - OR", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 24, q2: "SPREADING OF RISK - QS", q3: "SPREADING OF RISK - OR", q4: "SPREADING OF RISK - QS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 25, q2: "SPREADING OF RISK - SURPLUS", q3: "SPREADING OF RISK - QS", q4: "SPREADING OF RISK - SURPLUS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 26, q2: "SPREADING OF RISK - OTHERS", q3: "SPREADING OF RISK - SURPLUS", q4: "SPREADING OF RISK - OTHERS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 27, q2: "100% Premium", q3: "SPREADING OF RISK - OTHERS", q4: "100% Premium", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 28, q2: "Premium Rate", q3: "100% Premium", q4: "Premium Rate", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 29, q2: "Premi QS", q3: "Premium Rate", q4: "Premi QS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 30, q2: "Comm QS", q3: "Premi QS", q4: "Comm QS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 31, q2: "Premi SPL", q3: "Comm QS", q4: "Premi SPL", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 32, q2: "Comm SPL", q3: "Premi SPL", q4: "Comm SPL", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 33, q2: "% Marsh Re", q3: "Comm SPL", q4: "% Marsh Re", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 34, q2: "Premium QS (Marsh Re Share)", q3: "% Marsh Re", q4: "Premium QS (Marsh Re Share)", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 35, q2: "Premium SPL (Marsh Re Share)", q3: "Premium QS (Marsh Re Share)", q4: "Premium SPL (Marsh Re Share)", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 36, q2: "NOTE", q3: "Premium SPL (Marsh Re Share)", q4: "NOTE", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 37, q2: "REMARKS", q3: "NOTE", q4: "REMARKS", perbandingan: "Shifted +1 column", status: "shifted" },
  { no: 38, q2: "-", q3: "REMARKS", q4: "-", perbandingan: "Q3 has 1 additional column (Column 38)", status: "extra" }
];

// =========================================================================
// Real Source Ground Truth: ACA Quarterly Comparison (Q1-Q3 2024 vs Q4 2024)
// =========================================================================
export const ACA_QUARTERLY_COMPARISON = [
  { no: 1, q1_q3: "Reinsured", q4: "REINSURED", perbandingan: "Identical (letter-case difference only)", status: "match" },
  { no: 2, q1_q3: "Reinsurer ID", q4: "ID", perbandingan: "Column header shortened in Q4 2024", status: "changed" },
  { no: 3, q1_q3: "Reinsurer Name", q4: "Name", perbandingan: "Column header shortened in Q4 2024", status: "changed" },
  { no: 4, q1_q3: "Class of Business", q4: "Class of Business", perbandingan: "Identical", status: "match" },
  { no: 5, q1_q3: "Type of Cover", q4: "SubClass", perbandingan: "Renamed: Type of Cover → SubClass", status: "changed" },
  { no: 6, q1_q3: "Treaty ID", q4: "TreatyType", perbandingan: "Replaced: Treaty ID → TreatyType", status: "changed" },
  { no: 7, q1_q3: "TreatyYear", q4: "TreatyYear", perbandingan: "Identical", status: "match" },
  { no: 8, q1_q3: "PolicyNo", q4: "PolicyNo", perbandingan: "Identical", status: "match" },
  { no: 9, q1_q3: "Endorsement", q4: "Endorsement", perbandingan: "Identical", status: "match" },
  { no: 10, q1_q3: "Sdate", q4: "Sdate", perbandingan: "Identical (Inception Date)", status: "match" },
  { no: 11, q1_q3: "EDate", q4: "EDate", perbandingan: "Identical (Expiry Date)", status: "match" },
  { no: 12, q1_q3: "SDATE Master Policy", q4: "SDATE Master Policy", perbandingan: "Identical", status: "match" },
  { no: 13, q1_q3: "TSI 100%", q4: "TSI 100%", perbandingan: "Identical", status: "match" },
  { no: 14, q1_q3: "Ourshare", q4: "Ourshare", perbandingan: "Identical (Cedant Share %)", status: "match" },
  { no: 15, q1_q3: "Exposure", q4: "Exposure", perbandingan: "Identical (Cedant Exposure Amount)", status: "match" },
  { no: 16, q1_q3: "Currency", q4: "Currency", perbandingan: "Identical", status: "match" },
  { no: 17, q1_q3: "Premium", q4: "Premium", perbandingan: "Identical (100% Gross Premium)", status: "match" },
  { no: 18, q1_q3: "Commission", q4: "Commission", perbandingan: "Identical (Reinsurance Commission)", status: "match" },
  { no: 19, q1_q3: "Net", q4: "Net", perbandingan: "Identical (Net Premium)", status: "match" },
  { no: 20, q1_q3: "ObjekInfo01", q4: "ObjekInfo01", perbandingan: "Identical (Occupancy / Risk Info)", status: "match" },
  { no: 21, q1_q3: "ObjekInfo02", q4: "ObjekInfo02", perbandingan: "Identical (Location / Risk Info)", status: "match" },
  { no: 22, q1_q3: "-", q4: "BLANK", perbandingan: "Q4 2024 appends a trailing BLANK column", status: "extra" }
];

// =========================================================================
// Real Source Ground Truth: Buana Independent Sheet Comparison (QS vs SPL)
// =========================================================================
export const BUANA_PREMIUM_SHEET_COMPARISON = [
  { no: 1, qs: "No", spl: "No", perbandingan: "Identical (Registration sequence)", status: "match" },
  { no: 2, qs: "COB", spl: "COB", perbandingan: "Identical (Class of Business)", status: "match" },
  { no: 3, qs: "REINSURED", spl: "REINSURED", perbandingan: "Identical (Cedant / Reinsured name)", status: "match" },
  { no: 4, qs: "POLICY NUMBER", spl: "POLICY NUMBER", perbandingan: "Identical (Policy Number)", status: "match" },
  { no: 5, qs: "INSURED NAME", spl: "INSURED NAME", perbandingan: "Identical (Insured Name)", status: "match" },
  { no: 6, qs: "UW YEAR", spl: "UW YEAR", perbandingan: "Identical (Underwriting Year)", status: "match" },
  { no: 7, qs: "CURRENCY", spl: "CURRENCY", perbandingan: "Identical (Policy Currency)", status: "match" },
  { no: 8, qs: "BREAKDOWN OF SI - MD/Building", spl: "BREAKDOWN OF SI - MD/Building", perbandingan: "Identical", status: "match" },
  { no: 9, qs: "BREAKDOWN OF SI - MB", spl: "BREAKDOWN OF SI - MB", perbandingan: "Identical", status: "match" },
  { no: 10, qs: "BREAKDOWN OF SI - STOCK", spl: "BREAKDOWN OF SI - STOCK", perbandingan: "Identical", status: "match" },
  { no: 11, qs: "BREAKDOWN OF SI - TPL", spl: "BREAKDOWN OF SI - TPL", perbandingan: "Identical", status: "match" },
  { no: 12, qs: "BREAKDOWN OF SI - BI", spl: "BREAKDOWN OF SI - BI", perbandingan: "Identical", status: "match" },
  { no: 13, qs: "BREAKDOWN OF SI - OTHER", spl: "BREAKDOWN OF SI - OTHER", perbandingan: "Identical", status: "match" },
  { no: 14, qs: "100% TSI", spl: "100% TSI", perbandingan: "Identical (100% Total Sum Insured)", status: "match" },
  { no: 15, qs: "OCCUPATION CODE", spl: "OCCUPATION CODE", perbandingan: "Identical", status: "match" },
  { no: 16, qs: "OCCUPATION", spl: "OCCUPATION", perbandingan: "Identical", status: "match" },
  { no: 17, qs: "LOCATION", spl: "LOCATION", perbandingan: "Identical", status: "match" },
  { no: 18, qs: "ZIP CODE", spl: "ZIP CODE", perbandingan: "Identical", status: "match" },
  { no: 19, qs: "PERIOD OF INSURANCE - START", spl: "PERIOD OF INSURANCE - START", perbandingan: "Identical", status: "match" },
  { no: 20, qs: "PERIOD OF INSURANCE - END", spl: "PERIOD OF INSURANCE - END", perbandingan: "Identical", status: "match" },
  { no: 21, qs: "CEDANT'S SHARE", spl: "CEDANT'S SHARE", perbandingan: "Identical (Cedant Retention %)", status: "match" },
  { no: 22, qs: "SPREADING OF RISK - OR", spl: "SPREADING OF RISK - OR", perbandingan: "Identical (Own Retention)", status: "match" },
  { no: 23, qs: "SPREADING OF RISK - QS", spl: "-", perbandingan: "Sheet QS populates Quota Share allocation (spreading_of_risk_qs)", status: "changed" },
  { no: 24, qs: "-", spl: "SPREADING OF RISK - SURPLUS", perbandingan: "Sheet SPL populates Surplus Treaty allocation (spreading_of_risk_surplus)", status: "changed" },
  { no: 25, qs: "SPREADING OF RISK - OTHERS", spl: "SPREADING OF RISK - OTHERS", perbandingan: "Identical", status: "match" },
  { no: 26, qs: "100% Premium", spl: "100% Premium", perbandingan: "Identical (100% Gross Premium)", status: "match" },
  { no: 27, qs: "Premium Rate", spl: "Premium Rate", perbandingan: "Identical (Premium Rate)", status: "match" },
  { no: 28, qs: "PREMIUM REINSURER SHARE (QS)", spl: "-", perbandingan: "Sheet QS maps to premium_reinsurer_share_qs", status: "changed" },
  { no: 29, qs: "-", spl: "PREMIUM REINSURER SHARE (SPL)", perbandingan: "Sheet SPL maps to premium_reinsurer_share_spl", status: "changed" },
  { no: 30, qs: "TREATY TYPE = QS", spl: "TREATY TYPE = SPL", perbandingan: "Treaty type discriminator (QS vs SPL)", status: "changed" },
  { no: 31, qs: "NEW / RENEWAL", spl: "NEW / RENEWAL", perbandingan: "Identical (New / Renewal Policy Status)", status: "match" }
];

export const BUANA_CLAIM_SHEET_COMPARISON = [
  { no: 1, qs: "No", spl: "No", perbandingan: "Identical (Claim sequence)", status: "match" },
  { no: 2, qs: "CLAIM REFF NO", spl: "CLAIM REFF NO", perbandingan: "Identical (claim_reff_no)", status: "match" },
  { no: 3, qs: "POLICY NUMBER", spl: "POLICY NUMBER", perbandingan: "Identical (Policy Number)", status: "match" },
  { no: 4, qs: "INSURED NAME", spl: "INSURED NAME", perbandingan: "Identical (Insured Name)", status: "match" },
  { no: 5, qs: "COB", spl: "COB", perbandingan: "Identical (cob_type_of_cover)", status: "match" },
  { no: 6, qs: "RISK CATEGORY", spl: "RISK CATEGORY", perbandingan: "Identical", status: "match" },
  { no: 7, qs: "UW YEAR", spl: "UW YEAR", perbandingan: "Identical (Underwriting Year)", status: "match" },
  { no: 8, qs: "PERIOD OF INSURANCE - START", spl: "PERIOD OF INSURANCE - START", perbandingan: "Identical", status: "match" },
  { no: 9, qs: "PERIOD OF INSURANCE - END", spl: "PERIOD OF INSURANCE - END", perbandingan: "Identical", status: "match" },
  { no: 10, qs: "OCCUPATION CODE", spl: "OCCUPATION CODE", perbandingan: "Identical", status: "match" },
  { no: 11, qs: "OCCUPATION", spl: "OCCUPATION", perbandingan: "Identical", status: "match" },
  { no: 12, qs: "ZIP CODE", spl: "ZIP CODE", perbandingan: "Identical", status: "match" },
  { no: 13, qs: "DATE OF LOSS (DOL)", spl: "DATE OF LOSS (DOL)", perbandingan: "Identical", status: "match" },
  { no: 14, qs: "SOURCE BUSINESS", spl: "SOURCE BUSINESS", perbandingan: "Identical (Direct/Coins/Inward Fac)", status: "match" },
  { no: 15, qs: "CURRENCY", spl: "CURRENCY", perbandingan: "Identical", status: "match" },
  { no: 16, qs: "CLAIM 100%", spl: "CLAIM 100%", perbandingan: "Identical (100% Gross Claim Amount)", status: "match" },
  { no: 17, qs: "CEDANT'S SHARE %", spl: "CEDANT'S SHARE %", perbandingan: "Identical", status: "match" },
  { no: 18, qs: "CEDANT'S SHARE AMOUNT", spl: "CEDANT'S SHARE AMOUNT", perbandingan: "Identical", status: "match" },
  { no: 19, qs: "SPREADING OF CLAIM - OR", spl: "SPREADING OF CLAIM - OR", perbandingan: "Identical (Own Retention Claim)", status: "match" },
  { no: 20, qs: "SPREADING OF CLAIM - QS", spl: "-", perbandingan: "Sheet QS populates spreading_of_claim_qs", status: "changed" },
  { no: 21, qs: "-", spl: "SPREADING OF CLAIM - SURPLUS", perbandingan: "Sheet SPL populates spreading_of_claim_surplus", status: "changed" },
  { no: 22, qs: "SPREADING OF CLAIM - OTHERS", spl: "SPREADING OF CLAIM - OTHERS", perbandingan: "Identical", status: "match" },
  { no: 23, qs: "PAID CLAIMS (QS)", spl: "PAID CLAIMS (SPL)", perbandingan: "Sheet QS populates QS share; Sheet SPL populates SPL share", status: "changed" },
  { no: 24, qs: "OS CLAIMS (QS)", spl: "OS CLAIMS (SPL)", perbandingan: "Outstanding claim reserve allocated per respective sheet", status: "changed" },
  { no: 25, qs: "TREATY TYPE = QS", spl: "TREATY TYPE = SPL", perbandingan: "Worksheet treaty type discriminator (QS vs SPL)", status: "changed" },
  { no: 26, qs: "REMARKS / NOTE", spl: "REMARKS / NOTE", perbandingan: "Identical", status: "match" }
];
