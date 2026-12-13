import { PREMIUM_REFERENCE } from './premiumReference.js';

export const PREMIUM_VARIANT_BY_CEDANT = {
  tripakarta: 'tripakarta_1',
  buanaindependent: 'buanaindependent_1',
  wahanatata: 'wahanatata_premi',
  tokiomarine: 'tokiomarine_premi',
  chinains: 'chinains_premi',
  lippo: 'lippo_premi',
  bintang: 'bintang_premi',
  bintang_2025: 'bintang_2025_premi',
  zurich: 'zurich_premi',
  sompo: 'sompo_premi',
  brins: 'brins_premi',
  allianz: 'allianz_2025_premi',
  allianz_2025: 'allianz_2025_premi',
  arthagraha: 'arthagraha_premi',
  asei: 'asei_premi',
  avrist: 'avrist_premi',
  bess: 'bess_premi',
  bhakti: 'bhakti_premi',
  binadana: 'binadana_premi',
  cakrawala: 'cakrawala_premi',
  candiutama: 'candiutama_premi',
  bcainsurance: 'bcainsurance_premi',
  csi: 'bcainsurance_premi',
  sinarmas: 'sinarmas_premi',
  jasindo: 'jasindo_premi',
  jasaraharjaputera: 'jasaraharjaputera_premi',
  etiqa: 'etiqa_premi',
  fpg: 'fpg_premi',
  gegii: 'gegii_premi',
  hartaaman: 'hartaaman_premi',
};

// The workbook compares headers, including several columns whose business
// meaning is not equivalent to the IPR field. Show them in comparison, but
// require a manual decision before loading them into a typed IPR column.
const UNVERIFIED_FIELDS = {
  tripakarta_1: new Set(['cedant_share_percent']),
  aca_1: new Set(['cedant_share_percent']),
  buanaindependent_1: new Set(['is_endorsement', 'cedant_share_percent']),
  wahanatata_premi: new Set(['cedant_share_percent']),
  tokiomarine_premi: new Set(['insured_affiliation', 'premium_net_rate']),
  chinains_premi: new Set([
    'certificate_number', 'cedant_share_amount', 'discount',
  ]),
  lippo_premi: new Set(),
  bintang_premi: new Set(['cedant_share_percent', 'indonesia_re_share_premium']),
  bintang_2025_premi: new Set(['cedant_share_percent']),
  zurich_premi: new Set(['no', 'insured_affiliation', 'is_endorsement']),
  sompo_premi: new Set(),
  brins_premi: new Set(),
  allianz_2025_premi: new Set(),
  allianz_premi: new Set(),
  arthagraha_premi: new Set(['occupation_code', 'occupation', 'location']),
  asei_premi: new Set(['cedant_share_percent']),
  avrist_premi: new Set(),
  bess_premi: new Set(),
  bhakti_premi: new Set(),
  binadana_premi: new Set(),
  cakrawala_premi: new Set(),
  candiutama_premi: new Set(),
  bcainsurance_premi: new Set(),
  sinarmas_premi: new Set(),
  jasindo_premi: new Set(),
  jasaraharjaputera_premi: new Set(),
  etiqa_premi: new Set(),
  fpg_premi: new Set(),
  gegii_premi: new Set(),
  hartaaman_premi: new Set(),
};

export function isVerifiedPremiumField(variant, field) {
  const label = PREMIUM_REFERENCE[variant]?.[field];
  return Boolean(label && label.toLowerCase() !== 'calc' && !UNVERIFIED_FIELDS[variant]?.has(field));
}

export function getPremiumReferenceLabel(variant, field) {
  const label = PREMIUM_REFERENCE[variant]?.[field];
  if (label?.toLowerCase() === 'calc') return '';
  if (variant === 'aca_1' && ['cedant_share_percent', 'ceded_premium_100', 'indonesia_re_share_premium'].includes(field)) return '';
  return label || '-';
}
