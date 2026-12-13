import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Database,
  Download,
  Info,
  Layers,
  RefreshCw,
} from 'lucide-react';
import {
  Badge,
  Button,
  DropdownSelect,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowsSkeleton,
  KpiGridSkeleton,
} from '../ui';
import {
  exportStagingReconciliationExcel,
  getStagingReconciliation,
  getStagingReconciliationTables,
} from '../../api/borderoApi';
import { formatCurrencyDecimals } from './validationConstants';
import { extractBlobErrorMessage } from '../../utils/downloadUtils';

function formatStagingAmount(amount, currency = 'IDR') {
  const num = Number(amount || 0);
  const absFormatted = formatCurrencyDecimals(Math.abs(num), 2);
  const sign = num < 0 ? '-' : '';
  const c = String(currency || '').trim().toUpperCase();
  if (!c || c === 'UNKNOWN') return `${sign}${absFormatted}`;
  if (c === 'IDR') return `${sign}Rp ${absFormatted}`;
  return `${sign}${c} ${absFormatted}`;
}

function formatCompactStagingAmount(amount, currency = 'IDR') {
  const num = Number(amount || 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const c = String(currency || '').trim().toUpperCase();
  const prefix = c === 'IDR' ? 'Rp ' : c && c !== 'UNKNOWN' ? `${c} ` : '';

  if (abs >= 1e12) return `${sign}${prefix}${(abs / 1e12).toFixed(2)} T`;
  if (abs >= 1e9) return `${sign}${prefix}${(abs / 1e9).toFixed(2)} B`;
  if (abs >= 1e6) return `${sign}${prefix}${(abs / 1e6).toFixed(2)} M`;
  if (abs >= 1e3) return `${sign}${prefix}${(abs / 1e3).toFixed(2)} K`;
  return `${sign}${prefix}${abs.toFixed(2)}`;
}

function buildRuleTooltip(ruleMeta) {
  if (!ruleMeta) return 'Aturan kolom tidak tersedia';
  const parts = [`Strategi: ${ruleMeta.strategy || '-'}`];
  if (ruleMeta.type_col) parts.push(`Kolom Layer: ${ruleMeta.type_col}`);
  if (ruleMeta.qs_col) parts.push(`Kolom QS: ${ruleMeta.qs_col}`);
  if (ruleMeta.spl_col) parts.push(`Kolom Surplus: ${ruleMeta.spl_col}`);
  if (ruleMeta.total_source) parts.push(`Sumber Total: ${ruleMeta.total_source}`);
  if (ruleMeta.ref_100_col) parts.push(`Ref 100% Premium: ${ruleMeta.ref_100_col}`);
  return parts.join(' | ');
}

function StrategyBadge({ strategy }) {
  if (strategy === 'WIDE_COLS') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200 border border-sky-300 dark:border-sky-800 text-[10px] font-mono font-bold">
        Wide
      </span>
    );
  }
  if (strategy === 'STACKED_TYPE') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800 text-[10px] font-mono font-bold">
        Stacked
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-800 text-[10px] font-mono font-bold">
      Auto-Detect
    </span>
  );
}

function ReconciliationStatusBadge({ status }) {
  if (status === 'COCOK') {
    return <Badge tone="valid">Cocok</Badge>;
  }
  if (status === 'SELISIH') {
    return <Badge tone="danger">Ada Selisih</Badge>;
  }
  if (status === 'OVERLAP') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
        Overlap QS+SPL
      </span>
    );
  }
  if (status === 'UNMAPPED') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
        Ada Unmapped
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
      Auto-Detect
    </span>
  );
}

const EMPTY_DATA = {
  table_name: 'premi_tripakarta_fire',
  include_versions: false,
  available_periods: [],
  available_currencies: [],
  table_meta: {},
  kpi_summary: {
    total_rows: 0,
    qs_rows: 0,
    spl_rows: 0,
    overlap_rows: 0,
    unmapped_rows: 0,
    matched_groups: 0,
    mismatch_groups: 0,
    auto_detect_groups: 0,
    currency_totals: [],
  },
  rows: [],
};

export default function ValidationStagingReconciliationTab() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState('premi_tripakarta_fire');
  const [selectedPeriod, setSelectedPeriod] = useState('ALL');
  const [selectedCurrency, setSelectedCurrency] = useState('ALL');
  const [includeVersions, setIncludeVersions] = useState(false);

  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let ignore = false;
    getStagingReconciliationTables()
      .then((res) => {
        if (!ignore && Array.isArray(res?.tables)) {
          setTables(res.tables);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const fetchData = useCallback(
    async (force = false) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await getStagingReconciliation(
          {
            table_name: selectedTable,
            period: selectedPeriod,
            currency: selectedCurrency,
            include_versions: includeVersions,
          },
          force
        );
        if (res?.status === 'success') {
          setData({
            table_name: res.table_name || selectedTable,
            include_versions: Boolean(res.include_versions),
            available_periods: Array.isArray(res.available_periods) ? res.available_periods : [],
            available_currencies: Array.isArray(res.available_currencies) ? res.available_currencies : [],
            table_meta: res.table_meta || {},
            kpi_summary: res.kpi_summary || EMPTY_DATA.kpi_summary,
            rows: Array.isArray(res.rows) ? res.rows : [],
          });
        }
      } catch (err) {
        setErrorMsg(
          err?.response?.data?.detail ||
            err?.message ||
            'Gagal memuat hasil screening Rekonsiliasi Staging.'
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedTable, selectedPeriod, selectedCurrency, includeVersions]
  );

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchData(false);
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchData]);

  const handleRefresh = async () => {
    try {
      const tblRes = await getStagingReconciliationTables(true);
      if (Array.isArray(tblRes?.tables)) {
        setTables(tblRes.tables);
      }
    } catch {
      // ignore table list refresh error
    }
    await fetchData(true);
  };

  const handleExport = async () => {
    setExporting(true);
    setErrorMsg('');
    try {
      await exportStagingReconciliationExcel({
        table_name: selectedTable,
        period: selectedPeriod,
        currency: selectedCurrency,
        include_versions: includeVersions,
      });
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Gagal mengekspor laporan Rekonsiliasi Staging.'
      );
      setErrorMsg(msg);
    } finally {
      setExporting(false);
    }
  };

  const tableOptions = useMemo(() => {
    const opts = [
      {
        value: 'ALL',
        label: `Semua Cedant (${tables.length || 29} Tabel Staging)`,
      },
    ];
    tables.forEach((t) => {
      const est = Number(t.est_rows || 0).toLocaleString('en-US');
      const stratTag =
        t.strategy === 'WIDE_COLS'
          ? 'Wide'
          : t.strategy === 'STACKED_TYPE'
          ? 'Stacked'
          : 'Auto';
      opts.push({
        value: t.table_name,
        label: `${t.cedant_label} [${stratTag}] — ~${est} brs`,
      });
    });
    if (tables.length === 0) {
      opts.push({
        value: 'premi_tripakarta_fire',
        label: 'Tripakarta (premi_tripakarta_fire)',
      });
    }
    return opts;
  }, [tables]);

  const periodOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Semua Periode' },
      ...(data.available_periods || []).map((p) => ({ value: p, label: p })),
    ],
    [data.available_periods]
  );

  const currencyOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Semua Currency' },
      ...(data.available_currencies || []).map((c) => ({ value: c, label: c })),
    ],
    [data.available_currencies]
  );

  const kpi = data.kpi_summary || EMPTY_DATA.kpi_summary;
  const currencyTotals = useMemo(
    () => (Array.isArray(kpi.currency_totals) ? kpi.currency_totals : []),
    [kpi.currency_totals]
  );
  const primaryCurrTotal = currencyTotals[0] || null;
  const multiCurrencyExtraCount = Math.max(0, currencyTotals.length - 1);

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Filter Toolbar */}
      <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-raised)] flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1 w-full sm:w-80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Cedant / Tabel Staging (public.premi_*_fire)
            </span>
            <DropdownSelect
              value={selectedTable}
              onChange={(val) => {
                setSelectedTable(val);
                setSelectedPeriod('ALL');
                setSelectedCurrency('ALL');
              }}
              options={tableOptions}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-1 w-44 sm:w-52">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Periode Bordero
            </span>
            <DropdownSelect
              value={selectedPeriod}
              onChange={setSelectedPeriod}
              options={periodOptions}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-1 w-36 sm:w-44">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Currency
            </span>
            <DropdownSelect
              value={selectedCurrency}
              onChange={setSelectedCurrency}
              options={currencyOptions}
              className="w-full"
            />
          </div>

          <label
            className="inline-flex items-center gap-2 h-9 px-3 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink)] cursor-pointer select-none hover:border-[var(--color-brand)]/60"
            title='Secara default periode bertag versi upload duplikat (mis. "Q1 2025 - V3861029") disembunyikan agar nominal periode tidak terhitung ganda.'
          >
            <input
              type="checkbox"
              checked={includeVersions}
              onChange={(e) => setIncludeVersions(e.target.checked)}
              className="rounded border-[var(--color-line-strong)] text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
            />
            <span>Sertakan Versi Upload (- Vxxxx)</span>
          </label>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            icon={RefreshCw}
            loading={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExport}
            icon={Download}
            loading={exporting}
          >
            Export (.xlsx)
          </Button>
        </div>
      </div>

      {/* 2. 4 Kartu KPI Ringkas */}
      {loading ? (
        <KpiGridSkeleton count={4} columnsClass="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" />
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 saas-tab-enter">
        {/* KPI 1: Total Baris Staging */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Total Baris Staging
            </span>
            <Database className="w-4 h-4 text-[var(--color-brand)]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)]">
            {Number(kpi.total_rows || 0).toLocaleString('en-US')}
          </div>
          <div className="space-y-1 text-[11px] font-mono text-[var(--color-ink-muted)]">
            <div className="flex items-center justify-between gap-2">
              <span>QS: {Number(kpi.qs_rows || 0).toLocaleString('en-US')}</span>
              <span>SPL: {Number(kpi.spl_rows || 0).toLocaleString('en-US')}</span>
            </div>
            {(kpi.overlap_rows > 0 || kpi.unmapped_rows > 0) && (
              <div className="px-2 py-0.5 rounded bg-[var(--color-warning-soft)] border border-[var(--color-warning)]/30 text-[var(--color-warning)] font-semibold text-[10px]">
                {kpi.overlap_rows > 0 && `Overlap QS+SPL: ${Number(kpi.overlap_rows).toLocaleString('en-US')}`}
                {kpi.overlap_rows > 0 && kpi.unmapped_rows > 0 && ' · '}
                {kpi.unmapped_rows > 0 && `Unmapped: ${Number(kpi.unmapped_rows).toLocaleString('en-US')}`}
              </div>
            )}
          </div>
        </div>

        {/* KPI 2: Total Keseluruhan */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Total Keseluruhan
            </span>
            <Coins className="w-4 h-4 text-[var(--color-ink-muted)]" />
          </div>
          {primaryCurrTotal ? (
            <>
              <div
                className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                  Number(primaryCurrTotal.total_amount || 0) < 0
                    ? 'text-[var(--color-danger)]'
                    : 'text-[var(--color-ink)]'
                }`}
                title={formatStagingAmount(primaryCurrTotal.total_amount, primaryCurrTotal.currency)}
              >
                {formatCompactStagingAmount(primaryCurrTotal.total_amount, primaryCurrTotal.currency)}
              </div>
              <div className="text-[11px] font-mono text-[var(--color-ink-muted)] space-y-0.5">
                <span className="block truncate">
                  {formatStagingAmount(primaryCurrTotal.total_amount, primaryCurrTotal.currency)}
                </span>
                {multiCurrencyExtraCount > 0 && (
                  <span className="block text-[10px] text-[var(--color-brand)] font-semibold">
                    +{multiCurrencyExtraCount} mata uang lainnya (lihat rincian per baris)
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="text-sm font-mono text-[var(--color-ink-muted)]">-</div>
          )}
        </div>

        {/* KPI 3: Total QS + Total Surplus */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-brand-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              Total QS + Total Surplus
            </span>
            <Layers className="w-4 h-4 text-[var(--color-brand)]" />
          </div>
          {primaryCurrTotal ? (
            <>
              <div
                className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                  Number(primaryCurrTotal.total_qs || 0) + Number(primaryCurrTotal.total_spl || 0) < 0
                    ? 'text-[var(--color-danger)]'
                    : 'text-[var(--color-brand)]'
                }`}
                title={formatStagingAmount(
                  Number(primaryCurrTotal.total_qs || 0) + Number(primaryCurrTotal.total_spl || 0),
                  primaryCurrTotal.currency
                )}
              >
                {formatCompactStagingAmount(
                  Number(primaryCurrTotal.total_qs || 0) + Number(primaryCurrTotal.total_spl || 0),
                  primaryCurrTotal.currency
                )}
              </div>
              <div className="px-2 py-1 rounded bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[10px] font-mono text-[var(--color-brand)] space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span>QS:</span>
                  <span className={Number(primaryCurrTotal.total_qs || 0) < 0 ? 'text-[var(--color-danger)] font-semibold' : 'font-semibold'}>
                    {formatCompactStagingAmount(primaryCurrTotal.total_qs, primaryCurrTotal.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>SPL:</span>
                  <span className={Number(primaryCurrTotal.total_spl || 0) < 0 ? 'text-[var(--color-danger)] font-semibold' : 'font-semibold'}>
                    {formatCompactStagingAmount(primaryCurrTotal.total_spl, primaryCurrTotal.currency)}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm font-mono text-[var(--color-ink-muted)]">-</div>
          )}
        </div>

        {/* KPI 4: Status Rekonsiliasi */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Status Rekonsiliasi
            </span>
            <CheckCircle2 className="w-4 h-4 text-[var(--color-valid)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-[var(--color-valid)]">
              {Number(kpi.matched_groups || 0).toLocaleString('en-US')}
            </span>
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">
              periode cocok
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
            <span className="text-[var(--color-danger)] font-semibold">
              {Number(kpi.mismatch_groups || 0)} selisih/unmapped/overlap
            </span>
            {Number(kpi.auto_detect_groups || 0) > 0 && (
              <span className="text-[var(--color-warning)] font-semibold">
                · {Number(kpi.auto_detect_groups)} auto-detect
              </span>
            )}
          </div>
        </div>
      </div>
      )}

      {/* 3. Tabel Utama Screening / Rekonsiliasi Staging */}
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-3 flex-wrap bg-[var(--color-surface-sunken)]/50">
          <div className="flex items-center gap-2 flex-wrap">
            <Layers className="w-4 h-4 text-[var(--color-brand)]" />
            <span className="text-xs font-bold text-[var(--color-ink)]">
              Screening Tabel Mentah Staging Premi (`public.premi_*_fire`) — Total vs QS vs Surplus
            </span>
            <span className="text-[11px] text-[var(--color-ink-muted)]">
              ({data.rows.length} kelompok periode/currency)
            </span>
          </div>
          {data.table_meta?.rule_summary && (
            <span className="text-[11px] font-mono text-[var(--color-ink-muted)]">
              Pola: {data.table_meta.rule_summary}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cedant</TableHead>
                <TableHead>Periode Bordero</TableHead>
                <TableHead align="center">Currency</TableHead>
                <TableHead numeric>Total Baris</TableHead>
                <TableHead numeric>Baris QS</TableHead>
                <TableHead numeric>Baris Surplus</TableHead>
                <TableHead align="center">Overlap / Unmapped</TableHead>
                <TableHead numeric>Total Keseluruhan</TableHead>
                <TableHead numeric>Total QS</TableHead>
                <TableHead numeric>Total Surplus</TableHead>
                <TableHead numeric>Selisih</TableHead>
                <TableHead align="center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton
                  rows={8}
                  columns={12}
                  columnTypes={['text', 'text', 'badge', 'number', 'number', 'number', 'badge', 'number', 'number', 'number', 'number', 'badge']}
                />
              ) : data.rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} align="center" className="py-12 text-xs text-[var(--color-ink-muted)] italic">
                    Tidak ada data staging yang cocok dengan filter terpilih.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {data.rows.map((r, idx) => {
                    const ruleTooltip = buildRuleTooltip(r.rule_meta);
                    const isNegTot = Number(r.total_amount || 0) < 0;
                    const isNegQs = Number(r.total_qs || 0) < 0;
                    const isNegSpl = Number(r.total_spl || 0) < 0;
                    const isNegSel = Number(r.selisih || 0) < 0;
                    const hasSelisih = Math.abs(Number(r.selisih || 0)) > 1;

                    return (
                      <TableRow
                        key={`${r.table_name}_${r.period}_${r.currency}_${idx}`}
                        className="hover:bg-[var(--color-surface-sunken)]/50"
                      >
                        <TableCell className="text-xs">
                          <div className="flex flex-col gap-0.5" title={ruleTooltip}>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-[var(--color-ink)]">
                                {r.cedant_label}
                              </span>
                              <StrategyBadge strategy={r.strategy} />
                            </div>
                            <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                              {r.table_name}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-xs font-mono font-medium text-[var(--color-ink)] whitespace-nowrap">
                          {r.period}
                        </TableCell>

                        <TableCell align="center" className="font-mono text-xs">
                          <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-bold text-[var(--color-ink)]">
                            {r.currency}
                          </span>
                        </TableCell>

                        <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                          {Number(r.total_rows || 0).toLocaleString('en-US')}
                        </TableCell>

                        <TableCell numeric className="font-mono text-xs text-[var(--color-ink)] tabular-nums">
                          {Number(r.qs_rows || 0).toLocaleString('en-US')}
                        </TableCell>

                        <TableCell numeric className="font-mono text-xs text-[var(--color-ink)] tabular-nums">
                          {Number(r.spl_rows || 0).toLocaleString('en-US')}
                        </TableCell>

                        <TableCell align="center" className="text-xs whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 font-mono text-[10px]">
                            {r.overlap_rows > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-bold">
                                {Number(r.overlap_rows).toLocaleString('en-US')} Overlap
                              </span>
                            )}
                            {r.unmapped_rows > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border border-rose-300 dark:border-rose-700 font-bold">
                                {Number(r.unmapped_rows).toLocaleString('en-US')} Unmapped
                              </span>
                            )}
                            {r.overlap_rows === 0 && r.unmapped_rows === 0 && (
                              <span className="text-[var(--color-ink-muted)]">-</span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            isNegTot ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                          }`}
                          title={`Sumber: ${r.rule_meta?.total_source || '-'}`}
                        >
                          {formatCurrencyDecimals(r.total_amount, 2)}
                        </TableCell>

                        <TableCell
                          numeric
                          className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                            isNegQs ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(r.total_qs, 2)}
                        </TableCell>

                        <TableCell
                          numeric
                          className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                            isNegSpl ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(r.total_spl, 2)}
                        </TableCell>

                        <TableCell
                          numeric
                          className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                            hasSelisih || isNegSel
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {formatCurrencyDecimals(r.selisih, 2)}
                        </TableCell>

                        <TableCell align="center" className="whitespace-nowrap">
                          <ReconciliationStatusBadge status={r.status} />
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {currencyTotals.map((ct) => {
                    const gtTotNeg = Number(ct.total_amount || 0) < 0;
                    const gtQsNeg = Number(ct.total_qs || 0) < 0;
                    const gtSplNeg = Number(ct.total_spl || 0) < 0;
                    const gtHasSel = Math.abs(Number(ct.selisih || 0)) > 1;
                    return (
                      <TableRow
                        key={`staging_gt_${ct.currency}`}
                        className="bg-teal-50/80 dark:bg-teal-950/40 font-bold border-t-2 border-teal-500/40"
                      >
                        <TableCell colSpan={2} className="text-xs font-bold text-[#0f766e] dark:text-teal-300">
                          GRAND TOTAL ({ct.currency})
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs font-bold text-[var(--color-ink)]">
                          {ct.currency}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                          {Number(ct.total_rows || 0).toLocaleString('en-US')}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                          {Number(ct.qs_rows || 0).toLocaleString('en-US')}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                          {Number(ct.spl_rows || 0).toLocaleString('en-US')}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                          {Number(ct.overlap_rows || 0).toLocaleString('en-US')} /{' '}
                          {Number(ct.unmapped_rows || 0).toLocaleString('en-US')}
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            gtTotNeg ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(ct.total_amount, 2)}
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            gtQsNeg ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(ct.total_qs, 2)}
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            gtSplNeg ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(ct.total_spl, 2)}
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            gtHasSel ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {formatCurrencyDecimals(ct.selisih, 2)}
                        </TableCell>
                        <TableCell align="center" className="text-[11px] font-mono text-[var(--color-ink-muted)]">
                          -
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* 4. Info Banner */}
      <div className="px-4 py-3 rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60 flex items-start gap-2.5 text-xs text-[var(--color-ink-muted)]">
        <Info className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Aturan pemisahan <strong>Total Keseluruhan vs Total QS vs Total Surplus</strong> pada masing-masing tabel mentah{' '}
          <code className="font-mono">premi_*_fire</code> dikelola secara deklaratif melalui{' '}
          <code className="font-mono">CEDANT_STAGING_RULES</code> dan dapat disesuaikan kapan saja mengikuti finalisasi rumus per cedant dari tim data (termasuk cedant berlabel{' '}
          <strong className="text-amber-700 dark:text-amber-300">Auto-Detect</strong>). Arahkan kursor pada nama cedant untuk melihat kolom acuan aktual yang dipakai.
        </p>
      </div>
    </div>
  );
}
