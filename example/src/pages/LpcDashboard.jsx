import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileWarning,
  FileSpreadsheet,
  Database,
  RefreshCw,
  Download,
  Filter,
  RotateCcw,
  X,
  AlertCircle,
  CheckCircle2,
  Calculator,
  TrendingUp,
  Coins,
  Receipt,
  Banknote,
  Eye,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  clearMonitoringCache,
  getLpcFilters,
  getLpcData,
  peekLpcFilters,
  peekLpcData,
  exportLpcFile,
} from '../api/monitoringApi';
import { PageHeader, Button, KpiGridSkeleton, TableRowsSkeleton } from '../components/ui';
import MultiYearDropdown from '../components/monitoring/MultiYearDropdown';
import MonitoringExportModal from '../components/monitoring/MonitoringExportModal';
import LpcTreatyDetailModal from '../components/monitoring/LpcTreatyDetailModal';

const INITIAL_FILTERS = {
  cedant_code: '',
  cedant_name: '',
  treaty_code: '',
  treaty_name: '',
  broker_name: '',
  uy: [],
  missing_treaty: 'ALL',
  flag_source_trt: 'ALL',
  flag_lpc: 'ALL',
  bisa_ditagihkan: 'ALL',
  anomali_soa: 'ALL',
};

const formatCount = (val) => {
  const num = Number(val || 0);
  return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
};

const formatAmount = (val, decimals = 2) => {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (!Number.isFinite(num)) return '-';
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const formatCompactIdr = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  const abs = Math.abs(num);
  if (abs >= 1e12) {
    return `Rp ${(num / 1e12).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} T`;
  }
  if (abs >= 1e9) {
    return `Rp ${(num / 1e9).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M`;
  }
  if (abs >= 1e6) {
    return `Rp ${(num / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Jt`;
  }
  return `Rp ${num.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

function SegmentedBinaryFilter({ label, value, onChange, options }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label>
      <div className="inline-flex h-9 w-full items-center rounded-lg border border-slate-300 bg-slate-50/80 p-0.5 text-xs">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex-1 h-full rounded-md px-2 font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function YesNoBadge({ value, invertDanger = false }) {
  const norm = String(value || '').trim().toUpperCase();
  if (norm === 'YES') {
    return (
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
          invertDanger
            ? 'bg-[#FDECEC] text-[#B42318]'
            : 'bg-[#E6F4EA] text-[#067647]'
        }`}
      >
        YES
      </span>
    );
  }
  if (norm === 'NO') {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
        NO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
      {value || '-'}
    </span>
  );
}

export default function LpcDashboard() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [filterOptions, setFilterOptions] = useState(() => {
    const cached = peekLpcFilters();
    return {
      uy_years: Array.isArray(cached?.uy_years) ? cached.uy_years : [],
      flag_sources:
        Array.isArray(cached?.flag_sources) && cached.flag_sources.length > 0
          ? cached.flag_sources
          : ['REINS', 'MANUAL ENTRY'],
      missing_options:
        Array.isArray(cached?.missing_options) && cached.missing_options.length > 0
          ? cached.missing_options
          : ['YES', 'NO', 'UNKNOWN'],
    };
  });

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);

  const [lpcData, setLpcData] = useState(() => {
    const cached = peekLpcData({ ...INITIAL_FILTERS, page: 1, size: 25 });
    return {
      kpi: cached?.kpi || {
        bisa_ditagihkan_count: 0,
        total_lpc: 0,
        total_premium: 0,
        total_claim: 0,
        total_commission: 0,
        total_cash_loss: 0,
      },
      totals: cached?.totals || {
        premium: 0,
        claim: 0,
        commission: 0,
        cash_loss: 0,
        lpc_calculate: 0,
      },
      rows: Array.isArray(cached?.rows) ? cached.rows : [],
      total: Number(cached?.total || 0),
      total_pages: Number(cached?.total_pages || 1),
    };
  });

  const [loading, setLoading] = useState(() => !peekLpcData({ ...INITIAL_FILTERS, page: 1, size: 25 }));
  const [errorMsg, setErrorMsg] = useState('');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [selectedTreatyRow, setSelectedTreatyRow] = useState(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  // Load filter options
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await getLpcFilters();
        if (!ignore && res) {
          setFilterOptions({
            uy_years: Array.isArray(res.uy_years) ? res.uy_years : [],
            flag_sources:
              Array.isArray(res.flag_sources) && res.flag_sources.length > 0
                ? res.flag_sources
                : ['REINS', 'MANUAL ENTRY'],
            missing_options:
              Array.isArray(res.missing_options) && res.missing_options.length > 0
                ? res.missing_options
                : ['YES', 'NO', 'UNKNOWN'],
          });
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(err?.response?.data?.detail || err?.message || 'Gagal memuat opsi filter LPC.');
        }
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, []);

  // Debounce filter edits (skip initial mount so page loads immediately without 260ms wait)
  const isFirstFilterMountRef = useRef(true);
  useEffect(() => {
    if (isFirstFilterMountRef.current) {
      isFirstFilterMountRef.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      setAppliedFilters(filters);
      setPage(1);
    }, 260);
    return () => clearTimeout(timer);
  }, [filters]);

  const queryParams = useMemo(
    () => ({
      cedant_code: appliedFilters.cedant_code,
      cedant_name: appliedFilters.cedant_name,
      treaty_code: appliedFilters.treaty_code,
      treaty_name: appliedFilters.treaty_name,
      broker_name: appliedFilters.broker_name,
      uy: appliedFilters.uy,
      missing_treaty: appliedFilters.missing_treaty,
      flag_source_trt: appliedFilters.flag_source_trt,
      flag_lpc: appliedFilters.flag_lpc,
      bisa_ditagihkan: appliedFilters.bisa_ditagihkan,
      anomali_soa: appliedFilters.anomali_soa,
    }),
    [appliedFilters]
  );

  // Fetch LPC grid & KPI data (zero-spinner when cache hits!)
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      if (!peekLpcData({ ...queryParams, page, size })) {
        setLoading(true);
      }
      setErrorMsg('');
      try {
        const res = await getLpcData({ ...queryParams, page, size });
        if (!ignore && res) {
          setLpcData({
            kpi: res.kpi || {
              bisa_ditagihkan_count: 0,
              total_lpc: 0,
              total_premium: 0,
              total_claim: 0,
              total_commission: 0,
              total_cash_loss: 0,
            },
            totals: res.totals || {
              premium: 0,
              claim: 0,
              commission: 0,
              cash_loss: 0,
              lpc_calculate: 0,
            },
            rows: Array.isArray(res.rows) ? res.rows : [],
            total: Number(res.total || 0),
            total_pages: Number(res.total_pages || 1),
          });
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(
            err?.response?.data?.detail || err?.message || 'Gagal memuat data Dashboard LPC.'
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
  }, [queryParams, page, size, refreshNonce]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  }, []);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (filters.cedant_code.trim()) {
      chips.push({ key: 'cedant_code', label: 'Cedant Code', value: filters.cedant_code.trim() });
    }
    if (filters.cedant_name.trim()) {
      chips.push({ key: 'cedant_name', label: 'Cedant Name', value: filters.cedant_name.trim() });
    }
    if (filters.treaty_code.trim()) {
      chips.push({ key: 'treaty_code', label: 'Treaty Code', value: filters.treaty_code.trim() });
    }
    if (filters.treaty_name.trim()) {
      chips.push({ key: 'treaty_name', label: 'Treaty Name', value: filters.treaty_name.trim() });
    }
    if (filters.broker_name.trim()) {
      chips.push({ key: 'broker_name', label: 'Broker Name', value: filters.broker_name.trim() });
    }
    if (filters.uy.length > 0) {
      chips.push({
        key: 'uy',
        label: 'UY',
        value: [...filters.uy].sort((a, b) => b - a).join(', '),
      });
    }
    if (filters.missing_treaty !== 'ALL') {
      chips.push({ key: 'missing_treaty', label: 'Missing Treaty', value: filters.missing_treaty });
    }
    if (filters.flag_source_trt !== 'ALL') {
      chips.push({ key: 'flag_source_trt', label: 'Flag Source TRT', value: filters.flag_source_trt });
    }
    if (filters.flag_lpc !== 'ALL') {
      chips.push({ key: 'flag_lpc', label: 'Flag LPC', value: filters.flag_lpc });
    }
    if (filters.bisa_ditagihkan !== 'ALL') {
      chips.push({ key: 'bisa_ditagihkan', label: 'Bisa Ditagihkan', value: filters.bisa_ditagihkan });
    }
    if (filters.anomali_soa !== 'ALL') {
      chips.push({ key: 'anomali_soa', label: 'Anomali SOA', value: filters.anomali_soa });
    }
    return chips;
  }, [filters]);

  const clearSingleChip = (key) => {
    if (key === 'uy') {
      updateFilter('uy', []);
    } else if (
      ['missing_treaty', 'flag_source_trt', 'flag_lpc', 'bisa_ditagihkan', 'anomali_soa'].includes(
        key
      )
    ) {
      updateFilter(key, 'ALL');
    } else {
      updateFilter(key, '');
    }
  };

  const kpi = lpcData.kpi;
  const startRow = lpcData.total === 0 ? 0 : (page - 1) * size + 1;
  const endRow = Math.min(page * size, lpcData.total);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter">
      {/* Page Header */}
      <PageHeader
        eyebrow="Monitoring & Compliance"
        title="Dashboard Loss Participation Clause (LPC)"
        description="Pemantauan kalkulasi Loss Participation Clause per Treaty, kelayakan penagihan, serta drill-down kelengkapan SOA per periode."
        actions={
          <>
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

      {/* 6 KPI Cards */}
      {loading ? (
        <KpiGridSkeleton
          count={6}
          heroIndex={0}
          columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
        />
      ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* Card 1: Blue Hero Card - LPC Bisa Ditagihkan */}
        <div className="min-w-0 rounded-[var(--radius-surface)] bg-[var(--color-brand)] p-4 text-white cursor-default">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-100">
                LPC Bisa Ditagihkan
              </p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                {formatCount(kpi.bisa_ditagihkan_count)}
              </p>
              <p className="mt-0.5 text-[11px] text-sky-100/90">Treaty siap ditagihkan</p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <CheckCircle2 className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Card 2: Total LPC */}
        <div
          className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 cursor-default"
          title={`Rp ${formatAmount(kpi.total_lpc)}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Total LPC
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-[var(--color-brand)] tabular-nums">
                {formatCompactIdr(kpi.total_lpc)}
              </p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--color-ink-muted)]">
                {formatAmount(kpi.total_lpc)}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Calculator className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Card 3: Premium */}
        <div
          className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 cursor-default"
          title={`Rp ${formatAmount(kpi.total_premium)}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Premium
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-[var(--color-ink)] tabular-nums">
                {formatCompactIdr(kpi.total_premium)}
              </p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--color-ink-muted)]">
                {formatAmount(kpi.total_premium)}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-sunken)] text-[var(--color-brand)]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Card 4: Claim */}
        <div
          className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 cursor-default"
          title={`Rp ${formatAmount(kpi.total_claim)}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Claim
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-[var(--color-danger)] tabular-nums">
                {formatCompactIdr(kpi.total_claim)}
              </p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--color-ink-muted)]">
                {formatAmount(kpi.total_claim)}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-danger-soft)] text-[var(--color-danger)]">
              <Coins className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Card 5: Commission */}
        <div
          className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 cursor-default"
          title={`Rp ${formatAmount(kpi.total_commission)}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Commission
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-[var(--color-ink)] tabular-nums">
                {formatCompactIdr(kpi.total_commission)}
              </p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--color-ink-muted)]">
                {formatAmount(kpi.total_commission)}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)]">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Card 6: Cashloss */}
        <div
          className="min-w-0 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 cursor-default"
          title={`Rp ${formatAmount(kpi.total_cash_loss)}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Cashloss
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-[var(--color-ink)] tabular-nums">
                {formatCompactIdr(kpi.total_cash_loss)}
              </p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--color-ink-muted)]">
                {formatAmount(kpi.total_cash_loss)}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Multi-Criteria Filter Panel */}
      <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink)]">
            <Filter className="h-4 w-4 text-[var(--color-brand)]" />
            <span>Filter Multi-Kriteria LPC</span>
            {activeFilterChips.length > 0 && (
              <span className="rounded-full bg-[var(--color-brand-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-brand)]">
                {activeFilterChips.length} aktif
              </span>
            )}
          </div>
          {activeFilterChips.length > 0 && (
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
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
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">UY (Multi-check)</label>
            <MultiYearDropdown
              years={filterOptions.uy_years}
              selectedYears={filters.uy}
              onChange={(next) => updateFilter('uy', next)}
              placeholder="Semua UY"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Missing Treaty</label>
            <select
              value={filters.missing_treaty}
              onChange={(e) => updateFilter('missing_treaty', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua</option>
              {filterOptions.missing_options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Flag Source TRT</label>
            <select
              value={filters.flag_source_trt}
              onChange={(e) => updateFilter('flag_source_trt', e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua Sumber</option>
              {filterOptions.flag_sources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <SegmentedBinaryFilter
            label="Flag LPC"
            value={filters.flag_lpc}
            onChange={(val) => updateFilter('flag_lpc', val)}
            options={[
              { value: 'ALL', label: 'Semua' },
              { value: 'YES', label: 'YES' },
              { value: 'NO', label: 'NO' },
            ]}
          />

          <SegmentedBinaryFilter
            label="Bisa Ditagihkan"
            value={filters.bisa_ditagihkan}
            onChange={(val) => updateFilter('bisa_ditagihkan', val)}
            options={[
              { value: 'ALL', label: 'Semua' },
              { value: 'YES', label: 'YES' },
              { value: 'NO', label: 'NO' },
            ]}
          />

          <SegmentedBinaryFilter
            label="Anomali Period SOA"
            value={filters.anomali_soa}
            onChange={(val) => updateFilter('anomali_soa', val)}
            options={[
              { value: 'ALL', label: 'Semua' },
              { value: 'YES', label: 'YES' },
              { value: 'NO', label: 'NO' },
            ]}
          />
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

      {/* Main Table Card: Daftar Treaty LPC */}
      <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Daftar Treaty LPC</h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>
                Menampilkan {formatCount(startRow)}–{formatCount(endRow)} dari {formatCount(lpcData.total)} treaty
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[#0664D0]">
                <Info className="h-3 w-3" />
                Double-click baris atau klik tombol Detail untuk membuka Detail Treaty Missing
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Baris per halaman:</span>
            <select
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0664D0] focus:outline-none"
            >
              {[15, 25, 50, 100].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 27-Column Horizontally Scrollable Table + Detail Action */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[2700px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[var(--color-brand)] text-white">
                <th className="whitespace-nowrap px-3 py-3 font-semibold">No</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Detail</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">TRT Exp LPC</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Cedant Code</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Cedant Name</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Treaty Code</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Treaty Name</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Broker Code</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Broker Name</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Comm Date</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Expired Date</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Lower Limit</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Upper Limit</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Cut Off Month</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Premium</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Claim</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Commission</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Profit Commission</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Cash Loss</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Reinsured Participant</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Loss Rate</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">% Retain</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">LPC Calculate</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Flag LPC</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Missing Treaty</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Flag Source TRT</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Bisa Ditagihkan</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Have_Period_Anomali_SoA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <TableRowsSkeleton rows={10} columns={28} />
              ) : lpcData.rows.length === 0 ? (
                <tr>
                  <td colSpan={28} className="px-4 py-12 text-center text-sm text-slate-400">
                    Tidak ada treaty LPC yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                lpcData.rows.map((row, idx) => {
                  const isBillable =
                    String(row.bisa_ditagihkan || '').trim().toUpperCase() === 'YES';
                  return (
                    <tr
                      key={`${row.treaty_code || idx}-${row.cedant_code || ''}-${row.no || idx}`}
                      onDoubleClick={() => setSelectedTreatyRow(row)}
                      title="Double-click untuk melihat Detail Treaty Missing"
                      className={`cursor-pointer transition-colors ${
                        isBillable
                          ? 'bg-[var(--color-brand-soft)] hover:bg-[var(--color-brand-line)]/40'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">{row.no}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTreatyRow(row);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#0664D0]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0664D0] transition-colors hover:bg-[#0664D0] hover:text-white"
                        >
                          <Eye className="h-3 w-3" />
                          Detail
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-700">
                        {row.trt_exp_lpc || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono font-medium text-slate-700">
                        {row.cedant_code || '-'}
                      </td>
                      <td
                        className="max-w-[220px] truncate px-3 py-2.5 font-medium text-slate-800"
                        title={row.cedant_name || ''}
                      >
                        {row.cedant_name || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-[#0664D0]">
                        {row.treaty_code || '-'}
                      </td>
                      <td
                        className="max-w-[240px] truncate px-3 py-2.5 text-slate-700"
                        title={row.treaty_name || ''}
                      >
                        {row.treaty_name || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-600">
                        {row.broker_code || '-'}
                      </td>
                      <td
                        className="max-w-[180px] truncate px-3 py-2.5 text-slate-700"
                        title={row.broker_name || ''}
                      >
                        {row.broker_name || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-600">
                        {row.comm_date || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-600">
                        {row.expired_date || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-700">
                        {row.lower_limit_pct || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-700">
                        {row.upper_limit_pct || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-700">
                        {row.cutoff_month ?? 0}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                        {formatAmount(row.premium)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                        {formatAmount(row.claim)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                        {formatAmount(row.commission)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                        {formatAmount(row.profit_commission)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                        {formatAmount(row.cash_loss)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-700">
                        {row.reinsured_participant_pct || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-slate-800">
                        {row.loss_rate_pct || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-700">
                        {row.percentage_retain_pct || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-bold text-[#0664D0]">
                        {formatAmount(row.lpc_calculate)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        <YesNoBadge value={row.flag_lpc} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        <YesNoBadge value={row.missing_treaty} invertDanger />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                        {row.flag_source_trt || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        <YesNoBadge value={row.bisa_ditagihkan} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        <YesNoBadge value={row.have_period_anomali_soa} invertDanger />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-800">
                <td colSpan={14} className="px-3.5 py-3 text-right">
                  Total Sesuai Filter:
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-slate-900">
                  {formatAmount(lpcData.totals?.premium)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[#B42318]">
                  {formatAmount(lpcData.totals?.claim)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-slate-900">
                  {formatAmount(lpcData.totals?.commission)}
                </td>
                <td />
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-slate-900">
                  {formatAmount(lpcData.totals?.cash_loss)}
                </td>
                <td colSpan={3} />
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono font-bold text-[#0664D0]">
                  {formatAmount(lpcData.totals?.lpc_calculate)}
                </td>
                <td colSpan={5} />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
          <div>
            Halaman <span className="font-semibold text-slate-900">{page}</span> dari{' '}
            <span className="font-semibold text-slate-900">{Math.max(1, lpcData.total_pages)}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={page >= lpcData.total_pages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pop-up Detail Treaty Missing */}
      <LpcTreatyDetailModal
        isOpen={!!selectedTreatyRow}
        row={selectedTreatyRow}
        onClose={() => setSelectedTreatyRow(null)}
      />

      {/* Export Modal */}
      <MonitoringExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Daftar Treaty LPC"
        activeFilterChips={activeFilterChips}
        estimatedRows={lpcData.total}
        fileBaseName="LPC_Treaty_Report"
        onExport={(fmt) =>
          exportLpcFile({
            format: fmt,
            ...queryParams,
          })
        }
      />
    </div>
  );
}
