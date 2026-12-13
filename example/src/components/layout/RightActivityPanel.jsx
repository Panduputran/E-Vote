import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Clock,
  ExternalLink,
  Layers,
  PanelRightClose,
  NotebookPen,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  ArrowRight,
  History,
} from 'lucide-react';
import { useSidebar } from '../context/SidebarContext';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useJob } from '../../context/JobContext';
import { getHistoryLogs } from '../../api/borderoApi';
import { Badge, CobBadge } from '../ui';

export default function RightActivityPanel() {
  const { isRightOpen, toggleRightSidebar, setIsRightOpen } = useSidebar();
  const {
    notifications,
    unreadCount,
    totalCount,
    categoryCounts,
    hasMore,
    loading: loadingNotifs,
    error: notifError,
    markAsRead,
    markAllAsRead,
    clearAll,
    dismissNotification,
    fetchNotifications,
    loadMoreNotifications,
    clearError,
  } = useNotifications();
  const { user, isAdmin } = useAuth();
  const { jobs = [], dismissJob, clearFinishedJobs } = useJob();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('notifications'); // 'notifications' | 'activities' | 'team'
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'etl' | 'validation' | 'note' | 'system'
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Sync fresh notifications whenever the panel opens on the Alerts tab
  useEffect(() => {
    if (isRightOpen && activeTab === 'notifications') {
      fetchNotifications({ force: true });
    }
    if (!isRightOpen) {
      setConfirmClearOpen(false);
    }
  }, [isRightOpen, activeTab, fetchNotifications]);

  const fetchRecentLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await getHistoryLogs({ page: 1, limit: 6 });
      const logs = res?.logs || res?.data || [];
      setRecentLogs(logs);
    } catch (err) {
      console.warn('Failed to fetch recent activity logs for right panel:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    if (isRightOpen && activeTab === 'activities') {
      getHistoryLogs({ page: 1, limit: 6 })
        .then((res) => {
          if (!ignore) {
            const logs = res?.logs || res?.data || [];
            setRecentLogs(logs);
          }
        })
        .catch((err) => {
          if (!ignore) {
            console.warn('Failed to fetch recent activity logs for right panel:', err);
          }
        });
    }
    return () => {
      ignore = true;
    };
  }, [isRightOpen, activeTab]);

  const formatTimestamp = (val) => {
    if (!val) return '';
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    } catch {
      return '';
    }
  };

  const formatRelativeTime = (val) => {
    if (!val) return '';
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return '';
      const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
      if (diffSec < 60) return 'Baru saja';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m lalu`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j lalu`;
      if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}h lalu`;
      return formatTimestamp(val);
    } catch {
      return '';
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (unreadOnly && (n.isRead || n.is_read)) return false;
    if (notifFilter === 'all') return true;
    return String(n.category || 'system').toLowerCase() === notifFilter;
  });

  return (
    <>
      {/* Transparent Click-Outside Overlay (No blur or dim backdrop) */}
      {isRightOpen && (
        <div
          className="fixed inset-0 z-40 bg-transparent"
          onClick={() => setIsRightOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Right Slide-Over Overlay Drawer */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[380px] xl:w-[400px] bg-[var(--color-surface)] border-l border-[var(--color-line)] shadow-[var(--shadow-overlay)] flex flex-col font-sans select-none transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isRightOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
        aria-label="Activity and Notification Panel"
      >
        {/* PANEL HEADER */}
        <div className="h-[68px] px-4 border-b border-[var(--color-line)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-8 h-8 rounded-lg bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-[var(--color-brand)]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[var(--color-danger)] rounded-full ring-2 ring-[var(--color-surface)]" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-[13.5px] text-[var(--color-ink)] tracking-tight truncate">
                Activity &amp; Alerts
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted)] truncate tabular-nums">
                {unreadCount > 0
                  ? `${unreadCount} unread${totalCount > unreadCount ? ` · ${totalCount} total` : ''}`
                  : totalCount > 0
                    ? `All caught up · ${totalCount} total`
                    : 'All notifications caught up'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleRightSidebar}
            aria-label="Close activity panel"
            title="Close activity panel"
            className="p-1.5 rounded-[var(--radius-control)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>

        {/* TAB SEGMENTED SELECTOR */}
        <div className="px-3.5 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50 shrink-0">
          <div className="grid grid-cols-3 p-1 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activeTab === 'notifications'
                  ? 'bg-[var(--color-brand)] text-white font-semibold'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono tabular-nums ${
                    activeTab === 'notifications'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--color-danger)] text-white'
                  }`}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('activities')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activeTab === 'activities'
                  ? 'bg-[var(--color-brand)] text-white font-semibold'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Activity</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('team')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activeTab === 'team'
                  ? 'bg-[var(--color-brand)] text-white font-semibold'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Status</span>
            </button>
          </div>
        </div>

        {/* TAB 1: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-3.5 py-2 space-y-2 border-b border-[var(--color-line)] text-[11px] shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
                  {[
                    { id: 'all', label: 'All', count: totalCount },
                    { id: 'etl', label: 'Imports', count: categoryCounts?.etl ?? 0 },
                    { id: 'validation', label: 'Validation', count: categoryCounts?.validation ?? 0 },
                    { id: 'note', label: 'Notes', count: categoryCounts?.note ?? 0 },
                    { id: 'system', label: 'System', count: categoryCounts?.system ?? 0 },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNotifFilter(f.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] font-medium transition-colors cursor-pointer shrink-0 ${
                        notifFilter === f.id
                          ? 'bg-[var(--color-brand)] text-white font-semibold'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                      }`}
                    >
                      <span>{f.label}</span>
                      {f.count > 0 && (
                        <span
                          className={`text-[9.5px] font-mono tabular-nums px-1 rounded ${
                            notifFilter === f.id
                              ? 'bg-white/20 text-white'
                              : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]'
                          }`}
                        >
                          {f.count > 99 ? '99+' : f.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setUnreadOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold transition-colors cursor-pointer ${
                    unreadOnly
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-line)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      unreadOnly ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-ink-faint)]'
                    }`}
                  />
                  <span>Unread only{unreadCount > 0 ? ` (${unreadCount > 99 ? '99+' : unreadCount})` : ''}</span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => fetchNotifications({ force: true })}
                    disabled={loadingNotifs}
                    title="Refresh notifications"
                    aria-label="Refresh notifications"
                    className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-surface-sunken)] rounded transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingNotifs ? 'animate-spin' : ''}`} />
                  </button>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      title="Mark all as read"
                      aria-label="Mark all notifications as read"
                      className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-surface-sunken)] rounded transition-colors cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen((prev) => !prev)}
                      title="Clear notifications"
                      aria-label="Clear notifications"
                      className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]/50 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {confirmClearOpen && (
                <div className="p-2 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/25 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--color-danger)]">
                    {isAdmin ? 'Hapus semua notifikasi Anda & siaran?' : 'Hapus semua notifikasi pribadi Anda?'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(false)}
                      className="px-2 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] text-[10.5px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearOpen(false);
                        clearAll();
                      }}
                      className="px-2 py-0.5 rounded bg-[var(--color-danger)] text-white text-[10.5px] font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              )}

              {notifError && (
                <div className="p-2 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/25 flex items-center justify-between gap-2 text-[11px] text-[var(--color-danger)]">
                  <span className="truncate">{notifError}</span>
                  <button
                    type="button"
                    onClick={clearError}
                    aria-label="Tutup pesan error"
                    className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--color-line)]/70 sidebar-scroll">
              {filteredNotifications.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-center p-6">
                  <div className="w-10 h-10 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink-muted)] mb-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[var(--color-valid)]" />
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    {unreadOnly ? 'No unread notifications' : 'No notifications found'}
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                    {unreadOnly || notifFilter !== 'all'
                      ? 'Coba ubah filter kategori atau tampilkan semua notifikasi.'
                      : 'All bordereau operations are running smoothly.'}
                  </p>
                </div>
              ) : (
                <>
                  {filteredNotifications.map((notif) => {
                    const isUnread = !notif.isRead && !notif.is_read;
                    const isBroadcast = notif.user_id === null || notif.user_id === undefined;
                    const canDismiss = !isBroadcast || isAdmin;
                    const tsRaw = notif.timestamp || notif.created_at;
                    return (
                      <div
                        key={notif.id}
                        onClick={() => isUnread && markAsRead(notif.id)}
                        className={`px-4 py-3.5 transition-colors relative group flex items-start gap-3 hover:bg-[var(--color-surface-sunken)] ${
                          isUnread ? 'bg-[var(--color-brand-soft)]/30 cursor-pointer' : 'bg-transparent'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 w-full min-w-0">
                          <div className="mt-0.5 shrink-0">
                            {notif.category === 'system' ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-info-soft)] text-[var(--color-info)] flex items-center justify-center text-xs">
                                <User className="w-3.5 h-3.5" />
                              </span>
                            ) : notif.category === 'note' ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center text-xs">
                                <NotebookPen className="w-3.5 h-3.5" />
                              </span>
                            ) : notif.type === 'success' ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-valid-soft)] text-[var(--color-valid)] flex items-center justify-center text-xs">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                            ) : notif.type === 'warning' ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning)] flex items-center justify-center text-xs">
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </span>
                            ) : notif.type === 'error' ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger)] flex items-center justify-center text-xs">
                                <XCircle className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span className="w-6 h-6 rounded-full bg-[var(--color-info-soft)] text-[var(--color-info)] flex items-center justify-center text-xs">
                                <Info className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>

                          <div className="flex-1 min-w-0 pr-5">
                            <div className="flex items-center justify-between gap-1.5 mb-0.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                                  {notif.title}
                                </span>
                                {isBroadcast && (
                                  <span className="px-1.5 py-0.2 rounded text-[9.5px] font-semibold bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink-muted)] shrink-0">
                                    Broadcast
                                  </span>
                                )}
                              </div>
                              <span
                                title={formatTimestamp(tsRaw)}
                                className="text-[10px] text-[var(--color-ink-muted)] shrink-0 tabular-nums"
                              >
                                {formatRelativeTime(tsRaw)}
                              </span>
                            </div>

                            <p className="text-[11px] text-[var(--color-ink-body)] leading-relaxed break-words">
                              {notif.message}
                            </p>

                            {notif.meta &&
                              notif.category === 'etl' &&
                              (notif.meta.totalRows !== undefined ||
                                (Array.isArray(notif.meta.results) && notif.meta.results.length > 0)) && (
                                <div className="mt-2 p-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] space-y-1">
                                  {notif.meta.totalRows !== undefined && (
                                    <div className="flex items-center justify-between text-[var(--color-ink-muted)]">
                                      <span>Records Loaded</span>
                                      <span className="font-mono font-semibold text-[var(--color-valid)] tabular-nums">
                                        {Number(notif.meta.totalRows || 0).toLocaleString('en-US')} rows
                                      </span>
                                    </div>
                                  )}
                                  {notif.meta.durationSec && (
                                    <div className="flex items-center justify-between text-[var(--color-ink-muted)]">
                                      <span>Duration</span>
                                      <span className="font-mono text-[var(--color-ink)] tabular-nums">
                                        {notif.meta.durationSec}s
                                      </span>
                                    </div>
                                  )}
                                  {Array.isArray(notif.meta.results) && notif.meta.results.length > 0 && (
                                    <div className="pt-1.5 border-t border-[var(--color-line)] space-y-1">
                                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                                        Processed Files
                                      </span>
                                      {notif.meta.results.map((res, rIdx) => (
                                        <div
                                          key={rIdx}
                                          className="flex items-center justify-between text-[10px] text-[var(--color-ink-muted)]"
                                        >
                                          <span className="truncate max-w-[150px] font-medium text-[var(--color-ink)]">
                                            {res.file_name || res.table_name}
                                          </span>
                                          <span className="font-mono font-semibold text-[var(--color-ink)] tabular-nums">
                                            {Number(
                                              res.total_rows_loaded ??
                                                res.rows_loaded ??
                                                res.rows_inserted ??
                                                0
                                            ).toLocaleString('en-US')}{' '}
                                            rows
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                            {(notif.actionUrl || notif.action_url) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isUnread) markAsRead(notif.id);
                                  const target = notif.actionUrl || notif.action_url;
                                  setIsRightOpen(false);
                                  if (target === '#open-notes') {
                                    window.dispatchEvent(new CustomEvent('indore:open-notes'));
                                  } else {
                                    navigate(target);
                                  }
                                }}
                                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                              >
                                <span>View details</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          {canDismiss && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                dismissNotification(notif.id);
                              }}
                              title="Dismiss"
                              aria-label="Dismiss notification"
                              className="absolute top-2.5 right-2 opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] transition-opacity cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {isUnread && (
                          <span className="absolute bottom-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[var(--color-brand)]" />
                        )}
                      </div>
                    );
                  })}

                  {hasMore && notifFilter === 'all' && !unreadOnly && (
                    <div className="p-3 text-center">
                      <button
                        type="button"
                        onClick={loadMoreNotifications}
                        disabled={loadingNotifs}
                        className="px-3.5 py-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-[11.5px] font-semibold text-[var(--color-brand)] hover:border-[var(--color-brand)] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {loadingNotifs ? 'Loading...' : 'Load older notifications'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: RECENT ACTIVITIES */}
        {activeTab === 'activities' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-3.5 py-2 flex items-center justify-between border-b border-[var(--color-line)] text-xs shrink-0">
              <span className="font-semibold text-[var(--color-ink)]">Active Queue &amp; Runs</span>
              <button
                type="button"
                onClick={fetchRecentLogs}
                disabled={loadingLogs}
                className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] rounded transition-colors cursor-pointer"
                title="Refresh activity"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 sidebar-scroll">
              {/* SECTION A: ACTIVE QUEUE */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-0.5">
                  <span className="font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider text-[10px]">
                    Active Tasks ({jobs.length})
                  </span>
                  {jobs.some(
                    (j) =>
                      j.status === 'COMPLETED' ||
                      j.status === 'FAILED' ||
                      j.status === 'CANCELLED'
                  ) && (
                    <button
                      type="button"
                      onClick={clearFinishedJobs}
                      className="text-[10px] text-[var(--color-brand)] hover:underline font-semibold cursor-pointer"
                    >
                      Clear Finished
                    </button>
                  )}
                </div>

                {jobs.length === 0 ? (
                  <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/50 border border-dashed border-[var(--color-line)] text-center text-[11px] text-[var(--color-ink-muted)]">
                    No active tasks in queue.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {jobs.map((job) => {
                      const stUpper = String(job.status || '').toUpperCase();
                      const isWaiting = stUpper === 'PENDING' || stUpper === 'QUEUED';
                      const isProcess = stUpper === 'PROCESSING' || stUpper === 'AWAITING_COMMIT';
                      const isSuccess = stUpper === 'COMPLETED' || stUpper === 'SUCCESS';
                      const isFailed = stUpper === 'FAILED' || stUpper === 'ERROR';
                      const isCancelled = stUpper === 'CANCELLED' || stUpper === 'CANCELED';

                      return (
                        <div
                          key={job.id || job.jobId}
                          className={`p-3 rounded-[var(--radius-control)] border transition-all space-y-2 ${
                            isProcess
                              ? 'bg-[var(--color-brand-soft)]/25 border-[var(--color-brand-line)]'
                              : isSuccess
                              ? 'bg-[var(--color-surface)] border-[var(--color-line)]'
                              : isFailed
                              ? 'bg-[var(--color-danger-soft)]/50 border-[var(--color-danger)]/25'
                              : 'bg-[var(--color-surface-sunken)]/60 border-[var(--color-line)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-xs text-[var(--color-ink)] truncate">
                                {job.cedantName || 'Cedant Partner'}
                              </span>
                              {job.cob && (
                                <CobBadge cob={job.cob} className="h-5 text-[10px] px-1.5" />
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isWaiting && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-warning-soft)] text-[var(--color-warning)]">
                                  <Clock className="w-2.5 h-2.5" />
                                  <span>Queued</span>
                                </span>
                              )}
                              {isProcess && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                                  <span>Running</span>
                                </span>
                              )}
                              {isSuccess && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-valid-soft)] text-[var(--color-valid)]">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  <span>Completed</span>
                                </span>
                              )}
                              {isFailed && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-danger-soft)] text-[var(--color-danger)]">
                                  <XCircle className="w-2.5 h-2.5" />
                                  <span>Failed</span>
                                </span>
                              )}
                              {isCancelled && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]">
                                  Cancelled
                                </span>
                              )}

                              {(isSuccess || isFailed || isCancelled) && (
                                <button
                                  type="button"
                                  onClick={() => dismissJob(job.id || job.jobId)}
                                  className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                                  title="Dismiss from list"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {isProcess && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-[var(--color-ink-muted)]">
                                <span className="truncate">
                                  {job.stepMessage || 'Processing files...'}
                                </span>
                                <span className="font-mono font-semibold text-[var(--color-brand)] tabular-nums">
                                  {job.progress || 0}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-[var(--color-surface-sunken)] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[var(--color-brand)] rounded-full transition-all duration-300"
                                  style={{ width: `${job.progress || 0}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {isWaiting && (
                            <p className="text-[10px] text-[var(--color-ink-muted)]">
                              {job.stepMessage || 'Waiting in queue...'}
                            </p>
                          )}

                          {isSuccess && (
                            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--color-line)] text-[var(--color-ink-muted)]">
                              <span className="tabular-nums font-mono text-[var(--color-ink)]">
                                <strong className="text-[var(--color-valid)]">
                                  {Number(job.rows_loaded ?? job.rowsStaged ?? 0).toLocaleString(
                                    'en-US'
                                  )}
                                </strong>{' '}
                                rows
                              </span>
                              <span className="text-[10px] tabular-nums font-mono flex items-center gap-1 text-[var(--color-ink-muted)]">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>
                                  {formatTimestamp(job.startedAt || job.createdAt)}
                                </span>
                              </span>
                            </div>
                          )}

                          {isFailed && (
                            <div className="p-2 rounded bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-[10px] leading-tight break-words">
                              {job.error || 'An error occurred during file processing.'}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SECTION B: RECENT PROCESSING RUNS */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-line)]">
                <span className="font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider text-[10px] block px-0.5">
                  Recent Processing Runs
                </span>

                {recentLogs.length === 0 ? (
                  <div className="h-32 flex flex-col items-center justify-center text-center p-4">
                    <History className="w-5 h-5 text-[var(--color-ink-muted)] mb-1.5" />
                    <p className="text-xs font-semibold text-[var(--color-ink)]">
                      No recent runs recorded
                    </p>
                    <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                      Upload a bordereau file to start tracking activity.
                    </p>
                  </div>
                ) : (
                  recentLogs.map((log) => {
                    const isPremi = String(log.category || '')
                      .toLowerCase()
                      .includes('premi');
                    const logStatusUpper = String(log.status || '').toUpperCase();
                    const isSuccess =
                      logStatusUpper === 'SUCCESS' || logStatusUpper === 'COMPLETED';

                    return (
                      <div
                        key={log.id}
                        className="p-3 bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)] rounded-[var(--radius-control)] hover:border-[var(--color-line-strong)] transition-all space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-[var(--color-ink)] truncate">
                            {log.cedant_name || log.cedant_code || 'Cedant Partner'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                              isSuccess
                                ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)]'
                                : 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
                            }`}
                          >
                            {isSuccess ? 'Completed' : log.status || 'Failed'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <Badge tone={isPremi ? 'premi' : 'claim'} className="text-[10px] py-0">
                            {isPremi ? 'Premium' : 'Claims'}
                          </Badge>

                          <CobBadge cob={log.cob || 'FIRE'} className="h-5 text-[10px] px-1.5" />

                          <span className="text-[var(--color-ink-muted)] text-[10.5px] font-medium">
                            {log.period || '-'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)] pt-1.5 border-t border-[var(--color-line)]/60">
                          <span className="tabular-nums font-mono">
                            <strong className="text-[var(--color-ink)]">
                              {Number(
                                log.rows_loaded ?? log.rows_inserted ?? log.total_rows ?? 0
                              ).toLocaleString('en-US')}
                            </strong>{' '}
                            rows
                            {log.duration_seconds && <span> • {log.duration_seconds}s</span>}
                          </span>
                          <span className="text-[10px] tabular-nums font-mono flex items-center gap-1 text-[var(--color-ink-muted)]">
                            <Clock className="w-3 h-3 shrink-0" />
                            {formatTimestamp(log.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                <Link
                  to="/history"
                  onClick={() => setIsRightOpen(false)}
                  className="w-full flex items-center justify-center gap-1.5 p-2 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-brand)] text-xs font-semibold hover:bg-[var(--color-surface-sunken)] transition-colors mt-2"
                >
                  <span>View Processing History</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: OPERATOR & SERVICE STATUS */}
        {activeTab === 'team' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4 sidebar-scroll">
            <div className="p-3.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-2.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                Active Session
              </span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-sm shrink-0">
                  {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-xs text-[var(--color-ink)] truncate">
                    {user?.full_name || user?.username || 'Administrator'}
                  </span>
                  <span className="text-[11px] text-[var(--color-ink-muted)] truncate">
                    {user?.email || `${user?.username || 'operator'}@indonesia-re.co.id`}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                      {user?.role || 'Admin'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--color-valid)] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-valid)]" />
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Platform Services
                </span>
                <span className="text-[10px] font-semibold text-[var(--color-valid)] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-valid)]" />
                  Operational
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[var(--color-line)]/60">
                  <span className="text-[var(--color-ink-body)] flex items-center gap-2">
                    <Server className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                    Ingestion Service
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--color-valid)]">
                    Online
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-[var(--color-line)]/60">
                  <span className="text-[var(--color-ink-body)] flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[var(--color-valid)]" />
                    Bordereau Repository
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--color-valid)]">
                    Connected
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-[var(--color-line)]/60">
                  <span className="text-[var(--color-ink-body)] flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-warning)]" />
                    Validation Engine
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--color-ink-muted)]">
                    Ready
                  </span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-[var(--color-ink-body)] flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 text-[var(--color-info)]" />
                    Workspace Sync
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--color-brand)]">
                    Real-Time
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-2 text-xs">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                Quick Access
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/user-guide"
                  onClick={() => setIsRightOpen(false)}
                  className="p-2 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-center text-[11px] font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand)] hover:border-[var(--color-brand-line)] transition-colors"
                >
                  User Guide
                </Link>
                {isAdmin ? (
                  <Link
                    to="/users"
                    onClick={() => setIsRightOpen(false)}
                    className="p-2 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-center text-[11px] font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand)] hover:border-[var(--color-brand-line)] transition-colors"
                  >
                    User Management
                  </Link>
                ) : (
                  <Link
                    to="/form-ipr"
                    onClick={() => setIsRightOpen(false)}
                    className="p-2 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-center text-[11px] font-semibold text-[var(--color-ink)] hover:text-[var(--color-brand)] hover:border-[var(--color-brand-line)] transition-colors"
                  >
                    IPR Dictionary
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
