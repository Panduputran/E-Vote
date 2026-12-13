import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Briefcase,
  FileCheck2,
  FileWarning,
  Files,
  FileSpreadsheet,
  Filter,
  RotateCcw,
  Download,
  RefreshCw,
  Database,
  BarChart3,
  Users,
  FileText,
  X,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import {
  clearMonitoringCache,
  getSoaMissingFilters,
  getSoaMissingSummary,
  getSoaMissingCedants,
  getSoaMissingTreaties,
  peekSoaMissingFilters,
  peekSoaMissingSummary,
  peekSoaMissingCedants,
  peekSoaMissingTreaties,
  exportSoaMissingFile,
} from '../api/monitoringApi';
import { PageHeader, Button, KpiGridSkeleton } from '../components/ui';
import MultiYearDropdown from '../components/monitoring/MultiYearDropdown';
import MonitoringExportModal from '../components/monitoring/MonitoringExportModal';
import SoaMissingSummaryTab from '../components/monitoring/SoaMissingSummaryTab';
import SoaMissingCedantTab from '../components/monitoring/SoaMissingCedantTab';
import SoaMissingTreatyTab from '../components/monitoring/SoaMissingTreatyTab';

const INITIAL_FILTERS = {
  cedant_prefix: 'L',
  cedant_code: '',
  cedant_name: '',
  broker_code: '',
  broker_name: '',
  years: [],
  period: 'ALL',
  detail_period: '',
  cob: 'ALL',
  credit_type: 'ALL',
  status_cedant: 'ALL',
  treaty_code: '',
  treaty_name: '',
  status_treaty: 'ALL',
};

const INDO_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const formatIndoDate = (isoStr) => {
  if (!isoStr) return '';
  const m = String(isoStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoStr);
  const year = m[1];
  const monthIdx = parseInt(m[2], 10) - 1;
  const day = parseInt(m[3], 10);
  const monthLabel = INDO_MONTHS[monthIdx] || m[2];
  return `${day} ${monthLabel} ${year}`;
};

const TABS = [
  { id: 'sum', label: 'Summary', icon: BarChart3 },
  { id: 'ced', label: 'Sudut Pandang Cedant', icon: Users },
  { id: 'trt', label: 'Detail Treaty', icon: FileText },
];

const formatCount = (val) => {
  const num = Number(val || 0);
  return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
};

function KpiCard({ title, value, icon: Icon, tone = 'default', subtitle }) {
  const toneStyles = {
    default: 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)]',
    brand: 'border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]',
    success: 'border-[var(--color-valid)]/25 bg-[var(--color-valid-soft)] text-[var(--color-valid)]',
    danger: 'border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
  };
  const iconWrap = {
    default: 'bg-[var(--color-surface-sunken)] text-[var(--color-brand)]',
    brand: 'bg-[var(--color-brand)] text-white',
    success: 'bg-[var(--color-valid)] text-white',
    danger: 'bg-[var(--color-danger)] text-white',
  };

  return (
    <div className={`rounded-[var(--radius-surface)] border p-4 cursor-default ${toneStyles[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{formatCount(value)}</p>
          {subtitle && <p className="mt-0.5 text-[11px] opacity-75">{subtitle}</p>}
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconWrap[tone]}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
    </div>
  );
}

export default function SoaMissingDashboard() {
  const [activeTab, setActiveTab] = useState('sum');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [filterOptions, setFilterOptions] = useState(() => {
    const cached = peekSoaMissingFilters();
    return {
      years: Array.isArray(cached?.years) ? cached.years : [],
      periods: Array.isArray(cached?.periods) ? cached.periods : [],
      cobs: Array.isArray(cached?.cobs) ? cached.cobs : [],
      credit_types: Array.isArray(cached?.credit_types) ? cached.credit_types : [],
      cedant_prefixes: Array.isArray(cached?.cedant_prefixes) ? cached.cedant_prefixes : [],
      data_as_of: cached?.data_as_of || null,
    };
  });

  const [cedantPage, setCedantPage] = useState(1);
  const [cedantSize, setCedantSize] = useState(25);
  const [treatyPage, setTreatyPage] = useState(1);
  const [treatySize, setTreatySize] = useState(25);

  const [summaryData, setSummaryData] = useState(() => {
    const cached = peekSoaMissingSummary(INITIAL_FILTERS);
    return {
      kpi_cedant: cached?.kpi_cedant || { cedant_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
      kpi_treaty: cached?.kpi_treaty || { cedant_count: 0, treaty_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
      charts: cached?.charts || null,
    };
  });
  const [cedantData, setCedantData] = useState(() => {
    const cached = peekSoaMissingCedants({ ...INITIAL_FILTERS, page: 1, size: 25 });
    return {
      kpi: cached?.kpi || { cedant_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
      rows: Array.isArray(cached?.rows) ? cached.rows : [],
      total: Number(cached?.total || 0),
      total_pages: Number(cached?.total_pages || 1),
    };
  });
  const [treatyData, setTreatyData] = useState(() => {
    const cached = peekSoaMissingTreaties({ ...INITIAL_FILTERS, page: 1, size: 25 });
    return {
      kpi: cached?.kpi || { cedant_count: 0, treaty_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
      total_net_balance_idr: Number(cached?.total_net_balance_idr || 0),
      rows: Array.isArray(cached?.rows) ? cached.rows : [],
      total: Number(cached?.total || 0),
      total_pages: Number(cached?.total_pages || 1),
    };
  });

  const [loading, setLoading] = useState(() => !peekSoaMissingSummary(INITIAL_FILTERS));
  const [errorMsg, setErrorMsg] = useState('');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  // Load dropdown options once on mount
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await getSoaMissingFilters();
        if (!ignore && res) {
          setFilterOptions({
            years: Array.isArray(res.years) ? res.years : [],
            periods: Array.isArray(res.periods) ? res.periods : [],
            cobs: Array.isArray(res.cobs) ? res.cobs : [],
            credit_types: Array.isArray(res.credit_types) ? res.credit_types : [],
            cedant_prefixes: Array.isArray(res.cedant_prefixes) ? res.cedant_prefixes : [],
            data_as_of: res.data_as_of || null,
          });
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(err?.response?.data?.detail || err?.message || 'Gagal memuat opsi filter.');
        }
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, []);

  // Debounce text & filter changes (skip initial mount so page loads immediately without 260ms wait)
  const isFirstFilterMountRef = useRef(true);
  useEffect(() => {
    if (isFirstFilterMountRef.current) {
      isFirstFilterMountRef.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      setAppliedFilters(filters);
      setCedantPage(1);
      setTreatyPage(1);
    }, 260);
    return () => clearTimeout(timer);
  }, [filters]);

  const queryParams = useMemo(() => {
    const base = {
      cedant_prefix: appliedFilters.cedant_prefix,
      cedant_code: appliedFilters.cedant_code,
      cedant_name: appliedFilters.cedant_name,
      broker_code: appliedFilters.broker_code,
      broker_name: appliedFilters.broker_name,
      years: appliedFilters.years,
      period: appliedFilters.period,
      detail_period: appliedFilters.detail_period,
      cob: appliedFilters.cob,
      credit_type: appliedFilters.credit_type,
      status_cedant: appliedFilters.status_cedant,
    };
    if (activeTab === 'trt') {
      base.treaty_code = appliedFilters.treaty_code;
      base.treaty_name = appliedFilters.treaty_name;
      base.status_treaty = appliedFilters.status_treaty;
    }
    return base;
  }, [appliedFilters, activeTab]);

  // Fetch data for active tab (zero-spinner when cache hits!)
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      const hasCached =
        activeTab === 'sum'
          ? Boolean(peekSoaMissingSummary(queryParams))
          : activeTab === 'ced'
            ? Boolean(peekSoaMissingCedants({ ...queryParams, page: cedantPage, size: cedantSize }))
            : Boolean(peekSoaMissingTreaties({ ...queryParams, page: treatyPage, size: treatySize }));
      if (!hasCached) {
        setLoading(true);
      }
      setErrorMsg('');
      try {
        if (activeTab === 'sum') {
          const res = await getSoaMissingSummary(queryParams);
          if (!ignore && res) {
            setSummaryData({
              kpi_cedant: res.kpi_cedant || { cedant_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
              kpi_treaty: res.kpi_treaty || { cedant_count: 0, treaty_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
              charts: res.charts || null,
            });
          }
        } else if (activeTab === 'ced') {
          const res = await getSoaMissingCedants({
            ...queryParams,
            page: cedantPage,
            size: cedantSize,
          });
          if (!ignore && res) {
            setCedantData({
              kpi: res.kpi || { cedant_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
              rows: Array.isArray(res.rows) ? res.rows : [],
              total: Number(res.total || 0),
              total_pages: Number(res.total_pages || 1),
            });
          }
        } else {
          const res = await getSoaMissingTreaties({
            ...queryParams,
            page: treatyPage,
            size: treatySize,
          });
          if (!ignore && res) {
            setTreatyData({
              kpi: res.kpi || { cedant_count: 0, treaty_count: 0, broker_count: 0, total_soa: 0, soa_ada: 0, soa_missing: 0 },
              total_net_balance_idr: Number(res.total_net_balance_idr || 0),
              rows: Array.isArray(res.rows) ? res.rows : [],
              total: Number(res.total || 0),
              total_pages: Number(res.total_pages || 1),
            });
          }
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(
            err?.response?.data?.detail || err?.message || 'Gagal memuat data Dashboard SOA Missing.'
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 0);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [activeTab, queryParams, cedantPage, cedantSize, treatyPage, treatySize, refreshNonce]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setCedantPage(1);
    setTreatyPage(1);
  }, []);

  // Chart drill-down handlers
  const handleChartSelectCob = useCallback((cobLabel) => {
    setFilters((prev) => ({
      ...prev,
      cob: prev.cob === cobLabel ? 'ALL' : cobLabel,
    }));
  }, []);

  const handleChartSelectCedant = useCallback((cedantCodeOrName) => {
    setFilters((prev) => ({
      ...prev,
      cedant_code: prev.cedant_code === cedantCodeOrName ? '' : cedantCodeOrName,
    }));
  }, []);

  const handleChartSelectYear = useCallback((yearNum) => {
    setFilters((prev) => {
      const exists = prev.years.includes(yearNum);
      return {
        ...prev,
        years: exists
          ? prev.years.filter((y) => y !== yearNum)
          : [...prev.years, yearNum],
      };
    });
  }, []);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (filters.cedant_prefix.trim()) {
      chips.push({
        key: 'cedant_prefix',
        label: 'Kode Depan',
        value: filters.cedant_prefix.trim().toUpperCase(),
      });
    }
    if (filters.cedant_code.trim()) {
      chips.push({ key: 'cedant_code', label: 'Cedant Code', value: filters.cedant_code.trim() });
    }
    if (filters.cedant_name.trim()) {
      chips.push({ key: 'cedant_name', label: 'Cedant Name', value: filters.cedant_name.trim() });
    }
    if (filters.broker_code.trim()) {
      chips.push({ key: 'broker_code', label: 'Broker Code', value: filters.broker_code.trim() });
    }
    if (filters.broker_name.trim()) {
      chips.push({ key: 'broker_name', label: 'Broker Name', value: filters.broker_name.trim() });
    }
    if (filters.years.length > 0) {
      chips.push({
        key: 'years',
        label: 'Year',
        value: [...filters.years].sort((a, b) => b - a).join(', '),
      });
    }
    if (filters.period !== 'ALL') {
      chips.push({ key: 'period', label: 'Period', value: filters.period });
    }
    if (filters.detail_period.trim()) {
      chips.push({ key: 'detail_period', label: 'Detail Period', value: filters.detail_period.trim() });
    }
    if (filters.cob !== 'ALL') {
      chips.push({ key: 'cob', label: 'COB', value: filters.cob });
    }
    if (filters.credit_type !== 'ALL') {
      chips.push({ key: 'credit_type', label: 'Credit Type', value: filters.credit_type });
    }
    if (filters.status_cedant !== 'ALL') {
      chips.push({ key: 'status_cedant', label: 'Status SOA Cedant', value: filters.status_cedant });
    }
    if (activeTab === 'trt') {
      if (filters.treaty_code.trim()) {
        chips.push({ key: 'treaty_code', label: 'Treaty Code', value: filters.treaty_code.trim() });
      }
      if (filters.treaty_name.trim()) {
        chips.push({ key: 'treaty_name', label: 'Treaty Name', value: filters.treaty_name.trim() });
      }
      if (filters.status_treaty !== 'ALL') {
        chips.push({ key: 'status_treaty', label: 'Status SOA Treaty', value: filters.status_treaty });
      }
    }
    return chips;
  }, [filters, activeTab]);

  const clearSingleChip = (key) => {
    if (key === 'years') {
      updateFilter('years', []);
    } else if (['period', 'cob', 'credit_type', 'status_cedant', 'status_treaty'].includes(key)) {
      updateFilter(key, 'ALL');
    } else {
      updateFilter(key, '');
    }
  };

  const activeKpi =
    activeTab === 'trt'
      ? treatyData.kpi
      : activeTab === 'ced'
        ? cedantData.kpi
        : summaryData.kpi_cedant;

  const estimatedExportRows =
    activeTab === 'trt'
      ? treatyData.total
      : activeTab === 'ced'
        ? cedantData.total
        : Number(summaryData.kpi_cedant?.total_soa || 0);

  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label || 'Summary';

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter">
      {/* Page Header */}
      <PageHeader
        eyebrow="Monitoring & Compliance"
        title="Dashboard SOA Missing"
        description="Monitoring kelengkapan Statement of Account (SOA) dari sudut pandang Cedant hingga Detail Treaty secara interaktif."
        actions={
          <>
            {filterOptions.data_as_of && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-ink-body)]"
                title="Tanggal pembaruan data SOA terbaru"
              >
                <Calendar className="h-3.5 w-3.5 text-[var(--color-brand)]" />
                Update:{' '}
                <strong className="font-semibold text-[var(--color-ink)]">
                  {formatIndoDate(filterOptions.data_as_of)}
                </strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-brand)]">
              <Database className="h-3.5 w-3.5" />
              Clickhouse
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={() => {
                clearMonitoringCache();
                setRefreshNonce((n) => n + 1);
              }}
              loading={loading}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={() => setExportModalOpen(true)}
            >
              Export (.xlsx / .csv)
            </Button>
          </>
        }
      />

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-[var(--radius-surface)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Sub-Tab Bar — Flat Underline Tabs (Aligned with Tabs.jsx & FormIpr.jsx) */}
      <div role="tablist" aria-label="SOA Missing Views" className="flex flex-wrap items-center gap-1 border-b border-[var(--color-line)]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 -mb-px px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--color-brand)] text-[var(--color-brand)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface-sunken)]/60 hover:text-[var(--color-ink)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Unified Multi-Criteria Filters */}
      <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink)]">
            <Filter className="h-4 w-4 text-[var(--color-brand)]" />
            <span>Filter Multi-Kriteria</span>
            {activeFilterChips.length > 0 && (
              <span className="rounded-full bg-[var(--color-brand-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-brand)]">
                {activeFilterChips.length} aktif
              </span>
            )}
          </div>
          {(activeFilterChips.length > 0 ||
            filters.cedant_prefix !== INITIAL_FILTERS.cedant_prefix) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Kode Depan Cedant</label>
            <select
              value={filters.cedant_prefix}
              onChange={(e) => updateFilter('cedant_prefix', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="">Semua Kode</option>
              {filterOptions.cedant_prefixes.length === 0 && filters.cedant_prefix === 'L' && (
                <option value="L">L</option>
              )}
              {filterOptions.cedant_prefixes.map((item) => (
                <option key={item.prefix} value={item.prefix}>
                  {`${item.prefix} — ${formatCount(item.cedant_count)} Cedant`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Cedant Code</label>
            <input
              type="text"
              value={filters.cedant_code}
              onChange={(e) => updateFilter('cedant_code', e.target.value)}
              placeholder="Contoh: LA001"
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Cedant Name</label>
            <input
              type="text"
              value={filters.cedant_name}
              onChange={(e) => updateFilter('cedant_name', e.target.value)}
              placeholder="Cari nama cedant..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Broker Code</label>
            <input
              type="text"
              value={filters.broker_code}
              onChange={(e) => updateFilter('broker_code', e.target.value)}
              placeholder="Cari kode broker..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Broker Name</label>
            <input
              type="text"
              value={filters.broker_name}
              onChange={(e) => updateFilter('broker_name', e.target.value)}
              placeholder="Cari nama broker..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Year (Multi-check)</label>
            <MultiYearDropdown
              years={filterOptions.years}
              selectedYears={filters.years}
              onChange={(nextYears) => updateFilter('years', nextYears)}
              placeholder="Semua tahun"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Period</label>
            <select
              value={filters.period}
              onChange={(e) => updateFilter('period', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua Period</option>
              {filterOptions.periods.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Detail Period</label>
            <input
              type="text"
              value={filters.detail_period}
              onChange={(e) => updateFilter('detail_period', e.target.value)}
              placeholder="Contoh: 2024Q1"
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">COB (class_name)</label>
            <select
              value={filters.cob}
              onChange={(e) => updateFilter('cob', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua COB</option>
              {filterOptions.cobs.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Credit Type</label>
            <select
              value={filters.credit_type}
              onChange={(e) => updateFilter('credit_type', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua Credit Type</option>
              {filterOptions.credit_types.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Status SOA Cedant</label>
            <select
              value={filters.status_cedant}
              onChange={(e) => updateFilter('status_cedant', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="Ada">Ada</option>
              <option value="Missing">Missing</option>
            </select>
          </div>

          {activeTab === 'trt' && (
            <>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Treaty Code</label>
                <input
                  type="text"
                  value={filters.treaty_code}
                  onChange={(e) => updateFilter('treaty_code', e.target.value)}
                  placeholder="Cari kode treaty..."
                  className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Treaty Name</label>
                <input
                  type="text"
                  value={filters.treaty_name}
                  onChange={(e) => updateFilter('treaty_name', e.target.value)}
                  placeholder="Cari nama treaty..."
                  className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0664D0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Status SOA Treaty</label>
                <select
                  value={filters.status_treaty}
                  onChange={(e) => updateFilter('status_treaty', e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Ada">Ada</option>
                  <option value="Missing">Missing</option>
                </select>
              </div>
            </>
          )}
        </div>

        {/* Active Filter Chips Bar */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 text-[11px] font-semibold text-slate-500">Filter aktif:</span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 rounded-full border border-[#0664D0]/25 bg-[var(--color-brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[#0664D0]"
              >
                <span>
                  {chip.label}: {chip.value}
                </span>
                <button
                  type="button"
                  onClick={() => clearSingleChip(chip.key)}
                  className="rounded-full p-0.5 hover:bg-[#0664D0]/15"
                  aria-label={`Hapus filter ${chip.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Dynamic KPI Strip */}
      {loading ? (
        <KpiGridSkeleton
          count={activeTab === 'trt' ? 6 : 5}
          columnsClass={`grid-cols-1 sm:grid-cols-2 ${activeTab === 'trt' ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}
        />
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${activeTab === 'trt' ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
            }`}
        >
          <KpiCard title="Cedant" value={activeKpi?.cedant_count} icon={Building2} tone="default" />
          {activeTab === 'trt' && (
            <KpiCard title="Treaty" value={activeKpi?.treaty_count} icon={FileText} tone="brand" />
          )}
          <KpiCard title="Broker" value={activeKpi?.broker_count} icon={Briefcase} tone="default" />
          <KpiCard title="Total SOA" value={activeKpi?.total_soa} icon={Files} tone="brand" />
          <KpiCard title="SOA Ada" value={activeKpi?.soa_ada} icon={FileCheck2} tone="success" />
          <KpiCard title="SOA Missing" value={activeKpi?.soa_missing} icon={FileWarning} tone="danger" />
        </div>
      )}

      {/* Tab Body (smooth tab transition) */}
      <div key={activeTab} className="saas-tab-enter">
        {activeTab === 'sum' && (
          <SoaMissingSummaryTab
            charts={summaryData.charts}
            loading={loading}
            activeCob={filters.cob !== 'ALL' ? filters.cob : ''}
            activeCedantFilter={filters.cedant_code}
            activeYears={filters.years}
            onSelectCob={handleChartSelectCob}
            onSelectCedant={handleChartSelectCedant}
            onSelectYear={handleChartSelectYear}
          />
        )}

        {activeTab === 'ced' && (
          <SoaMissingCedantTab
            rows={cedantData.rows}
            total={cedantData.total}
            page={cedantPage}
            size={cedantSize}
            totalPages={cedantData.total_pages}
            loading={loading}
            onPageChange={setCedantPage}
            onPageSizeChange={(nextSize) => {
              setCedantSize(nextSize);
              setCedantPage(1);
            }}
          />
        )}

        {activeTab === 'trt' && (
          <SoaMissingTreatyTab
            rows={treatyData.rows}
            totalNetBalanceIdr={treatyData.total_net_balance_idr}
            total={treatyData.total}
            page={treatyPage}
            size={treatySize}
            totalPages={treatyData.total_pages}
            loading={loading}
            onPageChange={setTreatyPage}
            onPageSizeChange={(nextSize) => {
              setTreatySize(nextSize);
              setTreatyPage(1);
            }}
          />
        )}
      </div>

      {/* Export Modal */}
      <MonitoringExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={`Export Dashboard SOA Missing (${activeTabLabel})`}
        activeTabLabel={activeTabLabel}
        allowCombinedSheets
        activeFilterChips={activeFilterChips}
        estimatedRows={estimatedExportRows}
        fileBaseName={`SOA_${activeTabLabel.replace(/\s+/g, '_')}`}
        onExport={(fmt, scope) => {
          const isBoth = scope === 'both';
          return exportSoaMissingFile({
            tab: isBoth ? 'both' : activeTab,
            format: isBoth ? 'xlsx' : fmt,
            ...queryParams,
            ...(isBoth
              ? {
                treaty_code: appliedFilters.treaty_code,
                treaty_name: appliedFilters.treaty_name,
                status_treaty: appliedFilters.status_treaty,
              }
              : {}),
          });
        }}
      />
    </div>
  );
}
