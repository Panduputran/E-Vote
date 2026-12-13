import apiClient from '../utils/apiClient';
import {
  getCache,
  setCache,
  peekCache,
  getOrFetchCache,
  invalidateCache,
  clearAllCache,
} from '../utils/cacheManager';
import {
  triggerBlobDownload,
  parseContentDispositionFilename,
  extractBlobErrorMessage,
} from '../utils/downloadUtils';

// Export for backward compatibility and cross-module invalidation
export { invalidateCache, clearAllCache };
export const invalidateApiCache = invalidateCache;

// ==============================================================================
// ETL PROCESSING API
// ==============================================================================

export async function uploadBorderoBatch(formData, onProgress) {
  const response = await apiClient.post('/etl/upload-batch', formData, {
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    },
  });
  // Mutasi bordero: bersihkan seluruh cache agar semua view (dashboard, tables, validation, history) sinkron
  invalidateCache();
  return response.data;
}

export async function inspectFile(fileOrFormData, tipe_proses = 'premi', cedant = 'general') {
  let data = fileOrFormData;
  if (fileOrFormData instanceof File || fileOrFormData instanceof Blob) {
    data = new FormData();
    data.append('file', fileOrFormData);
    data.append('tipe_proses', tipe_proses);
    data.append('cedant', cedant);
  } else if (fileOrFormData && !(fileOrFormData instanceof FormData)) {
    data = new FormData();
    if (fileOrFormData.file) data.append('file', fileOrFormData.file);
    data.append('tipe_proses', fileOrFormData.tipe_proses || tipe_proses);
    data.append('cedant', fileOrFormData.cedant || cedant);
  }

  // Biarkan browser dan Axios mengatur boundary multipart/form-data secara otomatis
  const response = await apiClient.post('/etl/inspect', data);
  return response.data;
}

export async function reinspectSheet({ file_id, sheet_name, header_row = null, header_depth = null }) {
  const response = await apiClient.post('/etl/reinspect-sheet', {
    file_id,
    sheet_name,
    header_row,
    header_depth,
  });
  return response.data;
}

export async function processWithMapping(payload, options = {}) {
  const response = await apiClient.post('/etl/process-with-mapping', payload, {
    timeout: 1800000, // 30 menit khusus pemrosesan data bordero besar
    ...options,
  });
  // Mutasi data PostgreSQL: bersihkan seluruh cache
  invalidateCache();
  return response.data;
}

export async function startEtlJob(payload) {
  const response = await apiClient.post('/etl/jobs/start', payload);
  return response.data;
}

export async function getEtlJobProgress(jobId) {
  const response = await apiClient.get(`/etl/jobs/${encodeURIComponent(jobId)}/progress`);
  return response.data;
}

export async function cancelEtlJob(jobId) {
  const response = await apiClient.post(`/etl/jobs/${encodeURIComponent(jobId)}/cancel`);
  return response.data;
}

export async function pauseEtlJob(jobId) {
  const response = await apiClient.post(`/etl/jobs/${encodeURIComponent(jobId)}/pause`);
  return response.data;
}

export async function resumeEtlJob(jobId) {
  const response = await apiClient.post(`/etl/jobs/${encodeURIComponent(jobId)}/resume`);
  return response.data;
}

// ==============================================================================
// CEDANT & METADATA API
// ==============================================================================

let _compCodesInflight = null;

export async function getCedantCompCodes(force = false) {
  const cacheKey = 'cedants_comp_codes_list';
  if (!force) {
    const cached = getCache(cacheKey, 600000); // 10 menit TTL
    if (cached) return cached;
    if (_compCodesInflight) return _compCodesInflight;
  }

  const req = (async () => {
    try {
      const response = await apiClient.get('/tables/cedants/comp-codes');
      if (response.data?.status === 'success' || response.data?.status === 'fallback') {
        setCache(cacheKey, response.data, ['tables', 'cedants'], 600000);
        return response.data;
      }
      return response.data;
    } catch (err) {
      console.warn('[-] Gagal memanggil endpoint comp-codes:', err);
      return { status: 'error', data: [] };
    } finally {
      if (_compCodesInflight === req) {
        _compCodesInflight = null;
      }
    }
  })();

  if (!force) {
    _compCodesInflight = req;
  }
  return req;
}

export function peekSubmissionMatrix(params = {}) {
  const cacheKey = `submission_matrix_${JSON.stringify(params)}`;
  return peekCache(cacheKey, 180000, 900000)?.data || null;
}

export async function getSubmissionMatrix(params = {}, force = false) {
  const cacheKey = `submission_matrix_${JSON.stringify(params)}`;
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/tables/submission-matrix', {
        params: force ? { ...params, force_refresh: true } : params,
      });
      return response.data;
    },
    { ttlMs: 180000, staleMs: 900000, tags: ['tables', 'history'], force, persist: true }
  );
}

// ==============================================================================
// HISTORY & AUDIT LOG API
// ==============================================================================

export async function getHistoryLogs(params = {}) {
  const cacheKey = `history_logs_${JSON.stringify(params)}`;
  const cached = getCache(cacheKey, 60000);
  if (cached) return cached;

  const response = await apiClient.get('/history/logs', { params });
  setCache(cacheKey, response.data, ['history'], 60000);
  return response.data;
}

export async function getHistoryStatistics() {
  const cacheKey = 'history_statistics_summary';
  const cached = getCache(cacheKey, 60000);
  if (cached) return cached;

  const response = await apiClient.get('/history/stats');
  setCache(cacheKey, response.data, ['history'], 60000);
  return response.data;
}

export async function getMappingPresets(params = {}) {
  const cacheKey = `mapping_presets_${JSON.stringify(params)}`;
  const cached = getCache(cacheKey, 120000);
  if (cached) return cached;

  const response = await apiClient.get('/history/presets', { params });
  setCache(cacheKey, response.data, ['presets'], 120000);
  return response.data;
}

export async function saveMappingPreset(payload) {
  const response = await apiClient.post('/history/presets', payload);
  invalidateCache('presets');
  return response.data;
}

export async function deleteMappingPreset(presetId) {
  const response = await apiClient.delete(`/history/presets/${presetId}`);
  invalidateCache('presets');
  return response.data;
}

export async function getMappingKnowledge(params = {}, force = false) {
  const cacheKey = `mapping_knowledge_${JSON.stringify(params)}`;
  const cached = !force ? getCache(cacheKey, 60000) : null;
  if (cached) return cached;

  const response = await apiClient.get('/history/knowledge', { params });
  setCache(cacheKey, response.data, ['presets', 'history'], 60000);
  return response.data;
}

// ==============================================================================
// AUTHENTICATION API — Unified Backend
// ==============================================================================

/**
 * Login user via Unified Authentication API (IndoreETL backend).
 */
export async function loginUser(username_or_email, password) {
  const cleanCred = (username_or_email || '').trim();
  const response = await apiClient.post('/auth/login', {
    username_or_email: cleanCred,
    username: cleanCred,
    password: password,
  });
  return response.data;
}

/**
 * Single Sign-On (SSO): Ambil authorization URL untuk Google atau Microsoft.
 */
export async function getSsoAuthUrl(provider, redirectUri) {
  const params = redirectUri ? { redirect_uri: redirectUri } : {};
  const response = await apiClient.get(`/auth/sso/${encodeURIComponent(provider)}/url`, { params });
  return response.data?.data || response.data;
}

/**
 * Single Sign-On (SSO): Tukarkan authorization code dengan session JWT.
 */
export async function handleSsoCallback(provider, code, state, redirectUri) {
  const payload = {
    code,
    state,
    ...(redirectUri ? { redirect_uri: redirectUri } : {}),
  };
  const response = await apiClient.post(`/auth/sso/${encodeURIComponent(provider)}/callback`, payload);
  return response.data;
}

/**
 * Ambil data profil user saat ini (/auth/users/me).
 * Menggunakan cache memory TTL 1 menit.
 */
export async function getUserProfile() {
  const cacheKey = 'user_profile_me';
  const cached = getCache(cacheKey, 60000);
  if (cached) return cached;

  try {
    const response = await apiClient.get('/auth/me');
    setCache(cacheKey, response.data, ['auth'], 60000);
    return response.data;
  } catch {
    const response = await apiClient.get('/auth/users/me');
    setCache(cacheKey, response.data, ['auth'], 60000);
    return response.data;
  }
}

/**
 * Ambil data user saat ini dari IndoreETL backend (/auth/me).
 */
export async function getCurrentUser() {
  const cacheKey = 'auth_me';
  const cached = getCache(cacheKey, 60000);
  if (cached) return cached;

  const response = await apiClient.get('/auth/me');
  setCache(cacheKey, response.data, ['auth'], 60000);
  return response.data;
}

/**
 * Memeriksa status kesehatan dan konektivitas layanan.
 * @returns {Promise<{ online: boolean, message?: string }>}
 */
export async function checkBackendHealth() {
  try {
    const response = await apiClient.get('/health', { timeout: 3500 });
    return {
      online: response.status === 200,
      message: response.data?.message || 'Service active',
    };
  } catch (error) {
    return {
      online: false,
      message: 'Service is temporarily unreachable.',
      error,
    };
  }
}

// ==============================================================================
// TREATY RU BORDERO VALIDATION API (Database & SAS Viya Orchestration)
// ==============================================================================

/**
 * Memeriksa status database dan engine SAS Viya (cached 60s soft / 5m stale).
 */
export async function getValidationStatus(cob = 'FIRE', category = 'PREMI', force = false) {
  const cleanCategory = (category || 'PREMI').toUpperCase();
  const cleanCob = (cob || 'FIRE').toUpperCase();
  const cacheKey = `validation_status_${cleanCategory}_${cleanCob}`;
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/validation/status', {
        params: { cob: cleanCob, category: cleanCategory },
      });
      return response.data;
    },
    { ttlMs: 60000, staleMs: 300000, tags: ['validation'], force, persist: true }
  );
}

export function peekValidationStatus(cob = 'FIRE', category = 'PREMI') {
  const cleanCategory = (category || 'PREMI').toUpperCase();
  const cleanCob = (cob || 'FIRE').toUpperCase();
  return peekCache(`validation_status_${cleanCategory}_${cleanCob}`, 300000);
}

/**
 * Mengambil opsi filter dinamis (Cedants, COB, Periods) dengan L1+L2 browser cache.
 */
export async function getValidationFilters(cob = 'FIRE', category = 'PREMI', force = false) {
  const cleanCategory = (category || 'PREMI').toUpperCase();
  const cleanCob = (cob || 'FIRE').toUpperCase();
  const cacheKey = `validation_filters_treaty_ru_${cleanCategory}_${cleanCob}`;
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/validation/filters', {
        params: { cob: cleanCob, category: cleanCategory },
      });
      return response.data;
    },
    { ttlMs: 300000, staleMs: 900000, tags: ['validation'], force, persist: true }
  );
}

export function peekValidationFilters(cob = 'FIRE', category = 'PREMI') {
  const cleanCategory = (category || 'PREMI').toUpperCase();
  const cleanCob = (cob || 'FIRE').toUpperCase();
  return peekCache(`validation_filters_treaty_ru_${cleanCategory}_${cleanCob}`, 900000);
}

function buildValidationDataKey(params = {}) {
  const queryParams = {
    category: 'PREMI',
    ceded_premium_status: 'ALL',
    treaty_type: 'ALL',
    only_corrected: false,
    ...params,
  };
  if (!queryParams.only_corrected) {
    delete queryParams.only_corrected;
  }
  return {
    queryParams,
    cacheKey: `validation_data_${JSON.stringify(queryParams)}`,
  };
}

/**
 * Mengambil data baris transaksi bordero yang tervalidasi (L1+L2 browser cache + SWR).
 */
export async function getValidationData(params = {}, force = false) {
  const { queryParams, cacheKey } = buildValidationDataKey(params);
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/validation/data', { params: queryParams });
      return response.data;
    },
    { ttlMs: 180000, staleMs: 900000, tags: ['validation'], force, persist: true }
  );
}

export function peekValidationData(params = {}) {
  const { cacheKey } = buildValidationDataKey(params);
  return peekCache(cacheKey, 900000);
}

/**
 * Mengambil metrik Data Quality dari tabel bordero_premi_fire_dq_test / bordero_claim_fire_dq_test.
 */
export async function getValidationDqSummary(params = {}, force = false) {
  const queryParams = {
    category: 'PREMI',
    ...params,
  };
  const cacheKey = `validation_dq_${JSON.stringify(queryParams)}`;
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/validation/dq-summary', { params: queryParams });
      return response.data;
    },
    { ttlMs: 180000, staleMs: 900000, tags: ['validation'], force, persist: true }
  );
}

export function peekValidationDqSummary(params = {}) {
  const queryParams = {
    category: 'PREMI',
    ...params,
  };
  return peekCache(`validation_dq_${JSON.stringify(queryParams)}`, 900000);
}

export function clearValidationCache() {
  invalidateCache('validation');
}

/**
 * Mengambil opsi Treaty Code (Quota Share & Surplus) per UW Year dari clickhouse.treaty
 * beserta status pilihan aktif (is_valid = 1) di public.treaty_code_validation.
 */
export async function getValidationTreatyOptions(cedant = 'LT043', category = 'PREMI') {
  const response = await apiClient.get('/validation/treaty-options', {
    params: { cedant, category },
  });
  return response.data;
}

/**
 * Menyimpan pilihan Treaty Code per UW Year ke tabel public.treaty_code_validation
 * (is_valid = 1 untuk opsi terpilih, is_valid = 0 untuk opsi lainnya).
 */
export async function saveValidationTreatyOptions(payload = {}) {
  const response = await apiClient.post('/validation/treaty-options/save', payload);
  return response.data;
}

/**
 * Mengunduh file Excel (.xlsx) hasil pemetaan Treaty Code dari public.treaty_code_validation.
 */
export async function exportValidationTreatyOptions(cedant = 'ALL', category = 'PREMI') {
  const cleanCedant = cedant || 'ALL';
  try {
    const response = await apiClient.get('/validation/treaty-options/export', {
      params: { cedant: cleanCedant, category },
      responseType: 'blob',
    });
    const fallbackFilename = `Treaty_Code_Validation_${cleanCedant}.xlsx`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackFilename
    );
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    triggerBlobDownload(blob, filename);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Failed to export Treaty Code mapping workbook.'
    );
    throw new Error(message, { cause: err });
  }
}

/**
 * Memicu eksekusi job validasi SAS Viya secara asinkron di background (dengan strict mutex lock).
 */
export async function startValidationJob(payload = {}) {
  const response = await apiClient.post('/validation/jobs/start', payload);
  invalidateCache('validation');
  return response.data;
}

/**
 * Memeriksa apakah ada job validasi SAS Viya yang sedang berjalan di server.
 */
export async function getActiveValidationJob() {
  const response = await apiClient.get('/validation/jobs/active');
  return response.data;
}

/**
 * Mengambil progres eksekusi job validasi SAS Viya (0-100%, step_message, status).
 */
export async function getValidationJobProgress(jobId) {
  if (!jobId) return null;
  const response = await apiClient.get(`/validation/jobs/${encodeURIComponent(jobId)}/progress`);
  return response.data;
}

/**
 * Membatalkan job validasi SAS Viya yang sedang berjalan.
 */
export async function cancelValidationJob(jobId) {
  if (!jobId) return null;
  const response = await apiClient.post(`/validation/jobs/${encodeURIComponent(jobId)}/cancel`);
  return response.data;
}

/**
 * Memicu eksekusi job validasi SAS Viya dari backend.
 */
export async function triggerValidationJob(payload = {}) {
  const response = await apiClient.post('/validation/validate', payload);
  invalidateCache('validation');
  return response.data;
}

/**
 * Memeriksa status eksekusi job validasi SAS Viya berdasarkan job_id.
 */
export async function getValidationJobStatus(jobId) {
  if (!jobId) return { success: false, state: 'unknown' };
  const response = await apiClient.get(`/validation/job-status/${encodeURIComponent(jobId)}`);
  return response.data;
}

/**
 * Menghitung estimasi jumlah baris ekspor secara ringan untuk panel Live Row Count di modal ekspor.
 */
export async function estimateExportValidationRows(params = {}) {
  const queryParams = {
    category: 'PREMI',
    cedant: 'ALL',
    cob: 'FIRE',
    periods: 'ALL',
    status: 'ALL',
    ceded_premium_status: 'ALL',
    treaty_type: 'ALL',
    ...params,
  };
  const response = await apiClient.get('/validation/export-estimate', {
    params: queryParams,
  });
  return response.data;
}

/**
 * Mengunduh data validasi (CSV / Excel XLSX) dengan dukungan multi-periode, sampling (max_rows),
 * kategori (PREMI / KLAIM), serta mode clean_ibr_only (tanpa kolom audit validasi).
 */
export async function exportValidationData(params = {}) {
  const queryParams = {
    category: 'PREMI',
    ceded_premium_status: 'ALL',
    treaty_type: 'ALL',
    ...params,
  };
  if (!queryParams.max_rows || Number(queryParams.max_rows) <= 0) {
    delete queryParams.max_rows;
  }
  if (queryParams.clean_ibr_only === undefined || queryParams.clean_ibr_only === null) {
    delete queryParams.clean_ibr_only;
  }
  try {
    const response = await apiClient.get('/validation/export', {
      params: queryParams,
      responseType: 'blob'
    });
    return response.data;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Failed to export validation data. Please try again.'
    );
    throw new Error(message, { cause: err });
  }
}

/**
 * Helper unduh langsung file Excel/CSV validasi dengan nama file menyesuaikan kategori (CLAIM vs PREMI)
 * serta penanda _IBR_Clean apabila diekspor dalam format bersih IBR.
 */
export async function exportValidationExcel(params = {}) {
  const category = (params.category || 'PREMI').toUpperCase();
  const categoryLabel = category === 'KLAIM' || category === 'CLAIM' ? 'CLAIM' : 'PREMI';
  const format = params.format || 'xlsx';
  const cedantLabel = !params.cedant || params.cedant === 'ALL' ? 'ALL_CEDANTS' : params.cedant;
  const periodLabel = String(params.periods || params.period || 'ALL').replace(/[,\s]+/g, '_');
  const isCleanIbr = Boolean(
    params.clean_ibr_only ||
      String(params.status || '').toUpperCase() === 'FLAG_ALL_VALID' ||
      String(params.status || '').toUpperCase() === 'CLEAN'
  );
  const cleanLabel = isCleanIbr ? '_IBR_Clean' : '';

  const blobData = await exportValidationData({
    ...params,
    category,
    format,
    clean_ibr_only: isCleanIbr,
  });

  const mimeType =
    String(format).toLowerCase() === 'csv'
      ? 'text/csv;charset=utf-8;'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const filename = `Bordero_Validation_${categoryLabel}_${params.cob || 'FIRE'}_${cedantLabel}_${periodLabel}${cleanLabel}.${format}`;
  triggerBlobDownload(new Blob([blobData], { type: mimeType }), filename, mimeType);
  return true;
}

/**
 * Mengambil ringkasan rekonsiliasi SOA (Summary Tab) per Ceding Company, Treaty Code, dan Original Currency.
 */
export async function getValidationSoaSummary(params = {}, force = false) {
  const normCategory = String(params.category || 'PREMI').trim().toUpperCase() || 'PREMI';
  const queryParams = {
    cob: 'FIRE',
    cedant: 'ALL',
    period: 'ALL',
    uw_year: 'ALL',
    spreading_status: 'ALL',
    treaty_type: 'ALL',
    treaty_code: 'ALL',
    currency: 'ALL',
    ...params,
    category: normCategory,
  };
  const cacheKey = [
    'val_soa_summary',
    queryParams.category,
    queryParams.cob,
    queryParams.cedant,
    queryParams.period,
    queryParams.uw_year,
    queryParams.spreading_status,
    queryParams.treaty_type,
    queryParams.treaty_code,
    queryParams.currency,
  ].join('|');
  return getOrFetchCache(
    cacheKey,
    async () => {
      const response = await apiClient.get('/validation/soa-summary', {
        params: force ? { ...queryParams, force_refresh: true } : queryParams,
      });
      return response.data;
    },
    { ttlMs: 180000, staleMs: 900000, tags: ['validation'], force, persist: true }
  );
}

export function peekValidationSoaSummary(params = {}) {
  const normCategory = String(params.category || 'PREMI').trim().toUpperCase() || 'PREMI';
  const queryParams = {
    cob: 'FIRE',
    cedant: 'ALL',
    period: 'ALL',
    uw_year: 'ALL',
    spreading_status: 'ALL',
    treaty_type: 'ALL',
    treaty_code: 'ALL',
    currency: 'ALL',
    ...params,
    category: normCategory,
  };
  const cacheKey = [
    'val_soa_summary_v3',
    queryParams.category,
    queryParams.cob,
    queryParams.cedant,
    queryParams.period,
    queryParams.uw_year,
    queryParams.spreading_status,
    queryParams.treaty_type,
    queryParams.treaty_code,
    queryParams.currency,
  ].join('|');
  return peekCache(cacheKey, 180000, 900000)?.data || null;
}

/**
 * Mengambil rincian data SOA Statement dari clickhouse.statement secara on-demand
 * berdasarkan TREATY_CODE (stat_trt), diurutkan berdasarkan stat_prd_from ASC.
 */
export async function getSoaStatementByTreaty(treatyCode, currency = 'ALL', force = false) {
  const tc = String(treatyCode || '').trim();
  const curr = String(currency || 'ALL').trim().toUpperCase() || 'ALL';
  if (!tc) {
    return { status: 'success', treaty_code: '', currency: curr, total_rows: 0, returned_rows: 0, totals_by_currency: [], rows: [] };
  }
  const cacheKey = `val_soa_statement_${tc.toUpperCase()}_${curr}`;
  if (!force) {
    const cached = getCache(cacheKey, 60000);
    if (cached) return cached;
  }
  const response = await apiClient.get('/validation/soa-statement', {
    params: { treaty_code: tc, currency: curr },
  });
  setCache(cacheKey, response.data, ['validation'], 60000);
  return response.data;
}

/**
 * Mengunduh file Excel (.xlsx) untuk Laporan Rekonsiliasi SOA Summary.
 */
export async function exportValidationSoaSummaryExcel(params = {}) {
  const normCategory = String(params.category || 'PREMI').trim().toUpperCase() || 'PREMI';
  const queryParams = {
    cob: 'FIRE',
    cedant: 'ALL',
    period: 'ALL',
    uw_year: 'ALL',
    spreading_status: 'ALL',
    treaty_type: 'ALL',
    treaty_code: 'ALL',
    currency: 'ALL',
    ...params,
    category: normCategory,
  };
  try {
    const response = await apiClient.get('/validation/soa-summary/export', {
      params: queryParams,
      responseType: 'blob',
    });
    const catLabel = String(queryParams.category || 'PREMI').toUpperCase();
    const cedLabel = String(queryParams.cedant || 'ALL').toUpperCase();
    const currLabel = String(queryParams.currency || 'ALL').toUpperCase();
    const spreadLabel = String(queryParams.spreading_status || 'ALL').toUpperCase();
    const fallbackFilename = `SOA_Summary_Reconciliation_${catLabel}_${cedLabel}_${currLabel}_${spreadLabel}.xlsx`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackFilename
    );
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Failed to export SOA reconciliation summary workbook.'
    );
    throw new Error(message, { cause: err });
  }
}

/**
 * Mengambil daftar tabel staging premi (`premi_*_fire`) yang aktif untuk tab Rekonsiliasi Staging.
 */
export async function getStagingReconciliationTables(force = false) {
  const cacheKey = 'val_staging_recon_tables';
  if (!force) {
    const cached = getCache(cacheKey, 120000);
    if (cached) return cached;
  }
  const response = await apiClient.get('/validation/staging-reconciliation/tables', {
    params: force ? { force_refresh: true } : {},
  });
  setCache(cacheKey, response.data, ['validation'], 120000);
  return response.data;
}

/**
 * Mengambil hasil screening Rekonsiliasi Staging (Total Keseluruhan vs Total QS vs Total Surplus).
 */
export async function getStagingReconciliation(params = {}, force = false) {
  const queryParams = {
    table_name: 'premi_tripakarta_fire',
    period: 'ALL',
    currency: 'ALL',
    include_versions: false,
    ...params,
  };
  const cacheKey = `val_staging_recon_${JSON.stringify(queryParams)}`;
  if (!force) {
    const cached = getCache(cacheKey, 60000);
    if (cached) return cached;
  }
  const response = await apiClient.get('/validation/staging-reconciliation', {
    params: force ? { ...queryParams, force_refresh: true } : queryParams,
  });
  setCache(cacheKey, response.data, ['validation'], 60000);
  return response.data;
}

/**
 * Mengunduh file Excel (.xlsx) Laporan Screening & Rekonsiliasi Staging.
 */
export async function exportStagingReconciliationExcel(params = {}) {
  const queryParams = {
    table_name: 'premi_tripakarta_fire',
    period: 'ALL',
    currency: 'ALL',
    include_versions: false,
    ...params,
  };
  try {
    const response = await apiClient.get('/validation/staging-reconciliation/export', {
      params: queryParams,
      responseType: 'blob',
    });
    const tblLabel = String(queryParams.table_name || 'ALL');
    const currLabel = String(queryParams.currency || 'ALL').toUpperCase();
    const fallbackFilename = `Rekonsiliasi_Staging_${tblLabel}_${currLabel}.xlsx`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackFilename
    );
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Gagal mengekspor laporan Rekonsiliasi Staging (.xlsx).'
    );
    throw new Error(message, { cause: err });
  }
}

/**
 * Menyimpan perubahan manual status validasi (val_*) dan memicu rekalkulasi AND logic.
 */
export async function applyValidationOverrides(payload = {}) {
  const response = await apiClient.post('/validation/overrides/apply', payload);
  invalidateCache(['validation']);
  return response.data;
}

/**
 * Mereset manual override validasi kembali ke nilai awal kalkulasi SAS.
 */
export async function resetValidationOverrides(payload = {}) {
  const response = await apiClient.post('/validation/overrides/reset', payload);
  invalidateCache(['validation']);
  return response.data;
}

/**
 * Menyimpan koreksi nilai field IPR user secara non-destruktif ke public.bordero_ipr_correction.
 */
export async function applyValidationCorrections(payload = {}) {
  const response = await apiClient.post('/validation/corrections/apply', payload);
  invalidateCache(['validation']);
  return response.data;
}

/**
 * Menghapus koreksi field IPR dari bordero_ipr_correction agar baris kembali ke nilai asli SAS.
 */
export async function resetValidationCorrections(payload = {}) {
  const response = await apiClient.post('/validation/corrections/reset', payload);
  invalidateCache(['validation']);
  return response.data;
}

/**
 * Mengambil riwayat koreksi field IPR aktif dari bordero_ipr_correction.
 */
export async function getValidationCorrectionHistory(params = {}, force = false) {
  const queryParams = {
    category: 'PREMI',
    cedant: 'ALL',
    period: 'ALL',
    search: '',
    limit: 100,
    offset: 0,
    ...params,
  };
  const cacheKey = `val_corr_history_${JSON.stringify(queryParams)}`;
  if (!force) {
    const cached = getCache(cacheKey, 30000);
    if (cached) return cached;
  }
  const response = await apiClient.get('/validation/corrections/history', { params: queryParams });
  setCache(cacheKey, response.data, ['validation'], 30000);
  return response.data;
}

/**
 * Mengunduh log koreksi IPR dalam format Excel (.xlsx).
 */
export async function exportValidationCorrectionsExcel(params = {}) {
  const queryParams = {
    category: 'PREMI',
    cedant: 'ALL',
    period: 'ALL',
    search: '',
    ...params,
  };
  try {
    const response = await apiClient.get('/validation/corrections/export', {
      params: queryParams,
      responseType: 'blob',
    });
    const catLabel = String(queryParams.category || 'PREMI').toUpperCase();
    const cedLabel = String(queryParams.cedant || 'ALL').toUpperCase();
    const fallbackFilename = `Log_Koreksi_IPR_${catLabel}_${cedLabel}.xlsx`;
    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackFilename
    );
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Gagal mengekspor log koreksi data IPR (.xlsx).'
    );
    throw new Error(message, { cause: err });
  }
}



// ==============================================================================
// RU NOTES API (PostgreSQL database: ru_notes & ru_note_attachments)
// ==============================================================================

export async function getNotesApi() {
  const response = await apiClient.get('/notes');
  return response.data?.data || [];
}

export async function createNoteApi(payload) {
  const response = await apiClient.post('/notes', payload);
  return response.data?.data;
}

export async function updateNoteApi(noteId, payload) {
  const response = await apiClient.put(`/notes/${encodeURIComponent(noteId)}`, payload);
  return response.data?.data;
}

export async function deleteNoteApi(noteId) {
  const response = await apiClient.delete(`/notes/${encodeURIComponent(noteId)}`);
  return response.data;
}

export async function uploadNoteAttachmentApi(noteId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post(`/notes/${encodeURIComponent(noteId)}/upload`, formData);
  return response.data?.data;
}

export async function deleteNoteAttachmentApi(attachmentId) {
  const response = await apiClient.delete(`/notes/attachments/${encodeURIComponent(attachmentId)}`);
  return response.data;
}

// ==============================================================================
// RU NOTIFICATIONS API (PostgreSQL database: ru_notifications)
// ==============================================================================

export async function getNotificationsApi(limitOrParams = 50) {
  const params =
    typeof limitOrParams === 'number'
      ? { limit: limitOrParams }
      : { limit: 50, ...(limitOrParams || {}) };
  const response = await apiClient.get('/notifications', { params });
  const body = response.data || {};
  const data = Array.isArray(body.data) ? body.data : [];
  return {
    data,
    unread_count:
      typeof body.unread_count === 'number'
        ? body.unread_count
        : data.filter((n) => !n.is_read && !n.isRead).length,
    total_count: typeof body.total_count === 'number' ? body.total_count : data.length,
    category_counts: body.category_counts || null,
    has_more: Boolean(body.has_more),
  };
}

export async function createNotificationApi(payload) {
  const response = await apiClient.post('/notifications', payload);
  return response.data;
}

export async function markNotificationReadApi(notifId) {
  const response = await apiClient.patch(`/notifications/${encodeURIComponent(notifId)}/read`);
  return response.data;
}

export async function markAllNotificationsReadApi() {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
}

export async function dismissNotificationApi(notifId) {
  const response = await apiClient.delete(`/notifications/${encodeURIComponent(notifId)}`);
  return response.data;
}

export async function clearAllNotificationsApi() {
  const response = await apiClient.delete('/notifications');
  return response.data;
}

// ==============================================================================
// RU USER SETTINGS API (PostgreSQL database: ru_user_settings)
// ==============================================================================

export async function getUserSettingsApi() {
  const response = await apiClient.get('/settings');
  return response.data?.data;
}

export async function updateUserSettingsApi(payload) {
  const response = await apiClient.put('/settings', payload);
  return response.data?.data;
}

// ==============================================================================
// DATA VERSIONING, HISTORICAL ARCHIVE, BACKUP & RECOVERY API
// ==============================================================================

export async function getDataVersions(params = {}, force = false) {
  const cacheKey = `data_versions_${JSON.stringify(params)}`;
  if (!force) {
    const cached = getCache(cacheKey, 45000);
    if (cached) return cached;
  }

  const response = await apiClient.get('/versions', { params });
  setCache(cacheKey, response.data, ['versions', 'history'], 45000);
  return response.data;
}

export async function getVersionPreview(versionId, params = {}) {
  const response = await apiClient.get(`/versions/${encodeURIComponent(versionId)}/preview`, {
    params,
  });
  return response.data;
}

export async function exportVersionBackup(versionId, format = 'xlsx', fallbackFilename = '') {
  const cleanFmt = String(format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
  try {
    const response = await apiClient.get(`/versions/${encodeURIComponent(versionId)}/export`, {
      params: { format: cleanFmt },
      responseType: 'blob',
    });

    const filename = parseContentDispositionFilename(
      response.headers?.['content-disposition'],
      fallbackFilename || `BACKUP_VERSION_${versionId}.${cleanFmt}`
    );

    const mimeType =
      cleanFmt === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    triggerBlobDownload(new Blob([response.data], { type: mimeType }), filename, mimeType);
    return true;
  } catch (err) {
    const message = await extractBlobErrorMessage(
      err,
      'Failed to export version backup.'
    );
    throw new Error(message, { cause: err });
  }
}

export async function createManualVersionBackup(payload) {
  const response = await apiClient.post('/versions/manual-backup', payload);
  invalidateCache('versions');
  invalidateCache('history');
  return response.data;
}

export async function toggleVersionRecoverable(versionId, payload) {
  const response = await apiClient.patch(
    `/versions/${encodeURIComponent(versionId)}/recoverable`,
    payload
  );
  invalidateCache('versions');
  return response.data;
}

export async function recoverDataVersion(versionId, payload = { backup_current: true }) {
  const response = await apiClient.post(
    `/versions/${encodeURIComponent(versionId)}/recover`,
    payload
  );
  // Recovery memodifikasi isi tabel bordero aktif: bersihkan seluruh cache aplikasi
  invalidateCache();
  return response.data;
}

export async function deleteDataVersion(versionId) {
  const response = await apiClient.delete(`/versions/${encodeURIComponent(versionId)}`);
  invalidateCache('versions');
  return response.data;
}

export async function listBorderoTables(cob = 'ALL') {
  const response = await apiClient.get('/tables/list', { params: { cob } });
  return response.data?.tables || [];
}

export async function getBorderoTablePeriods(tableName) {
  if (!tableName) return [];
  const response = await apiClient.get(`/tables/${encodeURIComponent(tableName)}/periods`);
  return response.data?.periods || [];
}

// ==============================================================================
// MASTER TREATY LOOKUP & CLAIM INTERACTIVE DETAIL MODALS (CASH CALL & PREMI MATCH)
// ==============================================================================

export async function getMasterTreaties(cedantCode, cob = 'FIRE', force = false) {
  const ced = String(cedantCode || '').trim().toUpperCase();
  if (!ced || ced === 'ALL') return { status: 'success', cedant_code: ced, items: [] };
  const normCob = String(cob || 'FIRE').trim().toUpperCase() || 'FIRE';
  const cacheKey = `val_master_treaties_${ced}_${normCob}`;
  if (!force) {
    const cached = getCache(cacheKey, 300000);
    if (cached) return cached;
  }
  const response = await apiClient.get('/validation/master-treaties', {
    params: { cedant: ced, cob: normCob },
  });
  setCache(cacheKey, response.data, ['validation'], 300000);
  return response.data;
}

export async function getClaimCashcallDetail(params = {}) {
  const response = await apiClient.get('/validation/claim-cashcall-detail', { params });
  return response.data;
}

export async function getClaimPremiMatch(params = {}) {
  const response = await apiClient.get('/validation/claim-premi-match', { params });
  return response.data;
}
