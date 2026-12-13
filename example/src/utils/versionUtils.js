/**
 * Format kanonikal label versi historis: {cedant}-v{version_no}-{year}{periode}
 * Contoh: tripakarta-v1-2025q1
 */
export function formatVersionLabel(versionObj) {
  if (!versionObj || typeof versionObj !== 'object') return 'v1';

  const rawCedant = String(versionObj.cedant_code || '').trim().toLowerCase();
  let inferredCedant = rawCedant;

  if ((!inferredCedant || inferredCedant === 'cedant') && versionObj.source_table) {
    const tbl = String(versionObj.source_table).toLowerCase().replace(/^(premi|claim)_/, '');
    const stripped = tbl.replace(
      /_(bond_subrogation|money_insurance|billboard_glass|event_cancel|engineering|satellite|liability|offshore|aviation|onshore|hio_ins|credit|kredit|health|cargo|fire|hull|bond|mpar|mv|pa)(?:_(?:qs|spl))?$/,
      ''
    );
    if (stripped) inferredCedant = stripped;
  }

  const cedSlug = (inferredCedant || 'cedant').replace(/[^a-z0-9]+/g, '') || 'cedant';
  const verNo = Number(versionObj.version_no) || 1;

  const rawPeriod = String(versionObj.period || '').trim().toLowerCase();
  const yearMatch = rawPeriod.match(/\b((?:19|20)\d{2})\b/) || rawPeriod.match(/((?:19|20)\d{2})/);
  const yearPart = yearMatch ? yearMatch[1] : '';

  const remainder = yearMatch
    ? `${rawPeriod.slice(0, yearMatch.index)} ${rawPeriod.slice(yearMatch.index + yearMatch[0].length)}`
    : rawPeriod;
  const periodSlug = remainder.replace(/[^a-z0-9]+/g, '');

  const yearPeriodPart =
    yearPart && periodSlug
      ? `${yearPart}${periodSlug}`
      : yearPart || periodSlug || 'period';

  return `${cedSlug}-v${verNo}-${yearPeriodPart}`;
}
