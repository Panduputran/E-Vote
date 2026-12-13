import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Archive,
  ArrowUpRight,
  BarChart2,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  FileSpreadsheet,
  Layers,
  LineChart,
  RefreshCw,
  Search,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { AXIS, GRID, SERIES, ChartTooltip, formatCompact } from '../components/charts';
import {
  Badge,
  Button,
  CobBadge,
  DateRangePicker,
  computePresetRange,
  ErrorState,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  ChartCardSkeleton,
  TableRowsSkeleton,
} from '../components/ui';
import { ChartContainer } from '../components/ui/chart';
import { CEDANTS, findCob } from '../constants/data';
import { MetricTile, Panel, SegmentedControl } from '../components/dashboard';
import { useAuth } from '../context/AuthContext';
import { useCedants } from '../hooks/useCedants';
import useDashboardSummary from '../hooks/useDashboardSummary';

const THROUGHPUT_METRICS = {
  rows: {
    label: 'Records',
    mode: 'stacked',
    key1: 'premiRows',
    name1: 'Premium',
    color1: SERIES.premi.color,
    gradient1: 'premGradient',
    key2: 'claimRows',
    name2: 'Claims',
    color2: SERIES.klaim.color,
    gradient2: 'claimGradient',
    formatter: (v) => Number(v || 0).toLocaleString('en-US'),
  },
  runs: {
    label: 'Runs',
    mode: 'stacked',
    key1: 'success',
    name1: 'Successful',
    color1: SERIES.valid.color,
    gradient1: 'validGradient',
    key2: 'failed',
    name2: 'Failed',
    color2: SERIES.danger.color,
    gradient2: 'dangerGradient',
    formatter: (v) => `${Math.round(Number(v) || 0)}`,
  },
  duration: {
    label: 'Duration',
    mode: 'single',
    key1: 'avgDuration',
    name1: 'Avg Processing Duration',
    color1: SERIES.premi.color,
    gradient1: 'premGradient',
    formatter: (v) => `${Number(v || 0).toFixed(1)}s`,
  },
};

function formatDuration(ms) {
  if (!ms) return '—';
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

function formatClock(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatRelativeTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatCategoryLabel(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('premi')) return 'Premium';
  if (s.includes('klaim') || s.includes('claim')) return 'Claims';
  return raw || '—';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error, lastUpdated, refresh, derived } = useDashboardSummary();
  const {
    sparklines,
    deltas,
    cedantRanking,
    cobDistribution,
    platformStats,
    etlHealth,
    operatorActivity,
  } = derived;

  const [selectedRange, setSelectedRange] = useState(() => computePresetRange('last_30_days'));
  const [throughputMetric, setThroughputMetric] = useState('rows');
  const [throughputChartType, setThroughputChartType] = useState('bar'); // 'bar' | 'line'
  const [systemTab, setSystemTab] = useState('activity'); // 'activity' | 'platform'
  const [cedantLimitTop, setCedantLimitTop] = useState(true);
  const [tableSearch, setTableSearch] = useState('');
  const [cobFilter, setCobFilter] = useState('ALL');

  const { cedants: allMasterCedants } = useCedants();
  const totalMasterCedants = useMemo(() => {
    return (allMasterCedants && allMasterCedants.length > 0)
      ? allMasterCedants.length
      : CEDANTS.length;
  }, [allMasterCedants]);

  const { total_rows, total_premi_rows, total_claim_rows, tables_detail = [] } = data;
  const metric = THROUGHPUT_METRICS[throughputMetric];

  const firstName = useMemo(() => {
    const raw = user?.full_name || user?.username || '';
    if (!raw) return '';
    return raw.split(/\s+/)[0];
  }, [user]);

  const activeSummary = useMemo(() => {
    if (derived.getSummaryForRange) {
      return derived.getSummaryForRange(selectedRange);
    }
    return {
      periodType: selectedRange?.id || 'all',
      periodLabel: selectedRange?.displayLabel || 'All Time',
      totalRows: total_rows,
      premiRows: total_premi_rows,
      claimRows: total_claim_rows,
      premiShare: total_rows > 0 ? (total_premi_rows / total_rows) * 100 : 0,
      claimShare: total_rows > 0 ? (total_claim_rows / total_rows) * 100 : 0,
      runs: etlHealth.total,
      successRate: etlHealth.successRate,
      avgDurationMs: etlHealth.avgDurationMs,
    };
  }, [
    derived,
    selectedRange,
    total_rows,
    total_premi_rows,
    total_claim_rows,
    etlHealth,
  ]);

  const throughputData = useMemo(() => {
    if (derived.getThroughputForRange) {
      return derived.getThroughputForRange(selectedRange);
    }
    return derived.throughputByInterval?.all || [];
  }, [derived, selectedRange]);

  const peakThroughputPoint = useMemo(() => {
    if (!throughputData || throughputData.length === 0) return null;
    let peak = throughputData[0];
    for (let i = 1; i < throughputData.length; i++) {
      if ((throughputData[i].rows || 0) > (peak.rows || 0)) {
        peak = throughputData[i];
      }
    }
    return (peak && (peak.rows || 0) > 0) ? peak : null;
  }, [throughputData]);

  const avgRecordsPerSubmission = useMemo(() => {
    const runs = activeSummary.runs || 0;
    const total = activeSummary.totalRows || 0;
    return runs > 0 ? Math.round(total / runs) : 0;
  }, [activeSummary.runs, activeSummary.totalRows]);

  const throughputDescription = useMemo(() => {
    const label = selectedRange?.displayLabel || selectedRange?.label || 'All Time';
    return `Bordereau processing throughput and volume for ${label}`;
  }, [selectedRange]);

  const activeCedants = useMemo(() => {
    const list = cedantRanking.filter((c) => c.total > 0);
    return list.length > 0 ? list : cedantRanking.slice(0, 6);
  }, [cedantRanking]);

  const visibleCedants = useMemo(
    () => (cedantLimitTop ? activeCedants.slice(0, 8) : activeCedants),
    [activeCedants, cedantLimitTop]
  );

  const cedantLeader = cedantRanking[0] || null;
  const cedantLeaderShare =
    cedantLeader && total_rows > 0 ? (cedantLeader.total / total_rows) * 100 : 0;

  const dbPremiumShare = total_rows > 0 ? (total_premi_rows / total_rows) * 100 : 0;
  const dbClaimShare = total_rows > 0 ? (total_claim_rows / total_rows) * 100 : 0;

  const fireCount = useMemo(
    () => tables_detail.filter((t) => t.cob === 'FIRE').length,
    [tables_detail]
  );
  const creditCount = useMemo(
    () => tables_detail.filter((t) => t.cob === 'CREDIT').length,
    [tables_detail]
  );

  const physicalCompanyStats = useMemo(() => {
    const activeTables = tables_detail.filter((t) => (t.total_rows || 0) > 0);
    const uniqueCedants = new Set(activeTables.map((t) => t.cedant).filter(Boolean));
    const premiTables = activeTables.filter(
      (t) => t.type === 'PREMIUM' || (t.table_name || '').startsWith('premi_')
    );
    const claimTables = activeTables.filter(
      (t) => t.type === 'KLAIM' || (t.table_name || '').startsWith('claim_')
    );
    const premiCedantCount = new Set(premiTables.map((t) => t.cedant).filter(Boolean)).size;
    const claimCedantCount = new Set(claimTables.map((t) => t.cedant).filter(Boolean)).size;
    const premiCount = premiTables.length;
    const claimCount = claimTables.length;
    const totalTables = activeTables.length;
    const premiCedantShare =
      uniqueCedants.size > 0 ? Math.round((premiCedantCount / uniqueCedants.size) * 1000) / 10 : 0;

    return {
      companyCount: uniqueCedants.size,
      premiCedantCount,
      claimCedantCount,
      premiCount,
      claimCount,
      totalTables,
      premiCedantShare,
    };
  }, [tables_detail]);

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return tables_detail.filter((t) => {
      const matchSearch =
        q === '' ||
        (t.table_name || '').toLowerCase().includes(q) ||
        (t.cedant || '').toLowerCase().includes(q);
      const matchCob = cobFilter === 'ALL' || t.cob === cobFilter;
      return matchSearch && matchCob;
    });
  }, [tables_detail, tableSearch, cobFilter]);

  const recentLogs = useMemo(
    () => (data.system_analytics?.etl?.recent_logs || []).slice(0, 8),
    [data.system_analytics]
  );

  const systemFeedLogs = useMemo(() => recentLogs.slice(0, 3), [recentLogs]);

  const recentHeartbeatRuns = useMemo(() => {
    const allLogs = (data.system_analytics?.etl?.recent_logs || []).slice(0, 12).reverse();
    return allLogs;
  }, [data.system_analytics]);

  const activityMix = useMemo(() => {
    const allLogs = data.system_analytics?.etl?.recent_logs || [];
    let premiSuccess = 0;
    let claimSuccess = 0;
    let failed = 0;
    allLogs.forEach((l) => {
      if (l.status !== 'success') {
        failed += 1;
      } else if (String(l.category || '').toLowerCase().includes('premi')) {
        premiSuccess += 1;
      } else {
        claimSuccess += 1;
      }
    });
    const total = premiSuccess + claimSuccess + failed;
    const segments = [
      { key: 'premi', name: 'Premium Runs', value: premiSuccess, color: 'var(--color-brand)' },
      { key: 'claim', name: 'Claims Runs', value: claimSuccess, color: 'var(--color-claim)' },
      { key: 'failed', name: 'Failed Runs', value: failed, color: 'var(--color-danger)' },
    ].filter((s) => s.value > 0);
    return { total, premiSuccess, claimSuccess, failed, segments };
  }, [data.system_analytics]);

  const roleMix = useMemo(() => {
    const u = platformStats.users;
    const total = Number(u.total_users || 0);
    const admin = Number(u.admin_count || 0);
    const operator = Number(u.operator_count || 0);
    const viewer = Number(u.viewer_count || 0);
    const segments = [
      { key: 'admin', name: 'Admin', value: admin, color: 'var(--color-brand)' },
      { key: 'operator', name: 'Operator', value: operator, color: 'var(--color-valid)' },
      { key: 'viewer', name: 'Viewer', value: viewer, color: 'var(--color-line-strong)' },
    ].filter((s) => s.value > 0);
    return { total, active: Number(u.active_users || 0), admin, operator, viewer, segments };
  }, [platformStats.users]);

  const throughputSpeed = useMemo(() => {
    const avgMs = Number(etlHealth.avgDurationMs || 0);
    if (!avgMs || !avgRecordsPerSubmission) return null;
    return Math.round(avgRecordsPerSubmission / (avgMs / 1000));
  }, [etlHealth.avgDurationMs, avgRecordsPerSubmission]);

  return (
    <div
      className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter"
      data-testid="dashboard-page-container"
    >
      {/* 1 — EXECUTIVE HEADER */}
      <PageHeader
        eyebrow="Monitoring Data"
        title={firstName ? `Welcome, ${firstName}` : 'Monitoring Data'}
        description="Monitor Indonesia Re® Treaty RU Bordero ETL and Validation"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker
              value={selectedRange}
              onChange={setSelectedRange}
            />

            {lastUpdated && (
              <div className="hidden lg:inline-flex items-center gap-1.5 px-3 h-9 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs text-[var(--color-ink-muted)] select-none">
                <Clock className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                <span>Synced</span>
                <span className="font-semibold text-[var(--color-ink)] tabular-nums font-mono">
                  {lastUpdated.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </span>
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={refresh}
              loading={loading}
              icon={RefreshCw}
              className="h-9 px-3 text-xs font-semibold shrink-0"
              data-testid="btn-refresh-dashboard"
              title="Refresh dashboard metrics"
            >
              Refresh
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/upload')}
              icon={UploadCloud}
              className="h-9 px-3.5 text-xs font-semibold shadow-none shrink-0"
              title="Upload new bordereau files"
            >
              Upload Bordereau
            </Button>
          </div>
        }
      />

      {error && (
        <ErrorState title="Unable to Load Dashboard Metrics" message={error} onRetry={refresh} />
      )}

      {/* 2 — 5 PRIMARY KPI CARDS STRIP */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4"
        data-testid="dashboard-kpi-strip"
      >
        <MetricTile
          data-testid="kpi-total-rows"
          variant="brand"
          label="All Records"
          value={activeSummary.totalRows.toLocaleString('en-US')}
          hint="Total Data Processed"
          icon={Layers}
          series={sparklines.cumulative}
          delta={deltas.rows}
          accent="brand"
          type="sparkline"
          loading={loading}
        />
        <MetricTile
          data-testid="kpi-insurance-company"
          label="Active Cedants"
          value={physicalCompanyStats.companyCount.toLocaleString('en-US')}
          unit="Cedants"
          hint={`${physicalCompanyStats.premiCedantCount} Premium and ${physicalCompanyStats.claimCedantCount} Claims`}
          icon={Building2}
          type="proportion"
          progressValue={physicalCompanyStats.premiCedantShare}
          progressLabel="Premium Coverage"
          accent="valid"
          loading={loading}
        />
        <MetricTile
          data-testid="kpi-premi-rows"
          label="Premium Records"
          value={activeSummary.premiRows.toLocaleString('en-US')}
          hint={`${physicalCompanyStats.premiCedantCount} Active Cedants`}
          icon={FileSpreadsheet}
          type="proportion"
          progressValue={activeSummary.premiShare}
          progressLabel="Data Composition"
          accent="premi"
          loading={loading}
        />
        <MetricTile
          data-testid="kpi-claim-rows"
          label="Claims Records"
          value={activeSummary.claimRows.toLocaleString('en-US')}
          hint={`${physicalCompanyStats.claimCedantCount} Active Cedants`}
          icon={Activity}
          type="proportion"
          progressValue={activeSummary.claimShare}
          progressLabel="Data Composition "
          accent="claim"
          loading={loading}
        />
        <MetricTile
          data-testid="kpi-etl-rate"
          label="Processing"
          value={activeSummary.runs.toLocaleString('en-US')}
          unit="runs"
          hint={`Execution Health · ${etlHealth.failed === 0 ? 'Optimal' : `${etlHealth.failed} Failed`}`}
          icon={CheckCircle2}
          delta={deltas.runs}
          accent="valid"
          type="proportion"
          progressValue={Number(etlHealth.successRate) || 0}
          progressLabel="Success Rate"
          loading={loading}
        />
      </section>

      {/* 3 — THROUGHPUT + DATA QUALITY + PROCESSING RELIABILITY */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5" aria-label="Ingestion analytics">
        {/* Left: Submission Throughput */}
        <Panel
          className="xl:col-span-8 flex flex-col h-full"
          bodyClassName="flex-1 flex flex-col justify-between gap-4"
          title="Submission Throughput"
          description={throughputDescription}
          data-testid="chart-throughput"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                size="sm"
                variant="surface"
                aria-label="Chart type toggle"
                value={throughputChartType}
                onChange={setThroughputChartType}
                options={[
                  {
                    value: 'bar',
                    label: (
                      <>
                        <BarChart2 className="w-3.5 h-3.5" />
                        <span>Bar</span>
                      </>
                    ),
                  },
                  {
                    value: 'line',
                    label: (
                      <>
                        <LineChart className="w-3.5 h-3.5" />
                        <span>Line</span>
                      </>
                    ),
                  },
                ]}
              />

              <SegmentedControl
                size="sm"
                variant="surface"
                value={throughputMetric}
                onChange={setThroughputMetric}
                options={Object.entries(THROUGHPUT_METRICS).map(([value, cfg]) => ({
                  value,
                  label: cfg.label,
                }))}
              />
            </div>
          }
        >
          {/* Clean Unboxed Typographic KPI Bar (Zero Nested Boxes) */}
          <div className="grid grid-cols-3 divide-x divide-[var(--color-line)] pb-4 border-b border-[var(--color-line)]/70 shrink-0">
            <div className="pr-4">
              <span className="text-[11px] font-medium text-[var(--color-ink-muted)] block">
                Total Submissions
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-[var(--color-ink)] tabular-nums font-mono tracking-tight">
                  {activeSummary.runs.toLocaleString('en-US')}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)]">runs</span>
              </div>
            </div>

            <div className="px-4">
              <span className="text-[11px] font-medium text-[var(--color-ink-muted)] block">
                Average / Run
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-[var(--color-ink)] tabular-nums font-mono tracking-tight">
                  {avgRecordsPerSubmission.toLocaleString('en-US')}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)]">records</span>
              </div>
            </div>

            <div className="pl-4 min-w-0">
              <span className="text-[11px] font-medium text-[var(--color-ink-muted)] block">
                Peak Volume
              </span>
              <div className="mt-1 flex items-baseline gap-2 min-w-0">
                <span className="text-xl font-semibold text-[var(--color-ink)] tabular-nums font-mono tracking-tight truncate">
                  {peakThroughputPoint?.rows ? peakThroughputPoint.rows.toLocaleString('en-US') : '0'}
                </span>
                {peakThroughputPoint?.label && (
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] shrink-0">
                    · {peakThroughputPoint.label}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Frameless Clean Chart Canvas */}
          <div className="flex-1 w-full min-h-[300px]">
            {loading ? (
              <ChartCardSkeleton height={300} bars={9} variant="bar" />
            ) : throughputData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-center py-10 rounded-lg border border-dashed border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50">
                <Activity className="w-7 h-7 text-[var(--color-ink-faint)]" />
                <p className="text-sm font-medium text-[var(--color-ink-muted)]">
                  No processing runs recorded for this period yet.
                </p>
                <p className="text-xs text-[var(--color-ink-faint)]">
                  Select another date range or upload bordereau data to visualize throughput.
                </p>
              </div>
            ) : (
              <ChartContainer
                config={{
                  [metric.key1]: { label: metric.name1, color: metric.color1 },
                  ...((metric.mode === 'stacked' || metric.mode === 'dual')
                    ? { [metric.key2]: { label: metric.name2, color: metric.color2 } }
                    : {}),
                }}
              >
                {throughputChartType === 'bar' ? (
                  <BarChart
                    data={throughputData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--color-line)"
                      vertical={false}
                      horizontal={true}
                      opacity={0.65}
                    />
                    <XAxis
                      dataKey="label"
                      tick={AXIS.tick}
                      axisLine={{ stroke: 'var(--color-line)', strokeWidth: 1 }}
                      tickLine={false}
                      minTickGap={24}
                      dy={6}
                    />
                    <YAxis
                      tick={AXIS.tick}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={
                        throughputMetric === 'duration'
                          ? (v) => `${v}s`
                          : formatCompact
                      }
                      domain={[0, 'auto']}
                      width={52}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--color-surface-sunken)', opacity: 0.7 }}
                      content={
                        <ChartTooltip
                          valueFormatter={metric.formatter}
                          showTotal={metric.mode === 'stacked'}
                          unit={throughputMetric === 'duration' ? 's' : ''}
                        />
                      }
                    />
                    <Bar
                      dataKey={metric.key1}
                      name={metric.name1}
                      stackId={metric.mode === 'stacked' ? 'throughputStack' : undefined}
                      fill={metric.color1}
                      radius={metric.mode === 'stacked' ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                      maxBarSize={32}
                      animationDuration={450}
                    />
                    {(metric.mode === 'stacked' || metric.mode === 'dual') && (
                      <Bar
                        dataKey={metric.key2}
                        name={metric.name2}
                        stackId={metric.mode === 'stacked' ? 'throughputStack' : undefined}
                        fill={metric.color2}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={32}
                        animationDuration={450}
                      />
                    )}
                  </BarChart>
                ) : (
                  <AreaChart
                    data={throughputData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="premGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0664D0" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="#0664D0" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="claimGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="validGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-valid)" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="var(--color-valid)" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="dangerGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-danger)" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="var(--color-danger)" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--color-line)"
                      vertical={false}
                      horizontal={true}
                      opacity={0.65}
                    />
                    <XAxis
                      dataKey="label"
                      tick={AXIS.tick}
                      axisLine={{ stroke: 'var(--color-line)', strokeWidth: 1 }}
                      tickLine={false}
                      minTickGap={24}
                      dy={6}
                    />
                    <YAxis
                      tick={AXIS.tick}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={
                        throughputMetric === 'duration'
                          ? (v) => `${v}s`
                          : formatCompact
                      }
                      domain={[0, 'auto']}
                      width={52}
                    />

                    <Tooltip
                      cursor={{ stroke: 'var(--color-line-strong)', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={
                        <ChartTooltip
                          valueFormatter={metric.formatter}
                          showTotal={metric.mode === 'stacked'}
                          unit={throughputMetric === 'duration' ? 's' : ''}
                        />
                      }
                    />

                    <Area
                      type="monotone"
                      dataKey={metric.key1}
                      name={metric.name1}
                      stackId={metric.mode === 'stacked' ? 'throughputStack' : undefined}
                      stroke={metric.color1}
                      fill={`url(#${metric.gradient1 || 'premGradient'})`}
                      strokeWidth={2}
                      dot={throughputData.length <= 16 ? { r: 3, fill: metric.color1, strokeWidth: 0 } : false}
                      activeDot={{ r: 5, stroke: 'var(--color-surface)', strokeWidth: 2 }}
                      animationDuration={450}
                    />

                    {(metric.mode === 'stacked' || metric.mode === 'dual') && (
                      <Area
                        type="monotone"
                        dataKey={metric.key2}
                        name={metric.name2}
                        stackId={metric.mode === 'stacked' ? 'throughputStack' : undefined}
                        stroke={metric.color2}
                        fill={`url(#${metric.gradient2 || 'claimGradient'})`}
                        strokeWidth={2}
                        dot={throughputData.length <= 16 ? { r: 3, fill: metric.color2, strokeWidth: 0 } : false}
                        activeDot={{ r: 5, stroke: 'var(--color-surface)', strokeWidth: 2 }}
                        animationDuration={450}
                      />
                    )}
                  </AreaChart>
                )}
              </ChartContainer>
            )}
          </div>

          {/* Clean Footer Legend (Mirrors Record Volume by Cedant) */}
          <div className="pt-2.5 border-t border-[var(--color-line)]/70 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)] shrink-0">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-body)]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: metric.color1 }}
                />
                <span>{metric.name1}</span>
              </span>
              {(metric.mode === 'stacked' || metric.mode === 'dual') && (
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-body)]">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: metric.color2 }}
                  />
                  <span>{metric.name2}</span>
                </span>
              )}
            </div>

            <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)]">
              {throughputData.length} {throughputData.length === 1 ? 'interval' : 'intervals'}
            </span>
          </div>
        </Panel>

        {/* Right: System Activity & Workspace + Processing Reliability */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* System Activity & Platform Telemetry */}
          <Panel
            title="System Activity"
            description={
              systemTab === 'activity'
                ? 'Live ETL execution feed & operator telemetry'
                : 'Workspace resources, presets & snapshot footprint'
            }
            data-testid="panel-system-activity"
            className="flex-1"
            bodyClassName="flex flex-col justify-between gap-3.5"
            actions={
              <SegmentedControl
                size="sm"
                variant="surface"
                aria-label="System telemetry view"
                value={systemTab}
                onChange={setSystemTab}
                options={[
                  { value: 'activity', label: 'Activity' },
                  { value: 'platform', label: 'Platform' },
                ]}
              />
            }
          >
            {loading ? (
              <ChartCardSkeleton height={210} variant="donut" />
            ) : systemTab === 'activity' ? (
              <>
                {/* Donut Chart: System Runs Composition (Premium / Claims / Failed) */}
                <div className="flex items-center gap-5 shrink-0">
                  <div className="relative h-[112px] w-[112px] shrink-0">
                    {activityMix.segments.length === 0 ? (
                      <div className="h-full w-full rounded-full border-2 border-dashed border-[var(--color-line)] flex items-center justify-center">
                        <span className="text-[11px] font-mono text-[var(--color-ink-muted)]">0</span>
                      </div>
                    ) : (
                      <>
                        <ChartContainer config={{}}>
                          <PieChart>
                            <Tooltip
                              content={<ChartTooltip valueFormatter={(v) => `${v} runs`} showPercentage />}
                            />
                            <Pie
                              data={activityMix.segments}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="70%"
                              outerRadius="95%"
                              paddingAngle={activityMix.segments.length > 1 ? 2 : 0}
                              stroke="none"
                            >
                              {activityMix.segments.map((s) => (
                                <Cell key={s.key} fill={s.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ChartContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-base font-bold text-[var(--color-ink)] tabular-nums font-mono leading-none">
                            {activityMix.total.toLocaleString('en-US')}
                          </span>
                          <span className="text-[10px] text-[var(--color-ink-muted)] uppercase tracking-wider mt-0.5 font-semibold">
                            Runs
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <dl className="flex-1 min-w-0 space-y-2">
                    {[
                      {
                        name: 'Premium',
                        value: activityMix.premiSuccess,
                        pct: activityMix.total > 0 ? (activityMix.premiSuccess / activityMix.total) * 100 : 0,
                        color: 'var(--color-brand)',
                      },
                      {
                        name: 'Claims',
                        value: activityMix.claimSuccess,
                        pct: activityMix.total > 0 ? (activityMix.claimSuccess / activityMix.total) * 100 : 0,
                        color: 'var(--color-claim)',
                      },
                      {
                        name: 'Failed',
                        value: activityMix.failed,
                        pct: activityMix.total > 0 ? (activityMix.failed / activityMix.total) * 100 : 0,
                        color: 'var(--color-danger)',
                      },
                    ].map((s) => (
                      <div key={s.name} className="flex items-center justify-between gap-2 text-xs">
                        <dt className="flex items-center gap-1.5 text-[var(--color-ink-muted)] shrink-0 font-medium">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                          <span>{s.name}</span>
                        </dt>
                        <dd className="flex items-center gap-1.5 shrink-0 ml-auto">
                          <span className="font-semibold text-[var(--color-ink)] tabular-nums font-mono">
                            {s.value.toLocaleString('en-US')}
                          </span>
                          <span className="text-[11px] text-[var(--color-ink-muted)] tabular-nums font-mono w-11 text-right">
                            ({s.pct.toFixed(1)}%)
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Compact Recent Execution Feed (Latest 3) */}
                {systemFeedLogs.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-4 px-3 rounded-lg border border-dashed border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50 gap-1">
                    <Activity className="w-4 h-4 text-[var(--color-ink-faint)]" />
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                      No recent system activity recorded.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--color-line)]/60 pt-2 border-t border-[var(--color-line)]/70">
                    {systemFeedLogs.map((log, idx) => {
                      const isOk = log.status === 'success';
                      const isPrem = String(log.category || '').toLowerCase().includes('premi');
                      return (
                        <li
                          key={log.id || `feed-${idx}`}
                          className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                isOk ? 'bg-[var(--color-valid)]' : 'bg-[var(--color-danger)]'
                              }`}
                              title={isOk ? 'Completed' : 'Failed'}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                                  {log.cedant || log.target_table || 'ETL Job'}
                                </span>
                                <span
                                  className={`px-1.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
                                    isPrem
                                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                                      : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)] border border-[var(--color-line)]'
                                  }`}
                                >
                                  {isPrem ? 'Prem' : 'Claim'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[var(--color-ink-muted)] truncate font-mono">
                                {(log.rows || 0).toLocaleString('en-US')} rows · {formatDuration(log.duration_ms)}
                              </p>
                            </div>
                          </div>

                          <span className="text-[11px] text-[var(--color-ink-muted)] tabular-nums shrink-0">
                            {formatRelativeTime(log.executed_at)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Activity Footer */}
                <div className="pt-2.5 border-t border-[var(--color-line)]/70 flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)] shrink-0">
                  <span className="font-mono tabular-nums">
                    {throughputSpeed ? `Avg ${throughputSpeed.toLocaleString('en-US')} rows/s` : `${etlHealth.total} total runs`}
                  </span>
                  <Link
                    to="/history"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand)] hover:underline shrink-0"
                  >
                    View History
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                {/* Donut Chart: User Role Composition */}
                <div className="flex items-center gap-5 shrink-0">
                  <div className="relative h-[112px] w-[112px] shrink-0">
                    {roleMix.segments.length === 0 ? (
                      <div className="h-full w-full rounded-full border-2 border-dashed border-[var(--color-line)] flex items-center justify-center">
                        <Users className="w-5 h-5 text-[var(--color-ink-faint)]" />
                      </div>
                    ) : (
                      <>
                        <ChartContainer config={{}}>
                          <PieChart>
                            <Tooltip
                              content={<ChartTooltip valueFormatter={(v) => `${v} users`} showPercentage />}
                            />
                            <Pie
                              data={roleMix.segments}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="70%"
                              outerRadius="95%"
                              paddingAngle={roleMix.segments.length > 1 ? 2 : 0}
                              stroke="none"
                            >
                              {roleMix.segments.map((s) => (
                                <Cell key={s.key} fill={s.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ChartContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-base font-bold text-[var(--color-ink)] tabular-nums font-mono leading-none">
                            {roleMix.active}/{roleMix.total}
                          </span>
                          <span className="text-[10px] text-[var(--color-ink-muted)] uppercase tracking-wider mt-0.5 font-semibold">
                            Active
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <dl className="flex-1 min-w-0 space-y-2">
                    {[
                      {
                        name: 'Admin',
                        value: roleMix.admin,
                        pct: roleMix.total > 0 ? (roleMix.admin / roleMix.total) * 100 : 0,
                        color: 'var(--color-brand)',
                      },
                      {
                        name: 'Operator',
                        value: roleMix.operator,
                        pct: roleMix.total > 0 ? (roleMix.operator / roleMix.total) * 100 : 0,
                        color: 'var(--color-valid)',
                      },
                      {
                        name: 'Viewer',
                        value: roleMix.viewer,
                        pct: roleMix.total > 0 ? (roleMix.viewer / roleMix.total) * 100 : 0,
                        color: 'var(--color-line-strong)',
                      },
                    ].map((s) => (
                      <div key={s.name} className="flex items-center justify-between gap-2 text-xs">
                        <dt className="flex items-center gap-1.5 text-[var(--color-ink-muted)] shrink-0 font-medium">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                          <span>{s.name}</span>
                        </dt>
                        <dd className="flex items-center gap-1.5 shrink-0 ml-auto">
                          <span className="font-semibold text-[var(--color-ink)] tabular-nums font-mono">
                            {s.value}
                          </span>
                          <span className="text-[11px] text-[var(--color-ink-muted)] tabular-nums font-mono w-11 text-right">
                            ({s.pct.toFixed(0)}%)
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* 3 Compact System Resource Tiles */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--color-line)]/70">
                  <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                        Presets
                      </span>
                      <BookmarkCheck className="w-3 h-3 text-[var(--color-brand)]" />
                    </div>
                    <p className="mt-1 text-sm font-bold font-mono tabular-nums text-[var(--color-ink)]">
                      {(platformStats.presets.total_presets || 0).toLocaleString('en-US')}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                        Snapshots
                      </span>
                      <Archive className="w-3 h-3 text-[var(--color-brand)]" />
                    </div>
                    <p className="mt-1 text-sm font-bold font-mono tabular-nums text-[var(--color-ink)]">
                      {(platformStats.versions.total_snapshots || 0).toLocaleString('en-US')}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                        Jobs
                      </span>
                      <Cpu className="w-3 h-3 text-[var(--color-brand)]" />
                    </div>
                    <p className="mt-1 text-sm font-bold font-mono tabular-nums text-[var(--color-ink)]">
                      {(platformStats.jobs.completed || 0).toLocaleString('en-US')}
                    </p>
                  </div>
                </div>

                {/* Platform Footer */}
                <div className="pt-2.5 border-t border-[var(--color-line)]/70 flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)] shrink-0">
                  <span className="font-mono">PostgreSQL · Single Pool</span>
                  <Link
                    to="/users"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand)] hover:underline shrink-0"
                  >
                    Manage Users
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            )}
          </Panel>

          {/* Processing Reliability (Compact SAS-Style Telemetry & Execution Heartbeat) */}
          <Panel
            title="Processing Reliability"
            description="Pipeline execution health & recent run status"
            data-testid="chart-etl-health"
            actions={
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-brand)]" />
                {etlHealth.failed === 0 ? 'Optimal' : 'Needs Review'}
              </span>
            }
          >
            <div className="space-y-3.5">
              {/* Top Row: Success Rate + Last 12 Runs Heartbeat Bars */}
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold font-mono tabular-nums leading-none text-[var(--color-ink)]">
                      {etlHealth.successRate}%
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-valid)]">
                      Success
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--color-ink-muted)] mt-1">
                    {etlHealth.success} of {etlHealth.total} runs passed
                  </p>
                </div>

                {/* Last 12 Executions Heartbeat Strip */}
                {recentHeartbeatRuns.length > 0 && (
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                      Last {recentHeartbeatRuns.length} runs
                    </span>
                    <div className="flex items-end gap-1 h-6">
                      {recentHeartbeatRuns.map((r, idx) => {
                        const ok = r.status === 'success';
                        return (
                          <span
                            key={r.id || `hb-${idx}`}
                            title={`${r.cedant || 'ETL'} · ${ok ? 'Completed' : 'Failed'} · ${formatDuration(r.duration_ms)}`}
                            className={`w-2 rounded-xs transition-opacity hover:opacity-80 ${
                              ok
                                ? 'h-5 bg-[var(--color-valid)]'
                                : 'h-3.5 bg-[var(--color-danger)]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Proportional Progress Bar */}
              <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden flex">
                <div
                  className="h-full bg-[var(--color-valid)] transition-all duration-500"
                  style={{ width: `${etlHealth.total > 0 ? (etlHealth.success / etlHealth.total) * 100 : 100}%` }}
                  title={`Completed: ${etlHealth.success}`}
                />
                {etlHealth.failed > 0 && (
                  <div
                    className="h-full bg-[var(--color-danger)] transition-all duration-500"
                    style={{ width: `${(etlHealth.failed / etlHealth.total) * 100}%` }}
                    title={`Failed: ${etlHealth.failed}`}
                  />
                )}
              </div>

              {/* 3 Compact Telemetry Micro-Cards */}
              <dl className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                    Completed
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold font-mono tabular-nums text-[var(--color-valid)]">
                    {etlHealth.success.toLocaleString('en-US')}
                  </dd>
                </div>

                <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                    Failed
                  </dt>
                  <dd
                    className={`mt-0.5 text-sm font-bold font-mono tabular-nums ${
                      etlHealth.failed > 0 ? 'text-[var(--color-danger)]' : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {etlHealth.failed.toLocaleString('en-US')}
                  </dd>
                </div>

                <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] block">
                    Avg Time
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold font-mono tabular-nums text-[var(--color-ink)]">
                    {formatDuration(etlHealth.avgDurationMs)}
                  </dd>
                </div>
              </dl>
            </div>
          </Panel>
        </div>
      </section>

      {/* 4 — CEDANT VOLUME + PORTFOLIO COMPOSITION */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5" aria-label="Portfolio distribution">
        {/* Left: Record Volume by Cedant */}
        <Panel
          className="xl:col-span-8 flex flex-col h-full"
          bodyClassName="flex-1 flex flex-col justify-between"
          title="Record Volume by Cedant"
          description="Premium and claims record volume across ceding companies"
          data-testid="chart-cedant-volume"
          actions={
            cedantRanking.length > 8 ? (
              <button
                type="button"
                onClick={() => setCedantLimitTop((v) => !v)}
                className="text-xs font-semibold text-[var(--color-brand)] hover:underline px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] cursor-pointer transition-colors"
              >
                {cedantLimitTop ? 'Show all cedants' : 'Show top 8'}
              </button>
            ) : null
          }
        >
          {/* Unboxed Top Contributor Metadata */}
          {cedantLeader && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[var(--color-line)]/60 text-xs shrink-0">
              <div className="flex items-center gap-1.5 text-[var(--color-ink-muted)]">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: SERIES.premi.color }} />
                <span className="text-[11px] font-medium uppercase tracking-wider">Top Contributor:</span>
                <span className="font-semibold text-[var(--color-ink)]">{cedantLeader.name}</span>
              </div>
              <div className="font-mono tabular-nums text-xs text-[var(--color-ink-muted)]">
                <span className="font-semibold text-[var(--color-ink)]">{cedantLeader.total.toLocaleString('en-US')}</span> records ({cedantLeaderShare.toFixed(1)}%)
              </div>
            </div>
          )}

          {/* Flexible Chart Container with widened YAxis (160px) to prevent clipping */}
          <div className="flex-1 w-full min-h-[280px]">
            {loading ? (
              <ChartCardSkeleton height={280} bars={6} variant="horizontal-bars" />
            ) : visibleCedants.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--color-ink-muted)]">
                No cedant records available yet.
              </div>
            ) : (
              <ChartContainer
                config={{
                  Premium: { label: 'Premium', color: SERIES.premi.color },
                  Claims: { label: 'Claims', color: SERIES.klaim.color },
                }}
              >
                <ComposedChart
                  data={visibleCedants}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  barSize={visibleCedants.length > 10 ? 12 : 16}
                >
                  <CartesianGrid {...GRID} horizontal={false} vertical />
                  <XAxis
                    type="number"
                    tick={AXIS.tick}
                    axisLine={AXIS.axisLine}
                    tickLine={AXIS.tickLine}
                    tickFormatter={formatCompact}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={AXIS.tick}
                    axisLine={AXIS.axisLine}
                    tickLine={AXIS.tickLine}
                    width={160}
                    interval={0}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--color-surface-sunken)', opacity: 0.5 }}
                    content={<ChartTooltip valueFormatter={formatCompact} showPercentage />}
                  />
                  <Bar dataKey="Premium" stackId="vol" fill={SERIES.premi.color} />
                  <Bar
                    dataKey="Claims"
                    stackId="vol"
                    fill={SERIES.klaim.color}
                    radius={[0, 3, 3, 0]}
                  />
                </ComposedChart>
              </ChartContainer>
            )}
          </div>

          {/* Unboxed Footer Legend with distinct Premium and Claims styling */}
          <div className="pt-2.5 mt-2 border-t border-[var(--color-line)]/60 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)] shrink-0">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SERIES.premi.color }} />
                <span className="font-medium text-[var(--color-ink-body)]">Premium Records</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SERIES.klaim.color }} />
                <span className="font-medium text-[var(--color-ink-body)]">Claims Records</span>
              </span>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)]">
              Showing {visibleCedants.length} of {activeCedants.length} active cedants
            </span>
          </div>
        </Panel>

        {/* Right: Portfolio Composition (Clean COB distribution + Macro Split) */}
        <Panel
          className="xl:col-span-4 flex flex-col justify-between"
          title="Portfolio Composition"
          description="Record distribution by class of business and category"
          data-testid="chart-cob-distribution"
        >
          <div className="space-y-4">
            {/* Balanced COB Distribution List (No redundant progress bars or repeated badges) */}
            <div className="divide-y divide-[var(--color-line)]/60">
              {cobDistribution.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)] py-3">
                  No class-of-business records available.
                </p>
              ) : (
                cobDistribution.map((c, i) => {
                  const pct = total_rows > 0 ? (c.rows / total_rows) * 100 : 0;
                  const cobObj = findCob(c.cob);
                  const color = cobObj?.color || (i === 0 ? SERIES.premi.color : SERIES.klaim.color);
                  return (
                    <div
                      key={c.cob}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-semibold text-[var(--color-ink)] truncate">
                          {c.cob}
                        </span>
                        <span className="text-[11px] text-[var(--color-ink-muted)]">
                          ({c.tables} {c.tables === 1 ? 'dataset' : 'datasets'})
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-semibold tabular-nums text-[var(--color-ink)]">
                          {c.rows.toLocaleString('en-US')}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--color-ink-muted)] w-12 text-right">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Authoritative Premium vs. Claims Macro Split Bar */}
            <div className="pt-3.5 border-t border-[var(--color-line)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--color-ink-muted)] uppercase tracking-wider">
                  Premium vs. Claims Split
                </span>
                <span className="text-xs tabular-nums font-mono font-semibold text-[var(--color-ink)]">
                  {dbPremiumShare.toFixed(1)}% / {dbClaimShare.toFixed(1)}%
                </span>
              </div>
              <div className="flex h-2 w-full rounded-full overflow-hidden bg-[var(--color-surface-sunken)]">
                <div
                  style={{ width: `${dbPremiumShare}%`, backgroundColor: SERIES.premi.color }}
                  title={`Premium: ${dbPremiumShare.toFixed(1)}% (${total_premi_rows.toLocaleString('en-US')} rows)`}
                />
                <div
                  style={{ width: `${dbClaimShare}%`, backgroundColor: SERIES.klaim.color }}
                  title={`Claims: ${dbClaimShare.toFixed(1)}% (${total_claim_rows.toLocaleString('en-US')} rows)`}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)] tabular-nums font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: SERIES.premi.color }}
                  />
                  <span>Premium: <strong className="text-[var(--color-ink)] font-semibold">{total_premi_rows.toLocaleString('en-US')}</strong></span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: SERIES.klaim.color }}
                  />
                  <span>Claims: <strong className="text-[var(--color-ink)] font-semibold">{total_claim_rows.toLocaleString('en-US')}</strong></span>
                </span>
              </div>
            </div>

            {/* Most Active Operators */}
            {operatorActivity.length > 0 && (
              <div className="pt-3 border-t border-[var(--color-line)]/70 space-y-2">
                <span className="text-[11px] font-medium text-[var(--color-ink-muted)] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                  Most Active Operators
                </span>
                <ul className="space-y-1.5">
                  {operatorActivity.map((o, idx) => (
                    <li
                      key={o.id || `${o.name}-${idx}`}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[var(--color-ink)] truncate font-medium">
                        {o.name}
                      </span>
                      <span className="font-semibold text-[var(--color-ink-muted)] tabular-nums font-mono">
                        {o.runs} {o.runs === 1 ? 'run' : 'runs'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Panel>
      </section>

      {/* 5 — ACTIVE BORDEREAU DATASETS */}
      <Panel
        padded={false}
        title="Active Bordereau Datasets"
        description="Standardized bordereau datasets organized by ceding company and line of business"
        badge={`${filteredTables.length} of ${tables_detail.length}`}
        data-testid="table-database-entities"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                data-testid="input-search-tables"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search dataset or cedant..."
                className="h-8 pl-8 pr-7 bg-[var(--color-surface-sunken)] focus:bg-[var(--color-surface)] border border-[var(--color-line)] rounded-full text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-colors w-48 sm:w-60"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <Tabs value={cobFilter} onValueChange={setCobFilter}>
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                <TabsTrigger value="FIRE">Fire ({fireCount})</TabsTrigger>
                <TabsTrigger value="CREDIT">Credit ({creditCount})</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dataset</TableHead>
              <TableHead>Ceding Company</TableHead>
              <TableHead align="center">Class of Business</TableHead>
              <TableHead align="center">Category</TableHead>
              <TableHead numeric>Total Records</TableHead>
              <TableHead numeric>Valid Records</TableHead>
              <TableHead numeric>Flagged</TableHead>
              <TableHead align="center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRowsSkeleton
                rows={6}
                columns={8}
                columnTypes={['code', 'text', 'badge', 'badge', 'number', 'number', 'badge', 'action']}
              />
            ) : filteredTables.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  align="center"
                  className="py-12 text-[var(--color-ink-muted)] text-[length:var(--text-body-sm)]"
                >
                  {tableSearch || cobFilter !== 'ALL'
                    ? 'No datasets match the current search filter.'
                    : 'No active bordereau datasets available.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredTables.map((t, idx) => {
                const isFire = t.cob === 'FIRE';
                const targetRoute = isFire ? '/form/form-fire' : '/form/form-kredit';
                const completionRate =
                  t.total_rows > 0 ? ((t.valid_rows / t.total_rows) * 100).toFixed(0) : 100;
                const isPremi = String(t.type || '').toLowerCase().includes('premi');

                return (
                  <TableRow key={t.table_name || `tbl-${idx}`} data-testid="row-table-entity">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center shrink-0">
                          <Layers className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                        </span>
                        <span className="font-mono font-medium text-[var(--color-ink)] text-xs select-all">
                          {t.table_name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-[var(--color-ink)]">
                      {t.cedant}
                    </TableCell>
                    <TableCell align="center">
                      <CobBadge cob={t.cob} />
                    </TableCell>
                    <TableCell align="center">
                      <Badge tone={isPremi ? 'premi' : 'claim'}>
                        {isPremi ? 'Premium' : 'Claims'}
                      </Badge>
                    </TableCell>
                    <TableCell numeric className="font-mono tabular-nums font-semibold text-[var(--color-ink)]">
                      {(t.total_rows || 0).toLocaleString('en-US')}
                    </TableCell>
                    <TableCell numeric>
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-mono tabular-nums font-semibold text-[var(--color-valid)]">
                          {(t.valid_rows || 0).toLocaleString('en-US')}
                        </span>
                        <span className="hidden md:block w-14 h-1.5 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                          <span
                            className="block h-full rounded-full bg-[var(--color-valid)]"
                            style={{ width: `${completionRate}%` }}
                          />
                        </span>
                        <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] tabular-nums font-mono w-9 text-right">
                          {completionRate}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell numeric>
                      {t.warning_rows > 0 ? (
                        <Badge tone="warning">{t.warning_rows.toLocaleString('en-US')}</Badge>
                      ) : (
                        <span className="text-[var(--color-ink-muted)] text-[length:var(--text-caption)] font-mono font-medium">
                          0
                        </span>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Link
                        to={targetRoute}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink)] hover:text-[var(--color-brand)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-medium transition-colors"
                        title="Open dataset records in bordereau viewer"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Panel>

      {/* 6 — RECENT PROCESSING ACTIVITY */}
      <Panel
        padded={false}
        title="Recent Processing Activity"
        description="Latest bordereau imports and standardization runs"
        data-testid="table-recent-logs"
        actions={
          <Link
            to="/history"
            className="text-xs font-semibold text-[var(--color-brand)] hover:underline inline-flex items-center gap-1"
          >
            See all activity
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>Ceding Company</TableHead>
              <TableHead align="center">Class of Business</TableHead>
              <TableHead align="center">Category</TableHead>
              <TableHead>Dataset</TableHead>
              <TableHead numeric>Records Loaded</TableHead>
              <TableHead numeric>Duration</TableHead>
              <TableHead align="center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRowsSkeleton
                rows={5}
                columns={8}
                columnTypes={['text', 'text', 'badge', 'badge', 'code', 'number', 'number', 'badge']}
              />
            ) : recentLogs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  align="center"
                  className="py-10 text-[var(--color-ink-muted)] text-[length:var(--text-body-sm)]"
                >
                  No processing runs recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              recentLogs.map((l, idx) => {
                const isPremi = String(l.category || '').toLowerCase().includes('premi');
                return (
                  <TableRow key={l.id || `log-${idx}`}>
                    <TableCell className="text-[var(--color-ink-muted)] tabular-nums font-mono text-xs whitespace-nowrap">
                      {formatClock(l.executed_at)}
                    </TableCell>
                    <TableCell className="font-medium text-[var(--color-ink)]">
                      {l.cedant || '—'}
                    </TableCell>
                    <TableCell align="center">
                      <CobBadge cob={l.cob} />
                    </TableCell>
                    <TableCell align="center">
                      <Badge tone={isPremi ? 'premi' : 'claim'}>
                        {formatCategoryLabel(l.category)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--color-ink-body)]">
                      {l.target_table || '—'}
                    </TableCell>
                    <TableCell numeric className="font-mono tabular-nums font-semibold text-[var(--color-ink)]">
                      {(l.rows || 0).toLocaleString('en-US')}
                    </TableCell>
                    <TableCell
                      numeric
                      className="text-[var(--color-ink-muted)] tabular-nums font-mono text-xs font-medium"
                    >
                      {formatDuration(l.duration_ms)}
                    </TableCell>
                    <TableCell align="center">
                      <Badge tone={l.status === 'success' ? 'valid' : 'danger'}>
                        {l.status === 'success' ? 'Completed' : 'Failed'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
