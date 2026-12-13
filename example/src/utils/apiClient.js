import axios from 'axios';
import { redirectToModule } from './moduleNavigation';

const rawApiUrl = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_TREATY_RU_URL) ||
  'http://localhost:8000'
).trim().replace(/\/+$/, '');
const normalizedApiBaseUrl = rawApiUrl.endsWith('/api/v1') ? rawApiUrl : `${rawApiUrl}/api/v1`;

const apiClient = axios.create({
  baseURL: normalizedApiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 900000, // 15 menit default timeout untuk operasi data besar
});

// Browser authentication uses HttpOnly cookies; JavaScript never reads a token.
apiClient.interceptors.request.use(
  (config) => {
    // Jika payload berupa FormData (upload file/inspect), biarkan browser/Axios
    // menetapkan Content-Type multipart/form-data beserta multipart boundary uniknya.
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise = null;

// Try to renew the cookie session once when an authenticated request returns 401.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      originalRequest &&
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/session') &&
      !originalRequest.url?.includes('/auth/logout') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios.post(`${apiClient.defaults.baseURL}/auth/refresh`, {}, {
            withCredentials: true,
            headers: { 'Content-Type': 'application/json' },
          }).finally(() => { refreshPromise = null; });
        }
        await refreshPromise;
        return apiClient(originalRequest);
      } catch (refreshError) {
        if (
          [401, 403].includes(refreshError?.response?.status) &&
          !['/', '/login'].includes(window.location.pathname)
        ) {
          redirectToModule();
        }
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Safely format API error response into a clean, human-readable string.
 * Prevents React child rendering errors when FastAPI / Pydantic returns error objects:
 * { detail: [ { type, loc, msg, input } ] }
 *
 * @param {any} err - Error object or string
 * @param {string} fallback - Fallback error message
 * @returns {string} Safe string for rendering inside React JSX
 */
export function formatApiErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err.trim() || fallback;

  const data = err.response?.data;
  const detail = data?.detail !== undefined ? data.detail : data?.message;

  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const field =
            Array.isArray(item.loc) && item.loc.length > 0
              ? item.loc[item.loc.length - 1]
              : null;
          const msg = item.msg || item.message || '';
          if (field && field !== '__root__' && field !== 'body') {
            return `${field}: ${msg}`;
          }
          return msg || JSON.stringify(item);
        }
        return String(item);
      })
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join('; ');
    }
  }

  if (detail && typeof detail === 'object') {
    return detail.msg || detail.message || JSON.stringify(detail);
  }

  if (err.message && typeof err.message === 'string' && err.message.trim()) {
    return err.message.trim();
  }

  return fallback;
}

export default apiClient;
