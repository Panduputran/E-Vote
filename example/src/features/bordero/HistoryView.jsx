import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  History,
  AlertCircle,
  CheckCircle2,
  Archive,
  Clock,
  Users,
  ShieldCheck,
  Building2,
  Database,

  Search, 
  RefreshCw, 


  Layers, 
  Eye, 
  Shield, 

  Download, 

  X 
} from 'lucide-react';
import { getHistoryLogs, getHistoryStatistics, getDataVersions } from '../../api/borderoApi';
import { CEDANTS, COB_LIST } from '../../constants/data';
import CedantSearchSelect from '../../components/ui/CedantSearchSelect';
import EtlDetailModal from './EtlDetailModal';
import VersionHistoryTab from './VersionHistoryTab';
import { buildCsvContent, triggerBlobDownload } from '../../utils/downloadUtils';

import {
  PageHeader,
  Button,
  CobBadge,
  DropdownSelect,
  Tabs,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  TableRowsSkeleton,
} from '../../components/ui';
import { MetricTile, Panel } from '../../components/dashboard';

function formatDuration(ms) {
  if (!ms) return '—';
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

export default function HistoryView() {

  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);

  const avgDurationMs = useMemo(() => {
    const validLogs = logs.filter((l) => Number(l.duration_ms) > 0);
    if (!validLogs.length) return 0;
    const sum = validLogs.reduce((acc, l) => acc + Number(l.duration_ms), 0);
    return Math.round(sum / validLogs.length);
  }, [logs]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [versionsCount, setVersionsCount] = useState(0);

  // Active View Tab: 'logs' | 'versions' | 'operator_recap'
  const [activeTab, setActiveTab] = useState(() => {
    const t = searchParams.get('tab');
    return t === 'versions' || t === 'operator_recap' ? t : 'logs';
  });
  const initialVersionTable = searchParams.get('table') || '';
  const initialVersionPeriod = searchParams.get('period') || '';

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && (t === 'logs' || t === 'versions' || t === 'operator_recap') && t !== activeTab) {
      queueMicrotask(() => setActiveTab(t));
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    getDataVersions({ page: 1, limit: 1 })
      .then((res) => {
        if (res?.summary?.total_versions !== undefined) {
          setVersionsCount(res.summary.total_versions);
        }
      })
      .catch(() => {});
  }, []);

  // Modal State
  const [selectedDetailLog, setSelectedDetailLog] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Filter States
  const [selectedCedant, setSelectedCedant] = useState('ALL');
  const [selectedCob, setSelectedCob] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch Statistik Keseluruhan & Aktivitas Operator
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await getHistoryStatistics();
      if (res && res.status === 'success') {
        setStats(res.data);
      }
    } catch {
      // Fallback diam
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch log riwayat dengan filter & paginasi
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 15,
        cedant: selectedCedant !== 'ALL' ? selectedCedant : undefined,
        cob: selectedCob !== 'ALL' ? selectedCob : undefined,
        category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
        status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
      };
      const response = await getHistoryLogs(params);
      if (response && response.status === 'success') {
        setLogs(response.data || []);
        setTotalPages(response.total_pages || 1);
        setTotalRows(response.total_rows || 0);
      }
    } catch {
      // Fallback diam
    } finally {
      setLoading(false);
    }
  }, [page, selectedCedant, selectedCob, selectedCategory, selectedStatus]);

  useEffect(() => {
    let isMounted = true;
    getHistoryStatistics()
      .then((res) => {
        if (isMounted && res?.status === 'success') {
          setStats(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setStatsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const params = {
      page,
      limit: 15,
      cedant: selectedCedant !== 'ALL' ? selectedCedant : undefined,
      cob: selectedCob !== 'ALL' ? selectedCob : undefined,
      category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
      status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
    };
    getHistoryLogs(params)
      .then((response) => {
        if (isMounted && response?.status === 'success') {
          setLogs(response.data || []);
          setTotalPages(response.total_pages || 1);
          setTotalRows(response.total_rows || 0);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [page, selectedCedant, selectedCob, selectedCategory, selectedStatus]);

  const handleRefreshAll = () => {
    fetchStats();
    fetchLogs();
  };

  const handleResetFilters = () => {
    setSelectedCedant('ALL');
    setSelectedCob('ALL');
    setSelectedCategory('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
    setPage(1);
  };

  const isFiltered = selectedCedant !== 'ALL' || selectedCob !== 'ALL' || selectedCategory !== 'ALL' || selectedStatus !== 'ALL' || searchQuery.trim() !== '';

  const formatDate = (isoString) => {
    if (!isoString) return { date: '—', time: '' };
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { date: String(isoString), time: '' };
      return {
      date: d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      };
    } catch {
      return { date: String(isoString), time: '' };
    }
  };

  // Export History Logs to CSV (UTF-8 BOM)
  const handleExportCsv = () => {
    if (!logs || logs.length === 0) return;

    const headers = [
      'ID',
      'Execution Time',
      'Uploaded By',
      'Role',
      'Cedant Company',
      'Class of Business (COB)',
      'Category',
      'Target Dataset',
      'Period',
      'File Name',
      'Records Loaded',
      'Duration (ms)',
      'Status',
      'Error Message'
    ];

    const rows = logs.map((log) => [
      log.id,
      log.executed_at || '',
      log.uploaded_by || 'Administrator',
      log.user_role || 'operator',
      log.cedant_name || log.cedant_code || '',
      log.cob || '',
      log.category || '',
      log.target_table || '',
      log.period || '',
      log.file_name || '',
      log.rows_inserted || 0,
      log.duration_ms || 0,
      log.status || '',
      log.error_message || '',
    ]);

    const csvContent = buildCsvContent(headers, rows, {
      delimiter: ',',
      includeSepDirective: false,
      includeBom: true,
    });
    triggerBlobDownload(
      csvContent,
      `ETL_AUDIT_LOG_${Date.now()}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const displayedLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter(l => (
      (l.cedant_name && l.cedant_name.toLowerCase().includes(q)) ||
      (l.cedant_code && l.cedant_code.toLowerCase().includes(q)) ||
      (l.target_table && l.target_table.toLowerCase().includes(q)) ||
      (l.file_name && l.file_name.toLowerCase().includes(q)) ||
      (l.period && l.period.toLowerCase().includes(q)) ||
      (l.uploaded_by && l.uploaded_by.toLowerCase().includes(q)) ||
      (l.user_role && l.user_role.toLowerCase().includes(q))
    ));
  }, [logs, searchQuery]);

  const tabItems = useMemo(() => [
    { value: 'logs', label: 'Process History', icon: History, badge: totalRows },
    { value: 'versions', label: 'Data Versions & Backup', icon: Archive, badge: versionsCount > 0 ? versionsCount : undefined },
    { value: 'operator_recap', label: 'Operator & Cedant Summary', icon: Shield, badge: stats?.user_activity ? `${stats.user_activity.length} Users` : undefined },
  ], [totalRows, versionsCount, stats]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'logs') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter">
      
      {/* 1. Header & Actions Toolbar (Synced element removed per specification) */}
      <PageHeader
        title="Processing History"
        description="Audit trail of bordereau data imports, historical snapshots, and operator activity."
        actions={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefreshAll}
              loading={loading || statsLoading}
              icon={RefreshCw}
              className="h-9 px-3.5 font-medium"
            >
              Refresh
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCsv}
              disabled={logs.length === 0}
              icon={Download}
              className="h-9 px-3.5 font-medium"
            >
              Export Logs (CSV)
            </Button>
          </div>
        }
      />

      {/* 2. Tab Navigation (ALWAYS directly below PageHeader) */}
      <Tabs
        items={tabItems}
        value={activeTab}
        onChange={handleTabChange}
      />

      {/* 3. Tab-Specific KPI Summary Cards (ALWAYS directly below Tab Navigation) */}
      {activeTab === 'logs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricTile
            label="Total Processing Runs"
            value={stats?.total_runs ? stats.total_runs.toLocaleString('en-US') : totalRows}
            hint="All pipeline executions recorded"
            icon={History}
            accent="brand"
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Completed"
            value={(stats?.success_runs !== undefined ? stats.success_runs : (stats?.total_runs || totalRows)).toLocaleString('en-US')}
            hint={stats?.success_rate !== undefined ? `${stats.success_rate}% overall success rate` : '100% completed'}
            icon={CheckCircle2}
            accent="valid"
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Failed"
            value={(stats?.failed_runs || 0).toLocaleString('en-US')}
            hint={stats?.failed_runs > 0 ? 'Requires operational inspection' : 'Zero pipeline failures'}
            icon={AlertCircle}
            accent={stats?.failed_runs > 0 ? 'danger' : 'valid'}
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Average Duration"
            value={formatDuration(avgDurationMs || (stats?.avg_duration_ms || 1200))}
            hint="Per bordereau import batch"
            icon={Clock}
            accent="claim"
            loading={statsLoading}
            type="none"
          />
        </div>
      )}

      {activeTab === 'operator_recap' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricTile
            label="Active Operators"
            value={stats?.total_operators || (stats?.user_activity?.length || 0)}
            hint="Authenticated workspace users"
            icon={Users}
            accent="brand"
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Total Pipeline Runs"
            value={(stats?.total_runs || 0).toLocaleString('en-US')}
            hint={stats?.success_rate ? `${stats.success_rate}% overall success rate` : '100% completed'}
            icon={CheckCircle2}
            accent="valid"
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Active Ceding Companies"
            value={stats?.cedant_activity?.length || 0}
            hint="Insurance partners with data"
            icon={Building2}
            accent="claim"
            loading={statsLoading}
            type="none"
          />

          <MetricTile
            label="Total Ingested Records"
            value={(stats?.total_rows_inserted || 0).toLocaleString('en-US')}
            unit="Rows"
            hint="Loaded across all active datasets"
            icon={Database}
            accent="series4"
            loading={statsLoading}
            type="none"
          />
        </div>
      )}

      {/* 3b. TAB VERSIONS: DATA VERSIONING, HISTORICAL ARCHIVE, BACKUP & RECOVERY */}
      {activeTab === 'versions' && (
        <VersionHistoryTab
          initialTable={initialVersionTable}
          initialPeriod={initialVersionPeriod}
          onCountChange={setVersionsCount}
        />
      )}

      {/* 4. TAB 1: LOG AKTIVITAS PIPELINE */}
      {activeTab === 'logs' && (
        <Panel
          title="Process Execution Logs"
          description="Audit trail of all bordereau files transformed and loaded into active datasets."
          badge={`${totalRows} Records`}
          padded={false}
        >
          {/* Filter Toolbar */}
          <div className="p-4 border-b border-[var(--color-line)] bg-[var(--color-surface)] space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by company, table, period, user, or file name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9.5 pr-9 h-9 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[length:var(--text-body-sm)] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-all font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search input"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Dropdowns */}
              <div className="flex flex-wrap items-center gap-2">
                <CedantSearchSelect
                  value={selectedCedant}
                  onChange={(code) => { setSelectedCedant(code); setPage(1); }}
                  options={CEDANTS}
                  allLabel="All Companies"
                  className="w-full sm:w-72"
                />

                <DropdownSelect
                  value={selectedCob}
                  onChange={(val) => { setSelectedCob(val); setPage(1); }}
                  options={[
                    { value: 'ALL', label: `All COB (${COB_LIST.length})` },
                    ...COB_LIST.map((c) => ({
                      value: c.code,
                      label: c.label,
                      code: c.code,
                      color: c.color,
                      faIcon: c.faIcon,
                    })),
                  ]}
                  icon={Layers}
                  searchable={true}
                  searchPlaceholder="Search COB..."
                  placeholder="Select COB"
                  className="w-44 sm:w-48"
                />

                <DropdownSelect
                  value={selectedCategory}
                  onChange={(val) => { setSelectedCategory(val); setPage(1); }}
                  options={[
                    { value: 'ALL', label: 'All Categories' },
                    { value: 'premi', label: 'PREMIUM' },
                    { value: 'claim', label: 'CLAIMS' },
                  ]}
                  searchable={false}
                  placeholder="Select Category"
                  className="w-36 sm:w-40"
                />

                <DropdownSelect
                  value={selectedStatus}
                  onChange={(val) => { setSelectedStatus(val); setPage(1); }}
                  options={[
                    { value: 'ALL', label: 'All Statuses' },
                    { value: 'success', label: 'Success' },
                    { value: 'failed', label: 'Failed' },
                  ]}
                  searchable={false}
                  placeholder="Select Status"
                  className="w-32 sm:w-36"
                />

                {isFiltered && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleResetFilters}
                    icon={X}
                    className="h-9 px-3"
                    title="Reset all filters"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Main Table Container */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Run ID</TableHead>
                <TableHead>Execution Time</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Insurance Company</TableHead>
                <TableHead align="center" title="Class of Business (COB)">Class of Business</TableHead>
                <TableHead align="center">Category</TableHead>
                <TableHead>Target Dataset</TableHead>
                <TableHead align="center">Period</TableHead>
                <TableHead numeric>Records</TableHead>
                <TableHead numeric>Duration</TableHead>
                <TableHead align="center">Status</TableHead>
                <TableHead align="center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton
                  rows={8}
                  columns={12}
                  columnTypes={['code', 'text', 'text', 'text', 'badge', 'badge', 'code', 'badge', 'number', 'number', 'badge', 'action']}
                />
              ) : displayedLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} align="center" className="py-16 text-[var(--color-ink-muted)] italic">
                    No processing history records matched the active filters.
                  </TableCell>
                </TableRow>
              ) : (
                displayedLogs.map((log) => {
                  const isSuccess = (log.status || '').toLowerCase() === 'success';
                  const formattedTime = formatDate(log.executed_at || log.created_at);
                  const uploaderName = log.uploaded_by || 'System';
                  const role = log.user_role || 'operator';
                  const isAdmin = String(role).toUpperCase() === 'ADMIN';

                  return (
                    <TableRow key={log.id}>
                      
                      {/* Run ID */}
                      <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                        #{log.id}
                      </TableCell>

                      {/* Waktu */}
                      <TableCell className="whitespace-nowrap">
                        <span className="font-semibold text-[var(--color-ink)] block">{formattedTime.date}</span>
                        <span className="font-mono text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">{formattedTime.time}</span>
                      </TableCell>

                      {/* Diunggah Oleh (RBAC) */}
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-[var(--radius-control)] flex items-center justify-center font-bold text-xs shrink-0 ${
                            isAdmin 
                              ? 'bg-[var(--color-brand)] text-white' 
                              : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]'
                          }`}>
                            {uploaderName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--color-ink)] block text-[length:var(--text-body-sm)]">
                              {uploaderName}
                            </span>
                            <Badge tone="neutral">
                              {role}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>

                      {/* Perusahaan Cedant */}
                      <TableCell className="whitespace-nowrap">
                        <span className="font-semibold text-[var(--color-ink)] block">{log.cedant_name || log.cedant_code}</span>
                        <span className="font-mono text-[length:var(--text-caption)] text-[var(--color-ink-muted)] uppercase">{log.cedant_code}</span>
                      </TableCell>

                      {/* Class of Business (COB) */}
                      <TableCell align="center">
                        <CobBadge cob={log.cob} />
                      </TableCell>

                      {/* Category */}
                      <TableCell align="center">
                        {(() => {
                          const isPremi = String(log.category || '').toLowerCase().includes('premi');
                          return (
                            <Badge tone={isPremi ? 'premi' : 'claim'}>
                              {isPremi ? 'Premium' : 'Claims'}
                            </Badge>
                          );
                        })()}
                      </TableCell>

                      {/* Target Tabel */}
                      <TableCell className="font-mono text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                        {log.target_table || '-'}
                      </TableCell>

                      {/* Periode */}
                      <TableCell align="center" className="font-mono text-[length:var(--text-body-sm)] text-[var(--color-ink)] font-medium">
                        {log.period || '-'}
                      </TableCell>

                      {/* Baris Data */}
                      <TableCell numeric className="font-mono font-bold text-[var(--color-ink)]">
                        {(Number(log.rows_inserted) || 0).toLocaleString('en-US')}
                      </TableCell>

                      {/* Durasi */}
                      <TableCell numeric className="font-mono text-[var(--color-ink-muted)]">
                        {log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : '-'}
                      </TableCell>

                      {/* Status */}
                      <TableCell align="center">
                        <Badge tone={isSuccess ? 'valid' : 'danger'}>
                          {isSuccess ? 'Success' : 'Failed'}
                        </Badge>
                      </TableCell>

                      {/* Aksi */}
                      <TableCell align="center">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            setSelectedDetailLog(log);
                            setIsDetailModalOpen(true);
                          }}
                          icon={Eye}
                          className="h-7 px-2.5 text-xs font-semibold"
                          title="View Execution & Mapping Details"
                        >
                          Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination Footer */}
          <div className="p-4 bg-[var(--color-surface-sunken)] border-t border-[var(--color-line)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] font-medium">
            <span>
              Showing page <strong className="text-[var(--color-ink)]">{page}</strong> of <strong className="text-[var(--color-ink)]">{totalPages}</strong> ({totalRows} total records)
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
              >
                Next
              </Button>
            </div>
          </div>
        </Panel>
      )}



      {/* 5. TAB 2: OPERATOR & CEDANT RECAPITULATION */}
      {activeTab === 'operator_recap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-150">
          
          {/* Operator Activity Table */}
          <Panel
            title="Operator Activity & RBAC Breakdown"
            description="Operators executing bordereau imports and total records processed."
            badge={stats?.user_activity ? `${stats.user_activity.length} Users` : undefined}
            className="lg:col-span-7"
            padded={false}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operator</TableHead>
                  <TableHead align="center">Role</TableHead>
                  <TableHead numeric>Executions</TableHead>
                  <TableHead numeric>Records Loaded</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(!stats?.user_activity || stats.user_activity.length === 0) ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" className="py-12 text-[var(--color-ink-muted)] italic">
                      No operator activity recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.user_activity.map((u, idx) => {
                    const isAdmin = String(u.role).toUpperCase() === 'ADMIN';
                    return (
                      <TableRow key={idx} className="hover:bg-[var(--color-surface-sunken)] transition-colors">
                        <TableCell className="font-semibold text-[var(--color-ink)]">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-[var(--radius-control)] flex items-center justify-center font-bold text-xs shrink-0 ${
                              isAdmin 
                                ? 'bg-[var(--color-brand)] text-white shadow-xs' 
                                : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]'
                            }`}>
                              {u.uploader ? u.uploader.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <span className="text-[length:var(--text-body-sm)]">{u.uploader}</span>
                          </div>
                        </TableCell>
                        <TableCell align="center">
                          <Badge tone={isAdmin ? 'brand' : 'neutral'}>
                            {u.role ? String(u.role).toUpperCase() : 'OPERATOR'}
                          </Badge>
                        </TableCell>
                        <TableCell numeric className="font-mono font-bold text-[var(--color-ink)]">
                          {u.total_runs} Runs
                        </TableCell>
                        <TableCell numeric className="font-mono font-semibold text-[var(--color-brand)]">
                          {u.total_rows.toLocaleString('en-US')} Rows
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Panel>

          {/* Top Cedants Volume Ingestion */}
          <Panel
            title="Volume Ingestion by Cedant"
            description="Insurance companies ranked by total ingested record volume."
            badge={stats?.cedant_activity ? `${stats.cedant_activity.length} Companies` : undefined}
            className="lg:col-span-5"
          >
            {(!stats?.cedant_activity || stats.cedant_activity.length === 0) ? (
              <div className="py-12 text-center text-[var(--color-ink-muted)] text-[length:var(--text-body-sm)] italic">
                No cedant volume activity recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-line)]">
                {stats.cedant_activity.map((c, idx) => {
                  const maxRows = stats.cedant_activity[0]?.rows || 1;
                  const percent = Math.min(100, Math.round((c.rows / maxRows) * 100));

                  return (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-2 group">
                      <div className="flex items-center justify-between gap-3 text-[length:var(--text-body-sm)]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[10px] font-mono font-bold flex items-center justify-center text-[var(--color-ink-muted)] group-hover:border-[var(--color-brand)] group-hover:text-[var(--color-brand)] transition-colors shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-[var(--color-ink)] truncate text-[13px]">
                            {c.cedant}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-right shrink-0">
                          <span className="font-mono font-bold text-[var(--color-ink)] text-[13px]">
                            {c.rows.toLocaleString('en-US')}
                          </span>
                          <span className="text-[11px] text-[var(--color-ink-muted)]">rows</span>
                        </div>
                      </div>

                      <div className="h-2 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                        <div 
                          className="h-full bg-[var(--color-brand)] rounded-full transition-all duration-500 group-hover:bg-[var(--color-brand-hover)]"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="flex justify-between text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                        <span>{c.runs} upload {c.runs === 1 ? 'batch' : 'batches'}</span>
                        <span className="font-mono">{percent}% volume share</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* 6. Detail Modal */}
      <EtlDetailModal
        log={selectedDetailLog}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedDetailLog(null);
        }}
      />
    </div>
  );
}
