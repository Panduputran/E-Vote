/**
 * cacheManager.js
 *
 * Enterprise 2-Tier Client-Side Browser Cache Engine untuk IndoreETL:
 *  - L1: In-Memory Map (0ms synchronous read)
 *  - L2: sessionStorage persistence (survives page navigation & soft tab reloads,
 *        automatically cleared on browser tab close or user logout)
 *  - Built-in In-Flight Deduplication & Stale-While-Revalidate (SWR)
 */

const STORAGE_PREFIX = 'indore_cache_v1:';
const MAX_SESSION_BYTES = 512 * 1024; // 512 KB cap per entry in sessionStorage
const DEFAULT_TTL_MS = 180000; // 3 minutes soft TTL
const DEFAULT_STALE_MS = 900000; // 15 minutes hard stale TTL

function hasSessionStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
  } catch {
    return false;
  }
}

class CacheManager {
  constructor() {
    this.store = new Map();
    this.inflight = new Map();
    this.bgRefreshing = new Set();
    this._generation = 0;
  }

  _readSession(key) {
    if (!hasSessionStorage()) return null;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.timestamp !== 'number') return null;
      // Hydrate L1 so subsequent reads are pure memory
      this.store.set(key, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  _writeSession(key, entry) {
    if (!hasSessionStorage()) return;
    try {
      const serialized = JSON.stringify(entry);
      if (serialized.length > MAX_SESSION_BYTES) return;
      window.sessionStorage.setItem(STORAGE_PREFIX + key, serialized);
    } catch {
      // Handle QuotaExceededError gracefully by evicting oldest session cache entries
      try {
        const keys = [];
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith(STORAGE_PREFIX)) {
            let ts = 0;
            try {
              ts = JSON.parse(window.sessionStorage.getItem(k) || '{}').timestamp || 0;
            } catch {
              ts = 0;
            }
            keys.push({ k, ts });
          }
        }
        keys.sort((a, b) => a.ts - b.ts);
        const evictCount = Math.max(1, Math.ceil(keys.length / 3));
        for (let i = 0; i < evictCount && i < keys.length; i++) {
          window.sessionStorage.removeItem(keys[i].k);
        }
        const retrySerialized = JSON.stringify(entry);
        if (retrySerialized.length <= MAX_SESSION_BYTES) {
          window.sessionStorage.setItem(STORAGE_PREFIX + key, retrySerialized);
        }
      } catch {
        // Ignore storage write errors cleanly; L1 Map remains active
      }
    }
  }

  _removeSession(key) {
    if (!hasSessionStorage()) return;
    try {
      window.sessionStorage.removeItem(STORAGE_PREFIX + key);
    } catch {
      // Ignore
    }
  }

  /**
   * Synchronously inspect cache (L1 -> L2 sessionStorage) for zero-spinner initial state hydration.
   * Returns { data, isFresh, isStale } or null if missing/hard-expired.
   */
  peek(key, ttlMs = DEFAULT_TTL_MS, staleMs = DEFAULT_STALE_MS) {
    let entry = this.store.get(key);
    if (!entry) {
      entry = this._readSession(key);
    }
    if (!entry) return null;

    const age = Date.now() - entry.timestamp;
    const effectiveTtl = entry.ttl || ttlMs;
    const effectiveStale = Math.max(effectiveTtl, entry.staleTtl || staleMs);

    if (age > effectiveStale) {
      this.store.delete(key);
      this._removeSession(key);
      return null;
    }

    return {
      data: entry.data,
      isFresh: age <= effectiveTtl,
      isStale: age > effectiveTtl && age <= effectiveStale,
    };
  }

  /**
   * Mengambil data dari L1/L2 jika masih fresh (belum melewati soft TTL).
   */
  get(key, ttlMs = DEFAULT_TTL_MS) {
    const info = this.peek(key, ttlMs, ttlMs);
    return info && info.isFresh ? info.data : null;
  }

  /**
   * Menyimpan data ke L1 Map dan (opsional, default true) ke L2 sessionStorage.
   */
  set(key, data, tags = [], ttlMs = null, options = {}) {
    const tagList = Array.isArray(tags) ? tags : tags ? [tags] : [];
    const effectiveTtl = ttlMs || DEFAULT_TTL_MS;
    const staleTtl = options.staleMs || Math.max(effectiveTtl * 3, DEFAULT_STALE_MS);
    const persist = options.persist !== false;

    const entry = {
      data,
      timestamp: Date.now(),
      ttl: effectiveTtl,
      staleTtl,
      tags: tagList,
    };
    this.store.set(key, entry);
    if (persist) {
      this._writeSession(key, entry);
    }
  }

  /**
   * Deduplicated SWR fetch helper:
   *  - Fresh hit (not force): returns immediately (0ms).
   *  - Stale hit (not force): returns stale immediately + triggers 1 silent background refresh.
   *  - Cold miss or force: deduplicates concurrent in-flight requests per key.
   */
  async getOrFetch(key, fetcher, options = {}) {
    const {
      ttlMs = DEFAULT_TTL_MS,
      staleMs = DEFAULT_STALE_MS,
      tags = [],
      force = false,
      persist = true,
      onBackgroundUpdate = null,
    } = options;

    if (!force) {
      const info = this.peek(key, ttlMs, staleMs);
      if (info) {
        if (info.isFresh) {
          return info.data;
        }
        if (info.isStale) {
          if (!this.bgRefreshing.has(key)) {
            this.bgRefreshing.add(key);
            const startGen = this._generation;
            Promise.resolve()
              .then(() => fetcher())
              .then((freshData) => {
                if (this._generation === startGen && freshData !== undefined) {
                  this.set(key, freshData, tags, ttlMs, { staleMs, persist });
                  if (typeof onBackgroundUpdate === 'function') {
                    onBackgroundUpdate(freshData);
                  }
                }
              })
              .catch(() => {
                // Silent background revalidation failure keeps existing stale data usable
              })
              .finally(() => {
                this.bgRefreshing.delete(key);
              });
          }
          return info.data;
        }
      }
    }

    if (!force && this.inflight.has(key)) {
      return this.inflight.get(key);
    }

    const startGen = this._generation;
    const promise = (async () => {
      try {
        const freshData = await fetcher();
        if (this._generation === startGen && freshData !== undefined) {
          this.set(key, freshData, tags, ttlMs, { staleMs, persist });
        }
        return freshData;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  /**
   * Menghapus cache berdasarkan tag atau prefix kunci di L1 & L2 sessionStorage.
   */
  invalidate(tagOrPrefix = '') {
    this._generation += 1;
    if (!tagOrPrefix) {
      this.clear();
      return;
    }

    for (const [key, entry] of this.store.entries()) {
      const matchPrefix = key.startsWith(tagOrPrefix);
      const matchTag = entry.tags && entry.tags.includes(tagOrPrefix);
      if (matchPrefix || matchTag) {
        this.store.delete(key);
        this._removeSession(key);
      }
    }

    if (hasSessionStorage()) {
      try {
        const toDelete = [];
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const fullKey = window.sessionStorage.key(i);
          if (!fullKey || !fullKey.startsWith(STORAGE_PREFIX)) continue;
          const shortKey = fullKey.slice(STORAGE_PREFIX.length);
          if (shortKey.startsWith(tagOrPrefix)) {
            toDelete.push(fullKey);
            continue;
          }
          try {
            const parsed = JSON.parse(window.sessionStorage.getItem(fullKey) || '{}');
            if (Array.isArray(parsed.tags) && parsed.tags.includes(tagOrPrefix)) {
              toDelete.push(fullKey);
            }
          } catch {
            // Ignore malformed entry
          }
        }
        toDelete.forEach((k) => window.sessionStorage.removeItem(k));
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Membersihkan seluruh cache dari L1 Map dan L2 sessionStorage (misal saat logout).
   */
  clear() {
    this._generation += 1;
    this.store.clear();
    this.inflight.clear();
    this.bgRefreshing.clear();

    if (hasSessionStorage()) {
      try {
        const toDelete = [];
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const fullKey = window.sessionStorage.key(i);
          if (fullKey && fullKey.startsWith(STORAGE_PREFIX)) {
            toDelete.push(fullKey);
          }
        }
        toDelete.forEach((k) => window.sessionStorage.removeItem(k));
      } catch {
        // Ignore
      }
    }
  }

  size() {
    return this.store.size;
  }
}

export const cacheManager = new CacheManager();

export const peekCache = (key, ttlMs, staleMs) => cacheManager.peek(key, ttlMs, staleMs);
export const getCache = (key, ttlMs) => cacheManager.get(key, ttlMs);
export const setCache = (key, data, tags, ttlMs, options) => cacheManager.set(key, data, tags, ttlMs, options);
export const getOrFetchCache = (key, fetcher, options) => cacheManager.getOrFetch(key, fetcher, options);
export const invalidateCache = (tagOrPrefix) => cacheManager.invalidate(tagOrPrefix);
export const clearAllCache = () => cacheManager.clear();

export default cacheManager;
