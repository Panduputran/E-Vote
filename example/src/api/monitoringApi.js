import apiClient from '../utils/apiClient';
import {
  getOrFetchCache,
  invalidateCache,
  peekCache,
} from '../utils/cacheManager';
import {
  extractBlobErrorMessage,
  parseContentDispositionFilename,
  triggerBlobDownload,
} from '../utils/downloadUtils';

const MON_FILTERS_TTL_MS = 600000; // 10 menit soft TTL
const MON_DATA_TTL_MS = 180000; // 3 menit soft TTL
const MON_STALE_MS = 900000; // 15 menit stale-while-revalidate

export function clearMonitoringCache() {
  invalidateCache('monitoring');
}

function cachedMonGet(key, ttlMs, fetcher, force = false) {
  return getOrFetchCache(key, fetcher, {
    ttlMs,
    staleMs: MON_STALE_MS,
    tags: ['monitoring'],
    force,
    persist: true,
  });
}

export function peekSoaMissingFilters() {
  return peekCache('soa_missing_filters', MON_FILTERS_TTL_MS, MON_STALE_MS)?.data || null;
}

export function peekSoaMissingSummary(params = {}) {
  const clean = cleanParams(normalizeSoaParams(params));
  return peekCache(`soa_missing_summary_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, MON_STALE_MS)?.data || null;
}

export function peekSoaMissingCedants(params = {}) {
  const clean = cleanParams(normalizeSoaParams({ page: 1, size: 25, ...params }));
  return peekCache(`soa_missing_cedants_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, MON_STALE_MS)?.data || null;
}

export function peekSoaMissingTreaties(params = {}) {
  const clean = cleanParams(normalizeSoaParams({ page: 1, size: 25, ...params }));
  return peekCache(`soa_missing_treaties_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, MON_STALE_MS)?.data || null;
}

export function peekLpcFilters() {
  return peekCache('lpc_filters', MON_FILTERS_TTL_MS, MON_STALE_MS)?.data || null;
}

export function peekLpcData(params = {}) {
  const clean = cleanParams({ page: 1, size: 25, ...params });
  return peekCache(`lpc_data_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, MON_STALE_MS)?.data || null;
}

function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) {
      if (v.length > 0) out[k] = v.join(',');
      return;
    }
    const str = String(v).trim();
    if (str !== '') {
      out[k] = str;
    }
  });
  return out;
}

function normalizeSoaParams(params = {}) {
  const next = { ...params };
  if (next.cedant_prefix !== undefined && next.cedant_prefix !== null) {
    const pfx = String(next.cedant_prefix).trim().toUpperCase();
    if (!pfx || pfx === 'ALL') {
      delete next.cedant_prefix;
    } else {
      next.cedant_prefix = pfx.slice(0, 1);
    }
  }
  return next;
}

// ==============================================================================
// MODUL 1: DASHBOARD SOA MISSING
// ==============================================================================

export async function getSoaMissingFilters() {
  return cachedMonGet('soa_missing_filters', MON_FILTERS_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/soa-missing/filters');
    return response.data;
  });
}

export async function getSoaMissingSummary(params = {}) {
  const clean = cleanParams(normalizeSoaParams(params));
  return cachedMonGet(`soa_missing_summary_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/soa-missing/summary', { params: clean });
    return response.data;
  });
}

export async function getSoaMissingCedants(params = {}) {
  const clean = cleanParams(normalizeSoaParams({ page: 1, size: 25, ...params }));
  return cachedMonGet(`soa_missing_cedants_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/soa-missing/cedants', { params: clean });
    return response.data;
  });
}

export async function getSoaMissingTreaties(params = {}) {
  const clean = cleanParams(normalizeSoaParams({ page: 1, size: 25, ...params }));
  return cachedMonGet(`soa_missing_treaties_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/soa-missing/treaties', { params: clean });
    return response.data;
  });
}

export async function exportSoaMissingFile(params = {}) {
  const cleaned = cleanParams(normalizeSoaParams({ tab: 'sum', format: 'xlsx', ...params }));
  const fmt = String(cleaned.format || 'xlsx').toLowerCase();
  try {
    const response = await apiClient.get('/monitoring/soa-missing/export', {
      params: cleaned,
      responseType: 'blob',
    });
    const fallbackName = `SOA_${cleaned.tab}_filtered.${fmt}`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackName
    );
    const mimeType =
      fmt === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Gagal mengekspor data Dashboard SOA Missing.'
    );
    throw new Error(message, { cause: err });
  }
}

// ==============================================================================
// MODUL 2: DASHBOARD LOSS PARTICIPATION CLAUSE (LPC)
// ==============================================================================

export async function getLpcFilters() {
  return cachedMonGet('lpc_filters', MON_FILTERS_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/lpc/filters');
    return response.data;
  });
}

export async function getLpcData(params = {}) {
  const clean = cleanParams({ page: 1, size: 25, ...params });
  return cachedMonGet(`lpc_data_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, async () => {
    const response = await apiClient.get('/monitoring/lpc/data', { params: clean });
    return response.data;
  });
}

export async function getLpcTreatyDetail(treatyCode, params = {}) {
  const cleanCode = String(treatyCode || '').trim();
  const clean = cleanParams(params);
  return cachedMonGet(`lpc_detail_${cleanCode}_${JSON.stringify(clean)}`, MON_DATA_TTL_MS, async () => {
    const encoded = encodeURIComponent(cleanCode);
    const response = await apiClient.get(`/monitoring/lpc/treaty-detail/${encoded}`, {
      params: clean,
    });
    return response.data;
  });
}

export async function exportLpcFile(params = {}) {
  const cleaned = cleanParams({ format: 'xlsx', ...params });
  const fmt = String(cleaned.format || 'xlsx').toLowerCase();
  try {
    const response = await apiClient.get('/monitoring/lpc/export', {
      params: cleaned,
      responseType: 'blob',
    });
    const fallbackName = `LPC_filtered.${fmt}`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackName
    );
    const mimeType =
      fmt === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Gagal mengekspor data Dashboard LPC.'
    );
    throw new Error(message, { cause: err });
  }
}

export async function exportLpcTreatyDetailFile(treatyCode, params = {}) {
  const encoded = encodeURIComponent(String(treatyCode || '').trim());
  const cleaned = cleanParams({ format: 'xlsx', ...params });
  const fmt = String(cleaned.format || 'xlsx').toLowerCase();
  try {
    const response = await apiClient.get(`/monitoring/lpc/treaty-detail/${encoded}/export`, {
      params: cleaned,
      responseType: 'blob',
    });
    const fallbackName = `Detail_Treaty_${String(treatyCode || 'TREATY').trim()}.${fmt}`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackName
    );
    const mimeType =
      fmt === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Gagal mengekspor rincian Detail Treaty Missing.'
    );
    throw new Error(message, { cause: err });
  }
}
