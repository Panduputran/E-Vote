import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Layers,
  Calculator,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Filter,
  RotateCcw,
  Coins,
  TrendingUp,
  Maximize2,
  Minimize2,
  Info,
  FileText,
  ChevronDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Button,
  Badge,
  Modal,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  DropdownSelect,
  TableRowsSkeleton,
  SummaryV2KpiSkeleton,
  ChartCardSkeleton,
} from '../ui';
import {
  getValidationSoaSummary,
  peekValidationSoaSummary,
  exportValidationSoaSummaryExcel,
  getSoaStatementByTreaty,
} from '../../api/borderoApi';
import { formatCurrencyDecimals, parseStackedTreatyDisplay } from './validationConstants';
import { extractBlobErrorMessage } from '../../utils/downloadUtils';

function getCurrencySymbol(currency = 'IDR') {
  const c = String(currency || 'IDR').trim().toUpperCase();
  if (c === 'IDR') return 'Rp';
  if (c === 'USD') return '$';
  if (c === 'SGD') return 'S$';
  if (c === 'EUR') return '€';
  if (c === 'JPY') return '¥';
  if (c === 'GBP') return '£';
  return c;
}

function formatCompactCurrency(amount, currency = 'IDR') {
  const num = Number(amount || 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const prefix = getCurrencySymbol(currency);

  if (abs >= 1e12) return `${sign}${prefix} ${(abs / 1e12).toFixed(2)} T`;
  if (abs >= 1e9) return `${sign}${prefix} ${(abs / 1e9).toFixed(2)} B`;
  if (abs >= 1e6) return `${sign}${prefix} ${(abs / 1e6).toFixed(2)} M`;
  if (abs >= 1e3) return `${sign}${prefix} ${(abs / 1e3).toFixed(2)} K`;
  return `${sign}${prefix} ${abs.toFixed(2)}`;
}

function formatFullCurrency(amount, currency = 'IDR') {
  const c = String(currency || 'IDR').trim().toUpperCase();
  const num = Number(amount || 0);
  const sign = num < 0 ? '-' : '';
  const formatted = formatCurrencyDecimals(Math.abs(num), 2);
  return c === 'IDR' ? `${sign}Rp ${formatted}` : `${sign}${c} ${formatted}`;
}

function resolveAxisScale(maxValue) {
  const abs = Math.abs(Number(maxValue || 0));
  if (abs >= 1e12) return { divisor: 1e12, unitLabel: 'trillion', shortUnit: 'T' };
  if (abs >= 1e9) return { divisor: 1e9, unitLabel: 'billion', shortUnit: 'B' };
  if (abs >= 1e6) return { divisor: 1e6, unitLabel: 'million', shortUnit: 'M' };
  if (abs >= 1e3) return { divisor: 1e3, unitLabel: 'thousand', shortUnit: 'K' };
  return { divisor: 1, unitLabel: 'units', shortUnit: '' };
}

function TrendTooltipContent({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;
  const rowData = payload[0]?.payload;
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg shadow-lg p-3 text-xs space-y-1.5 min-w-[240px]">
      <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-1.5">
        <span className="font-bold text-[var(--color-ink)]">{label}</span>
        {rowData?.total_records !== undefined && (
          <span className="font-mono text-[10px] text-[var(--color-ink-muted)]">
            {Number(rowData.total_records).toLocaleString('en-US')} recs
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)]">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}:</span>
            </span>
            <div className="text-right">
              <span className="font-mono font-bold text-[var(--color-ink)] block">
                {formatCompactCurrency(entry.value, currency)}
              </span>
              <span className="font-mono text-[10px] text-[var(--color-ink-muted)] block">
                {formatFullCurrency(entry.value, currency)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ValidationSoaSummaryV2Tab({
  category = 'PREMI',
  cob = 'FIRE',
  selectedCedant = 'ALL',
  selectedPeriod = 'ALL',
  onSelectCedant,
  onSelectPeriod,
  refreshTrigger = 0,
}) {
  const [treatyType, setTreatyType] = useState('ALL'); // 'ALL' | 'QS' | 'SPL'
  const [treatyCode, setTreatyCode] = useState('ALL');
  const [selectedCurrency, setSelectedCurrency] = useState('IDR'); // Single-currency mandatory
  const [spreadingStatus, setSpreadingStatus] = useState('ALL'); // 'ALL' | 'VALID' | 'INVALID'
  const [selectedUwYear, setSelectedUwYear] = useState('ALL');
  const [trendMode, setTrendMode] = useState('GROSS_VS_RI'); // 'GROSS_VS_RI' | 'QS_VS_SPL'
  const [timeGranularity, setTimeGranularity] = useState('PERIOD'); // 'PERIOD' | 'YEAR' | 'MONTH'
  const [breakdownMode, setBreakdownMode] = useState('CEDANT'); // 'CEDANT' | 'TREATY_CODE'
  const [expandedChart, setExpandedChart] = useState(null); // null | 'LEFT' | 'RIGHT'
  const [tableDisplayMode, setTableDisplayMode] = useState('SPLIT'); // 'SPLIT' (default: QS & SPL terpisah) | 'MERGED'
  const [showMetricNotes, setShowMetricNotes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  // Modal On-Demand SOA Statement (clickhouse.statement)
  const [soaModalOpen, setSoaModalOpen] = useState(false);
  const [soaModalTreaty, setSoaModalTreaty] = useState(null);
  const [soaModalLoading, setSoaModalLoading] = useState(false);
  const [soaModalError, setSoaModalError] = useState('');
  const [soaModalData, setSoaModalData] = useState(null);
  const [soaModalCurrency, setSoaModalCurrency] = useState('ALL');

  const handleOpenSoaStatement = useCallback(async (rawCode, meta = {}) => {
    const cleanCode = String(rawCode || '').trim();
    if (!cleanCode || cleanCode.toUpperCase() === 'UNMAPPED') return;
    setSoaModalTreaty({
      code: cleanCode,
      name: meta.name || '',
      cedantName: meta.cedantName || '',
    });
    setSoaModalCurrency('ALL');
    setSoaModalError('');
    setSoaModalData(null);
    setSoaModalOpen(true);
    setSoaModalLoading(true);
    try {
      const res = await getSoaStatementByTreaty(cleanCode, 'ALL');
      if (res?.status === 'success') {
        setSoaModalData(res);
      } else {
        setSoaModalError(res?.detail || 'Gagal memuat data clickhouse.statement.');
      }
    } catch (err) {
      setSoaModalError(
        err?.response?.data?.detail || err?.message || 'Gagal mengambil data clickhouse.statement.'
      );
    } finally {
      setSoaModalLoading(false);
    }
  }, []);

  const soaModalFilteredRows = useMemo(() => {
    const allRows = Array.isArray(soaModalData?.rows) ? soaModalData.rows : [];
    if (soaModalCurrency === 'ALL') return allRows;
    return allRows.filter(
      (r) => String(r.stat_curr || '').trim().toUpperCase() === soaModalCurrency
    );
  }, [soaModalData, soaModalCurrency]);

  const [summaryData, setSummaryData] = useState({
    filter_options: {
      available_currencies: ['IDR'],
      available_treaty_codes: { ALL: [], QS: [], SPL: [] },
      treaty_code_names: {},
      available_uw_years: [],
    },
    analytics_v2: {
      currency: 'IDR',
      gross_amount: 0,
      ceded_100_amount: 0,
      ceded_100_calc_amount: 0,
      ri_share_amount: 0,
      ri_share_calc_available: false,
      ri_share_calc_amount: 0,
      qs_ri_share_calc: 0,
      surplus_ri_share_calc: 0,
      distinct_treaty_codes: 0,
      treaty_code_list: [],
      qs_amount: 0,
      surplus_amount: 0,
      os_qs_amount: 0,
      os_surplus_amount: 0,
      os_claim_amount: 0,
      ri_share_ratio_pct: 0,
      total_records: 0,
      valid_spreading_records: 0,
      invalid_spreading_records: 0,
      trend_by_period: [],
      trend_by_year: [],
      trend_by_quarter: [],
      trend_by_month: [],
      by_cedant: [],
      by_treaty_code: [],
      split_treaty_rows: [],
    },
    split_treaty_rows: [],
    items: [],
  });

  const normCategory = String(category || 'PREMI').trim().toUpperCase() || 'PREMI';
  const isClaim = normCategory === 'KLAIM';
  const total100Label = isClaim ? 'Total Incurred Claim 100%' : 'Total 100% Premium';
  const riShareShortLabel = isClaim ? 'RI Share Paid Claim' : 'RI Share Premium';
  const ratioLabel = isClaim ? 'RI Share / 100% Claim' : 'RI Share / 100% Premium';
  const reqIdRef = useRef(0);

  const fetchSummaryV2 = useCallback(async (force = false) => {
    const reqId = ++reqIdRef.current;
    const reqParams = {
      category: normCategory,
      cob,
      cedant: selectedCedant,
      period: selectedPeriod,
      uw_year: selectedUwYear,
      spreading_status: spreadingStatus,
      treaty_type: treatyType,
      treaty_code: treatyCode,
      currency: selectedCurrency || 'IDR',
    };
    const cached = !force ? peekValidationSoaSummary(reqParams) : null;
    if (!cached) {
      setLoading(true);
    }
    try {
      const res = await getValidationSoaSummary(reqParams, force);

      if (reqId !== reqIdRef.current) return;

      if (
        res?.status === 'success' &&
        (!res.category || String(res.category).trim().toUpperCase() === normCategory)
      ) {
        const nextFilterOpts = res.filter_options || {
          available_currencies: ['IDR'],
          available_treaty_codes: { ALL: [], QS: [], SPL: [] },
          treaty_code_names: {},
          available_uw_years: [],
        };
        const availCurrencies = nextFilterOpts.available_currencies?.length
          ? nextFilterOpts.available_currencies
          : ['IDR'];

        if (!availCurrencies.includes(selectedCurrency)) {
          const fallbackCurr = availCurrencies.includes('IDR') ? 'IDR' : availCurrencies[0];
          if (fallbackCurr && fallbackCurr !== selectedCurrency) {
            setSelectedCurrency(fallbackCurr);
          }
        }

        const allowedCodes = nextFilterOpts.available_treaty_codes?.[treatyType] || [];
        if (treatyCode !== 'ALL' && allowedCodes.length > 0 && !allowedCodes.includes(treatyCode)) {
          setTreatyCode('ALL');
        }

        setSummaryData({
          filter_options: nextFilterOpts,
          analytics_v2: res.analytics_v2 || {
            currency: selectedCurrency || 'IDR',
            gross_amount: 0,
            ceded_100_amount: 0,
            ceded_100_calc_amount: 0,
            ri_share_amount: 0,
            qs_amount: 0,
            surplus_amount: 0,
            os_qs_amount: 0,
            os_surplus_amount: 0,
            os_claim_amount: 0,
            ri_share_ratio_pct: 0,
            total_records: 0,
            valid_spreading_records: 0,
            invalid_spreading_records: 0,
            trend_by_period: [],
            trend_by_year: [],
            trend_by_quarter: [],
            trend_by_month: [],
            by_cedant: [],
            by_treaty_code: [],
            split_treaty_rows: [],
          },
          split_treaty_rows: Array.isArray(res.split_treaty_rows) ? res.split_treaty_rows : [],
          items: Array.isArray(res.items) ? res.items : [],
        });
      }
    } catch {
      // Preserve last loaded state on transient network errors
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    normCategory,
    cob,
    selectedCedant,
    selectedPeriod,
    selectedUwYear,
    spreadingStatus,
    treatyType,
    treatyCode,
    selectedCurrency,
  ]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchSummaryV2(refreshTrigger > 0);
      }
    });
    return () => {
      ignore = true;
      reqIdRef.current += 1;
    };
  }, [fetchSummaryV2, normCategory, refreshTrigger]);

  const handleTreatyTypeChange = (nextType) => {
    setTreatyType(nextType);
    const allowedCodes = summaryData.filter_options?.available_treaty_codes?.[nextType] || [];
    if (treatyCode !== 'ALL' && !allowedCodes.includes(treatyCode)) {
      setTreatyCode('ALL');
    }
  };

  const handleResetFilters = () => {
    if (onSelectCedant) onSelectCedant('ALL');
    if (onSelectPeriod) onSelectPeriod('ALL');
    setTreatyType('ALL');
    setTreatyCode('ALL');
    setSelectedCurrency('IDR');
    setSpreadingStatus('ALL');
    setSelectedUwYear('ALL');
  };

  const handleExportExcel = async () => {
    setExporting(true);
    setExportError('');
    try {
      await exportValidationSoaSummaryExcel({
        category: normCategory,
        cob,
        cedant: selectedCedant,
        period: selectedPeriod,
        uw_year: selectedUwYear,
        spreading_status: spreadingStatus,
        treaty_type: treatyType,
        treaty_code: treatyCode,
        currency: selectedCurrency || 'IDR',
      });
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Gagal mengekspor laporan SOA Summary V2.'
      );
      setExportError(msg);
    } finally {
      setExporting(false);
    }
  };

  const treatyCodeOptions = useMemo(() => {
    const codes = summaryData.filter_options?.available_treaty_codes?.[treatyType] || [];
    const codeNames = summaryData.filter_options?.treaty_code_names || {};
    return [
      { value: 'ALL', label: 'All Treaty Codes' },
      ...codes.map((code) => ({
        value: code,
        label: codeNames[code] ? `${code} — ${codeNames[code]}` : code,
      })),
    ];
  }, [summaryData.filter_options, treatyType]);

  const currencyOptions = useMemo(() => {
    const list = summaryData.filter_options?.available_currencies?.length
      ? summaryData.filter_options.available_currencies
      : ['IDR'];
    return list.map((c) => ({ value: c, label: c }));
  }, [summaryData.filter_options]);

  const uwYearOptions = useMemo(() => {
    const yrs = summaryData.filter_options?.available_uw_years || [];
    return [
      { value: 'ALL', label: 'All UW Years' },
      ...yrs.map((yr) => ({ value: String(yr), label: `UW Year ${yr}` })),
    ];
  }, [summaryData.filter_options]);

  const v2 = summaryData.analytics_v2;
  // Prioritaskan selectedCurrency agar seluruh unit subtitle/kartu langsung bereaksi saat currency diubah (IDR -> USD, dll.)
  const activeCurrency = selectedCurrency || v2.currency || 'IDR';
  const ceded100Amt = Number(v2.ceded_100_amount || 0);
  const ceded100CalcAmt = Number(v2.ceded_100_calc_amount || 0);
  const cededCalcDiff = ceded100Amt - ceded100CalcAmt;
  const cededCalcDiffAbs = Math.abs(cededCalcDiff);
  const riShareAmt = Number(v2.ri_share_amount || 0);
  const riShareCalcAvailable = Boolean(v2.ri_share_calc_available);
  const riShareCalcAmt = Number(v2.ri_share_calc_amount || 0);
  const riShareCalcDiff = riShareAmt - riShareCalcAmt;
  const riShareCalcDiffAbs = Math.abs(riShareCalcDiff);

  const distinctTreatyCodes = Number(v2.distinct_treaty_codes || 0);
  const treatyCodeList = useMemo(
    () => (Array.isArray(v2.treaty_code_list) ? v2.treaty_code_list : []),
    [v2.treaty_code_list]
  );
  const treatyCodesTooltip = useMemo(() => {
    if (!treatyCodeList.length) return 'Belum ada kode treaty pada filter aktif';
    const extra = distinctTreatyCodes - treatyCodeList.length;
    return extra > 0
      ? `${treatyCodeList.join(', ')} (+${extra} lainnya)`
      : treatyCodeList.join(', ');
  }, [treatyCodeList, distinctTreatyCodes]);
  const treatyCodeSublabel =
    distinctTreatyCodes === 0
      ? 'Belum ada kode treaty'
      : distinctTreatyCodes <= 3 && treatyCodeList.length > 0
      ? treatyCodeList.join(', ')
      : `Gabungan ${distinctTreatyCodes} Treaty Code`;

  const trendData = useMemo(() => {
    if (timeGranularity === 'YEAR') {
      return v2.trend_by_year || [];
    }
    if (timeGranularity === 'MONTH') {
      return v2.trend_by_month || [];
    }
    return (v2.trend_by_quarter?.length ? v2.trend_by_quarter : v2.trend_by_period) || [];
  }, [timeGranularity, v2]);

  const cedantBreakdown = useMemo(() => v2.by_cedant || [], [v2.by_cedant]);
  const treatyBreakdown = useMemo(() => v2.by_treaty_code || [], [v2.by_treaty_code]);

  const maxTrendVal = useMemo(() => {
    let maxV = 0;
    trendData.forEach((pt) => {
      if (trendMode === 'GROSS_VS_RI') {
        maxV = Math.max(maxV, Math.abs(Number(pt.gross_amount || 0)), Math.abs(Number(pt.ri_share_amount || 0)));
      } else {
        maxV = Math.max(maxV, Math.abs(Number(pt.qs_amount || 0)), Math.abs(Number(pt.surplus_amount || 0)));
      }
    });
    return maxV;
  }, [trendData, trendMode]);

  const chartScale = useMemo(() => resolveAxisScale(maxTrendVal), [maxTrendVal]);

  const horizontalList = breakdownMode === 'CEDANT' ? cedantBreakdown : treatyBreakdown;
  const maxHorizontalVal = useMemo(() => {
    if (!horizontalList.length) return 1;
    return Math.max(...horizontalList.map((r) => Math.abs(Number(r.ri_share_amount || 0))), 1);
  }, [horizontalList]);

  const validSpreadPct =
    v2.total_records > 0
      ? ((v2.valid_spreading_records / v2.total_records) * 100).toFixed(1)
      : '0.0';

  const hasActiveFilter =
    selectedCedant !== 'ALL' ||
    selectedPeriod !== 'ALL' ||
    treatyType !== 'ALL' ||
    treatyCode !== 'ALL' ||
    selectedCurrency !== 'IDR' ||
    spreadingStatus !== 'ALL' ||
    selectedUwYear !== 'ALL';

  const activeSplitRows = useMemo(() => {
    const src = v2.split_treaty_rows?.length ? v2.split_treaty_rows : summaryData.split_treaty_rows || [];
    return src.filter((r) => String(r.currency || 'IDR').toUpperCase() === activeCurrency);
  }, [v2.split_treaty_rows, summaryData.split_treaty_rows, activeCurrency]);

  const activeMergedRows = useMemo(() => {
    return (summaryData.items || []).filter(
      (r) => String(r.currency || 'IDR').toUpperCase() === activeCurrency
    );
  }, [summaryData.items, activeCurrency]);

  const activeTableRows = tableDisplayMode === 'SPLIT' ? activeSplitRows : activeMergedRows;

  return (
    <div className="space-y-5">
      {exportError && (
        <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      {/* 1. Streamlined 2-Row Filter Bar */}
      <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-surface)] border border-[var(--color-line)] space-y-3">
        {/* Baris 1: Primary Filters + Action Buttons sejajar rapi */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
            {/* Type Treaty */}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                Type Treaty
              </span>
              <DropdownSelect
                value={treatyType}
                onChange={handleTreatyTypeChange}
                options={[
                  { value: 'ALL', label: 'All (QS & SPL)' },
                  { value: 'QS', label: 'QS (Quota Share)' },
                  { value: 'SPL', label: 'SPL (Surplus)' },
                  { value: 'BOTH', label: 'BOTH (QS & SPL)' },
                ]}
                className="w-full"
              />
            </div>

            {/* Treaty Code */}
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                  Treaty Code
                </span>
                {treatyCode !== 'ALL' && treatyCode !== 'UNMAPPED' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenSoaStatement(treatyCode, {
                        name: summaryData.filter_options?.treaty_code_names?.[treatyCode] || '',
                      })
                    }
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[10px] font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand)]/15 cursor-pointer transition-colors"
                    title="Lihat data clickhouse.statement"
                  >
                    <FileText className="w-2.5 h-2.5" />
                    <span>SOA</span>
                  </button>
                )}
              </div>
              <DropdownSelect
                value={treatyCode}
                onChange={setTreatyCode}
                options={treatyCodeOptions}
                className="w-full"
              />
            </div>

            {/* Currency (Single-Currency Only — Default IDR) */}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[11px] font-semibold text-[var(--color-brand)]">
                Currency
              </span>
              <DropdownSelect
                value={activeCurrency}
                onChange={setSelectedCurrency}
                options={currencyOptions}
                className="w-full"
              />
            </div>

            {/* UW Year */}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                Underwriting Year
              </span>
              <DropdownSelect
                value={selectedUwYear}
                onChange={setSelectedUwYear}
                options={uwYearOptions}
                className="w-full"
              />
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center gap-2 self-end flex-wrap shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetFilters}
              icon={RotateCcw}
              disabled={!hasActiveFilter}
            >
              Reset
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchSummaryV2(true)}
              icon={RefreshCw}
              loading={loading}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportExcel}
              icon={Download}
              loading={exporting}
            >
              Export (.xlsx)
            </Button>
          </div>
        </div>

        {/* Baris 2: Compact Spreading Filter Strip + Inline Info Tooltip */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--color-line)]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)] inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[var(--color-brand)]" />
              <span>Validasi Spreading:</span>
            </span>
            <div
              className="inline-flex items-center p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] gap-0.5"
              role="group"
              aria-label="Filter Validasi Spreading"
            >
              <button
                type="button"
                onClick={() => setSpreadingStatus('ALL')}
                className={`px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  spreadingStatus === 'ALL'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/70'
                }`}
              >
                Semua Data
              </button>
              <button
                type="button"
                onClick={() => setSpreadingStatus('VALID')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  spreadingStatus === 'VALID'
                    ? 'bg-[var(--color-valid)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-valid)] hover:bg-[var(--color-surface)]/70'
                }`}
                title="Baris yang lolos validasi Spreading of Risk & Limit Treaty (Valid Share)"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valid Share</span>
              </button>
              <button
                type="button"
                onClick={() => setSpreadingStatus('INVALID')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  spreadingStatus === 'INVALID'
                    ? 'bg-[var(--color-danger)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-surface)]/70'
                }`}
                title="Baris yang perlu rekonsiliasi Spreading of Risk & Limit Treaty (Invalid Share)"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Invalid Share</span>
              </button>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 text-[11px] text-[var(--color-ink-muted)]"
            title="Filter ini memeriksa kesesuaian Spreading of Risk & Limit Treaty (QS/SPL) beserta status override manual."
          >
            <Info className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
            <span className="hidden sm:inline">Spreading of Risk &amp; Limit Treaty (QS/SPL) + override</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] font-mono text-[10px] font-bold">
              {activeCurrency} View
            </span>
          </div>
        </div>
      </div>

      {/* 2. Baris Kartu KPI Utama (Hierarchy: Brand Hero Overview Row 1 + 4 Financial Cards Row 2) */}
      {loading ? (
        <SummaryV2KpiSkeleton />
      ) : isClaim ? (
        <div className="space-y-4 saas-tab-enter">
          {/* Baris 1: 3 Kartu Overview Utama */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Total Incurred Claim 100% (Solid Brand Blue Hero — Identical to Analytics) */}
            <div className="bg-[var(--color-brand)] border border-[var(--color-brand)] text-white rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-sky-100 block">
                    {total100Label}
                  </span>
                  <div
                    className="text-2xl font-bold font-mono tabular-nums text-white tracking-tight"
                    title={formatFullCurrency(v2.gross_amount, activeCurrency)}
                  >
                    {formatCompactCurrency(v2.gross_amount, activeCurrency)}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-white/15 flex items-center justify-center text-white">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-white/15">
                <span className="text-[11px] font-mono text-white/95 block truncate">
                  {formatFullCurrency(v2.gross_amount, activeCurrency)}
                </span>
                <span className="text-[11px] text-sky-100/85 block">
                  Deduplicated via SUMMARY_FLAG_CLAIM = 1 ({activeCurrency})
                </span>
              </div>
            </div>

            {/* 2. Jumlah Treaty Code */}
            <div
              className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5"
              title={treatyCodesTooltip}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    Jumlah Treaty Code
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] tracking-tight">
                    {distinctTreatyCodes.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-brand)]">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-[var(--color-line)]/70">
                <span
                  className="text-[11px] font-mono font-semibold text-[var(--color-ink)] block truncate"
                  title={treatyCodesTooltip}
                >
                  {treatyCodeSublabel}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Kode treaty unik aktif ({activeCurrency})
                </span>
              </div>
            </div>

            {/* 3. Total Records (MetricTile-style Valid Spreading Proportion Bar) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    Total Records
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] tracking-tight">
                    {Number(v2.total_records || 0).toLocaleString('en-US')}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-brand)]">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--color-ink-muted)]">
                    <strong className="text-[var(--color-valid)]">
                      {Number(v2.valid_spreading_records || 0).toLocaleString('en-US')}
                    </strong>{' '}
                    Valid ·{' '}
                    <strong className="text-[var(--color-danger)]">
                      {Number(v2.invalid_spreading_records || 0).toLocaleString('en-US')}
                    </strong>{' '}
                    Invalid
                  </span>
                  <span className="font-semibold text-[var(--color-valid)]">{validSpreadPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--color-valid)] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(validSpreadPct) || 0))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Baris 2: 4 Kartu Finansial Klaim */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 4. Paid Claims — Reins Share */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    Paid Claims (Reins Share)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      Number(v2.paid_reins_amount || 0) < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                    title={formatFullCurrency(Number(v2.paid_reins_amount || 0), activeCurrency)}
                  >
                    {formatCompactCurrency(Number(v2.paid_reins_amount || 0), activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-claim-soft)] text-[var(--color-claim)] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(Number(v2.paid_reins_amount || 0), activeCurrency)}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  100% Ceded Paid Reins Share
                </span>
              </div>
            </div>

            {/* 5. O/S Claims — Reins Share */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    O/S Claims (Reins Share)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      Number(v2.os_reins_amount || 0) < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                    title={formatFullCurrency(Number(v2.os_reins_amount || 0), activeCurrency)}
                  >
                    {formatCompactCurrency(Number(v2.os_reins_amount || 0), activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-claim-soft)] text-[var(--color-claim)] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(Number(v2.os_reins_amount || 0), activeCurrency)}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Outstanding 100% Ceded
                </span>
              </div>
            </div>

            {/* 6. RI Share Paid Claim (Indore Share) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-brand-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--color-brand)] block">
                    RI Share Paid (Indore)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      Number(v2.ri_share_amount || 0) < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-brand)]'
                    }`}
                    title={formatFullCurrency(v2.ri_share_amount, activeCurrency)}
                  >
                    {formatCompactCurrency(v2.ri_share_amount, activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(v2.ri_share_amount, activeCurrency)}
                </span>
                <div
                  className="px-2.5 py-1 rounded-md bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[10px] font-mono font-semibold text-[var(--color-brand)] flex items-center justify-between gap-1.5 flex-wrap"
                  title={`QS: ${formatFullCurrency(v2.qs_amount, activeCurrency)} | SPL: ${formatFullCurrency(v2.surplus_amount, activeCurrency)}`}
                >
                  <span>QS: {formatCompactCurrency(v2.qs_amount, activeCurrency)}</span>
                  <span className="opacity-45">|</span>
                  <span>SPL: {formatCompactCurrency(v2.surplus_amount, activeCurrency)}</span>
                </div>
              </div>
            </div>

            {/* 7. O/S Claim Indore Share */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-claim-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--color-claim)] block">
                    O/S Claim (Indore)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      Number(v2.os_claim_amount || 0) < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-claim)]'
                    }`}
                    title={formatFullCurrency(Number(v2.os_claim_amount || 0), activeCurrency)}
                  >
                    {formatCompactCurrency(Number(v2.os_claim_amount || 0), activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-claim-soft)] text-[var(--color-claim)] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <span
                  className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate"
                  title={`Total Indore Share (Paid + O/S): ${formatFullCurrency(
                    Number(v2.total_incurred_share_amount ?? (Number(v2.ri_share_amount || 0) + Number(v2.os_claim_amount || 0))),
                    activeCurrency
                  )}`}
                >
                  Total Paid + O/S: {formatCompactCurrency(
                    Number(v2.total_incurred_share_amount ?? (Number(v2.ri_share_amount || 0) + Number(v2.os_claim_amount || 0))),
                    activeCurrency
                  )}
                </span>
                <div
                  className="px-2.5 py-1 rounded-md bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[10px] font-mono font-semibold text-[var(--color-ink)] flex items-center justify-between gap-1.5 flex-wrap"
                  title={`O/S QS: ${formatFullCurrency(Number(v2.os_qs_amount || 0), activeCurrency)} | O/S SPL: ${formatFullCurrency(Number(v2.os_surplus_amount || 0), activeCurrency)}`}
                >
                  <span>O/S QS: {formatCompactCurrency(Number(v2.os_qs_amount || 0), activeCurrency)}</span>
                  <span className="text-[var(--color-ink-faint)]">|</span>
                  <span>O/S SPL: {formatCompactCurrency(Number(v2.os_surplus_amount || 0), activeCurrency)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Methodology Guide Bar (Above-the-Fold Friendly) */}
          <div className="rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMetricNotes((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                <span>Panduan Metrik Klaim (Total Incurred 100%, Reins Share &amp; Indore Share)</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${showMetricNotes ? 'rotate-180' : ''}`}
              />
            </button>
            {showMetricNotes && (
              <div className="px-4 pb-3.5 pt-1 border-t border-[var(--color-line)]/70 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                <span>
                  <strong className="text-[var(--color-ink)]">Total Incurred 100%</strong> = nilai klaim 100% ter-deduplikasi lintas layer QS/Surplus menggunakan penanda <span className="font-mono">SUMMARY_FLAG_CLAIM = 1</span>.
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">Reins Share</strong> = total porsi klaim reasuransi panel 100% Ceded (<span className="font-mono">PAID / OS CLAIMS REINS SHARE</span>).
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">Indore Share (Paid &amp; O/S)</strong> = porsi kewajiban klaim Indonesia Re yang terbayar (Paid) dan cadangan outstanding (O/S) lintas seluruh baris QS &amp; Surplus.
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 saas-tab-enter">
          {/* Baris 1: 3 Kartu Overview Utama */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Total 100% Premium (Solid Brand Blue Hero — Identical to Analytics) */}
            <div className="bg-[var(--color-brand)] border border-[var(--color-brand)] text-white rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-sky-100 block">
                    Total 100% Premium
                  </span>
                  <div
                    className="text-2xl font-bold font-mono tabular-nums text-white tracking-tight"
                    title={formatFullCurrency(v2.gross_amount, activeCurrency)}
                  >
                    {formatCompactCurrency(v2.gross_amount, activeCurrency)}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-white/15 flex items-center justify-center text-white">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-white/15">
                <span className="text-[11px] font-mono text-white/95 block truncate">
                  {formatFullCurrency(v2.gross_amount, activeCurrency)}
                </span>
                <span className="text-[11px] text-sky-100/85 block">
                  100% PREMIUM Deduplicated ({activeCurrency})
                </span>
              </div>
            </div>

            {/* 2. Jumlah Treaty Code */}
            <div
              className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5"
              title={treatyCodesTooltip}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    Jumlah Treaty Code
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] tracking-tight">
                    {distinctTreatyCodes.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-brand)]">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-[var(--color-line)]/70">
                <span
                  className="text-[11px] font-mono font-semibold text-[var(--color-ink)] block truncate"
                  title={treatyCodesTooltip}
                >
                  {treatyCodeSublabel}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Kode treaty unik aktif ({activeCurrency})
                </span>
              </div>
            </div>

            {/* 3. Total Records (MetricTile-style Valid Spreading Proportion Bar) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    Total Records
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] tracking-tight">
                    {Number(v2.total_records || 0).toLocaleString('en-US')}
                  </div>
                </div>
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-brand)]">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--color-ink-muted)]">
                    <strong className="text-[var(--color-valid)]">
                      {Number(v2.valid_spreading_records || 0).toLocaleString('en-US')}
                    </strong>{' '}
                    Valid ·{' '}
                    <strong className="text-[var(--color-danger)]">
                      {Number(v2.invalid_spreading_records || 0).toLocaleString('en-US')}
                    </strong>{' '}
                    Invalid
                  </span>
                  <span className="font-semibold text-[var(--color-valid)]">{validSpreadPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--color-valid)] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(validSpreadPct) || 0))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Baris 2: 4 Kartu Perbandingan Bordero vs Formula */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 4. 100% Ceded Premium (Bordero) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    100% Ceded (Bordero)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      ceded100Amt < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                    title={formatFullCurrency(ceded100Amt, activeCurrency)}
                  >
                    {formatCompactCurrency(ceded100Amt, activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-claim-soft)] text-[var(--color-claim)] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(ceded100Amt, activeCurrency)}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Sumber: File Bordero Cedant
                </span>
              </div>
            </div>

            {/* 5. 100% Ceded Premium (Calc) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)] block">
                    100% Ceded (Calc)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      ceded100CalcAmt < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                    title={formatFullCurrency(ceded100CalcAmt, activeCurrency)}
                  >
                    {formatCompactCurrency(ceded100CalcAmt, activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-claim-soft)] text-[var(--color-claim)] flex items-center justify-center">
                  <Calculator className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(ceded100CalcAmt, activeCurrency)}
                </span>
                <div
                  className={`px-2 py-1 rounded-md border text-[10px] font-mono font-semibold truncate ${
                    cededCalcDiffAbs <= 1
                      ? 'bg-[var(--color-valid-soft)] border-[var(--color-valid)]/25 text-[var(--color-valid)]'
                      : 'bg-[var(--color-warning-soft)] border-[var(--color-warning)]/30 text-[var(--color-warning)]'
                  }`}
                  title={`Selisih Bordero − Calc: ${formatFullCurrency(cededCalcDiff, activeCurrency)}`}
                >
                  Δ vs Bordero: {formatFullCurrency(cededCalcDiff, activeCurrency)}
                </div>
              </div>
            </div>

            {/* 6. RI Share Premium (Bordero) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-brand-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--color-brand)] block">
                    RI Share (Bordero)
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                      riShareAmt < 0
                        ? 'text-[var(--color-danger)]'
                        : 'text-[var(--color-brand)]'
                    }`}
                    title={formatFullCurrency(riShareAmt, activeCurrency)}
                  >
                    {formatCompactCurrency(riShareAmt, activeCurrency)}
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                  {formatFullCurrency(riShareAmt, activeCurrency)}
                </span>
                <div
                  className="px-2.5 py-1 rounded-md bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[10px] font-mono font-semibold text-[var(--color-brand)] flex items-center justify-between gap-1.5 flex-wrap"
                  title={`QS: ${formatFullCurrency(v2.qs_amount, activeCurrency)} | SPL: ${formatFullCurrency(v2.surplus_amount, activeCurrency)}`}
                >
                  <span>QS: {formatCompactCurrency(v2.qs_amount, activeCurrency)}</span>
                  <span className="opacity-45">|</span>
                  <span>SPL: {formatCompactCurrency(v2.surplus_amount, activeCurrency)}</span>
                </div>
              </div>
            </div>

            {/* 7. RI Share Premium (Calc) */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-brand-line)] rounded-[var(--radius-surface)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--color-premi)] block">
                    RI Share (Calc)
                  </span>
                  {riShareCalcAvailable ? (
                    <div
                      className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                        riShareCalcAmt < 0
                          ? 'text-[var(--color-danger)]'
                          : 'text-[var(--color-ink)]'
                      }`}
                      title={formatFullCurrency(riShareCalcAmt, activeCurrency)}
                    >
                      {formatCompactCurrency(riShareCalcAmt, activeCurrency)}
                    </div>
                  ) : (
                    <div className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink-muted)] tracking-tight">
                      —
                    </div>
                  )}
                </div>
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-premi-soft)] text-[var(--color-premi)] flex items-center justify-center">
                  <Calculator className="w-4 h-4" />
                </div>
              </div>
              {riShareCalcAvailable ? (
                <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                  <span className="text-[11px] font-mono text-[var(--color-ink-muted)] block truncate">
                    {formatFullCurrency(riShareCalcAmt, activeCurrency)}
                  </span>
                  <div
                    className={`px-2 py-1 rounded-md border text-[10px] font-mono font-semibold truncate ${
                      riShareCalcDiffAbs <= 1
                        ? 'bg-[var(--color-valid-soft)] border-[var(--color-valid)]/25 text-[var(--color-valid)]'
                        : 'bg-[var(--color-warning-soft)] border-[var(--color-warning)]/30 text-[var(--color-warning)]'
                    }`}
                    title={`Selisih Bordero − Calc: ${formatFullCurrency(riShareCalcDiff, activeCurrency)} | QS Calc: ${formatFullCurrency(v2.qs_ri_share_calc, activeCurrency)} | SPL Calc: ${formatFullCurrency(v2.surplus_ri_share_calc, activeCurrency)}`}
                  >
                    Δ vs Bordero: {formatFullCurrency(riShareCalcDiff, activeCurrency)}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 pt-2 border-t border-[var(--color-line)]/70">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[10px] font-semibold text-[var(--color-ink-muted)]">
                    Menunggu kolom DB
                  </span>
                  <span className="text-[11px] text-[var(--color-ink-muted)] block">
                    Aktif otomatis saat kolom formula tersedia
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible Methodology Guide Bar (Above-the-Fold Friendly) */}
          <div className="rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMetricNotes((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                <span>Panduan Perbandingan Nilai (Bordero vs Calc &amp; Δ Selisih)</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${showMetricNotes ? 'rotate-180' : ''}`}
              />
            </button>
            {showMetricNotes && (
              <div className="px-4 pb-3.5 pt-1 border-t border-[var(--color-line)]/70 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                <span>
                  <strong className="text-[var(--color-ink)]">(Bordero)</strong> = nilai asli yang dilaporkan pada file bordero cedant (<span className="font-mono">PREMI 100% CEDED PREMIUM</span> / <span className="font-mono">TOTAL RI SHARE</span>).
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">(Calc)</strong> = hasil perhitungan ulang otomatis oleh sistem (<span className="font-mono">PREMI 100% CEDED PREMIUM CALC</span> / <span className="font-mono">PREMIUM INDORE SHARE CALC</span>).
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">Δ vs Bordero</strong> = selisih antara nilai bordero asli dan hasil perhitungan sistem untuk mendeteksi deviasi premi/share.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Baris 2 Grafik Utama Berdampingan (De-crowded Headers & Contribution %) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Grafik Kiri: Trend (Quarterly/Period, Yearly Recap, Monthly) */}
        <div
          className={`bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-3.5 ${
            expandedChart === 'LEFT' ? 'xl:col-span-2' : ''
          }`}
        >
          {/* Row 1: Title + Expand Button */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--color-ink)]">
                {timeGranularity === 'YEAR'
                  ? isClaim
                    ? 'Yearly claim trend recap'
                    : 'Yearly premium trend recap'
                  : timeGranularity === 'MONTH'
                  ? isClaim
                    ? 'Monthly claim trend'
                    : 'Monthly premium trend'
                  : isClaim
                  ? 'Period (Quarterly) claim trend'
                  : 'Period (Quarterly) premium trend'}
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                {activeCurrency} {chartScale.unitLabel} ·{' '}
                {timeGranularity === 'YEAR' ? 'Annual Recap' : timeGranularity === 'MONTH' ? 'Monthly Series' : 'Quarterly Series'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setExpandedChart((prev) => (prev === 'LEFT' ? null : 'LEFT'))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] text-[11px] font-semibold text-[var(--color-ink-muted)] transition-colors cursor-pointer shrink-0"
              title={expandedChart === 'LEFT' ? 'Perkecil grafik kembali ke 2 kolom' : 'Perbesar grafik ke lebar penuh (Full Width)'}
            >
              {expandedChart === 'LEFT' ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Expand</span>
                </>
              )}
            </button>
          </div>

          {/* Row 2: Clean Control Bar (Granularity Left | Series & Legend Right) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--color-line)]/70">
            <div className="inline-flex items-center p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px]">
              <button
                type="button"
                onClick={() => setTimeGranularity('PERIOD')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  timeGranularity === 'PERIOD'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-line)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Period (Q)
              </button>
              <button
                type="button"
                onClick={() => setTimeGranularity('YEAR')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  timeGranularity === 'YEAR'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-line)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Year
              </button>
              <button
                type="button"
                onClick={() => setTimeGranularity('MONTH')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  timeGranularity === 'MONTH'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-line)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Monthly
              </button>
            </div>

            <div className="inline-flex items-center p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px]">
              <button
                type="button"
                onClick={() => setTrendMode('GROSS_VS_RI')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  trendMode === 'GROSS_VS_RI'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {isClaim ? '100% vs RI Share' : '100% vs RI Share'}
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('QS_VS_SPL')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  trendMode === 'QS_VS_SPL'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                QS vs Surplus
              </button>
            </div>
          </div>

          {/* Inline Legend */}
          <div className="flex items-center justify-end gap-4 text-[11px] text-[var(--color-ink-muted)]">
            {trendMode === 'GROSS_VS_RI' ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-claim)]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#17365D]" />
                  <span>{total100Label}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-brand)]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0664D0]" />
                  <span>{riShareShortLabel}</span>
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-brand)]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0664D0]" />
                  <span>Quota Share (QS)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-series-4)]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#60A5FA]" />
                  <span>Surplus (SPL)</span>
                </span>
              </>
            )}
          </div>

          <div className={`${expandedChart === 'LEFT' ? 'h-96' : 'h-72'} w-full transition-all`}>
            {loading ? (
              <ChartCardSkeleton height={expandedChart === 'LEFT' ? 384 : 288} bars={7} variant="bar" />
            ) : trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--color-ink-muted)] italic border border-dashed border-[var(--color-line)] rounded-lg px-4 text-center">
                {timeGranularity === 'MONTH'
                  ? 'Tidak ada data periode bulanan (JAN–DES) pada filter saat ini — silakan gunakan By Period (Q) atau By Year.'
                  : 'Tidak ada data tren periode untuk filter aktif.'}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={trendData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 8 }}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-line)"
                    vertical={false}
                    opacity={0.65}
                  />
                  <XAxis
                    dataKey="period"
                    tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--color-line)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (Number(v || 0) / chartScale.divisor).toFixed(1)}
                    width={48}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--color-surface-sunken)', opacity: 0.45 }}
                    content={<TrendTooltipContent currency={activeCurrency} />}
                  />
                  {trendMode === 'GROSS_VS_RI' ? (
                    <>
                      <Bar
                        isAnimationActive={true}
                        animationDuration={500}
                        animationEasing="ease-out"
                        dataKey="gross_amount"
                        name={total100Label}
                        fill="#17365D"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={expandedChart === 'LEFT' ? 38 : 28}
                      />
                      <Bar
                        isAnimationActive={true}
                        animationDuration={500}
                        animationEasing="ease-out"
                        dataKey="ri_share_amount"
                        name={riShareShortLabel}
                        fill="#0664D0"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={expandedChart === 'LEFT' ? 38 : 28}
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        isAnimationActive={true}
                        animationDuration={500}
                        animationEasing="ease-out"
                        dataKey="qs_amount"
                        name="Quota Share (QS)"
                        fill="#0664D0"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={expandedChart === 'LEFT' ? 38 : 28}
                      />
                      <Bar
                        isAnimationActive={true}
                        animationDuration={500}
                        animationEasing="ease-out"
                        dataKey="surplus_amount"
                        name="Surplus (SPL)"
                        fill="#60A5FA"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={expandedChart === 'LEFT' ? 38 : 28}
                      />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Grafik Kanan: Horizontal Progress Bar Chart (RI share by cedant / by treaty code) */}
        <div
          className={`bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-4 ${
            expandedChart === 'RIGHT' ? 'xl:col-span-2' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-[var(--color-ink)]">
                {breakdownMode === 'CEDANT'
                  ? isClaim
                    ? 'RI share paid claim by cedant'
                    : 'RI share premium by cedant'
                  : isClaim
                  ? 'RI share paid claim by treaty code'
                  : 'RI share premium by treaty code'}
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                Currency: <strong className="font-mono text-[var(--color-ink)]">{activeCurrency}</strong> ·{' '}
                {selectedPeriod === 'ALL' ? 'All periods' : `Period: ${selectedPeriod}`} · Klik baris untuk memfilter
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px]">
                <button
                  type="button"
                  onClick={() => setBreakdownMode('CEDANT')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                    breakdownMode === 'CEDANT'
                      ? 'bg-[var(--color-brand)] text-white'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  By Cedant
                </button>
                <button
                  type="button"
                  onClick={() => setBreakdownMode('TREATY_CODE')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                    breakdownMode === 'TREATY_CODE'
                      ? 'bg-[var(--color-brand)] text-white'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  By Treaty Code
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExpandedChart((prev) => (prev === 'RIGHT' ? null : 'RIGHT'))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] text-[11px] font-semibold text-[var(--color-ink-muted)] transition-colors cursor-pointer"
                title={expandedChart === 'RIGHT' ? 'Perkecil panel kembali ke 2 kolom' : 'Perbesar panel ke lebar penuh (Full Width)'}
              >
                {expandedChart === 'RIGHT' ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Collapse</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Expand</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className={`flex-1 ${expandedChart === 'RIGHT' ? 'max-h-[480px]' : 'max-h-[310px]'} overflow-y-auto pr-1 space-y-2.5`}>
            {loading ? (
              <ChartCardSkeleton height={expandedChart === 'RIGHT' ? 384 : 288} bars={6} variant="horizontal-bars" />
            ) : horizontalList.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[var(--color-ink-muted)] italic border border-dashed border-[var(--color-line)] rounded-lg">
                {`Tidak ada data kontribusi (${activeCurrency}) untuk filter aktif.`}
              </div>
            ) : (
              horizontalList.map((row, idx) => {
                const riAmt = Number(row.ri_share_amount || 0);
                const absRiAmt = Math.abs(riAmt);
                const isNegative = riAmt < 0;
                const widthPct = maxHorizontalVal > 0 ? Math.max((absRiAmt / maxHorizontalVal) * 100, absRiAmt > 0 ? 2 : 0) : 0;
                const totalShareAbs = Math.abs(Number(v2.ri_share_amount || 0));
                const sharePct = totalShareAbs > 0 ? ((absRiAmt / totalShareAbs) * 100).toFixed(1) : '0.0';
                const isRowSelected =
                  breakdownMode === 'CEDANT'
                    ? selectedCedant === row.cedant_code
                    : treatyCode === row.treaty_code;

                const primaryLabel =
                  breakdownMode === 'CEDANT'
                    ? row.cedant_name || row.cedant_code
                    : `${row.treaty_code} (${row.treaty_type})`;
                const secondaryLabel =
                  breakdownMode === 'CEDANT'
                    ? row.cedant_code
                    : `${row.cedant_code} · ${row.treaty_name || ''}`;

                return (
                  <button
                    key={`${breakdownMode}_${row.cedant_code}_${row.treaty_code || ''}_${idx}`}
                    type="button"
                    onClick={() => {
                      if (breakdownMode === 'CEDANT') {
                        if (onSelectCedant) {
                          onSelectCedant(selectedCedant === row.cedant_code ? 'ALL' : row.cedant_code);
                        }
                      } else {
                        const targetCode = row.treaty_code;
                        if (targetCode && targetCode !== 'UNMAPPED') {
                          setTreatyCode((prev) => (prev === targetCode ? 'ALL' : targetCode));
                        }
                      }
                    }}
                    title={`Share: ${sharePct}% | QS: ${formatFullCurrency(row.qs_amount, activeCurrency)} | SPL: ${formatFullCurrency(row.surplus_amount, activeCurrency)} | ${Number(row.total_records || 0).toLocaleString('en-US')} records`}
                    className={`w-full grid grid-cols-12 items-center gap-3 px-2.5 py-2 rounded-[var(--radius-control)] text-left transition-colors cursor-pointer border ${
                      isRowSelected
                        ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]'
                        : 'border-transparent hover:bg-[var(--color-surface-sunken)]/70 hover:border-[var(--color-line)]'
                    }`}
                  >
                    <div className="col-span-5 min-w-0">
                      <span className="text-xs font-semibold text-[var(--color-ink)] block truncate">
                        {primaryLabel}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--color-ink-muted)] block truncate">
                        {secondaryLabel}
                      </span>
                    </div>

                    <div className="col-span-4">
                      <div className="w-full h-2.5 bg-[var(--color-surface-sunken)] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isNegative ? 'bg-[var(--color-danger)]' : 'bg-[var(--color-brand)]'
                          }`}
                          style={{ width: `${Math.min(widthPct, 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="col-span-3 text-right">
                      <span
                        className={`text-xs font-bold font-mono tabular-nums block ${
                          isNegative ? 'text-[var(--color-danger)]' : 'text-[var(--color-ink)]'
                        }`}
                      >
                        {formatCompactCurrency(riAmt, activeCurrency)}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--color-ink-muted)] block truncate">
                        {sharePct}% share
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 5. Tabel Ringkasan Akumulasi Single-Currency SOA (Default: 1 Baris = 1 Treaty Murni QS / SPL) */}
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
          <div className="flex items-center gap-2 flex-wrap">
            <FileSpreadsheet className="w-4 h-4 text-[var(--color-brand)]" />
            <span className="text-xs font-bold text-[var(--color-ink)]">
              Tabel Ringkasan Akumulasi SOA ({activeCurrency})
            </span>
            <span className="text-[11px] text-[var(--color-ink-muted)]">
              ({activeTableRows.length} {tableDisplayMode === 'SPLIT' ? 'baris layer treaty murni QS/SPL' : 'kelompok kontrak'})
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            {/* Switch Mode Baris Tabel: Pisah Baris QS & SPL (Default) vs Gabung */}
            <div className="inline-flex items-center p-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px]">
              <button
                type="button"
                onClick={() => setTableDisplayMode('SPLIT')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  tableDisplayMode === 'SPLIT'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Pisah Baris QS &amp; SPL
              </button>
              <button
                type="button"
                onClick={() => setTableDisplayMode('MERGED')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  tableDisplayMode === 'MERGED'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Gabung Kolom QS &amp; SPL
              </button>
            </div>

            <Badge tone={treatyType === 'QS' ? 'premi' : treatyType === 'SPL' ? 'claim' : 'neutral'}>
              Type Treaty: {treatyType}
            </Badge>
            <Badge tone={spreadingStatus === 'VALID' ? 'valid' : spreadingStatus === 'INVALID' ? 'danger' : 'premi'}>
              Spreading: {spreadingStatus}
            </Badge>
          </div>
        </div>

        <div className="overflow-x-auto max-w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Ceding Company</TableHead>
                <TableHead align="center">Type Treaty</TableHead>
                <TableHead>Treaty Code</TableHead>
                <TableHead numeric>{total100Label} ({activeCurrency})</TableHead>
                {!isClaim && (
                  <>
                    <TableHead numeric>100% Ceded (Bordero)</TableHead>
                    <TableHead numeric>100% Ceded (Calc)</TableHead>
                  </>
                )}
                <TableHead numeric>RI Share Quota Share (QS)</TableHead>
                <TableHead numeric>RI Share Surplus (SPL)</TableHead>
                <TableHead numeric>
                  {isClaim ? `Total ${riShareShortLabel} (${activeCurrency})` : 'RI Share (Bordero)'}
                </TableHead>
                {isClaim && (
                  <>
                    <TableHead numeric>O/S Claim (Indore Share)</TableHead>
                    <TableHead numeric>Total Indore Share (Paid + O/S)</TableHead>
                  </>
                )}
                {!isClaim && riShareCalcAvailable && (
                  <TableHead numeric>RI Share (Calc)</TableHead>
                )}
                <TableHead numeric>{ratioLabel} (%)</TableHead>
                <TableHead numeric>Jumlah Baris</TableHead>
                <TableHead align="center">Spreading (Valid / Total)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton
                  rows={8}
                  columns={isClaim ? 13 : riShareCalcAvailable ? 14 : 13}
                  columnTypes={[
                    'index',
                    'text',
                    'badge',
                    'code',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'badge',
                    'badge',
                  ]}
                />
              ) : activeTableRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isClaim ? 13 : riShareCalcAvailable ? 14 : 13} align="center" className="py-12 text-xs text-[var(--color-ink-muted)] italic">
                    Tidak ada data akumulasi SOA untuk mata uang {activeCurrency} pada filter terpilih.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {activeTableRows.map((it, idx) => {
                    const spreadPct =
                      it.total_rows > 0
                        ? ((it.valid_spreading_rows / it.total_rows) * 100).toFixed(1)
                        : '0.0';
                    const allSpreadValid = it.invalid_spreading_rows === 0 && it.total_rows > 0;
                    const ratioVal = Number(it.ri_share_ratio_pct || 0).toFixed(1);
                    const isSplit = tableDisplayMode === 'SPLIT';

                    return (
                      <TableRow
                        key={
                          isSplit
                            ? `split_${it.cedant_code}_${it.treaty_type}_${it.treaty_code}_${idx}`
                            : `merged_${it.cedant_code}_${it.treaty_code_qs}_${it.treaty_code_surplus}_${idx}`
                        }
                        className="hover:bg-[var(--color-surface-sunken)]/50"
                      >
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="text-xs">
                          <button
                            type="button"
                            onClick={() => onSelectCedant && onSelectCedant(it.cedant_code)}
                            className="flex items-center gap-2 text-left group cursor-pointer"
                          >
                            <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-bold text-[var(--color-ink)] group-hover:border-[var(--color-brand)] group-hover:text-[var(--color-brand)] transition-colors">
                              {it.cedant_code}
                            </span>
                            <span className="font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors">
                              {it.cedant_name}
                            </span>
                          </button>
                        </TableCell>

                        {/* Type Treaty (Murni QS / SPL pada SPLIT mode) */}
                        <TableCell align="center" className="font-mono text-[11px] whitespace-nowrap">
                          {isSplit ? (
                            <span
                              className={`px-2 py-0.5 rounded font-bold border ${
                                it.treaty_type === 'QS'
                                  ? 'bg-[var(--color-premi-soft)] text-[var(--color-premi)] border-[var(--color-premi-line)]'
                                  : it.treaty_type === 'SPL'
                                  ? 'bg-[var(--color-claim-soft)] text-[var(--color-claim)] border-[var(--color-claim-line)]'
                                  : it.treaty_type === 'BOTH'
                                  ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                                  : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                              }`}
                            >
                              {it.treaty_type === 'QS'
                                ? 'QS (Quota Share)'
                                : it.treaty_type === 'SPL'
                                ? 'SPL (Surplus)'
                                : it.treaty_type === 'BOTH'
                                ? 'BOTH (QS & SPL)'
                                : 'UNMAPPED'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-semibold text-[var(--color-ink)]">
                              {it.treaty_role || '-'}
                            </span>
                          )}
                        </TableCell>

                        {/* Treaty Code */}
                        <TableCell className="text-xs">
                          {isSplit ? (
                            (() => {
                              const parsed = parseStackedTreatyDisplay(it.treaty_code, it.treaty_type, it.treaty_name);
                              return (
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {parsed.isDual ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenSoaStatement(parsed.qsCode, {
                                              name: parsed.displayName === '-' ? '' : parsed.displayName,
                                              cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] hover:bg-[var(--color-brand)]/15 text-[var(--color-premi)] border border-[var(--color-premi-line)] cursor-pointer transition-colors font-mono"
                                          title="Lihat data clickhouse.statement (QS)"
                                        >
                                          <span>QS: {parsed.qsCode}</span>
                                          <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                                            SOA
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenSoaStatement(parsed.splCode, {
                                              name: parsed.displayName === '-' ? '' : parsed.displayName,
                                              cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] hover:bg-[var(--color-claim)]/15 text-[var(--color-claim)] border border-[var(--color-claim-line)] cursor-pointer transition-colors font-mono"
                                          title="Lihat data clickhouse.statement (SPL)"
                                        >
                                          <span>SPL: {parsed.splCode}</span>
                                          <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                            SOA
                                          </span>
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <span className="font-mono font-bold text-[11px] text-[var(--color-ink)]">
                                          {parsed.rawCode || '-'}
                                        </span>
                                        {parsed.rawCode && parsed.rawCode !== 'UNMAPPED' && parsed.rawCode !== '-' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleOpenSoaStatement(parsed.rawCode, {
                                                name: parsed.displayName === '-' ? '' : parsed.displayName,
                                                cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[10px] font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand)]/15 transition-colors cursor-pointer"
                                            title="Lihat data clickhouse.statement"
                                          >
                                            <FileText className="w-2.5 h-2.5" />
                                            <span>SOA</span>
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                  <span
                                    className="text-[11px] text-[var(--color-ink-muted)] max-w-xs truncate"
                                    title={parsed.displayName === '-' ? '' : parsed.displayName}
                                  >
                                    {parsed.displayName}
                                  </span>
                                </div>
                              );
                            })()
                          ) : (
                            (() => {
                              const parsedMerged = parseStackedTreatyDisplay(
                                it.treaty_code_display,
                                it.treaty_role,
                                it.treaty_name_display
                              );
                              return (
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap font-mono">
                                    {it.treaty_code_qs && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleOpenSoaStatement(it.treaty_code_qs, {
                                            name: it.treaty_name_qs || it.treaty_name_display || '',
                                            cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] hover:bg-[var(--color-brand)]/15 text-[var(--color-premi)] border border-[var(--color-premi-line)] cursor-pointer transition-colors"
                                        title="Lihat data clickhouse.statement"
                                      >
                                        <span>QS: {it.treaty_code_qs}</span>
                                        <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                                          SOA
                                        </span>
                                      </button>
                                    )}
                                    {it.treaty_code_surplus && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleOpenSoaStatement(it.treaty_code_surplus, {
                                            name: it.treaty_name_surplus || it.treaty_name_display || '',
                                            cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] hover:bg-[var(--color-claim)]/15 text-[var(--color-claim)] border border-[var(--color-claim-line)] cursor-pointer transition-colors"
                                        title="Lihat data clickhouse.statement"
                                      >
                                        <span>SPL: {it.treaty_code_surplus}</span>
                                        <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                          SOA
                                        </span>
                                      </button>
                                    )}
                                    {!it.treaty_code_qs && !it.treaty_code_surplus && (
                                      parsedMerged.isDual ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleOpenSoaStatement(parsedMerged.qsCode, {
                                                name: parsedMerged.displayName === '-' ? '' : parsedMerged.displayName,
                                                cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] hover:bg-[var(--color-brand)]/15 text-[var(--color-premi)] border border-[var(--color-premi-line)] cursor-pointer transition-colors"
                                            title="Lihat data clickhouse.statement (QS)"
                                          >
                                            <span>QS: {parsedMerged.qsCode}</span>
                                            <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                                              SOA
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleOpenSoaStatement(parsedMerged.splCode, {
                                                name: parsedMerged.displayName === '-' ? '' : parsedMerged.displayName,
                                                cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] hover:bg-[var(--color-claim)]/15 text-[var(--color-claim)] border border-[var(--color-claim-line)] cursor-pointer transition-colors"
                                            title="Lihat data clickhouse.statement (SPL)"
                                          >
                                            <span>SPL: {parsedMerged.splCode}</span>
                                            <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                              SOA
                                            </span>
                                          </button>
                                        </>
                                      ) : parsedMerged.rawCode && parsedMerged.rawCode !== 'UNMAPPED' && parsedMerged.rawCode !== '-' ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenSoaStatement(parsedMerged.rawCode, {
                                              name: parsedMerged.displayName === '-' ? '' : parsedMerged.displayName,
                                              cedantName: `${it.cedant_code} - ${it.cedant_name}`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-brand-soft)] hover:bg-[var(--color-brand)]/15 text-[var(--color-brand)] border border-[var(--color-brand-line)] cursor-pointer transition-colors"
                                          title="Lihat data clickhouse.statement"
                                        >
                                          <span>{parsedMerged.rawCode}</span>
                                          <span className="px-1 py-0.2 rounded bg-[var(--color-surface)] text-[9px] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                                            SOA
                                          </span>
                                        </button>
                                      ) : (
                                        <span className="text-[11px] text-[var(--color-ink-muted)]">UNMAPPED</span>
                                      )
                                    )}
                                  </div>
                                  <span
                                    className="text-[11px] text-[var(--color-ink-muted)] max-w-xs truncate"
                                    title={parsedMerged.displayName === '-' ? '' : parsedMerged.displayName}
                                  >
                                    {parsedMerged.displayName}
                                  </span>
                                </div>
                              );
                            })()
                          )}
                        </TableCell>

                        <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {formatCurrencyDecimals(it.gross_100_amount, 2)}
                        </TableCell>
                        {!isClaim && (
                          <>
                            <TableCell
                              numeric
                              className={`font-mono text-xs tabular-nums ${
                                Number(it.ceded_100_amount || 0) < 0
                                  ? 'text-[var(--color-danger)] font-semibold'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                            >
                              {formatCurrencyDecimals(it.ceded_100_amount || 0, 2)}
                            </TableCell>
                            <TableCell
                              numeric
                              className={`font-mono text-xs tabular-nums ${
                                Number(it.ceded_100_calc_amount || 0) < 0
                                  ? 'text-[var(--color-danger)] font-semibold'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                              title={`|Δ vs Bordero|: ${formatCurrencyDecimals(Math.abs(Number(it.ceded_100_amount || 0) - Number(it.ceded_100_calc_amount || 0)), 2)}`}
                            >
                              {formatCurrencyDecimals(it.ceded_100_calc_amount || 0, 2)}
                            </TableCell>
                          </>
                        )}
                        <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                          {formatCurrencyDecimals(it.qs_amount, 2)}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                          {formatCurrencyDecimals(it.surplus_amount, 2)}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                          {formatCurrencyDecimals(it.total_share_amount, 2)}
                        </TableCell>
                        {isClaim && (() => {
                          const osIndVal = isSplit
                            ? Number(it.os_claim_amount || 0)
                            : Number(it.os_qs_amount || 0) + Number(it.os_surplus_amount || 0);
                          const totIndShare = Number(
                            it.total_incurred_share_amount ?? (Number(it.total_share_amount || 0) + osIndVal)
                          );
                          return (
                            <>
                              <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                                {formatCurrencyDecimals(osIndVal, 2)}
                              </TableCell>
                              <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-claim)] tabular-nums">
                                {formatCurrencyDecimals(totIndShare, 2)}
                              </TableCell>
                            </>
                          );
                        })()}
                        {!isClaim && riShareCalcAvailable && (
                          <TableCell
                            numeric
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              Number(it.ri_share_calc_amount || 0) < 0
                                ? 'text-[var(--color-danger)]'
                                : 'text-[var(--color-ink)]'
                            }`}
                            title={`|Δ vs Bordero|: ${formatCurrencyDecimals(Math.abs(Number(it.total_share_amount || 0) - Number(it.ri_share_calc_amount || 0)), 2)}`}
                          >
                            {formatCurrencyDecimals(it.ri_share_calc_amount || 0, 2)}
                          </TableCell>
                        )}
                        <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                          {ratioVal}%
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                          {Number(it.total_rows || 0).toLocaleString('en-US')}
                        </TableCell>
                        <TableCell align="center" className="text-xs whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${
                              allSpreadValid
                                ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30'
                                : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/30'
                            }`}
                          >
                            {it.valid_spreading_rows.toLocaleString('en-US')} / {it.total_rows.toLocaleString('en-US')} ({spreadPct}%)
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* Grand Total Row — Konsisten 100% dengan KPI Card Atas (Unique 100% Premium/Claim) */}
                  <TableRow className="bg-[var(--color-brand-soft)]/70 font-bold border-t-2 border-[var(--color-brand)]/35">
                    <TableCell colSpan={4} className="text-xs font-bold text-[var(--color-brand)]">
                      <span>GRAND TOTAL ({activeCurrency})</span>
                      <span className="block text-[10px] font-normal text-[var(--color-ink-muted)]">
                        QS + SPL Share cocok 100% dengan Kartu KPI di atas
                      </span>
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                      <span
                        title="Unique 100% Premium / Claim (tanpa duplikasi lintas layer QS/SPL)"
                      >
                        {formatCurrencyDecimals(v2.gross_amount, 2)}
                      </span>
                      <span className="block text-[9px] font-sans font-normal text-[var(--color-ink-muted)]">
                        Unique 100% (KPI)
                      </span>
                    </TableCell>
                    {!isClaim && (
                      <>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums ${
                            ceded100Amt < 0
                              ? 'text-[var(--color-danger)]'
                              : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(ceded100Amt, 2)}
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums ${
                            ceded100CalcAmt < 0
                              ? 'text-[var(--color-danger)]'
                              : 'text-[var(--color-ink)]'
                          }`}
                          title={`|Ceded − Calc|: ${formatFullCurrency(cededCalcDiffAbs, activeCurrency)}`}
                        >
                          {formatCurrencyDecimals(ceded100CalcAmt, 2)}
                        </TableCell>
                      </>
                    )}
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                      {formatCurrencyDecimals(v2.qs_amount, 2)}
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                      {formatCurrencyDecimals(v2.surplus_amount, 2)}
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                      {formatCurrencyDecimals(v2.ri_share_amount, 2)}
                    </TableCell>
                    {isClaim && (
                      <>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                          {formatCurrencyDecimals(v2.os_claim_amount, 2)}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-claim)] tabular-nums">
                          {formatCurrencyDecimals(
                            Number(v2.total_incurred_share_amount ?? (Number(v2.ri_share_amount || 0) + Number(v2.os_claim_amount || 0))),
                            2
                          )}
                        </TableCell>
                      </>
                    )}
                    {!isClaim && riShareCalcAvailable && (
                      <TableCell
                        numeric
                        className={`font-mono text-xs font-bold tabular-nums ${
                          riShareCalcAmt < 0
                            ? 'text-[var(--color-danger)]'
                            : 'text-[var(--color-ink)]'
                        }`}
                        title={`|Bordero − Calc|: ${formatFullCurrency(riShareCalcDiffAbs, activeCurrency)}`}
                      >
                        {formatCurrencyDecimals(riShareCalcAmt, 2)}
                      </TableCell>
                    )}
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                      {Number(v2.ri_share_ratio_pct || 0).toFixed(1)}%
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                      {Number(v2.total_records || 0).toLocaleString('en-US')}
                    </TableCell>
                    <TableCell align="center" className="font-mono text-[11px] font-bold text-[var(--color-ink)]">
                      {Number(v2.valid_spreading_records || 0).toLocaleString('en-US')} / {Number(v2.total_records || 0).toLocaleString('en-US')}
                    </TableCell>
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* 6. Modal On-Demand SOA Statement (clickhouse.statement) */}
      <Modal
        isOpen={soaModalOpen}
        onClose={() => setSoaModalOpen(false)}
        title={
          <div className="flex items-center gap-2.5 flex-wrap">
            <FileText className="w-5 h-5 text-[var(--color-brand)]" />
            <span>SOA Statement (clickhouse.statement)</span>
            {soaModalTreaty?.code && (
              <span className="px-2 py-0.5 rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] font-mono text-xs font-bold">
                {soaModalTreaty.code}
              </span>
            )}
          </div>
        }
        description={
          [soaModalTreaty?.cedantName, soaModalTreaty?.name].filter(Boolean).join(' · ') ||
          'Data statement aktual dari tabel clickhouse.statement diurutkan berdasarkan stat_prd_from ASC.'
        }
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4 py-1">
          {soaModalError && (
            <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{soaModalError}</span>
            </div>
          )}

          {/* Subtotal SUM(stat_amt01) per Currency (Clickable Pill Filter) */}
          {!soaModalLoading && Array.isArray(soaModalData?.totals_by_currency) && soaModalData.totals_by_currency.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSoaModalCurrency('ALL')}
                className={`px-3 py-2 rounded-[var(--radius-control)] border text-left transition-colors cursor-pointer ${
                  soaModalCurrency === 'ALL'
                    ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)]'
                    : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)]'
                }`}
              >
                <span className="text-[10px] font-bold uppercase block">All Currencies</span>
                <span className="text-xs font-mono font-bold text-[var(--color-ink)]">
                  {Number(soaModalData.total_rows || 0).toLocaleString('en-US')} rows
                </span>
              </button>

              {soaModalData.totals_by_currency.map((tot) => {
                const isNeg = Number(tot.total_amt01 || 0) < 0;
                const isSelected = soaModalCurrency === tot.currency;
                return (
                  <button
                    key={tot.currency}
                    type="button"
                    onClick={() =>
                      setSoaModalCurrency((prev) => (prev === tot.currency ? 'ALL' : tot.currency))
                    }
                    className={`px-3.5 py-2 rounded-[var(--radius-control)] border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]'
                        : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:border-[var(--color-line-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-bold font-mono text-[var(--color-ink-muted)]">
                        {tot.currency} · {Number(tot.row_count || 0).toLocaleString('en-US')} rows
                      </span>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold tabular-nums block ${
                        isNeg ? 'text-[var(--color-danger)]' : 'text-[var(--color-brand)]'
                      }`}
                    >
                      {formatFullCurrency(tot.total_amt01, tot.currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] text-[var(--color-ink-muted)]">
            <Info className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
            <span>
              Catatan: Tanda minus pada <code className="font-mono font-semibold">stat_amt01</code> mengikuti sudut pandang pencatatan SOA pada tabel <code className="font-mono font-semibold">clickhouse.statement</code>.
            </span>
          </div>

          <div className="max-h-[420px] overflow-auto border border-[var(--color-line)] rounded-[var(--radius-surface)]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Treaty (stat_trt)</TableHead>
                  <TableHead align="center">Period From</TableHead>
                  <TableHead align="center">Period To</TableHead>
                  <TableHead align="center">Quarter</TableHead>
                  <TableHead align="center">Currency</TableHead>
                  <TableHead numeric>Amount (stat_amt01)</TableHead>
                  <TableHead>Description (stat_desc)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {soaModalLoading ? (
                  <TableRowsSkeleton
                    rows={6}
                    columns={8}
                    columnTypes={['index', 'code', 'text', 'text', 'badge', 'badge', 'number', 'text']}
                  />
                ) : soaModalFilteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" className="py-10 text-xs text-[var(--color-ink-muted)] italic">
                      Tidak ada baris statement pada tabel clickhouse.statement untuk Treaty Code ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  soaModalFilteredRows.map((sr, idx) => {
                    const isNegAmt = Number(sr.stat_amt01 || 0) < 0;
                    return (
                      <TableRow key={`${sr.stat_trt}_${sr.stat_prd_from}_${idx}`} className="hover:bg-[var(--color-surface-sunken)]/50">
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-[var(--color-ink)] whitespace-nowrap">
                          {sr.stat_trt || '-'}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                          {sr.stat_prd_from || '-'}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                          {sr.stat_prd_to || '-'}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                          {sr.stat_qtr || '-'}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                          <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-semibold text-[var(--color-ink)]">
                            {sr.stat_curr || '-'}
                          </span>
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            isNegAmt ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrencyDecimals(sr.stat_amt01, 2)}
                        </TableCell>
                        <TableCell className="text-xs text-[var(--color-ink-muted)] max-w-xs truncate" title={sr.stat_desc || ''}>
                          {sr.stat_desc || '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--color-line)] text-xs text-[var(--color-ink-muted)]">
            <span>
              Menampilkan {soaModalFilteredRows.length.toLocaleString('en-US')}
              {soaModalData?.total_rows > soaModalData?.returned_rows
                ? ` dari ${soaModalData.total_rows.toLocaleString('en-US')} baris (limit server ${soaModalData.returned_rows})`
                : ` baris`}
            </span>
            <Button variant="secondary" size="sm" onClick={() => setSoaModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
