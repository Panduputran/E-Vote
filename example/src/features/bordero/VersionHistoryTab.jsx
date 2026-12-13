import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Archive,
  History,
  ShieldCheck,
  Search,
  RefreshCw,
  Eye,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Lock,
  Unlock,
  Trash2,
  PlusCircle,
  FolderKanban,
  Layers,
  Filter,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Database,
  Clock,
  X,
} from 'lucide-react';
import {
  getDataVersions,
  exportVersionBackup,
  createManualVersionBackup,
  toggleVersionRecoverable,
  deleteDataVersion,
  listBorderoTables,
  getBorderoTablePeriods,
} from '../../api/borderoApi';
import { COB_LIST } from '../../constants/data';
import { useCedants } from '../../hooks/useCedants';
import { useAuth } from '../../context/AuthContext';
import CedantSearchSelect from '../../components/ui/CedantSearchSelect';
import {
  Button,
  DropdownSelect,
  Table,
  TableHeader,
  TableBody,
  TableRowsSkeleton,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  CobBadge,
  Modal,
} from '../../components/ui';
import { MetricTile, Panel } from '../../components/dashboard';
import { formatApiErrorMessage } from '../../utils/apiClient';
import VersionPreviewModal from './VersionPreviewModal';
import VersionRecoverModal from './VersionRecoverModal';
import { formatVersionLabel } from '../../utils/versionUtils';

const CATEGORY_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Categories' },
  { value: 'premi', label: 'Premium', color: 'var(--color-series4)' },
  { value: 'claim', label: 'Claims', color: 'var(--color-claim)' },
];

const TRIGGER_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Triggers' },
  { value: 'AUTO_OVERWRITE', label: 'Auto Overwrite', color: '#F59E0B' },
  { value: 'MANUAL_BACKUP', label: 'Manual Backup', color: 'var(--color-valid)' },
  { value: 'PRE_RECOVER_BACKUP', label: 'Pre-Recover Safety', color: '#6366F1' },
];

export default function VersionHistoryTab({
  initialTable = '',
  initialPeriod = '',
  onCountChange,
}) {
  const { isAdmin, user } = useAuth();
  const { compCodeMap } = useCedants();
  const isViewer = String(user?.role_code || user?.role || '').toUpperCase() === 'VIEWER';

  const [versions, setVersions] = useState([]);
  const [summary, setSummary] = useState({
    total_versions: 0,
    total_archived_rows: 0,
    auto_overwrite_count: 0,
    manual_backup_count: 0,
    restored_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRows, setTotalRows] = useState(0);

  // Filters
  const [selectedCedant, setSelectedCedant] = useState('ALL');
  const [selectedCob, setSelectedCob] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedTrigger, setSelectedTrigger] = useState('ALL');
  const [sourceTableFilter, setSourceTableFilter] = useState(initialTable || '');
  const [periodFilter, setPeriodFilter] = useState(initialPeriod || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Feedback Banner
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  // Modals
  const [previewTarget, setPreviewTarget] = useState(null);
  const [recoverTarget, setRecoverTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingKey, setExportingKey] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  // Manual Backup Modal State
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [availableTables, setAvailableTables] = useState([]);
  const [availablePeriods, setAvailablePeriods] = useState([]);
  const [manualTable, setManualTable] = useState(initialTable || '');
  const [manualPeriod, setManualPeriod] = useState(initialPeriod || '');
  const [manualNotes, setManualNotes] = useState('');
  const [creatingBackup, setCreatingBackup] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      if (initialTable !== undefined) setSourceTableFilter(initialTable);
      if (initialPeriod !== undefined) setPeriodFilter(initialPeriod);
    });
  }, [initialTable, initialPeriod]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchVersions = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const res = await getDataVersions(
          {
            page,
            limit: 15,
            cedant: selectedCedant !== 'ALL' ? selectedCedant : undefined,
            cob: selectedCob !== 'ALL' ? selectedCob : undefined,
            category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
            trigger_type: selectedTrigger !== 'ALL' ? selectedTrigger : undefined,
            source_table: sourceTableFilter || undefined,
            period: periodFilter || undefined,
            search: debouncedSearch || undefined,
          },
          force
        );
        if (res?.status === 'success') {
          setVersions(res.data || []);
          setTotalPages(res.total_pages || 1);
          setTotalRows(res.total_rows || 0);
          if (res.summary) {
            setSummary(res.summary);
            if (onCountChange) onCountChange(res.summary.total_versions || 0);
          }
        }
      } catch {
        // silent fallback
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      selectedCedant,
      selectedCob,
      selectedCategory,
      selectedTrigger,
      sourceTableFilter,
      periodFilter,
      debouncedSearch,
      onCountChange,
    ]
  );

  useEffect(() => {
    queueMicrotask(() => {
      fetchVersions(false);
    });
  }, [fetchVersions]);

  // Load tables for Manual Backup Modal
  useEffect(() => {
    if (!backupModalOpen) return;
    listBorderoTables('ALL')
      .then((tbls) => {
        setAvailableTables(tbls || []);
        if (!manualTable && tbls?.length > 0) {
          setManualTable(tbls[0].id);
        }
      })
      .catch(() => setAvailableTables([]));
  }, [backupModalOpen, manualTable]);

  useEffect(() => {
    if (!backupModalOpen || !manualTable) {
      queueMicrotask(() => setAvailablePeriods([]));
      return;
    }
    getBorderoTablePeriods(manualTable)
      .then((pList) => {
        setAvailablePeriods(pList || []);
        if (pList?.length > 0 && !pList.some((p) => p.period === manualPeriod)) {
          setManualPeriod(pList[0].period);
        }
      })
      .catch(() => setAvailablePeriods([]));
  }, [backupModalOpen, manualTable, manualPeriod]);

  const cobFilterOptions = useMemo(
    () => [
      {
        value: 'ALL',
        label: `All COB (${COB_LIST.length})`,
        icon: Layers,
      },
      ...COB_LIST.map((c) => ({
        value: c.code,
        label: c.label,
        code: c.code,
        color: c.color,
        faIcon: c.faIcon,
      })),
    ],
    []
  );

  const manualTableOptions = useMemo(
    () =>
      availableTables.map((t) => ({
        value: t.id,
        label: t.id,
        badge: t.cedant ? `${t.cedant} • ${(t.category || '').toUpperCase()}` : undefined,
        icon: Database,
        color: t.category === 'claim' ? 'var(--color-claim)' : 'var(--color-valid)',
      })),
    [availableTables]
  );

  const manualPeriodOptions = useMemo(
    () =>
      availablePeriods.map((p) => ({
        value: p.period,
        label: p.period,
        badge: `${(p.count || 0).toLocaleString('en-US')} rows`,
        icon: Clock,
        color: '#F59E0B',
      })),
    [availablePeriods]
  );

  const formatDate = (iso) => {
    if (!iso) return { date: '—', time: '' };
    try {
      const d = new Date(iso);
      return {
        date: d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: d.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
      };
    } catch {
      return { date: String(iso), time: '' };
    }
  };

  const handleToggleRecoverable = async (v) => {
    if (isViewer) return;
    setTogglingId(v.id);
    try {
      const res = await toggleVersionRecoverable(v.id, {
        is_recoverable: !v.is_recoverable,
      });
      setFeedbackBanner({
        tone: 'success',
        text: res?.message || 'Recovery permission updated.',
      });
      fetchVersions(true);
    } catch (err) {
      setFeedbackBanner({
        tone: 'error',
        text: formatApiErrorMessage(err, 'Failed to update recovery permission.'),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleExport = async (v, fmt) => {
    const key = `${v.id}-${fmt}`;
    setExportingKey(key);
    try {
      await exportVersionBackup(v.id, fmt);
    } catch (err) {
      setFeedbackBanner({
        tone: 'error',
        text: formatApiErrorMessage(err, 'Failed to download backup file.'),
      });
    } finally {
      setExportingKey('');
    }
  };

  const handleCreateManualBackup = async () => {
    if (!manualTable || !manualPeriod) return;
    setCreatingBackup(true);
    try {
      const res = await createManualVersionBackup({
        source_table: manualTable,
        period: manualPeriod,
        notes: manualNotes.trim() || undefined,
      });
      setBackupModalOpen(false);
      setManualNotes('');
      setFeedbackBanner({
        tone: 'success',
        text:
          res?.message ||
          `Manual backup for ${manualTable} (${manualPeriod}) saved.`,
      });
      fetchVersions(true);
    } catch (err) {
      setFeedbackBanner({
        tone: 'error',
        text: formatApiErrorMessage(err, 'Failed to create manual backup snapshot.'),
      });
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteDataVersion(deleteTarget.id);
      setDeleteTarget(null);
      setFeedbackBanner({
        tone: 'success',
        text: res?.message || 'Historical snapshot deleted.',
      });
      fetchVersions(true);
    } catch (err) {
      setFeedbackBanner({
        tone: 'error',
        text: formatApiErrorMessage(err, 'Failed to delete historical snapshot.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered =
    selectedCedant !== 'ALL' ||
    selectedCob !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    selectedTrigger !== 'ALL' ||
    Boolean(sourceTableFilter) ||
    Boolean(periodFilter) ||
    Boolean(searchQuery.trim());

  const resetFilters = () => {
    setSelectedCedant('ALL');
    setSelectedCob('ALL');
    setSelectedCategory('ALL');
    setSelectedTrigger('ALL');
    setSourceTableFilter('');
    setPeriodFilter('');
    setSearchQuery('');
    setPage(1);
  };

  const renderTriggerBadge = (ttype) => {
    if (ttype === 'MANUAL_BACKUP') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/25">
          Manual Backup
        </span>
      );
    }
    if (ttype === 'PRE_RECOVER_BACKUP') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">
          Pre-Recover Safety
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
        Auto Overwrite
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-3.5 rounded-xl border border-l-4 flex items-center justify-between gap-3 text-xs animate-in fade-in duration-150 ${
            feedbackBanner.tone === 'error'
              ? 'bg-[var(--color-danger-soft)] border-[var(--color-danger)]/30 border-l-[var(--color-danger)] text-[var(--color-danger)]'
              : 'bg-[var(--color-surface)] border-[var(--color-line)] border-l-[var(--color-valid)] text-[var(--color-ink)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackBanner.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-[var(--color-danger)]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--color-valid)]" />
            )}
            <span className="font-medium">{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Total Snapshots"
          value={(summary.total_versions || 0).toLocaleString('en-US')}
          hint="Historical period versions stored"
          accent="brand"
          loading={loading}
          type="none"
        />
        <MetricTile
          label="Archived Records"
          value={(summary.total_archived_rows || 0).toLocaleString('en-US')}
          unit="Rows"
          hint="Preserved in isolated archives"
          accent="valid"
          loading={loading}
          type="none"
        />
        <MetricTile
          label="Overwrite Archives"
          value={(summary.auto_overwrite_count || 0).toLocaleString('en-US')}
          hint="Auto-saved before period overwrite"
          icon={History}
          accent="series4"
          loading={loading}
          type="none"
        />
        <MetricTile
          label="Manual Backups"
          value={(summary.manual_backup_count || 0).toLocaleString('en-US')}
          hint={`${summary.restored_count || 0} versions recovered so far`}
          icon={ShieldCheck}
          accent="claim"
          loading={loading}
          type="none"
        />
      </div>

      {/* Main Historical Versions Table Panel */}
      <Panel
        title="Historical Period Versions & Backups"
        description="Every overwritten period is automatically archived as an isolated snapshot so you can preview records, download backups, lock recovery, or restore safely."
        badge={`${totalRows} Versions`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={() => fetchVersions(true)}
              className="h-9 px-3.5 font-medium"
            >
              Refresh
            </Button>
            {!isViewer && (
              <Button
                variant="primary"
                size="sm"
                icon={PlusCircle}
                onClick={() => setBackupModalOpen(true)}
                className="h-9 px-3.5 font-medium"
              >
                Manual Backup
              </Button>
            )}
          </div>
        }
        padded={false}
      >
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-[var(--color-line)] bg-[var(--color-surface)] space-y-3">
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search version code, table, period, file, or operator..."
                className="w-full pl-9.5 pr-8 py-2 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)] font-medium h-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Controls Group (Synced layout with HistoryView) */}
            <div className="flex flex-wrap items-center gap-2">
              <CedantSearchSelect
                value={selectedCedant}
                onChange={(val) => {
                  setSelectedCedant(val || 'ALL');
                  setPage(1);
                }}
                includeAllOption={true}
                allLabel="All Cedants"
                className="w-full sm:w-64"
              />

              <DropdownSelect
                value={selectedCob}
                onChange={(val) => {
                  setSelectedCob(val);
                  setPage(1);
                }}
                options={cobFilterOptions}
                icon={Layers}
                searchable={true}
                searchPlaceholder="Search COB..."
                placeholder="Select COB"
                className="w-44 sm:w-48"
              />

              <DropdownSelect
                value={selectedCategory}
                onChange={(val) => {
                  setSelectedCategory(val);
                  setPage(1);
                }}
                options={CATEGORY_FILTER_OPTIONS}
                icon={FolderKanban}
                searchable={false}
                showDots={true}
                placeholder="Select Category"
                className="w-36 sm:w-40"
              />

              <DropdownSelect
                value={selectedTrigger}
                onChange={(val) => {
                  setSelectedTrigger(val);
                  setPage(1);
                }}
                options={TRIGGER_FILTER_OPTIONS}
                icon={Filter}
                searchable={false}
                showDots={true}
                placeholder="Select Trigger"
                className="w-40 sm:w-44"
              />

              {isFiltered && (
                <Button variant="secondary" size="sm" onClick={resetFilters} className="h-9 px-3">
                  Reset
                </Button>
              )}
            </div>
          </div>

          {(sourceTableFilter || periodFilter) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--color-ink-muted)]">Active Scope:</span>
              {sourceTableFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] font-mono font-semibold">
                  <Database className="w-3 h-3" />
                  {sourceTableFilter}
                  <button
                    type="button"
                    onClick={() => setSourceTableFilter('')}
                    className="hover:text-[var(--color-danger)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {periodFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-mono font-semibold">
                  <Clock className="w-3 h-3" />
                  {periodFilter}
                  <button
                    type="button"
                    onClick={() => setPeriodFilter('')}
                    className="hover:text-[var(--color-danger)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Table Content */}
        {versions.length === 0 && !loading ? (
          <div className="py-16 px-6 text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center mx-auto text-[var(--color-ink-muted)]">
              <Archive className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              No historical snapshots yet
            </p>
            <p className="text-xs text-[var(--color-ink-muted)] max-w-md mx-auto">
              When you upload a bordereau in <strong>Overwrite</strong> mode for an existing period, previous records are automatically archived here — or click <strong>Manual Backup</strong> anytime.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version & Time</TableHead>
                <TableHead>Cedant & Line</TableHead>
                <TableHead>Dataset &amp; Period</TableHead>
                <TableHead numeric>Archived Rows</TableHead>
                <TableHead>Trigger & File</TableHead>
                <TableHead align="center">Recovery Mode</TableHead>
                <TableHead align="right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton
                  rows={7}
                  columns={7}
                  columnTypes={['code', 'text', 'code', 'number', 'text', 'badge', 'action']}
                />
              ) : (
                versions.map((v) => {
                const dt = formatDate(v.created_at);
                const compCode = compCodeMap[v.cedant_code] || '';
                return (
                  <TableRow key={v.id}>
                    {/* 1. Version & Time */}
                    <TableCell>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/25">
                            {formatVersionLabel(v)}
                          </span>
                          {v.status === 'RESTORED' && (
                            <Badge tone="valid">Restored</Badge>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--color-ink-muted)]">
                          {dt.date} • {dt.time}
                        </div>
                      </div>
                    </TableCell>

                    {/* 2. Cedant & Line */}
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          {compCode && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                              {compCode}
                            </span>
                          )}
                          <span className="font-semibold text-xs text-[var(--color-ink)]">
                            {v.cedant_name || v.cedant_code?.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <CobBadge cob={v.cob} className="h-5 text-[10px] px-1.5" />
                          <Badge tone={v.category === 'claim' ? 'claim' : 'premi'} className="text-[10px] py-0">
                            {v.category === 'claim' ? 'Claims' : 'Premium'}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>

                    {/* 3. Table & Period */}
                    <TableCell>
                      <div className="space-y-0.5 font-mono">
                        <div className="text-xs font-semibold text-[var(--color-brand)]">
                          {v.source_table}
                        </div>
                        <div className="text-xs font-bold text-[var(--color-ink)]">
                          {v.period}
                        </div>
                      </div>
                    </TableCell>

                    {/* 4. Archived Rows */}
                    <TableCell numeric>
                      <div className="font-mono font-bold text-xs text-[var(--color-ink)]">
                        {(v.row_count || 0).toLocaleString('en-US')}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                        {v.columns_count || 0} cols
                      </div>
                    </TableCell>

                    {/* 5. Trigger & File */}
                    <TableCell>
                      <div className="space-y-1 max-w-[220px]">
                        <div>{renderTriggerBadge(v.trigger_type)}</div>
                        <div
                          className="text-[11px] text-[var(--color-ink-muted)] truncate"
                          title={v.replaced_by_file || v.notes || ''}
                        >
                          {v.replaced_by_file
                            ? `By: ${v.replaced_by_file}`
                            : v.notes || `By ${v.created_by_name}`}
                        </div>
                      </div>
                    </TableCell>

                    {/* 6. Recovery Mode Toggle (Bisa di-Recover vs Tidak) */}
                    <TableCell align="center">
                      <button
                        type="button"
                        disabled={isViewer || togglingId === v.id}
                        onClick={() => handleToggleRecoverable(v)}
                        title={
                          v.is_recoverable
                            ? 'Click to lock as Archive Only (disable recovery)'
                            : 'Click to unlock recovery permission'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                          isViewer ? 'cursor-default' : 'cursor-pointer'
                        } ${
                          v.is_recoverable
                            ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30 hover:bg-[var(--color-valid)]/20'
                            : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {v.is_recoverable ? (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>Recoverable</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Archive Only</span>
                          </>
                        )}
                      </button>
                    </TableCell>

                    {/* 7. Actions: View, Backup XLSX/CSV, Recover, Delete */}
                    <TableCell align="right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {/* Preview */}
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(v)}
                          title="Preview archived snapshot records"
                          className="p-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink)] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Backup XLSX */}
                        <button
                          type="button"
                          disabled={exportingKey === `${v.id}-xlsx`}
                          onClick={() => handleExport(v, 'xlsx')}
                          title="Download Backup (.XLSX)"
                          className="p-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-valid-soft)] hover:text-[var(--color-valid)] hover:border-[var(--color-valid)]/30 text-[var(--color-ink-body)] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>

                        {/* Backup CSV */}
                        <button
                          type="button"
                          disabled={exportingKey === `${v.id}-csv`}
                          onClick={() => handleExport(v, 'csv')}
                          title="Download Backup (.CSV)"
                          className="p-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        {/* Recover */}
                        {!isViewer && (
                          <button
                            type="button"
                            disabled={!v.is_recoverable}
                            onClick={() => setRecoverTarget(v)}
                            title={
                              v.is_recoverable
                                ? 'Restore this version to the active dataset'
                                : 'Locked (Archive Only) — click the Recovery Mode badge to unlock'
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[var(--color-valid)] text-white hover:brightness-95 transition-all cursor-pointer disabled:bg-[var(--color-surface-sunken)] disabled:text-[var(--color-ink-faint)] disabled:border disabled:border-[var(--color-line)] disabled:cursor-not-allowed"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Recover</span>
                          </button>
                        )}

                        {/* Delete (Admin Only) */}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(v)}
                            title="Permanently delete historical snapshot"
                            className="p-1.5 rounded-lg border border-transparent hover:border-[var(--color-danger)]/30 hover:bg-[var(--color-danger-soft)] text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
              )}
            </TableBody>
          </Table>
        )}

        {/* Footer Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[var(--color-line)] flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
            <span>
              Page <strong className="text-[var(--color-ink)]">{page}</strong> of{' '}
              <strong className="text-[var(--color-ink)]">{totalPages}</strong> ({totalRows} snapshots)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                icon={ChevronLeft}
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={ChevronRight}
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Panel>

      {/* 1. Preview Historical Data Modal */}
      <VersionPreviewModal
        version={previewTarget}
        isOpen={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        canRecover={!isViewer}
        onRequestRecover={(ver) => setRecoverTarget(ver)}
      />

      {/* 2. Recover Confirmation Modal */}
      <VersionRecoverModal
        version={recoverTarget}
        isOpen={Boolean(recoverTarget)}
        onClose={() => setRecoverTarget(null)}
        onRecovered={(res) => {
          setFeedbackBanner({
            tone: 'success',
            text: res?.message || 'Historical version restored to the active dataset.',
          });
          fetchVersions(true);
        }}
      />

      {/* 3. Manual Backup Modal */}
      <Modal
        open={backupModalOpen}
        onClose={creatingBackup ? () => {} : () => setBackupModalOpen(false)}
        title="Create Manual Snapshot Backup"
        description="Save a point-in-time snapshot of an active period to the version archive"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setBackupModalOpen(false)}
              disabled={creatingBackup}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={PlusCircle}
              loading={creatingBackup}
              disabled={!manualTable || !manualPeriod}
              onClick={handleCreateManualBackup}
            >
              Save Snapshot Backup
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-1 text-xs">
          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--color-ink)]">
              Bordereau Dataset <span className="text-[var(--color-danger)]">*</span>
            </label>
            <DropdownSelect
              value={manualTable}
              onChange={(val) => {
                setManualTable(val);
                setManualPeriod('');
              }}
              options={manualTableOptions}
              icon={Database}
              searchable={true}
              searchPlaceholder="Search table..."
              placeholder="Select active bordero table..."
              className="w-full h-9 text-xs font-mono font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--color-ink)]">
              Active Period <span className="text-[var(--color-danger)]">*</span>
            </label>
            <DropdownSelect
              value={manualPeriod}
              onChange={setManualPeriod}
              options={manualPeriodOptions}
              icon={Clock}
              searchable={availablePeriods.length > 6}
              disabled={!manualTable || availablePeriods.length === 0}
              placeholder={
                availablePeriods.length === 0
                  ? 'No active periods found'
                  : 'Select period to backup...'
              }
              className="w-full h-9 text-xs font-mono font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--color-ink)]">
              Backup Notes (Optional)
            </label>
            <input
              type="text"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="e.g. Pre-closing Q1 actuarial checkpoint..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
            />
          </div>
        </div>
      </Modal>

      {/* 4. Delete Snapshot Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={deleting ? () => {} : () => setDeleteTarget(null)}
        title="Delete Historical Snapshot"
        description="This action permanently deletes the archived rows in this snapshot"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              loading={deleting}
              onClick={handleConfirmDelete}
            >
              Delete Snapshot
            </Button>
          </div>
        }
      >
        {deleteTarget && (
          <p className="py-1 text-xs text-[var(--color-ink)] leading-relaxed">
            Are you sure you want to delete snapshot{' '}
            <strong className="font-mono">
              {formatVersionLabel(deleteTarget)} ({deleteTarget.source_table} • {deleteTarget.period})
            </strong>{' '}
            containing <strong>{(deleteTarget.row_count || 0).toLocaleString('en-US')} rows</strong>? Active records in the live dataset will not be affected.
          </p>
        )}
      </Modal>
    </div>
  );
}

