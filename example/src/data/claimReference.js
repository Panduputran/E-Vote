// Source: Mapping IPR Claim.xlsx, Sheet1 (Tripakarta Q4 2025, ACA Q4 2024,
// Buana Independent Q3 2024). A label here is a source column, not an IPR
// field. Merged group headings and unconfirmed formulas are left unmapped.
export const CLAIM_REFERENCE = {
  tripakarta_claim: {
    no: 'No', cob: 'COB', policy_number: 'POLICY NUMBER', insured_name: 'INSURED NAME',
    period_start: 'PERIOD OF INSURANCE - START', period_end: 'PERIOD OF INSURANCE - END',
    uw_year: 'UW YEAR', occupation_code: 'OCCUPATION CODE', occupation: 'OCCUPATION',
    date_of_loss: 'DOL', currency: 'CURR', total_incurred_claim_100: 'CLAIM 100%',
    cedant_share_percent: "CEDANT'S SHARE - %",
    cedant_share_amount: "CEDANT'S SHARE - IN AMOUNT",
    claim_or: 'SPREADING OF CLAIM - OR', claim_qs: 'SPREADING OF CLAIM - QS',
    claim_spl: 'SPREADING OF CLAIM - SURPLUS', claim_others: 'SPREADING OF CLAIM - OTHERS',
    paid_claims_reins_share: 'Claim Quota Share',
    os_claims_reins_share: 'Outstanding Claims',
    paid_claims_indore_share: 'Claim Quota Share',
    os_claims_indore_share: 'Outstanding Claims', note: 'NOTE',
  },
  aca_claim: {
    cob: 'CLASS OF BUSINESS/DESCRIPTION', claim_ref_number: 'CLAIMNO',
    policy_number: 'POLICY NO.', period_start: 'START PERIOD', period_end: 'END PERIOD',
    uw_year: 'TREATY YEAR', occupation_code: 'Object_Info_1', occupation: 'Object_Info_1',
    location: 'Object_Info_2', date_of_loss: 'DATE OF LOSS', proximate_cause: 'CLAIM EVENT',
    cause_of_loss: 'CAUSE OF LOSS', coverage_affected: 'TYPE OF COVER', currency: 'CURRENCY',
    cedant_share_percent: "ACA'S SHARE (%)", cedant_share_amount: 'GROOS_CLAIM',
  },
  buanaindependent_claim_qs: {
    no: 'No.', cob: 'COB(Type of Cover)', claim_ref_number: 'CLAIM REFF NO.',
    policy_number: 'POLICY NUMBER', insured_name: 'INSURED NAME',
    period_start: 'PERIOD OF INSURANCE - START', period_end: 'PERIOD OF INSURANCE - END',
    uw_year: 'UW YEAR', occupation_code: 'OCCUPATION CODE', occupation: 'OCCUPATION',
    zip_code: 'ZIP CODE', date_of_loss: 'DOL', coverage_affected: 'COB(Type of Cover)',
    currency: 'CURR', total_incurred_claim_100: 'CLAIM 100%',
    cedant_share_percent: "CEDANT'S SHARE - %",
    cedant_share_amount: "CEDANT'S SHARE - IN AMOUNT",
    claim_or: 'SPREADING OF CLAIM - OR', claim_qs: 'SPREADING OF CLAIM - QS',
    claim_others: 'SPREADING OF CLAIM - OTHERS',
    paid_claims_reins_share: 'Paid Claims (Treaty Share)',
    os_claims_reins_share: 'Outstanding Claims (Treaty Share)',
    type_of_loss: 'RISK/CAT', note: 'NOTE',
  },
  buanaindependent_claim_spl: {
    no: 'No.', cob: 'COB(Type of Cover)', claim_ref_number: 'CLAIM REFF NO.',
    policy_number: 'POLICY NUMBER', insured_name: 'INSURED NAME',
    period_start: 'PERIOD OF INSURANCE - START', period_end: 'PERIOD OF INSURANCE - END',
    uw_year: 'UW YEAR', occupation_code: 'OCCUPATION CODE', occupation: 'OCCUPATION',
    zip_code: 'ZIP CODE', date_of_loss: 'DOL', coverage_affected: 'COB(Type of Cover)',
    currency: 'CURR', total_incurred_claim_100: 'CLAIM 100%',
    cedant_share_percent: "CEDANT'S SHARE - %",
    cedant_share_amount: "CEDANT'S SHARE - IN AMOUNT",
    claim_or: 'SPREADING OF CLAIM - OR', claim_spl: 'SPREADING OF CLAIM - SURPLUS',
    claim_others: 'SPREADING OF CLAIM - OTHERS',
    paid_claims_reins_share: 'Paid Claims (Treaty Share)',
    os_claims_reins_share: 'Outstanding Claims (Treaty Share)',
    type_of_loss: 'RISK/CAT', note: 'NOTE',
  },
};

// Backward-compatible alias for existing imports
export const FIRE_CLAIM_REFERENCE = CLAIM_REFERENCE;

// ACA has no confirmed raw source for these fields. They remain available
// for a validated manual mapping or a future, explicitly defined calculation.
export const ACA_CLAIM_VALIDATION_FIELDS = new Set([
  'insured_name', 'paid_claims_reins_share', 'paid_claims_indore_share',
]);

export const CLAIM_SOURCE_ALIASES = {
  'CLASS OF BUSINESS/DESCRIPTION': ['CLASS OF BUSINESS', 'class_of_business_description'],
  'CLAIMNO': ['CLAIM NO', 'claim_no'],
  'POLICY NO.': ['POLICY NO', 'policy_no'],
  'Object_Info_1': ['ObjekInfo01', 'ObjekInfo1', 'object_info_1'],
  'Object_Info_2': ['ObjekInfo02', 'ObjekInfo2', 'object_info_2'],
  "ACA'S SHARE (%)": ["ACA'S SHARE %", 'aca_s_share_percent'],
  "CEDANT'S SHARE - %": ["CEDANT'S SHARE %", 'cedants_share_percent'],
  "CEDANT'S SHARE - IN AMOUNT": ["CEDANT'S SHARE IN AMOUNT", 'cedants_share_in_amount'],
  'PERIOD OF INSURANCE - START': [
    'PERIOD OF INSURANCE START', 'period_of_insurance_start',
    'PERIODE - INCEPTION', 'PERIOD - INCEPTION', 'PERIODE INCEPTION', 'PERIOD INCEPTION',
    'PERIODE - START', 'PERIOD - START', 'INCEPTION', 'INCEPTION DATE', 'START PERIOD',
  ],
  'PERIOD OF INSURANCE - END': [
    'PERIOD OF INSURANCE END', 'period_of_insurance_end',
    'PERIODE - EXPIRY', 'PERIOD - EXPIRY', 'PERIODE EXPIRY', 'PERIOD EXPIRY',
    'PERIODE - END', 'PERIOD - END', 'EXPIRY', 'EXPIRY DATE', 'END PERIOD',
  ],
  'START PERIOD': ['PERIODE - INCEPTION', 'PERIOD - INCEPTION', 'INCEPTION', 'INCEPTION DATE', 'PERIOD OF INSURANCE - START'],
  'END PERIOD': ['PERIODE - EXPIRY', 'PERIOD - EXPIRY', 'EXPIRY', 'EXPIRY DATE', 'PERIOD OF INSURANCE - END'],
  'SPREADING OF CLAIM - OR': ['SPREADING OF CLAIM OR', 'spreading_of_claim_or'],
  'SPREADING OF CLAIM - QS': ['SPREADING OF CLAIM QS', 'spreading_of_claim_qs'],
  'SPREADING OF CLAIM - SURPLUS': ['SPREADING OF CLAIM SURPLUS', 'spreading_of_claim_surplus'],
  'SPREADING OF CLAIM - OTHERS': ['SPREADING OF CLAIM OTHERS', 'spreading_of_claim_others'],
  'CLAIM REFF NO.': ['CLAIM REFF NO', 'claim_reff_no'],
  'Claim Quota Share': ['claim_qs_marsh_re_share'],
  'Outstanding Claims': ['os_claims_marsh_re_share'],
  'No.': ['No'],
};

// Backward-compatible alias
export const FIRE_CLAIM_SOURCE_ALIASES = CLAIM_SOURCE_ALIASES;

