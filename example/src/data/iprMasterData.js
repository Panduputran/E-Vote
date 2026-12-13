// src/data/iprMasterData.js

const IPR_LEGACY_DB_FIELDS = {
  risk_surplus: 'risk_spl',
  claim_surplus: 'claim_spl',
  paid_claims_reinsurer_share: 'paid_claims_reins_share',
  outstanding_claims_reinsurer_share: 'os_claims_reins_share',
  paid_claims_indonesia_re_share: 'paid_claims_indore_share',
  outstanding_claims_indonesia_re_share: 'os_claims_indore_share',
};

export function normalizeIprMapping(mapping = {}) {
  const normalized = { ...mapping };
  for (const [oldField, newField] of Object.entries(IPR_LEGACY_DB_FIELDS)) {
    if (normalized[oldField] && !normalized[newField]) normalized[newField] = normalized[oldField];
    delete normalized[oldField];
  }
  return normalized;
}

export const iprMasterColumns = {
  // ==========================================
  // 1. FIRE - PREMIUM (51 baris IPR + PERIOD metadata)
  // ==========================================
  FIRE_PREMIUM: [
    { iprLabel: "No", dbField: "no", sqlType: "BIGINT", required: false },
    { iprLabel: "COB", dbField: "cob", sqlType: "TEXT", required: true },
    { iprLabel: "POLICY NUMBER", dbField: "policy_number", sqlType: "TEXT", required: true },
    { iprLabel: "CERTIFICATE NUMBER", dbField: "certificate_number", sqlType: "TEXT", required: false },
    { iprLabel: "INSURED NAME", dbField: "insured_name", sqlType: "TEXT", required: true },
    { iprLabel: "INSURED AFFILIATION", dbField: "insured_affiliation", sqlType: "TEXT", required: false },
    { iprLabel: "PERIOD OF INSURANCE - START", dbField: "period_start", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "PERIOD OF INSURANCE - END", dbField: "period_end", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "UW YEAR", dbField: "uw_year", sqlType: "BIGINT", required: true },
    { iprLabel: "COVERAGE", dbField: "coverage", sqlType: "TEXT", required: true },
    { iprLabel: "POLICY TYPE", dbField: "policy_type", sqlType: "TEXT", required: false },
    { iprLabel: "CURRENCY", dbField: "currency", sqlType: "TEXT", required: true },
    { iprLabel: "BREAKDOWN OF SI - MD/Building", dbField: "si_md_building", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BREAKDOWN OF SI - Machinery", dbField: "si_machinery", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BREAKDOWN OF SI - STOCK", dbField: "si_stock", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BREAKDOWN OF SI - TPL", dbField: "si_tpl", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BREAKDOWN OF SI - BI", dbField: "si_bi", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BREAKDOWN OF SI - OTHERS", dbField: "si_others", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "100% TSI", dbField: "tsi_100_percent", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "BASIS OF INDEMNITY", dbField: "basis_of_indemnity", sqlType: "TEXT", required: true },
    { iprLabel: "LOL / PML / EML (amount)", dbField: "pml_amount", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "LOL / PML / EML (%)", dbField: "pml_percentage", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "EQ ZONE", dbField: "eq_zone", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "OCCUPATION CODE", dbField: "occupation_code", sqlType: "TEXT", required: true },
    { iprLabel: "OCCUPATION", dbField: "occupation", sqlType: "TEXT", required: false },
    { iprLabel: "LOCATION", dbField: "location", sqlType: "TEXT", required: true },
    { iprLabel: "ZIP CODE", dbField: "zip_code", sqlType: "TEXT", required: true },
    { iprLabel: "COORDINATES - Latitude", dbField: "latitude", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "COORDINATES - Longitude", dbField: "longitude", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "CONSTRUCTION CLASS", dbField: "construction_class", sqlType: "TEXT", required: true },
    { iprLabel: "SOURCE (DIRECT/INWARD)", dbField: "source_business", sqlType: "TEXT", required: true },
    { iprLabel: "ENDORSEMENT (YES/ NO)", dbField: "is_endorsement", sqlType: "TEXT", required: true },
    { iprLabel: "Effective Date of Endorsement", dbField: "endorsement_effective_date", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "Description", dbField: "endorsement_description", sqlType: "TEXT", required: false },
    { iprLabel: "CEDANT'S SHARE - %", dbField: "cedant_share_percent", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CEDANT'S SHARE - IN AMOUNT", dbField: "cedant_share_amount", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "TOTAL CO-INSURANCE PANELS", dbField: "total_coinsurance_panels", sqlType: "TEXT", required: false },
    { iprLabel: "SPREADING OF RISK - OR", dbField: "risk_or", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF RISK - QS", dbField: "risk_qs", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF RISK - SURPLUS", dbField: "risk_spl", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF RISK - OTHERS", dbField: "risk_others", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "100% Premium", dbField: "premium_100_percent", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "Premium Gross Rate", dbField: "premium_gross_rate", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "Discount", dbField: "discount", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "First Loss Scale", dbField: "first_loss_scale", sqlType: "TEXT", required: false },
    { iprLabel: "Premium Net Rate", dbField: "premium_net_rate", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "Premium (100% Ceded Premium)", dbField: "ceded_premium_100", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "Premium (Indonesia Re Share)", dbField: "indonesia_re_share_premium", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPECIAL ACCEPTANCE (YES / NO)", dbField: "special_acceptance", sqlType: "TEXT", required: true },
    { iprLabel: "Description (reason/ subjectivities)", dbField: "special_acceptance_desc", sqlType: "TEXT", required: false },
    { iprLabel: "NOTE", dbField: "note", sqlType: "TEXT", required: false },
    { iprLabel: "PERIOD", dbField: "period", sqlType: "TEXT", required: false, isAutoGenerated: true }
  ],

  // ==========================================
  // 2. FIRE - CLAIM (42 baris IPR + PERIOD metadata)
  // ==========================================
  FIRE_CLAIM: [
    { iprLabel: "No", dbField: "no", sqlType: "BIGINT", required: false },
    { iprLabel: "COB", dbField: "cob", sqlType: "TEXT", required: true },
    { iprLabel: "CLAIM REFFERENCE NUMBER", dbField: "claim_ref_number", sqlType: "TEXT", required: true },
    { iprLabel: "POLICY NUMBER", dbField: "policy_number", sqlType: "TEXT", required: true },
    { iprLabel: "CERTIFICATE NUMBER", dbField: "certificate_number", sqlType: "TEXT", required: false },
    { iprLabel: "Reff No of Bordereaux (premium cession)", dbField: "reff_bordereaux_premium", sqlType: "TEXT", required: false },
    { iprLabel: "INSURED NAME", dbField: "insured_name", sqlType: "TEXT", required: true },
    { iprLabel: "PERIOD OF INSURANCE - START", dbField: "period_start", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "PERIOD OF INSURANCE - END", dbField: "period_end", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "UW YEAR", dbField: "uw_year", sqlType: "BIGINT", required: true },
    { iprLabel: "OCCUPATION CODE", dbField: "occupation_code", sqlType: "TEXT", required: true },
    { iprLabel: "OCCUPATION", dbField: "occupation", sqlType: "TEXT", required: false },
    { iprLabel: "LOCATION", dbField: "location", sqlType: "TEXT", required: true },
    { iprLabel: "ZIP CODE", dbField: "zip_code", sqlType: "TEXT", required: true },
    { iprLabel: "COORDINATES - Latitude", dbField: "latitude", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "COORDINATES - Longitude", dbField: "longitude", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "Date of Loss", dbField: "date_of_loss", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "Settled Date", dbField: "settled_date", sqlType: "TIMESTAMP", required: true },
    { iprLabel: "PROXIMATE CAUSE", dbField: "proximate_cause", sqlType: "TEXT", required: true },
    { iprLabel: "CAUSE OF LOSS", dbField: "cause_of_loss", sqlType: "TEXT", required: true },
    { iprLabel: "COVERAGE AFFECTED", dbField: "coverage_affected", sqlType: "TEXT", required: true },
    { iprLabel: "CURR", dbField: "currency", sqlType: "TEXT", required: true },
    { iprLabel: "CLAIM 100% - MD/Building", dbField: "claim_md_building", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - Machinery", dbField: "claim_machinery", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - STOCK", dbField: "claim_stock", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - TPL", dbField: "claim_tpl", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - BI", dbField: "claim_bi", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - OTHER", dbField: "claim_other", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CLAIM 100% - Adjuster Fee", dbField: "claim_adjuster_fee", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "TOTAL INCURRED CLAIM 100%", dbField: "total_incurred_claim_100", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CEDANT'S SHARE - %", dbField: "cedant_share_percent", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "CEDANT'S SHARE - IN AMOUNT", dbField: "cedant_share_amount", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF CLAIM - OR", dbField: "claim_or", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF CLAIM - QS", dbField: "claim_qs", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF CLAIM - SURPLUS", dbField: "claim_spl", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "SPREADING OF CLAIM - OTHERS", dbField: "claim_others", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "TYPE OF LOSS (RISK / CAT)", dbField: "type_of_loss", sqlType: "TEXT", required: true },
    { iprLabel: "Paid Claims (Reinsurer Share)", dbField: "paid_claims_reins_share", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "Outstanding Claims (Reinsurer Share)", dbField: "os_claims_reins_share", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "Paid Claims (Indonesia Re Share)", dbField: "paid_claims_indore_share", sqlType: "NUMERIC(28,6)", required: true },
    { iprLabel: "Outstanding Claims (Indonesia Re Share)", dbField: "os_claims_indore_share", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "NOTE", dbField: "note", sqlType: "TEXT", required: false },
    { iprLabel: "PERIOD", dbField: "period", sqlType: "TEXT", required: false, isAutoGenerated: true }
  ],

  // ==========================================
  // 3. CREDIT - PREMIUM
  // ==========================================
  // Mapping Kredit, column A:B, rows 3-51. Keep source order and wording.
  CREDIT_PREMIUM: [
    { iprLabel: "NO", dbField: "no", sqlType: "BIGINT", required: false },
    { iprLabel: "COB", dbField: "cob", sqlType: "TEXT", required: true },
    { iprLabel: "TYPE OF CREDIT", dbField: "type_of_credit", sqlType: "TEXT", required: false },
    { iprLabel: "NAMA BANK / TERTANGGUNG", dbField: "bank_name", sqlType: "TEXT", required: false },
    { iprLabel: "INSURED NAME / DEBITUR", dbField: "insured_name", sqlType: "TEXT", required: false },
    { iprLabel: "NO POLIS / NO SP", dbField: "policy_number", sqlType: "TEXT", required: false },
    { iprLabel: "ID TERJAMIN/UNIQUE IDENTIFIER", dbField: "insured_identifier", sqlType: "TEXT", required: false },
    { iprLabel: "NAMA PRODUK", dbField: "product_name", sqlType: "TEXT", required: false },
    { iprLabel: "UW YEAR", dbField: "uw_year", sqlType: "BIGINT", required: false },
    { iprLabel: "TGL LAHIR", dbField: "date_of_birth", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "JENIS KELAMIN", dbField: "gender", sqlType: "TEXT", required: false },
    { iprLabel: "JENIS PEKERJAAN", dbField: "occupation", sqlType: "TEXT", required: false },
    { iprLabel: "TANGGAL AKAD KREDIT", dbField: "credit_agreement_date", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "USIA SAAT AKAD (TAHUN)", dbField: "age_at_agreement", sqlType: "BIGINT", required: false },
    { iprLabel: "USIA AKHIR AKAD (TAHUN)", dbField: "age_at_agreement_end", sqlType: "BIGINT", required: false },
    { iprLabel: "PERIODE KREDIT - MULAI", dbField: "credit_period_start", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "PERIODE KREDIT - BERKAHIR", dbField: "credit_period_end", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "JANGKA WAKTU KREDIT/ TENOR (DALAM BULAN)", dbField: "credit_tenor_months", sqlType: "BIGINT", required: false },
    { iprLabel: "PERIODE PERTANGGUNGAN - MULAI", dbField: "period_start", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "PERIODE PERTANGGUNGAN - BERKAHIR", dbField: "period_end", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "JANGKA WAKTU PERTANGGUNGAN (DALAM BULAN)", dbField: "tenor_months", sqlType: "BIGINT", required: false },
    { iprLabel: "LOKASI/ WILAYAH", dbField: "location", sqlType: "TEXT", required: false },
    { iprLabel: "New or Extended or Suplesi", dbField: "credit_status", sqlType: "TEXT", required: false },
    { iprLabel: "COLLECTABILITY", dbField: "collectability", sqlType: "TEXT", required: false },
    { iprLabel: "NILAI KREDIT/ PLAFOND", dbField: "credit_limit", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "BANK RETENTION (%)", dbField: "bank_retention_percent", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "NILAI PERTANGGUNGAN", dbField: "tsi_100_percent", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "ENDORSEMENT (YES/ NO)", dbField: "is_endorsement", sqlType: "TEXT", required: true },
    { iprLabel: "Effective Date of Endorsement", dbField: "endorsement_effective_date", sqlType: "TIMESTAMP", required: false },
    { iprLabel: "Description", dbField: "endorsement_description", sqlType: "TEXT", required: false },
    { iprLabel: "CEDANT'S SHARE - %", dbField: "cedant_share_percent", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "CEDANT'S SHARE - IN AMOUNT", dbField: "cedant_share_amount", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "TOTAL CO-INSURANCE PANELS", dbField: "total_coinsurance_panels", sqlType: "TEXT", required: false },
    { iprLabel: "COLLATERAL", dbField: "collateral", sqlType: "TEXT", required: false },
    { iprLabel: "AGUNAN", dbField: "agunan", sqlType: "TEXT", required: false },
    { iprLabel: "NILAI AGUNAN", dbField: "collateral_value", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "SPREADING OF RISK - OR", dbField: "risk_or", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "SPREADING OF RISK - QS", dbField: "risk_qs", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "SPREADING OF RISK - SURPLUS", dbField: "risk_spl", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "SPREADING OF RISK - OTHERS", dbField: "risk_others", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "IJP/PREMI ORIGINAL", dbField: "premium_100_percent", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "TINGKAT SUKU BUNGA (INTEREST RATE)", dbField: "interest_rate", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "Premium (Reinsurer Share)", dbField: "reinsurer_share_premium", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "Premium (Indonesia Re Share)", dbField: "indonesia_re_share_premium", sqlType: "NUMERIC(28,6)", required: false },
    { iprLabel: "SPECIAL ACCEPTANCE (YES / NO)", dbField: "special_acceptance", sqlType: "TEXT", required: true },
    { iprLabel: "Description (reason/ subjectivities)", dbField: "special_acceptance_desc", sqlType: "TEXT", required: false },
    { iprLabel: "NOTE", dbField: "note", sqlType: "TEXT", required: false },
    { iprLabel: "Currency", dbField: "currency", sqlType: "TEXT", required: false },
    { iprLabel: "REFF_OF_NO_BORDEREAUX", dbField: "reff_bordereaux_premium", sqlType: "TEXT", required: false },
    { iprLabel: "PERIOD", dbField: "period", sqlType: "TEXT", required: false, isAutoGenerated: true }
  ],

  // ==========================================
  // 4. CREDIT - CLAIM: no supplied IPR source; technical fields only
  // ==========================================
  CREDIT_CLAIM: [
    { iprLabel: "no", dbField: "no", sqlType: "BIGINT", required: false, verified: false },
    { iprLabel: "claim_ref_number", dbField: "claim_ref_number", sqlType: "TEXT", required: false, verified: false },
    { iprLabel: "policy_number", dbField: "policy_number", sqlType: "TEXT", required: false, verified: false },
    { iprLabel: "insured_name", dbField: "insured_name", sqlType: "TEXT", required: false, verified: false },
    { iprLabel: "date_of_loss", dbField: "date_of_loss", sqlType: "TIMESTAMP", required: false, verified: false },
    { iprLabel: "cause_of_loss", dbField: "cause_of_loss", sqlType: "TEXT", required: false, verified: false },
    { iprLabel: "total_incurred_claim_100", dbField: "total_incurred_claim_100", sqlType: "NUMERIC(28,6)", required: false, verified: false },
    { iprLabel: "paid_claims_indonesia_re_share", dbField: "paid_claims_indonesia_re_share", sqlType: "NUMERIC(28,6)", required: false, verified: false },
    { iprLabel: "note", dbField: "note", sqlType: "TEXT", required: false, verified: false },
    { iprLabel: "period", dbField: "period", sqlType: "TEXT", required: false, verified: false, isAutoGenerated: true }
  ]
};

export function getIprSchema(cob = "FIRE", category = "PREMIUM") {
  const isClaim = String(category || "").toUpperCase().includes("CLAIM") || String(category || "").toUpperCase().includes("KLAIM");
  const isCredit = String(cob || "").toUpperCase().includes("CREDIT") || String(cob || "").toUpperCase().includes("KREDIT");

  if (isCredit) {
    return isClaim ? (iprMasterColumns.CREDIT_CLAIM || []) : (iprMasterColumns.CREDIT_PREMIUM || []);
  }
  return isClaim ? (iprMasterColumns.FIRE_CLAIM || []) : (iprMasterColumns.FIRE_PREMIUM || []);
}

export const IPR_COLUMNS_DEFINITION = iprMasterColumns;
export default iprMasterColumns;
