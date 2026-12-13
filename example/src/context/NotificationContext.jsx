/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getNotificationsApi,
  createNotificationApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  dismissNotificationApi,
  clearAllNotificationsApi,
} from '../api/borderoApi';
import { useAuth } from './AuthContext';

const STORAGE_KEY_PREFIX = 'indore_notifications_v2_';
const LEGACY_STORAGE_KEY = 'indore_notifications';
const DUMMY_IDS = new Set(['notif-1', 'notif-2', 'notif-3', 'notif-4']);
const PAGE_SIZE = 50;

const EMPTY_CATEGORY_COUNTS = { etl: 0, validation: 0, note: 0, system: 0 };

function getUserStorageKey(user) {
  const idPart = user?.id ?? user?.user_id ?? user?.uid ?? user?.username;
  if (!idPart) return null;
  return `${STORAGE_KEY_PREFIX}${String(idPart).toLowerCase()}`;
}

function isLocalOnlyId(id) {
  return String(id || '').startsWith('notif-local-');
}

function dedupeById(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || !item.id || DUMMY_IDS.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

function computeLocalCategoryCounts(items) {
  const counts = { ...EMPTY_CATEGORY_COUNTS };
  for (const n of items) {
    const cat = String(n?.category || 'system').toLowerCase();
    counts[cat] = (counts[cat] || 0) + 1;
  }
  return counts;
}

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  totalCount: 0,
  categoryCounts: EMPTY_CATEGORY_COUNTS,
  hasMore: false,
  loading: false,
  error: null,
  markAsRead: () => {},
  markAllAsRead: () => {},
  clearAll: () => {},
  dismissNotification: () => {},
  addNotification: () => {},
  fetchNotifications: () => {},
  loadMoreNotifications: () => {},
  clearError: () => {},
});

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const storageKey = getUserStorageKey(user);

  const [notifications, setNotifications] = useState([]);
  const [serverUnreadCount, setServerUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState(EMPTY_CATEGORY_COUNTS);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const inFlightRef = useRef(false);
  const lastFetchedAtRef = useRef(0);
  const errorBackoffUntilRef = useRef(0);
  const consecutiveErrorsRef = useRef(0);
  const notificationsRef = useRef(notifications);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  // Clean up legacy unscoped localStorage key once to prevent cross-account leakage
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Reset or hydrate user-scoped notifications cleanly whenever user or auth state changes
  useEffect(() => {
    if (!isAuthenticated || !storageKey) {
      setNotifications([]);
      setServerUnreadCount(0);
      setTotalCount(0);
      setCategoryCounts(EMPTY_CATEGORY_COUNTS);
      setHasMore(false);
      setError(null);
      lastFetchedAtRef.current = 0;
      errorBackoffUntilRef.current = 0;
      consecutiveErrorsRef.current = 0;
      return;
    }

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? dedupeById(parsed) : [];
        setNotifications(list);
        setServerUnreadCount(list.filter((n) => !n.isRead && !n.is_read).length);
        setTotalCount(list.length);
        setCategoryCounts(computeLocalCategoryCounts(list));
      } else {
        setNotifications([]);
        setServerUnreadCount(0);
        setTotalCount(0);
        setCategoryCounts(EMPTY_CATEGORY_COUNTS);
      }
    } catch {
      setNotifications([]);
    }
  }, [isAuthenticated, storageKey]);

  // Persist user-scoped cache safely
  useEffect(() => {
    if (!isAuthenticated || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(notifications.slice(0, 100)));
    } catch {
      // Storage quota fallback
    }
  }, [notifications, isAuthenticated, storageKey]);

  const fetchNotifications = useCallback(
    async ({ force = false, silent = false } = {}) => {
      if (!isAuthenticated) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && !force) {
        return;
      }
      const now = Date.now();
      if (!force && now < errorBackoffUntilRef.current) {
        return;
      }
      if (inFlightRef.current) {
        return;
      }

      inFlightRef.current = true;
      if (!silent) setLoading(true);
      try {
        const res = await getNotificationsApi({ limit: PAGE_SIZE, offset: 0 });
        lastFetchedAtRef.current = Date.now();
        consecutiveErrorsRef.current = 0;
        errorBackoffUntilRef.current = 0;
        setError(null);

        const dbNotifs = Array.isArray(res?.data) ? res.data : [];
        const dbIds = new Set(dbNotifs.map((n) => n.id));
        // Always accept empty dbNotifs [] so cleared server notifications never linger as ghosts
        const localOnly = notificationsRef.current.filter(
          (p) => isLocalOnlyId(p.id) && !dbIds.has(p.id)
        );
        const merged = dedupeById([...localOnly, ...dbNotifs]);
        const localUnread = localOnly.filter((n) => !n.isRead && !n.is_read).length;

        setNotifications(merged);
        setServerUnreadCount((res?.unread_count ?? 0) + localUnread);
        setTotalCount((res?.total_count ?? dbNotifs.length) + localOnly.length);
        setCategoryCounts(res?.category_counts || computeLocalCategoryCounts(merged));
        setHasMore(Boolean(res?.has_more));
      } catch (err) {
        consecutiveErrorsRef.current += 1;
        const backoffMs = Math.min(300000, 30000 * Math.pow(2, consecutiveErrorsRef.current - 1));
        errorBackoffUntilRef.current = Date.now() + backoffMs;
        console.warn('[-] Failed to sync notifications:', err);
      } finally {
        inFlightRef.current = false;
        if (!silent) setLoading(false);
      }
    },
    [isAuthenticated]
  );

  const loadMoreNotifications = useCallback(async () => {
    if (!isAuthenticated || inFlightRef.current || !hasMore) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      const currentServerCount = notificationsRef.current.filter((n) => !isLocalOnlyId(n.id)).length;
      const res = await getNotificationsApi({ limit: PAGE_SIZE, offset: currentServerCount });
      const moreItems = Array.isArray(res?.data) ? res.data : [];
      setNotifications((prev) => dedupeById([...prev, ...moreItems]));
      setServerUnreadCount(res?.unread_count ?? serverUnreadCount);
      setTotalCount(res?.total_count ?? totalCount);
      if (res?.category_counts) setCategoryCounts(res.category_counts);
      setHasMore(Boolean(res?.has_more));
    } catch (err) {
      console.warn('[-] Failed to load more notifications:', err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [isAuthenticated, hasMore, serverUnreadCount, totalCount]);

  useEffect(() => {
    if (!isAuthenticated || !storageKey) return undefined;

    queueMicrotask(() => {
      fetchNotifications({ force: true, silent: true });
    });

    // Light background poll every 90s while tab is visible
    const pollInterval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchNotifications({ silent: true });
      }
    }, 90000);

    const handleFocus = () => {
      if (Date.now() - lastFetchedAtRef.current >= 25000) {
        fetchNotifications({ silent: true });
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchedAtRef.current >= 25000) {
        fetchNotifications({ silent: true });
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchNotifications, isAuthenticated, storageKey]);

  // True unread count: prefer server SQL count (adjusted optimistically on mutations)
  const localComputedUnread = notifications.filter((n) => !n.isRead && !n.is_read).length;
  const unreadCount = Math.max(serverUnreadCount, localComputedUnread);

  const markAsRead = useCallback(async (id) => {
    const target = notificationsRef.current.find((n) => n.id === id);
    if (!target || target.isRead || target.is_read) return;

    setError(null);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, is_read: true } : n))
    );
    setServerUnreadCount((prev) => Math.max(0, prev - 1));

    if (isLocalOnlyId(id)) return;

    try {
      const res = await markNotificationReadApi(id);
      if (typeof res?.unread_count === 'number') setServerUnreadCount(res.unread_count);
      if (typeof res?.total_count === 'number') setTotalCount(res.total_count);
      if (res?.category_counts) setCategoryCounts(res.category_counts);
    } catch (e) {
      console.warn(`[-] Failed to mark notification read id=${id}:`, e);
      // Rollback optimistic update on failure
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: false, is_read: false } : n))
      );
      setServerUnreadCount((prev) => prev + 1);
      setError('Gagal menandai notifikasi sebagai sudah dibaca.');
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    const prevNotifs = notificationsRef.current;
    const prevUnread = serverUnreadCount;

    setError(null);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, is_read: true }))
    );
    setServerUnreadCount(0);

    try {
      const res = await markAllNotificationsReadApi();
      if (typeof res?.unread_count === 'number') setServerUnreadCount(res.unread_count);
      if (typeof res?.total_count === 'number') setTotalCount(res.total_count);
      if (res?.category_counts) setCategoryCounts(res.category_counts);
    } catch (e) {
      console.warn('[-] Failed to mark all notifications read:', e);
      setNotifications(prevNotifs);
      setServerUnreadCount(prevUnread);
      setError('Gagal menandai semua notifikasi sebagai sudah dibaca.');
    }
  }, [serverUnreadCount]);

  const clearAll = useCallback(async () => {
    const prevNotifs = notificationsRef.current;
    const prevUnread = serverUnreadCount;
    const prevTotal = totalCount;

    setError(null);
    setNotifications([]);
    setServerUnreadCount(0);
    setTotalCount(0);
    setCategoryCounts(EMPTY_CATEGORY_COUNTS);
    setHasMore(false);

    try {
      const res = await clearAllNotificationsApi();
      // If non-admin still has global broadcast notifications remaining, resync cleanly
      if ((res?.remaining_broadcast_count || 0) > 0) {
        await fetchNotifications({ force: true, silent: true });
      } else {
        if (typeof res?.unread_count === 'number') setServerUnreadCount(res.unread_count);
        if (typeof res?.total_count === 'number') setTotalCount(res.total_count);
        if (res?.category_counts) setCategoryCounts(res.category_counts);
      }
    } catch (e) {
      console.warn('[-] Failed to clear notifications:', e);
      setNotifications(prevNotifs);
      setServerUnreadCount(prevUnread);
      setTotalCount(prevTotal);
      setError('Gagal membersihkan notifikasi.');
    }
  }, [fetchNotifications, serverUnreadCount, totalCount]);

  const dismissNotification = useCallback(async (id) => {
    const prevNotifs = notificationsRef.current;
    const target = prevNotifs.find((n) => n.id === id);
    if (!target) return;

    const wasUnread = !target.isRead && !target.is_read;
    setError(null);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (wasUnread) setServerUnreadCount((prev) => Math.max(0, prev - 1));
    setTotalCount((prev) => Math.max(0, prev - 1));

    if (isLocalOnlyId(id)) return;

    try {
      const res = await dismissNotificationApi(id);
      if (typeof res?.unread_count === 'number') setServerUnreadCount(res.unread_count);
      if (typeof res?.total_count === 'number') setTotalCount(res.total_count);
      if (res?.category_counts) setCategoryCounts(res.category_counts);
    } catch (e) {
      console.warn(`[-] Failed to dismiss notification id=${id}:`, e);
      // Rollback so user immediately sees accurate state instead of silent reappear later
      setNotifications(prevNotifs);
      if (wasUnread) setServerUnreadCount((prev) => prev + 1);
      setTotalCount((prev) => prev + 1);
      const detail = e?.response?.data?.detail;
      setError(detail || 'Gagal menghapus notifikasi.');
    }
  }, []);

  const addNotification = useCallback(async (notif) => {
    const tempId = `notif-local-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();
    const normalizedCategory = String(notif.category || 'etl').toLowerCase();
    const newNotif = {
      id: tempId,
      user_id: user?.id ?? user?.user_id ?? null,
      timestamp: nowIso,
      created_at: nowIso,
      isRead: false,
      is_read: false,
      category: normalizedCategory,
      type: notif.type || 'info',
      ...notif,
    };

    setNotifications((prev) => dedupeById([newNotif, ...prev]));
    setServerUnreadCount((prev) => prev + 1);
    setTotalCount((prev) => prev + 1);
    setCategoryCounts((prev) => ({
      ...prev,
      [normalizedCategory]: (prev[normalizedCategory] || 0) + 1,
    }));

    try {
      const res = await createNotificationApi({
        title: newNotif.title,
        message: newNotif.message,
        category: normalizedCategory,
        type: newNotif.type || 'info',
        action_url: newNotif.actionUrl || newNotif.action_url || null,
        meta: newNotif.meta || null,
      });

      const createdDbNotif = res?.data || res;
      if (createdDbNotif?.id) {
        setNotifications((prev) =>
          dedupeById(prev.map((n) => (n.id === tempId ? createdDbNotif : n)))
        );
      }
      if (typeof res?.unread_count === 'number') setServerUnreadCount(res.unread_count);
      if (typeof res?.total_count === 'number') setTotalCount(res.total_count);
      if (res?.category_counts) setCategoryCounts(res.category_counts);
    } catch (syncErr) {
      console.warn('[-] Notification saved locally; remote sync failed:', syncErr);
    }
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        totalCount,
        categoryCounts,
        hasMore,
        loading,
        error,
        markAsRead,
        markAllAsRead,
        clearAll,
        dismissNotification,
        addNotification,
        fetchNotifications,
        loadMoreNotifications,
        clearError,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
