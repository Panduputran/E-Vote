import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Coins,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Search,
  Filter,
  RotateCcw,
  Info,
} from 'lucide-react';
import {
  Button,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  DropdownSelect,
  TableRowsSkeleton,
  CurrencyCardsSkeleton,
} from '../ui';
import {
  getValidationSoaSummary,
  peekValidationSoaSummary,
  exportValidationSoaSummaryExcel,
} from '../../api/borderoApi';
import { formatCurrencyDecimals, parseStackedTreatyDisplay } from './validationConstants';
import { extractBlobErrorMessage } from '../../utils/downloadUtils';

export default function ValidationSoaSummaryTab({
  category = 'PREMI',
  cob = 'FIRE',
  selectedCedant = 'ALL',
  selectedPeriod = 'ALL',
  onSelectCedant,
  onSelectPeriod,
  refreshTrigger = 0,
}) {
  const [spreadingStatus, setSpreadingStatus] = useState('ALL'); // 'ALL' | 'VALID' | 'INVALID'
  const [selectedUwYear, setSelectedUwYear] = useState('ALL');
  const [treatyType, setTreatyType] = useState('ALL'); // 'ALL' | 'QS' | 'SPL'
  const [treatyCode, setTreatyCode] = useState('ALL');
  const [tableViewMode, setTableViewMode] = useState('SPLIT'); // 'SPLIT' (default: QS & SPL terpisah) | 'MERGED'
  const [tableSearch, setTableSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [summaryData, setSummaryData] = useState({
    summary_kpis: {
      total_groups: 0,
      total_rows: 0,
      valid_spreading_rows: 0,
      invalid_spreading_rows: 0,
      total_cedants: 0,
      total_treaties: 0,
    },
    currency_totals: [],
    available_uw_years: [],
    filter_options: {
      available_currencies: ['IDR'],
      available_treaty_codes: { ALL: [], QS: [], SPL: [] },
      treaty_code_names: {},
    },
    ri_share_calc_available: false,
    split_treaty_rows: [],
    items: [],
  });

  const normCategory = String(category || 'PREMI').trim().toUpperCase() || 'PREMI';
  const isClaim = normCategory === 'KLAIM';
  const riShareCalcAvailable = Boolean(summaryData.ri_share_calc_available);
  const total100Label = isClaim ? 'Total Incurred Claim 100%' : 'Total 100% Premium';
  const reqIdRef = useRef(0);

  const fetchSummary = useCallback(async (force = false) => {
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
      currency: 'ALL',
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
        };
        setSummaryData({
          summary_kpis: res.summary_kpis || {
            total_groups: 0,
            total_rows: 0,
            valid_spreading_rows: 0,
            invalid_spreading_rows: 0,
            total_cedants: 0,
            total_treaties: 0,
          },
          currency_totals: Array.isArray(res.currency_totals) ? res.currency_totals : [],
          available_uw_years: Array.isArray(res.available_uw_years) ? res.available_uw_years : [],
          filter_options: nextFilterOpts,
          ri_share_calc_available: Boolean(
            res.ri_share_calc_available || res.analytics_v2?.ri_share_calc_available
          ),
          split_treaty_rows: Array.isArray(res.split_treaty_rows) ? res.split_treaty_rows : [],
          items: Array.isArray(res.items) ? res.items : [],
        });

        const allowedCodes = nextFilterOpts.available_treaty_codes?.[treatyType] || [];
        if (treatyCode !== 'ALL' && allowedCodes.length > 0 && !allowedCodes.includes(treatyCode)) {
          setTreatyCode('ALL');
        }
      }
    } catch {
      // Keep fallback
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, [normCategory, cob, selectedCedant, selectedPeriod, selectedUwYear, spreadingStatus, treatyType, treatyCode]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchSummary(refreshTrigger > 0);
      }
    });
    return () => {
      ignore = true;
      reqIdRef.current += 1;
    };
  }, [fetchSummary, normCategory, refreshTrigger]);

  const handleTreatyTypeChange = (nextType) => {
    setTreatyType(nextType);
    const allowedCodes = summaryData.filter_options?.available_treaty_codes?.[nextType] || [];
    if (treatyCode !== 'ALL' && !allowedCodes.includes(treatyCode)) {
      setTreatyCode('ALL');
    }
  };

  const handleResetSoaFilters = () => {
    if (onSelectCedant) onSelectCedant('ALL');
    if (onSelectPeriod) onSelectPeriod('ALL');
    setTreatyType('ALL');
    setTreatyCode('ALL');
    setSpreadingStatus('ALL');
    setSelectedUwYear('ALL');
    setTableSearch('');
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
        currency: 'ALL',
      });
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Gagal mengekspor laporan SOA Summary.'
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

  const filteredItems = useMemo(() => {
    const sourceRows =
      tableViewMode === 'SPLIT' && summaryData.split_treaty_rows?.length
        ? summaryData.split_treaty_rows
        : summaryData.items;
    const q = tableSearch.trim().toLowerCase();
    if (!q) return sourceRows;
    return sourceRows.filter((it) => {
      return (
        String(it.cedant_code || '').toLowerCase().includes(q) ||
        String(it.cedant_name || '').toLowerCase().includes(q) ||
        String(it.treaty_code || '').toLowerCase().includes(q) ||
        String(it.treaty_name || '').toLowerCase().includes(q) ||
        String(it.treaty_code_display || '').toLowerCase().includes(q) ||
        String(it.treaty_name_display || '').toLowerCase().includes(q) ||
        String(it.currency || '').toLowerCase().includes(q)
      );
    });
  }, [summaryData.items, summaryData.split_treaty_rows, tableViewMode, tableSearch]);

  const v1GrandTotals = useMemo(() => {
    const q = tableSearch.trim();
    if (!q && summaryData.currency_totals?.length) {
      return summaryData.currency_totals;
    }
    const byCurr = new Map();
    filteredItems.forEach((it) => {
      const curr = it.currency || 'IDR';
      if (!byCurr.has(curr)) {
        byCurr.set(curr, {
          currency: curr,
          total_rows: 0,
          valid_spreading_rows: 0,
          gross_100_amount: 0,
          ceded_100_amount: 0,
          ceded_100_calc_amount: 0,
          qs_amount: 0,
          surplus_amount: 0,
          os_qs_amount: 0,
          os_surplus_amount: 0,
          total_share_amount: 0,
          ri_share_calc_amount: 0,
        });
      }
      const acc = byCurr.get(curr);
      acc.total_rows += Number(it.total_rows || 0);
      acc.valid_spreading_rows += Number(it.valid_spreading_rows || 0);
      acc.gross_100_amount += Number(it.gross_100_amount || 0);
      acc.ceded_100_amount += Number(it.ceded_100_amount || 0);
      acc.ceded_100_calc_amount += Number(it.ceded_100_calc_amount || 0);
      acc.qs_amount += Number(it.qs_amount || 0);
      acc.surplus_amount += Number(it.surplus_amount || 0);
      acc.os_qs_amount += Number(it.os_qs_amount || 0);
      acc.os_surplus_amount += Number(it.os_surplus_amount || 0);
      acc.total_share_amount += Number(it.total_share_amount || 0);
      acc.ri_share_calc_amount += Number(it.ri_share_calc_amount || 0);
    });
    return Array.from(byCurr.values());
  }, [tableSearch, summaryData.currency_totals, filteredItems]);

  const hasLocalFilter =
    selectedCedant !== 'ALL' ||
    selectedPeriod !== 'ALL' ||
    treatyType !== 'ALL' ||
    treatyCode !== 'ALL' ||
    spreadingStatus !== 'ALL' ||
    selectedUwYear !== 'ALL' ||
    tableSearch.trim() !== '';

  const kpis = summaryData.summary_kpis;
  const validSpreadPct =
    kpis.total_rows > 0
      ? ((kpis.valid_spreading_rows / kpis.total_rows) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-4">
      {/* 1. Cascading Filter Bar (Urutan 1..7 Ketat dari Kiri ke Kanan sesuai Arahan Kak Putri) */}
      {exportError && (
        <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}
      <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-surface)] border border-[var(--color-line)] space-y-3">
        {/* Baris 1: Type Treaty -> Treaty Code */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 1. Type Treaty */}
          <div className="flex flex-col gap-1 w-44">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              1. Type Treaty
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

          {/* 2. Treaty Code */}
          <div className="flex flex-col gap-1 w-full sm:w-64">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              2. Treaty Code
            </span>
            <DropdownSelect
              value={treatyCode}
              onChange={setTreatyCode}
              options={treatyCodeOptions}
              className="w-full"
            />
          </div>
        </div>

        {/* Baris 2: Valid Spreading Filter + UW Year + Quick Search + Reset Filters + Export */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 pt-2.5 border-t border-[var(--color-line)]">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
              {/* 6. Valid Spreading Filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[var(--color-ink-muted)] flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                  <span>Validasi Spreading:</span>
                </span>
                <div
                  className="inline-flex items-center p-1 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] gap-1 flex-wrap"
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
                    Spreading: Semua Data (All)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpreadingStatus('VALID')}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      spreadingStatus === 'VALID'
                        ? 'bg-[var(--color-valid)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-valid)] hover:bg-[var(--color-surface)]/70'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Spreading: Lolos Validasi (Valid Share)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpreadingStatus('INVALID')}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      spreadingStatus === 'INVALID'
                        ? 'bg-[var(--color-danger)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-surface)]/70'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Spreading: Perlu Rekonsiliasi (Invalid Share)</span>
                  </button>
                </div>
              </div>

              {/* UW Year Dropdown Filter */}
              <DropdownSelect
                value={selectedUwYear}
                onChange={setSelectedUwYear}
                options={[
                  { value: 'ALL', label: 'All UW Years' },
                  ...summaryData.available_uw_years.map((yr) => ({
                    value: String(yr),
                    label: `UW Year ${yr}`,
                  })),
                ]}
                className="w-36"
              />

              {/* Quick Search Treaty / Cedant */}
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari cedant, kode treaty..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-ink-muted)] pl-0.5">
              <Info className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
              <span>
                Filter di atas memeriksa kesesuaian <strong>Spreading of Risk &amp; Limit Treaty (QS/SPL)</strong> beserta status override manual.
              </span>
            </div>
          </div>

          {/* 7. Actions: Reset Filters, Refresh & Export SOA Excel */}
          <div className="flex items-center gap-2 self-end lg:self-auto flex-wrap">
            {hasLocalFilter && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetSoaFilters}
                icon={RotateCcw}
              >
                Reset filters
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchSummary(true)}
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
      </div>

      {/* 2. Key-Value Cards per Original Currency (Rekapitulasi Rekonsiliasi SOA) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2 px-1">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-[var(--color-brand)]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
              Grand Total Rekonsiliasi SOA per Original Currency ({isClaim ? 'Paid & O/S Claims — Indonesia Re Share' : 'Premium — Indonesia Re Share'})
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--color-ink-muted)]">
            <span>
              Total Baris: <strong className="font-mono text-[var(--color-ink)]">{kpis.total_rows.toLocaleString('en-US')}</strong>
            </span>
            <span>·</span>
            <span className="text-[var(--color-valid)] font-semibold">
              Valid Spreading: {kpis.valid_spreading_rows.toLocaleString('en-US')} ({validSpreadPct}%)
            </span>
          </div>
        </div>

        {loading ? (
          <CurrencyCardsSkeleton count={Math.min(Math.max(summaryData.currency_totals.length || 3, 2), 3)} />
        ) : summaryData.currency_totals.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-6 text-center text-xs text-[var(--color-ink-muted)] italic">
            Tidak ada data rekonsiliasi SOA untuk filter yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 saas-tab-enter">
            {summaryData.currency_totals.map((ct) => {
              const currValidPct =
                ct.total_rows > 0
                  ? ((ct.valid_spreading_rows / ct.total_rows) * 100).toFixed(1)
                  : '0.0';
              const cededAmt = Number(ct.ceded_100_amount || 0);
              const cededCalcAmt = Number(ct.ceded_100_calc_amount || 0);
              const cededDiffAbs = Math.abs(cededAmt - cededCalcAmt);
              const riAmt = Number(ct.total_share_amount || 0);
              const riCalcAmt = Number(ct.ri_share_calc_amount || 0);
              const riDiffAbs = Math.abs(riAmt - riCalcAmt);
              return (
                <div
                  key={ct.currency}
                  className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2.5 border-b border-[var(--color-line)] pb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2.5 py-1 rounded-[6px] bg-[var(--color-brand)] text-white font-mono text-xs font-bold tracking-wider shrink-0">
                        {ct.currency}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[var(--color-ink)] block truncate">
                          Original Currency: {ct.currency}
                        </span>
                        <span
                          className="text-[11px] text-[var(--color-ink-muted)] font-mono block truncate"
                          title={`${ct.total_rows.toLocaleString('en-US')} baris (${currValidPct}% Valid Spreading)`}
                        >
                          {ct.total_rows.toLocaleString('en-US')} baris ({currValidPct}% Valid)
                        </span>
                      </div>
                    </div>
                    <Badge tone={ct.invalid_spreading_rows === 0 ? 'valid' : 'premi'} className="shrink-0 whitespace-nowrap">
                      {ct.invalid_spreading_rows === 0 ? '100% Valid' : `${ct.valid_spreading_rows.toLocaleString('en-US')} Valid`}
                    </Badge>
                  </div>

                  {/* Key-Value Pairs for 100% Premium / Claim, Quota Share & Surplus */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                      <span className="font-semibold text-[var(--color-ink-muted)] truncate">
                        {isClaim ? 'Total Incurred Claim 100%:' : 'Total 100% Premium:'}
                      </span>
                      <span className="font-mono font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap shrink-0">
                        {ct.currency} {formatCurrencyDecimals(ct.gross_100_amount, 2)}
                      </span>
                    </div>

                    {!isClaim && (
                      <div className="px-3 py-1.5 rounded-[6px] bg-[var(--color-claim-soft)] border border-[var(--color-claim-line)] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--color-claim)] truncate">
                            Total 100% Ceded Premium:
                          </span>
                          <span
                            className={`font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
                              cededAmt < 0
                                ? 'text-[var(--color-danger)]'
                                : 'text-[var(--color-ink)]'
                            }`}
                          >
                            {ct.currency} {formatCurrencyDecimals(cededAmt, 2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--color-ink-muted)]">
                          <span className="truncate">Calc: {ct.currency} {formatCurrencyDecimals(cededCalcAmt, 2)}</span>
                          <span className={`whitespace-nowrap shrink-0 ${cededDiffAbs <= 1 ? 'text-[var(--color-valid)] font-semibold' : 'text-[var(--color-warning)] font-semibold'}`}>
                            |Δ|: {ct.currency} {formatCurrencyDecimals(cededDiffAbs, 2)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--color-premi-soft)] border border-[var(--color-premi-line)]">
                      <span className="font-semibold text-[var(--color-premi)] truncate">
                        {isClaim ? 'Total Paid Claims Quota Share (QS):' : 'Total Quota Share (Premi Indore QS):'}
                      </span>
                      <span className="font-mono font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap shrink-0">
                        {ct.currency} {formatCurrencyDecimals(ct.qs_amount, 2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                      <span className="font-semibold text-[var(--color-ink-muted)] truncate">
                        {isClaim ? 'Total Paid Claims Surplus (SPL):' : 'Total Surplus (Premi Indore Surplus):'}
                      </span>
                      <span className="font-mono font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap shrink-0">
                        {ct.currency} {formatCurrencyDecimals(ct.surplus_amount, 2)}
                      </span>
                    </div>

                    {isClaim && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div className="px-2.5 py-1.5 rounded-[6px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                          <span className="text-[10px] text-[var(--color-ink-muted)] block">O/S Claims Indore QS</span>
                          <span className="font-mono font-semibold text-[11px] text-[var(--color-ink)] tabular-nums">
                            {formatCurrencyDecimals(ct.os_qs_amount, 2)}
                          </span>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-[6px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                          <span className="text-[10px] text-[var(--color-ink-muted)] block">O/S Claims Indore SPL</span>
                          <span className="font-mono font-semibold text-[11px] text-[var(--color-ink)] tabular-nums">
                            {formatCurrencyDecimals(ct.os_surplus_amount, 2)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-[var(--color-line)] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[var(--color-brand)]">
                          {isClaim ? 'Total Paid Indore Share (QS + SPL):' : 'Total Indonesia Re Share (QS + SPL):'}
                        </span>
                        <span className="font-mono font-bold text-sm text-[var(--color-brand)] tabular-nums">
                          {ct.currency} {formatCurrencyDecimals(ct.total_share_amount, 2)}
                        </span>
                      </div>
                      {isClaim && (
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[var(--color-claim)]">
                            Total Incurred Indore Share (Paid + O/S):
                          </span>
                          <span className="font-mono font-bold text-[var(--color-claim)] tabular-nums">
                            {ct.currency}{' '}
                            {formatCurrencyDecimals(
                              Number(
                                ct.total_incurred_share_amount ??
                                  Number(ct.total_share_amount || 0) +
                                    Number(ct.os_qs_amount || 0) +
                                    Number(ct.os_surplus_amount || 0)
                              ),
                              2
                            )}
                          </span>
                        </div>
                      )}
                      {!isClaim && riShareCalcAvailable && (
                        <div className="flex items-center justify-between text-[10px] font-mono text-[var(--color-ink-muted)]">
                          <span className={riCalcAmt < 0 ? 'text-[var(--color-danger)] font-semibold' : ''}>
                            Calc: {ct.currency} {formatCurrencyDecimals(riCalcAmt, 2)}
                          </span>
                          <span className={riDiffAbs <= 1 ? 'text-[var(--color-valid)] font-semibold' : 'text-[var(--color-warning)] font-semibold'}>
                            |Δ|: {ct.currency} {formatCurrencyDecimals(riDiffAbs, 2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Main SOA Reconciliation Table (Default: Pisah Baris QS & SPL) */}
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
          <div className="flex items-center gap-2 flex-wrap">
            <FileSpreadsheet className="w-4 h-4 text-[var(--color-brand)]" />
            <span className="text-xs font-bold text-[var(--color-ink)]">
              Tabel Rekonsiliasi SOA per Ceding Company, Treaty Code &amp; Original Currency
            </span>
            <span className="text-[11px] text-[var(--color-ink-muted)]">
              ({filteredItems.length} {tableViewMode === 'SPLIT' ? 'baris layer treaty QS/SPL' : 'kelompok kontrak'} · {kpis.total_cedants} cedant)
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            <div className="inline-flex items-center p-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px]">
              <button
                type="button"
                onClick={() => setTableViewMode('SPLIT')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  tableViewMode === 'SPLIT'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Pisah Baris QS &amp; SPL
              </button>
              <button
                type="button"
                onClick={() => setTableViewMode('MERGED')}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer ${
                  tableViewMode === 'MERGED'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Gabung Kolom QS &amp; SPL
              </button>
            </div>

            <Badge tone={spreadingStatus === 'VALID' ? 'valid' : spreadingStatus === 'INVALID' ? 'danger' : 'premi'}>
              Mode Spreading: {spreadingStatus === 'ALL' ? 'Semua Data' : spreadingStatus === 'VALID' ? 'Lolos Validasi (Valid Share)' : 'Perlu Rekonsiliasi (Invalid Share)'}
            </Badge>
          </div>
        </div>

        <div className="overflow-x-auto max-w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>1. Ceding Company</TableHead>
                {tableViewMode === 'SPLIT' && <TableHead align="center">Type Treaty</TableHead>}
                <TableHead>2. Treaty Code</TableHead>
                <TableHead align="center">3. Original Currency</TableHead>
                <TableHead numeric>{total100Label}</TableHead>
                {!isClaim && <TableHead numeric>100% Ceded Premium</TableHead>}
                <TableHead numeric>
                  {isClaim
                    ? '4. Total Quota Share (Paid Claims Indore QS)'
                    : '4. Total Quota Share (Premi Indore Share QS)'}
                </TableHead>
                <TableHead numeric>
                  {isClaim
                    ? '5. Total Surplus (Paid Claims Indore SPL)'
                    : '5. Total Surplus (Premi Indore Share Surplus)'}
                </TableHead>
                {isClaim && (
                  <>
                    <TableHead numeric>O/S Claims Indore QS</TableHead>
                    <TableHead numeric>O/S Claims Indore SPL</TableHead>
                  </>
                )}
                <TableHead numeric>Total RI Share (QS + SPL)</TableHead>
                {!isClaim && riShareCalcAvailable && <TableHead numeric>RI Share (Calc)</TableHead>}
                <TableHead numeric>Jumlah Baris</TableHead>
                <TableHead align="center">Spreading Status (Valid / Total)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton
                  rows={8}
                  columns={
                    isClaim
                      ? tableViewMode === 'SPLIT' ? 13 : 12
                      : (tableViewMode === 'SPLIT' ? 12 : 11) + (riShareCalcAvailable ? 1 : 0)
                  }
                  columnTypes={[
                    'index',
                    'text',
                    ...(tableViewMode === 'SPLIT' ? ['badge'] : []),
                    'code',
                    'badge',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'number',
                    'badge',
                  ]}
                />
              ) : filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={
                      isClaim
                        ? tableViewMode === 'SPLIT' ? 13 : 12
                        : (tableViewMode === 'SPLIT' ? 12 : 11) + (riShareCalcAvailable ? 1 : 0)
                    }
                    align="center"
                    className="py-12 text-xs text-[var(--color-ink-muted)] italic"
                  >
                    Tidak ada baris rekonsiliasi SOA yang cocok dengan filter saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {filteredItems.map((it, idx) => {
                  const spreadValidPct =
                    it.total_rows > 0
                      ? ((it.valid_spreading_rows / it.total_rows) * 100).toFixed(1)
                      : '0.0';
                  const allSpreadValid = it.invalid_spreading_rows === 0 && it.total_rows > 0;
                  const isSplit = tableViewMode === 'SPLIT' && Boolean(it.treaty_type);
                  const showQs = Number(it.qs_amount || 0) !== 0 || Number(it.os_qs_amount || 0) !== 0;
                  const showSpl = Number(it.surplus_amount || 0) !== 0 || Number(it.os_surplus_amount || 0) !== 0;

                  return (
                    <TableRow
                      key={
                        isSplit
                          ? `v1_split_${it.cedant_code}_${it.treaty_type}_${it.treaty_code}_${it.currency}_${idx}`
                          : `v1_merged_${it.cedant_code}_${it.treaty_code_qs}_${it.treaty_code_surplus}_${it.currency}_${idx}`
                      }
                      className="hover:bg-[var(--color-surface-sunken)]/50"
                    >
                      <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </TableCell>

                      {/* 1. Ceding Company */}
                      <TableCell className="text-xs">
                        <button
                          type="button"
                          onClick={() => onSelectCedant && onSelectCedant(it.cedant_code)}
                          className="flex items-center gap-2 text-left group cursor-pointer"
                          title={`Klik untuk memfilter ke cedant ${it.cedant_code} - ${it.cedant_name}`}
                        >
                          <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-bold text-[var(--color-ink)] group-hover:border-[var(--color-brand)] group-hover:text-[var(--color-brand)] transition-colors shrink-0">
                            {it.cedant_code}
                          </span>
                          <span className="font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors">
                            {it.cedant_name}
                          </span>
                        </button>
                      </TableCell>

                      {tableViewMode === 'SPLIT' && (
                        <TableCell align="center" className="font-mono text-[11px] whitespace-nowrap">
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
                              : it.treaty_role || 'UNMAPPED'}
                          </span>
                        </TableCell>
                      )}

                      {/* 2. Treaty Code (QS / Surplus) */}
                      <TableCell className="text-xs">
                        {isSplit ? (
                          (() => {
                            const parsed = parseStackedTreatyDisplay(it.treaty_code, it.treaty_type, it.treaty_name);
                            return (
                              <div className="flex flex-col gap-0.5">
                                {parsed.isDual ? (
                                  <div className="flex items-center gap-1.5 flex-wrap font-mono">
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                      QS: {parsed.qsCode}
                                    </span>
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                      SPL: {parsed.splCode}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="font-mono font-bold text-[11px] text-[var(--color-ink)]">
                                    {parsed.rawCode || '-'}
                                  </span>
                                )}
                                <span
                                  className="text-[11px] text-[var(--color-ink-muted)] max-w-md truncate"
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
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 flex-wrap font-mono">
                                  {it.treaty_code_qs && (showQs || !showSpl) && (
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                      QS: {it.treaty_code_qs}
                                    </span>
                                  )}
                                  {it.treaty_code_surplus && (showSpl || !showQs) && (
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                      SPL: {it.treaty_code_surplus}
                                    </span>
                                  )}
                                  {!it.treaty_code_qs && !it.treaty_code_surplus && (
                                    parsedMerged.isDual ? (
                                      <>
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                          QS: {parsedMerged.qsCode}
                                        </span>
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                          SPL: {parsedMerged.splCode}
                                        </span>
                                      </>
                                    ) : parsedMerged.rawCode && parsedMerged.rawCode !== 'UNMAPPED' && parsedMerged.rawCode !== '-' ? (
                                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                                        {parsedMerged.rawCode}
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-mono text-[var(--color-ink-muted)]">
                                        UNMAPPED
                                      </span>
                                    )
                                  )}
                                </div>
                                <span
                                  className="text-[11px] text-[var(--color-ink-muted)] max-w-md truncate"
                                  title={parsedMerged.displayName === '-' ? '' : parsedMerged.displayName}
                                >
                                  {parsedMerged.displayName}
                                </span>
                              </div>
                            );
                          })()
                        )}
                      </TableCell>

                      {/* 3. Original Currency */}
                      <TableCell align="center" className="font-mono text-xs">
                        <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-bold text-[var(--color-ink)]">
                          {it.currency}
                        </span>
                      </TableCell>

                      {/* Total 100% Premium / Incurred Claim 100% */}
                      <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {formatCurrencyDecimals(it.gross_100_amount, 2)}
                      </TableCell>

                      {/* 100% Ceded Premium (Khusus PREMI) */}
                      {!isClaim && (
                        <TableCell
                          numeric
                          className={`font-mono text-xs tabular-nums ${
                            Number(it.ceded_100_amount || 0) < 0
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'text-[var(--color-ink-muted)]'
                          }`}
                          title={`Calc: ${formatCurrencyDecimals(it.ceded_100_calc_amount || 0, 2)} | |Δ|: ${formatCurrencyDecimals(Math.abs(Number(it.ceded_100_amount || 0) - Number(it.ceded_100_calc_amount || 0)), 2)}`}
                        >
                          {formatCurrencyDecimals(it.ceded_100_amount || 0, 2)}
                        </TableCell>
                      )}

                      {/* 4. Total Quota Share */}
                      <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                        {formatCurrencyDecimals(it.qs_amount, 2)}
                      </TableCell>

                      {/* 5. Total Surplus */}
                      <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                        {formatCurrencyDecimals(it.surplus_amount, 2)}
                      </TableCell>

                      {isClaim && (
                        <>
                          <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                            {formatCurrencyDecimals(it.os_qs_amount, 2)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                            {formatCurrencyDecimals(it.os_surplus_amount, 2)}
                          </TableCell>
                        </>
                      )}

                      {/* Total Share (QS + Surplus) */}
                      <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                        {formatCurrencyDecimals(it.total_share_amount, 2)}
                      </TableCell>

                      {!isClaim && riShareCalcAvailable && (
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            Number(it.ri_share_calc_amount || 0) < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-[var(--color-ink)]'
                          }`}
                          title={`|Bordero − Calc|: ${formatCurrencyDecimals(Math.abs(Number(it.total_share_amount || 0) - Number(it.ri_share_calc_amount || 0)), 2)}`}
                        >
                          {formatCurrencyDecimals(it.ri_share_calc_amount || 0, 2)}
                        </TableCell>
                      )}

                      {/* Jumlah Baris */}
                      <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                        {Number(it.total_rows || 0).toLocaleString('en-US')}
                      </TableCell>

                      {/* Spreading Status */}
                      <TableCell align="center" className="text-xs whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded font-bold border ${
                              allSpreadValid
                                ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30'
                                : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/30'
                            }`}
                          >
                            {it.valid_spreading_rows.toLocaleString('en-US')} / {it.total_rows.toLocaleString('en-US')} ({spreadValidPct}%)
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}

                  {v1GrandTotals.map((gt) => {
                      const gtCeded = Number(gt.ceded_100_amount || 0);
                      const gtCededCalc = Number(gt.ceded_100_calc_amount || 0);
                      const gtCededDiff = Math.abs(gtCeded - gtCededCalc);
                      const gtValidPct =
                        gt.total_rows > 0
                          ? ((gt.valid_spreading_rows / gt.total_rows) * 100).toFixed(1)
                          : '0.0';
                      return (
                        <TableRow
                          key={`v1_gt_${gt.currency}`}
                          className="bg-[var(--color-brand-soft)]/70 font-bold border-t-2 border-[var(--color-brand)]/35"
                        >
                          <TableCell
                            colSpan={tableViewMode === 'SPLIT' ? 5 : 4}
                            className="text-xs font-bold text-[var(--color-brand)]"
                          >
                            <span>GRAND TOTAL ({gt.currency})</span>
                            <span className="block text-[10px] font-normal text-[var(--color-ink-muted)]">
                              {tableSearch.trim()
                                ? 'Akumulasi baris hasil pencarian saat ini'
                                : 'Akumulasi unique currency sesuai kartu ringkasan di atas'}
                            </span>
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                            {formatCurrencyDecimals(gt.gross_100_amount || 0, 2)}
                          </TableCell>
                          {!isClaim && (
                            <TableCell
                              numeric
                              className={`font-mono text-xs font-bold tabular-nums ${
                                gtCeded < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                              }`}
                              title={`Calc: ${formatCurrencyDecimals(gtCededCalc, 2)} | |Ceded − Calc|: ${formatCurrencyDecimals(gtCededDiff, 2)}`}
                            >
                              {formatCurrencyDecimals(gtCeded, 2)}
                            </TableCell>
                          )}
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                            {formatCurrencyDecimals(gt.qs_amount || 0, 2)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums">
                            {formatCurrencyDecimals(gt.surplus_amount || 0, 2)}
                          </TableCell>
                          {isClaim && (
                            <>
                              <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink-muted)] tabular-nums">
                                {formatCurrencyDecimals(gt.os_qs_amount || 0, 2)}
                              </TableCell>
                              <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink-muted)] tabular-nums">
                                {formatCurrencyDecimals(gt.os_surplus_amount || 0, 2)}
                              </TableCell>
                            </>
                          )}
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                            {formatCurrencyDecimals(gt.total_share_amount || 0, 2)}
                          </TableCell>
                          {!isClaim && riShareCalcAvailable && (
                            <TableCell
                              numeric
                              className={`font-mono text-xs font-bold tabular-nums ${
                                Number(gt.ri_share_calc_amount || 0) < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-[var(--color-ink)]'
                              }`}
                              title={`|Bordero − Calc|: ${formatCurrencyDecimals(Math.abs(Number(gt.total_share_amount || 0) - Number(gt.ri_share_calc_amount || 0)), 2)}`}
                            >
                              {formatCurrencyDecimals(gt.ri_share_calc_amount || 0, 2)}
                            </TableCell>
                          )}
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                            {Number(gt.total_rows || 0).toLocaleString('en-US')}
                          </TableCell>
                          <TableCell align="center" className="font-mono text-[11px] font-bold text-[var(--color-ink)] whitespace-nowrap">
                            {Number(gt.valid_spreading_rows || 0).toLocaleString('en-US')} /{' '}
                            {Number(gt.total_rows || 0).toLocaleString('en-US')} ({gtValidPct}%)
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
    </div>
  );
}

