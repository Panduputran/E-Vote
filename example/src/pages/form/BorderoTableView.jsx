import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import apiClient from '../../utils/apiClient';
import CedantSearchSelect from '../../components/ui/CedantSearchSelect';
import { getCache, setCache } from '../../utils/cacheManager';
import { formatExactDecimal, isNegativeDecimal } from '../../utils/formatDecimal';
import {
  buildCsvContent,
  triggerBlobDownload,
  parseContentDispositionFilename,
  extractBlobErrorMessage,
} from '../../utils/downloadUtils';
import {
  Search,
  Download,
  RefreshCw,
  Archive,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  DatabaseZap,
  FolderOpen,
  Calendar,
  Copy,
  Check,
  X,
} from 'lucide-react';
import {
  PageHeader,
  Button,
  Modal,
  Badge,
  DropdownSelect,
  TableRowsSkeleton,
} from '../../components/ui';
import { Panel, SegmentedControl } from '../../components/dashboard';

function normalizePeriodToken(str) {
  return String(str || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .replace(/^TW([1-4])\b/, 'Q$1');
}

function resolveCedantFromParam(param, cedants) {
  const needle = String(param || '').trim().toLowerCase();
  if (!needle || !Array.isArray(cedants) || cedants.length === 0) return '';
  const exact = cedants.find(
    (c) =>
      String(c.code || '').trim().toLowerCase() === needle ||
      String(c.comp_code || '').trim().toLowerCase() === needle
  );
  if (exact) return exact.code;
  const fuzzy = cedants.find(
    (c) =>
      String(c.shortName || '').trim().toLowerCase() === needle ||
      String(c.name || '').trim().toLowerCase().includes(needle)
  );
  return fuzzy ? fuzzy.code : '';
}

export default function BorderoTableView({
  cob = 'FIRE',
  cedants = [],
  title = 'Bordereau Data',
  description = 'Transaction records for Premium and Claims.',
  icon: CobIcon,
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTypeParam = String(searchParams.get('type') || '').trim().toUpperCase();
  const urlCedantParam = String(searchParams.get('cedant') || '').trim();
  const urlPeriodParam = String(searchParams.get('period') || '').trim();
  const urlSearchParam = String(searchParams.get('search') || '').trim();
  const urlFromParam = String(searchParams.get('from') || '').trim();

  const [selectedCedant, setSelectedCedant] = useState(
    () => resolveCedantFromParam(urlCedantParam, cedants) || cedants[0]?.code || ''
  );
  const [selectedType, setSelectedType] = useState(() =>
    urlTypeParam === 'KLAIM' || urlTypeParam === 'CLAIM' ? 'KLAIM' : 'PREMIUM'
  );
  const pendingUrlPeriodRef = useRef(urlPeriodParam);
  const appliedUrlKeyRef = useRef(
    `${urlTypeParam}|${urlCedantParam}|${urlPeriodParam}|${urlSearchParam}`
  );

  // Sync URL query params when navigating via deep-link (e.g., from Cash Call or Premi Match)
  useEffect(() => {
    const nextKey = `${urlTypeParam}|${urlCedantParam}|${urlPeriodParam}|${urlSearchParam}`;
    const resolvedFromUrl = resolveCedantFromParam(urlCedantParam, cedants);

    if (nextKey !== appliedUrlKeyRef.current) {
      appliedUrlKeyRef.current = nextKey;
      if (urlTypeParam === 'KLAIM' || urlTypeParam === 'CLAIM') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedType('KLAIM');
      } else if (urlTypeParam === 'PREMIUM' || urlTypeParam === 'PREMI') {
        setSelectedType('PREMIUM');
      }
      if (resolvedFromUrl) {
        setSelectedCedant(resolvedFromUrl);
      }
      if (urlPeriodParam) {
        pendingUrlPeriodRef.current = urlPeriodParam;
      }
      if (urlSearchParam) {
        setSearchQuery(urlSearchParam);
        setDebouncedSearch(urlSearchParam);
        setPage(1);
      }
      return;
    }

    // When dynamic comp_code list arrives from useCedants, re-resolve URL cedant
    if (urlCedantParam && resolvedFromUrl && resolvedFromUrl !== selectedCedant) {
      if (urlPeriodParam) {
        pendingUrlPeriodRef.current = urlPeriodParam;
      }
      setSelectedCedant(resolvedFromUrl);
      return;
    }

    if (cedants.length > 0 && !cedants.some(c => c.code === selectedCedant)) {
      setSelectedCedant(resolvedFromUrl || cedants[0].code);
    }
  }, [cedants, selectedCedant, urlTypeParam, urlCedantParam, urlPeriodParam, urlSearchParam]);

  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'VALID' | 'WARNING'


  const [periodList, setPeriodList] = useState([]);
  const [filterPeriod, setFilterPeriod] = useState('ALL');
  const [periodsReadyForTable, setPeriodsReadyForTable] = useState('');
  const [periodSortOrder, setPeriodSortOrder] = useState('desc'); // 'desc' | 'asc'


  const [columns, setColumns] = useState([]);
  const [dataList, setDataList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => urlSearchParam);
  const [debouncedSearch, setDebouncedSearch] = useState(() => urlSearchParam);
  const [searchCol, setSearchCol] = useState('ALL');
  const [searchMode, setSearchMode] = useState('contains'); // 'contains' | 'starts_with' | 'exact'
  const [selectedCell, setSelectedCell] = useState(null); // { rowIdx, colName, value }
  const [copiedCell, setCopiedCell] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }
      if (!selectedCell) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setSelectedCell(null);
        return;
      }
      const colIdx = columns.indexOf(selectedCell.colName);
      if (colIdx < 0) return;

      let nextRow = selectedCell.rowIdx;
      let nextColIdx = colIdx;
      if (e.key === 'ArrowDown') nextRow = Math.min(dataList.length - 1, nextRow + 1);
      else if (e.key === 'ArrowUp') nextRow = Math.max(0, nextRow - 1);
      else if (e.key === 'ArrowRight') nextColIdx = Math.min(columns.length - 1, nextColIdx + 1);
      else if (e.key === 'ArrowLeft') nextColIdx = Math.max(0, nextColIdx - 1);
      else return;

      e.preventDefault();
      const nextColName = columns[nextColIdx];
      const nextVal = dataList[nextRow]?.[nextColName];
      setSelectedCell({ rowIdx: nextRow, colName: nextColName, value: nextVal });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCell, columns, dataList]);

  const [isTableExists, setIsTableExists] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [warningTotal, setWarningTotal] = useState(0);
  const [validTotal, setValidTotal] = useState(0);

  const [openExportModal, setOpenExportModal] = useState(false);
  const [exportScope, setExportScope] = useState('CURRENT_PAGE'); // 'CURRENT_PAGE' | 'ALL_DATA'
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const currentTableName = useMemo(() => {
    const cobLower = cob.toLowerCase();
    const found = cedants.find(c => c.code === selectedCedant) || cedants[0];
    if (found) {
      return selectedType === 'PREMIUM' ? found.prefix_premi : found.prefix_claim;
    }
    return selectedType === 'PREMIUM' ? `premi_${selectedCedant}_${cobLower}` : `claim_${selectedCedant}_${cobLower}`;
  }, [selectedCedant, selectedType, cedants, cob]);

  const mandatoryKeywords = useMemo(() => [
    'policy', 'polis', 'insured', 'name',
    'tsi', 'sum_insured', 'premium', 'premi', 'gross_premium',
    'claim_no', 'claim_number', 'claim_amount', 'reinsurance_claim',
    'cause_of_loss', 'cause', 'penyebab',
    'date_of_loss', 'dol', 'loss_date', 'period_of_insurance_start',
    'period_of_insurance_end', 'start_period', 'end_period',
  ], []);

  const exactExcludedColumns = useMemo(() => new Set([
    'no', 'id', 'remarks', 'unnamed', 'notes', 'object_info_1', 'object_info_2',
    'treaty_id', 'treaty_year', 'reinsurer_id', 'claim_event',
    'start_period_master_policy', 'our_share_percent', 'reinsurer_share_percent',
    'created_at', 'period', 'cedant_name',
  ]), []);

  const excludedSubstrings = useMemo(() => [
    'spl', 'surplus', 'share_spl', 'share_qs', 'others', 'spreading',
    'breakdown', 'mb', 'stock', 'tpl', 'bi',
  ], []);

  const isNumericCol = (col) => {
    const c = String(col || '').toLowerCase();
    return c.includes('tsi') || c.includes('premi') || c.includes('premium') ||
           c.includes('klaim') || c.includes('claim') || c.includes('amount') ||
           c.includes('share') || c.includes('rate') || c.includes('percent') ||
           c.includes('sum_insured') || c.includes('baris') || c.includes('total') ||
           c === 'id' || c === 'no';
  };

  const fetchPeriodList = useCallback(async (tableName, force = false) => {
    await Promise.resolve();
    const cacheKey = `table_periods_${tableName}`;
    if (!force) {
      const cached = getCache(cacheKey, 120000);
      if (cached) {
        setPeriodList(cached);
        return;
      }
    }
    try {
      const response = await apiClient.get(`/tables/${tableName}/periods`);
      if (response.data?.status === 'success') {
        const periods = response.data.periods || [];
        setPeriodList(periods);
        setCache(cacheKey, periods, ['tables'], 120000);
      }
    } catch {
      setPeriodList([]);
    }
  }, []);

  const fetchTableData = useCallback(async (
    tableName,
    targetPage = 1,
    currentLimit = limit,
    currentStatus = filterStatus,
    currentPeriod = filterPeriod,
    force = false
  ) => {
    await Promise.resolve();
    const cacheKey = `table_data_${tableName}_p${targetPage}_l${currentLimit}_s${currentStatus}_per${currentPeriod}`;
    if (!force) {
      const cached = getCache(cacheKey, 120000);
      if (cached) {
        setIsTableExists(cached.isTableExists);
        setColumns(cached.columns);
        setDataList(cached.dataList);
        setTotalRows(cached.totalRows);
        setWarningTotal(cached.warningTotal);
        setValidTotal(cached.validTotal);
        setTotalPages(cached.totalPages);
        setPage(cached.page);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    try {
      const response = await apiClient.get(`/tables/${tableName}/data`, {
        params: {
          page: targetPage,
          limit: currentLimit,
          status: currentStatus,
          period: currentPeriod,
          sort_period: periodSortOrder,
          search: debouncedSearch,
          search_col: searchCol,
          search_mode: searchMode,
        },
      });

      if (response.data?.status === 'empty') {
        const result = {
          isTableExists: false,
          columns: [],
          dataList: [],
          totalRows: 0,
          warningTotal: 0,
          validTotal: 0,
          totalPages: 1,
          page: 1,
        };
        setIsTableExists(result.isTableExists);
        setDataList(result.dataList);
        setColumns(result.columns);
        setTotalRows(result.totalRows);
        setWarningTotal(result.warningTotal);
        setValidTotal(result.validTotal);
        setTotalPages(result.totalPages);
        setCache(cacheKey, result, ['tables'], 120000);
        return;
      }

      if (response.data?.status === 'success') {
        const result = {
          isTableExists: true,
          columns: response.data.columns || [],
          dataList: response.data.data || [],
          totalRows: response.data.total_rows || 0,
          warningTotal: response.data.warning_total || 0,
          validTotal: response.data.valid_total || 0,
          totalPages: response.data.total_pages || 1,
          page: response.data.page || 1,
        };
        setIsTableExists(result.isTableExists);
        setColumns(result.columns);
        setDataList(result.dataList);
        setTotalRows(result.totalRows);
        setWarningTotal(result.warningTotal);
        setValidTotal(result.validTotal);
        setTotalPages(result.totalPages);
        setPage(result.page);
        setCache(cacheKey, result, ['tables'], 120000);
      }
    } catch {
      setIsTableExists(false);
      setDataList([]);
      setColumns([]);
      setTotalRows(0);
      setWarningTotal(0);
      setValidTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [limit, filterStatus, filterPeriod, periodSortOrder, debouncedSearch, searchCol, searchMode]);

  useEffect(() => {
    if (!currentTableName) return;
    let ignore = false;

    const resolveInitialPeriod = (periods) => {
      const requested = pendingUrlPeriodRef.current;
      if (requested) {
        const reqUp = requested.trim().toUpperCase();
        const reqNorm = normalizePeriodToken(requested);
        const match = periods.find(
          (p) =>
            String(p.period || '').trim().toUpperCase() === reqUp ||
            normalizePeriodToken(p.period) === reqNorm
        );
        pendingUrlPeriodRef.current = '';
        if (match) return match.period;
        return 'ALL';
      }
      return periods.length > 0 ? periods[0].period : 'ALL';
    };

    Promise.resolve().then(async () => {
      if (ignore) return;
      const cacheKey = `table_periods_v2_${currentTableName}`;
      const cached = getCache(cacheKey, 120000);
      if (cached) {
        if (!ignore) {
          setPeriodList(cached);
          setFilterPeriod(resolveInitialPeriod(cached));
          setPage(1);
          setPeriodsReadyForTable(currentTableName);
        }
        return;
      }

      try {
        const response = await apiClient.get(`/tables/${currentTableName}/periods`);
        if (!ignore && response.data?.status === 'success') {
          const periods = response.data.periods || [];
          setPeriodList(periods);
          setFilterPeriod(resolveInitialPeriod(periods));
          setPage(1);
          setCache(cacheKey, periods, ['tables'], 120000);
          setPeriodsReadyForTable(currentTableName);
        } else if (!ignore) {
          setPeriodList([]);
          setFilterPeriod('ALL');
          setPeriodsReadyForTable(currentTableName);
        }
      } catch {
        if (!ignore) {
          setPeriodList([]);
          setFilterPeriod('ALL');
          setPeriodsReadyForTable(currentTableName);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [currentTableName]);

  useEffect(() => {
    if (!currentTableName || periodsReadyForTable !== currentTableName) return;
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      const cacheKey = `table_data_v3_${currentTableName}_p${page}_l${limit}_s${filterStatus}_per${filterPeriod}_sort${periodSortOrder}_q${debouncedSearch}_c${searchCol}_m${searchMode}`;
      const cached = getCache(cacheKey, 120000);
      if (cached) {
        if (!ignore) {
          setIsTableExists(cached.isTableExists);
          setColumns(cached.columns);
          setDataList(cached.dataList);
          setTotalRows(cached.totalRows);
          setWarningTotal(cached.warningTotal);
          setValidTotal(cached.validTotal);
          setTotalPages(cached.totalPages);
          setPage(cached.page);
          setLoading(false);
        }
        return;
      }

      if (!ignore) setLoading(true);
      try {
        const response = await apiClient.get(`/tables/${currentTableName}/data`, {
          params: {
            page,
            limit,
            status: filterStatus,
            period: filterPeriod,
            sort_period: periodSortOrder,
            search: debouncedSearch,
            search_col: searchCol,
            search_mode: searchMode,
          },
        });

        if (!ignore) {
          if (response.data?.status === 'empty') {
            const result = {
              isTableExists: false,
              columns: [],
              dataList: [],
              totalRows: 0,
              warningTotal: 0,
              validTotal: 0,
              totalPages: 1,
              page: 1,
            };
            setIsTableExists(result.isTableExists);
            setDataList(result.dataList);
            setColumns(result.columns);
            setTotalRows(result.totalRows);
            setWarningTotal(result.warningTotal);
            setValidTotal(result.validTotal);
            setTotalPages(result.totalPages);
            setCache(cacheKey, result, ['tables'], 120000);
            return;
          }

          if (response.data?.status === 'success') {
            const result = {
              isTableExists: true,
              columns: response.data.columns || [],
              dataList: response.data.data || [],
              totalRows: response.data.total_rows || 0,
              warningTotal: response.data.warning_total || 0,
              validTotal: response.data.valid_total || 0,
              totalPages: response.data.total_pages || 1,
              page: response.data.page || 1,
            };
            setIsTableExists(result.isTableExists);
            setColumns(result.columns);
            setDataList(result.dataList);
            setTotalRows(result.totalRows);
            setWarningTotal(result.warningTotal);
            setValidTotal(result.validTotal);
            setTotalPages(result.totalPages);
            setPage(result.page);
            setCache(cacheKey, result, ['tables'], 120000);
          }
        }
      } catch {
        if (!ignore) {
          setIsTableExists(false);
          setDataList([]);
          setColumns([]);
          setTotalRows(0);
          setWarningTotal(0);
          setValidTotal(0);
          setTotalPages(1);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [currentTableName, periodsReadyForTable, page, limit, filterStatus, filterPeriod, periodSortOrder, debouncedSearch, searchCol, searchMode]);



  const handleCedantChange = (cedantCode) => {
    setSelectedCedant(cedantCode);
    setSearchCol('ALL');
    setSelectedCell(null);
    setPage(1);
  };

  const handleTypeChange = (typeVal) => {
    setSelectedType(typeVal);
    setSearchCol('ALL');
    setSelectedCell(null);
    setPage(1);
  };

  const handleStatusChange = (newStatus) => {
    setFilterStatus(newStatus);
    setPage(1);
  };

  const handlePeriodChange = (newPeriod) => {
    setFilterPeriod(newPeriod);
    setPage(1);
  };

  const handleTogglePeriodSort = () => {
    setPeriodSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    setPage(1);
  };

  const defaultLatestPeriod = periodList.length > 0 ? periodList[0].period : 'ALL';
  const isAnyFilterActive =
    filterPeriod !== defaultLatestPeriod ||
    filterStatus !== 'ALL' ||
    searchQuery.trim() !== '' ||
    searchCol !== 'ALL' ||
    searchMode !== 'contains' ||
    periodSortOrder !== 'desc';

  const handleResetAllFilters = () => {
    setFilterPeriod(defaultLatestPeriod);
    setFilterStatus('ALL');
    setSearchQuery('');
    setDebouncedSearch('');
    setSearchCol('ALL');
    setSearchMode('contains');
    setPeriodSortOrder('desc');
    setSelectedCell(null);
    setPage(1);
  };

  const handleCopyActiveCell = async () => {
    if (!selectedCell) return;
    try {
      await navigator.clipboard.writeText(String(selectedCell.value ?? ''));
      setCopiedCell(true);
      setTimeout(() => setCopiedCell(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const executeExport = async () => {
    setExportError('');
    setIsExporting(true);
    try {
      const cedantLabel = selectedCedant === 'ALL' ? 'ALL_CEDANTS' : selectedCedant.toUpperCase();
      const typeLabel = selectedType === 'PREMIUM' ? 'PREMIUM' : 'CLAIMS';
      const periodLabel = filterPeriod === 'ALL' ? 'ALL_PERIODS' : filterPeriod.replace(/\s+/g, '_');
      const scopeLabel = exportScope === 'CURRENT_PAGE' ? `PAGE_${page}` : 'ALL';
      const downloadFileName = `BORDEREAU_${cob}_${cedantLabel}_${typeLabel}_${periodLabel}_${scopeLabel}.csv`;

      if (exportScope === 'ALL_DATA') {
        if (!currentTableName) {
          setExportError('Target dataset is not resolved.');
          return;
        }
        const response = await apiClient.get(`/tables/${currentTableName}/export`, {
          params: {
            status: filterStatus,
            period: filterPeriod,
            search: debouncedSearch,
            search_col: searchCol,
            search_mode: searchMode,
          },
          responseType: 'blob',
        });

        const finalName = parseContentDispositionFilename(
          response.headers?.['content-disposition'],
          downloadFileName
        );
        triggerBlobDownload(
          new Blob([response.data], { type: 'text/csv;charset=utf-8;' }),
          finalName,
          'text/csv;charset=utf-8;'
        );
      } else {
        if (dataList.length === 0) {
          setExportError('No visible records on the current page to export.');
          return;
        }

        const rows = dataList.map((row) => columns.map((col) => row[col] ?? ''));
        const csvContent = buildCsvContent(columns, rows, {
          delimiter: ',',
          includeSepDirective: false,
          includeBom: true,
        });
        triggerBlobDownload(csvContent, downloadFileName, 'text/csv;charset=utf-8;');
      }

      setOpenExportModal(false);
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Failed to export bordereau CSV. Please try again.'
      );
      setExportError(msg);
    } finally {
      setIsExporting(false);
    }
  };

  const processedData = useMemo(() => {
    if (!isTableExists) return [];
    return dataList.map((row) => {
      const missingFields = [];

      columns.forEach((col) => {
        const colLower = String(col).toLowerCase().trim();
        const isExcluded = exactExcludedColumns.has(colLower) || excludedSubstrings.some(sub => colLower.includes(sub));
        const isMandatory = mandatoryKeywords.some(kw => colLower === kw || colLower.includes(kw)) && !isExcluded;

        const val = row[col];
        const isNullOrEmpty = (
          val === null ||
          val === undefined ||
          String(val).trim() === '' ||
          String(val).toLowerCase() === 'nan' ||
          String(val).toLowerCase() === '<na>' ||
          String(val).toLowerCase() === 'none' ||
          String(val).toLowerCase() === 'null'
        );

        if (isMandatory && isNullOrEmpty) {
          missingFields.push(col);
        }
      });

      return {
        ...row,
        _status: missingFields.length > 0 ? 'WARNING' : 'VALID',
        _missingFields: missingFields,
      };
    });
  }, [dataList, columns, isTableExists, exactExcludedColumns, excludedSubstrings, mandatoryKeywords]);

  const filteredData = processedData;

  const activeCedantObj = cedants.find(c => c.code === selectedCedant) || { name: selectedCedant };
  const totalEvaluated = validTotal + warningTotal;
  const validRate = totalEvaluated > 0 ? Math.round((validTotal / totalEvaluated) * 1000) / 10 : 0;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 font-sans saas-page-enter">
      {/* 1 — PAGE HEADER */}
      <PageHeader
        eyebrow="Bordereau Repository"
        title={title}
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                fetchPeriodList(currentTableName, true);
                fetchTableData(currentTableName, page, limit, filterStatus, filterPeriod, true);
              }}
              loading={loading}
              icon={RefreshCw}
              className="h-9 px-3.5 font-medium"
            >
              Refresh
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const params = new URLSearchParams({
                  tab: 'versions',
                  table: currentTableName,
                });
                if (filterPeriod && filterPeriod !== 'ALL') {
                  params.set('period', filterPeriod);
                }
                navigate(`/history?${params.toString()}`);
              }}
              icon={Archive}
              className="h-9 px-3.5 font-medium"
              title="View historical snapshots and create manual backups for this dataset"
            >
              Versions & Backup
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setOpenExportModal(true)}
              disabled={!isTableExists || totalRows === 0}
              icon={Download}
              className="h-9 px-3.5 font-medium"
            >
              Export Data
            </Button>
          </div>
        }
      />

      {/* Active Deep-Link Banner (when redirected from Cash Call / Premi Match) */}
      {(urlFromParam === 'cashcall' || urlFromParam === 'premi-match') && (
        <div className="px-4 py-2.5 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-2 flex-wrap text-[var(--color-ink)]">
            <Badge tone="premi">
              {urlFromParam === 'premi-match' ? 'Dari Premi Match' : 'Dari Cash Call'}
            </Badge>
            <span>
              Menampilkan <strong>{selectedType === 'KLAIM' ? 'Claims' : 'Premium'}</strong> ·{' '}
              <strong>{activeCedantObj.shortName || activeCedantObj.name}</strong>
              {filterPeriod && filterPeriod !== 'ALL' ? (
                <>
                  {' '}· Periode <strong className="font-mono text-[var(--color-brand)]">{filterPeriod}</strong>
                </>
              ) : null}
              {debouncedSearch ? (
                <>
                  {' '}· Pencarian <strong className="font-mono text-[var(--color-brand)]">&ldquo;{debouncedSearch}&rdquo;</strong>
                </>
              ) : null}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {debouncedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDebouncedSearch('');
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded-[6px] border border-[var(--color-brand-line)] bg-[var(--color-surface)] text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Tampilkan Semua Baris Periode Ini
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="p-1 rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              title="Tutup banner filter redirect"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2 — UNBOXED TYPOGRAPHIC KPI BAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 lg:gap-y-0 lg:divide-x divide-[var(--color-line)] pb-4 border-b border-[var(--color-line)]">
        <div className="pr-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Total Records
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {isTableExists ? totalRows.toLocaleString('en-US') : '0'}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              {selectedType === 'PREMIUM' ? 'Premium' : 'Claims'}
            </span>
          </div>
        </div>

        <div className="lg:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Valid Rows
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {isTableExists ? validTotal.toLocaleString('en-US') : '0'}
            </span>
            {isTableExists && totalEvaluated > 0 && (
              <span className="text-xs font-semibold text-[var(--color-valid)] tabular-nums">
                {validRate}%
              </span>
            )}
          </div>
        </div>

        <div className="pr-4 lg:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Needs Review
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <button
              type="button"
              disabled={!isTableExists || warningTotal === 0}
              onClick={() => handleStatusChange(filterStatus === 'WARNING' ? 'ALL' : 'WARNING')}
              className={`text-2xl font-bold tracking-tight tabular-nums transition-colors ${
                warningTotal > 0
                  ? 'text-[var(--color-brand)] hover:underline cursor-pointer'
                  : 'text-[var(--color-ink)] cursor-default'
              }`}
              title={warningTotal > 0 ? 'Filter rows needing review' : 'No warnings on this dataset'}
            >
              {isTableExists ? warningTotal.toLocaleString('en-US') : '0'}
            </button>
            <span className="text-xs text-[var(--color-ink-muted)]">
              {warningTotal > 0 ? 'missing mandatory' : 'all complete'}
            </span>
          </div>
        </div>

        <div className="lg:pl-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Periods Loaded
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {isTableExists ? periodList.length.toLocaleString('en-US') : '0'}
            </span>
            <code className="text-[11px] font-mono text-[var(--color-brand)] truncate max-w-[190px]" title={currentTableName}>
              {currentTableName}
            </code>
          </div>
        </div>
      </div>

      {/* 3 — UNIFIED WORKSPACE PANEL */}
      <Panel
        padded={false}
        title={activeCedantObj.name || 'Select Ceding Company'}
        description={`${selectedType === 'PREMIUM' ? 'Premium' : 'Claims'} ${cob} transaction records`}
        badge={currentTableName}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <CedantSearchSelect
              value={selectedCedant}
              onChange={handleCedantChange}
              options={cedants.filter((cedant) => !cedant.is_all)}
              className="w-full sm:w-72"
            />
            <SegmentedControl
              size="sm"
              variant="surface"
              value={selectedType}
              onChange={handleTypeChange}
              options={[
                { value: 'PREMIUM', label: 'Premium' },
                { value: 'KLAIM', label: 'Claims' },
              ]}
            />
          </div>
        }
      >
        {/* Integrated Excel-Style Find & Filter Toolbar */}
        <div className="px-5 py-3 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/35 space-y-2.5">
          {/* Row 1: Safe Server-Side Find / LIKE Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Find across entire table (Ctrl+F)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  disabled={!isTableExists}
                  className="w-full pl-9 pr-8 h-9 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[length:var(--text-body-sm)] font-medium text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] disabled:opacity-50 disabled:cursor-not-allowed outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery('');
                      setDebouncedSearch('');
                      setPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <DropdownSelect
                disabled={!isTableExists || columns.length === 0}
                value={searchCol}
                onChange={(val) => {
                  setSearchCol(val);
                  setPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'All Columns' },
                  ...columns.map((c) => ({ value: c, label: c })),
                ]}
                searchable={columns.length > 6}
                searchPlaceholder="Find column..."
                className="w-44"
              />

              <DropdownSelect
                disabled={!isTableExists}
                value={searchMode}
                onChange={(val) => {
                  setSearchMode(val);
                  setPage(1);
                }}
                options={[
                  { value: 'contains', label: 'Contains (LIKE)' },
                  { value: 'starts_with', label: 'Starts With' },
                  { value: 'exact', label: 'Exact Match' },
                ]}
                searchable={false}
                className="w-40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <DropdownSelect
                disabled={!isTableExists || periodList.length === 0}
                value={filterPeriod}
                onChange={handlePeriodChange}
                options={[
                  ...periodList.map((p) => ({
                    value: p.period,
                    label: `${p.period} (${p.count.toLocaleString('en-US')})`,
                  })),
                  {
                    value: 'ALL',
                    label: `All Periods (${periodList.reduce((s, p) => s + (p.count || 0), 0).toLocaleString('en-US')})`,
                  },
                ]}
                icon={Calendar}
                searchable={periodList.length > 5}
                className="w-48"
              />

              <button
                type="button"
                disabled={!isTableExists || periodList.length === 0}
                onClick={handleTogglePeriodSort}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)]/40 hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/35 hover:-translate-y-[0.5px] active:translate-y-0 text-xs font-semibold text-[var(--color-ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer shrink-0 shadow-[var(--shadow-raised)]"
                title={`Sort by Period: currently ${periodSortOrder === 'desc' ? 'Newest First' : 'Oldest First'}. Click to toggle.`}
              >
                {periodSortOrder === 'desc' ? (
                  <ArrowDown className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                ) : (
                  <ArrowUp className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                )}
                <span>{periodSortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Status Filter + Rows Per Page + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[var(--color-line)]/70">
            <div className="flex flex-wrap items-center gap-2.5">
              <SegmentedControl
                size="sm"
                variant="surface"
                value={filterStatus}
                onChange={(val) => {
                  if (isTableExists) handleStatusChange(val);
                }}
                options={[
                  { value: 'ALL', label: `All (${totalEvaluated})` },
                  { value: 'VALID', label: `Valid (${validTotal})` },
                  { value: 'WARNING', label: `Warning (${warningTotal})` },
                ]}
              />

              {debouncedSearch && (
                <span className="text-xs font-medium text-[var(--color-brand)] tabular-nums">
                  {totalRows.toLocaleString('en-US')} matches found
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isAnyFilterActive && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleResetAllFilters}
                  icon={X}
                  className="h-8 px-2.5"
                >
                  Reset
                </Button>
              )}

              <DropdownSelect
                value={limit}
                disabled={!isTableExists}
                onChange={(val) => setLimit(Number(val))}
                options={[
                  { value: 25, label: '25 Rows' },
                  { value: 50, label: '50 Rows' },
                  { value: 100, label: '100 Rows' },
                ]}
                searchable={false}
                className="w-28"
              />
            </div>
          </div>
        </div>

        {/* Excel-Like Formula / Cell Inspector Bar */}
        {isTableExists && (
          <div className="px-4 py-1.5 border-b border-[var(--color-line)] bg-[var(--color-surface)] flex items-center gap-3 text-xs">
            <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-semibold text-[11px] text-[var(--color-ink-muted)] shrink-0 min-w-[110px] text-center">
              {selectedCell ? `R${(page - 1) * limit + selectedCell.rowIdx + 1} · ${selectedCell.colName}` : 'Cell Preview'}
            </span>
            <span className="font-mono text-[11px] text-[var(--color-ink-faint)] select-none">fx</span>
            <div className="flex-1 font-mono text-xs text-[var(--color-ink)] truncate">
              {selectedCell
                ? (selectedCell.value === null || selectedCell.value === undefined || selectedCell.value === '' ? '—' : String(selectedCell.value))
                : <span className="text-[var(--color-ink-muted)] font-sans">Click any cell to inspect full value or copy</span>}
            </div>
            {selectedCell && (
              <button
                type="button"
                onClick={handleCopyActiveCell}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)] text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer shrink-0"
              >
                {copiedCell ? <Check className="w-3 h-3 text-[var(--color-valid)]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCell ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>
        )}

        {/* Table Body Area */}
        {!isTableExists ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-12 h-12 bg-[var(--color-brand-soft)] text-[var(--color-brand)] rounded-xl flex items-center justify-center mb-3.5 border border-[var(--color-brand-line)]">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-[length:var(--text-body)] font-bold text-[var(--color-ink)] mb-1">No Data Available</h3>
            <p className="text-[var(--color-ink-muted)] text-[length:var(--text-body-sm)] max-w-md">
              Records for <strong className="text-[var(--color-brand)] font-semibold">{activeCedantObj.name}</strong> ({selectedType === 'PREMIUM' ? 'Premium' : 'Claims'}) have not been uploaded yet. Upload bordereau files from Upload Bordereau to populate this dataset.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="overflow-x-auto table-scroll relative min-h-[380px]">
              <table className="w-full text-left border-separate border-spacing-0 whitespace-nowrap text-[12.5px]">
                <thead className="sticky top-0 z-20 bg-[var(--color-brand)] text-white">
                  <tr className="text-white text-[11.5px] font-semibold tracking-wide">
                    <th
                      scope="col"
                      className="px-2 py-2.5 text-center border-b border-r border-white/15 bg-[var(--color-brand)] text-white sticky left-0 z-30 min-w-[44px] w-[44px] max-w-[44px] font-mono"
                    >
                      #
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-center border-b border-r border-white/20 bg-[var(--color-brand)] text-white sticky left-[44px] z-30 min-w-[118px] w-[118px] max-w-[118px] shadow-[2px_0_4px_-2px_rgba(15,23,42,0.18)]"
                    >
                      Status
                    </th>
                    {columns.map((colName) => {
                      const isPeriodCol = colName === 'period';
                      return (
                        <th
                          key={colName}
                          scope="col"
                          className={`px-3 py-2.5 border-b border-r border-white/15 last:border-r-0 bg-[var(--color-brand)] text-white ${
                            isNumericCol(colName) ? 'text-right' : 'text-left'
                          }`}
                        >
                          {isPeriodCol ? (
                            <button
                              type="button"
                              onClick={handleTogglePeriodSort}
                              className="inline-flex items-center gap-1 font-semibold tracking-wide text-white hover:opacity-85 transition-opacity cursor-pointer"
                              title={`Sort by period (${periodSortOrder === 'desc' ? 'Newest First' : 'Oldest First'})`}
                            >
                              <span>Period</span>
                              {periodSortOrder === 'desc' ? (
                                <ArrowDown className="w-3.5 h-3.5 text-white" />
                              ) : (
                                <ArrowUp className="w-3.5 h-3.5 text-white" />
                              )}
                            </button>
                          ) : (
                            colName
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="font-medium text-[12.5px]">
                  {loading ? (
                    <TableRowsSkeleton rows={12} columns={Math.max(8, columns.length + 2)} dense />
                  ) : filteredData.length > 0 ? (
                    filteredData.map((row, rowIdx) => {
                      const isWarning = row._status === 'WARNING';
                      const excelRowNo = (page - 1) * limit + rowIdx + 1;
                      const rowBg = rowIdx % 2 === 1 ? 'bg-[var(--color-surface-sunken)]/35' : 'bg-[var(--color-surface)]';

                      return (
                        <tr
                          key={rowIdx}
                          className={`group transition-colors ${rowBg} hover:bg-[var(--color-brand-soft)]/35`}
                        >
                          <td className="px-2 py-1.5 text-center border-b border-r border-[var(--color-line)] sticky left-0 min-w-[44px] w-[44px] max-w-[44px] bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] font-mono text-[11px] tabular-nums z-10 select-none">
                            {excelRowNo}
                          </td>
                          <td className="px-3 py-1.5 text-center border-b border-r border-[var(--color-line)] sticky left-[44px] min-w-[118px] w-[118px] max-w-[118px] bg-[var(--color-surface)] group-hover:bg-[var(--color-brand-soft)]/25 shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)] z-10">
                            {isWarning ? (
                              <Badge
                                tone="warning"
                                dot
                                title={`Empty columns: ${row._missingFields.join(', ')}`}
                              >
                                Warning ({row._missingFields.length})
                              </Badge>
                            ) : (
                              <Badge tone="valid" dot>
                                Valid
                              </Badge>
                            )}
                          </td>

                          {columns.map((colName) => {
                            const val = row[colName];
                            const isNull = val === null || val === undefined || String(val).trim() === '' || String(val).toLowerCase() === 'nan' || String(val).toLowerCase() === 'none' || String(val).toLowerCase() === 'null';
                            const isMissingMandatory = row._missingFields.includes(colName);
                            const isSelectedCell =
                              selectedCell?.rowIdx === rowIdx && selectedCell?.colName === colName;

                            return (
                              <td
                                key={colName}
                                onClick={() => setSelectedCell({ rowIdx, colName, value: val })}
                                className={`px-3 py-1.5 border-b border-r border-[var(--color-line)]/70 last:border-r-0 cursor-cell select-text ${
                                  isNumericCol(colName) ? 'text-right' : 'text-left'
                                } ${
                                  isMissingMandatory ? 'bg-[var(--color-warning-soft)]/70 text-[var(--color-warning)] font-semibold' : ''
                                } ${
                                  isSelectedCell ? 'ring-2 ring-inset ring-[var(--color-brand)] bg-[var(--color-brand-soft)]/45' : ''
                                }`}
                              >
                                {isNull ? (
                                  <span className={`font-mono text-xs ${isMissingMandatory ? 'text-[var(--color-warning)] font-semibold' : 'text-[var(--color-ink-faint)]'}`}>
                                    —
                                  </span>
                                ) : colName === 'cedant_name' ? (
                                  <Badge tone="neutral">
                                    {String(val)}
                                  </Badge>
                                ) : colName === 'period' ? (
                                  <Badge tone="neutral">
                                    {String(val)}
                                  </Badge>
                                ) : colName === 'treaty_type' || colName === 'treaty' ? (
                                  <Badge tone={String(val).toUpperCase().includes('SPL') ? 'valid' : 'warning'}>
                                    {String(val)}
                                  </Badge>
                                ) : typeof val === 'number' || isNumericCol(colName) ? (
                                  <span className={`font-mono text-[12.5px] tabular-nums ${isNegativeDecimal(val) ? 'text-[var(--color-danger)] font-bold' : 'text-[var(--color-ink)]'}`}>
                                    {formatExactDecimal(val, { minDecimals: 0, maxDecimals: 6, emptyFallback: '—' })}
                                  </span>
                                ) : (
                                  <span className="text-[var(--color-ink)]">{String(val)}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={columns.length + 2} className="p-12 text-center text-[var(--color-ink-muted)] italic">
                        {loading ? 'Loading records...' : 'No records match the selected filters.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Integrated Pagination Footer */}
            <div className="px-5 py-3 border-t border-[var(--color-line)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)]">
              <div className="tabular-nums">
                Showing <span className="font-semibold text-[var(--color-ink)]">{filteredData.length}</span> of{' '}
                <span className="font-semibold text-[var(--color-ink)]">{totalRows.toLocaleString('en-US')}</span> records
              </div>

              <div className="flex items-center gap-2 tabular-nums">
                <span className="text-[var(--color-ink-muted)]">
                  Page <strong className="text-[var(--color-ink)]">{page}</strong> of <strong className="text-[var(--color-ink)]">{totalPages}</strong>
                </span>
                <div className="flex items-center gap-1 ml-2">
                  <button
                    type="button"
                    aria-label="Previous page"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1 || loading}
                    className="p-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next page"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages || loading}
                    className="p-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>

      {/* Export Data Modal */}
      <Modal
        open={openExportModal}
        onClose={() => setOpenExportModal(false)}
        size="md"
        title={`Export ${cob} Bordereau Data`}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setOpenExportModal(false)}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={executeExport}
              loading={isExporting}
              icon={Download}
            >
              Download CSV
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-[length:var(--text-body-sm)] text-[var(--color-ink)]">
          <div className="p-3 bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] border border-[var(--color-line)] space-y-1">
            <p className="font-semibold text-[var(--color-ink)]">Export Summary</p>
            <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
              Cedant: <strong className="text-[var(--color-ink)]">{activeCedantObj.name}</strong>
            </p>
            <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
              Category: <strong className="text-[var(--color-ink)]">{selectedType === 'PREMIUM' ? `Premium ${cob}` : `Claims ${cob}`}</strong>
            </p>
            <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
              Active Filters: Period <strong className="text-[var(--color-ink)]">{filterPeriod}</strong> • Status <strong className="text-[var(--color-ink)]">{filterStatus}</strong>
            </p>
          </div>

          <div className="space-y-2">
            <label className="font-semibold text-[var(--color-ink)] block">Select Row Scope</label>

            <label
              onClick={() => setExportScope('CURRENT_PAGE')}
              className={`flex items-start gap-3 p-3 rounded-[var(--radius-control)] border cursor-pointer transition-all ${
                exportScope === 'CURRENT_PAGE'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]/40 ring-2 ring-[var(--color-brand)]/10'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
              }`}
            >
              <input
                type="radio"
                name="exportScope"
                checked={exportScope === 'CURRENT_PAGE'}
                onChange={() => setExportScope('CURRENT_PAGE')}
                className="mt-0.5 accent-[var(--color-brand)]"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--color-ink)]">Current Page Only ({filteredData.length} rows)</p>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">Export records currently visible on page {page}.</p>
              </div>
            </label>

            <label
              onClick={() => setExportScope('ALL_DATA')}
              className={`flex items-start gap-3 p-3 rounded-[var(--radius-control)] border cursor-pointer transition-all ${
                exportScope === 'ALL_DATA'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]/40 ring-2 ring-[var(--color-brand)]/10'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
              }`}
            >
              <input
                type="radio"
                name="exportScope"
                checked={exportScope === 'ALL_DATA'}
                onChange={() => setExportScope('ALL_DATA')}
                className="mt-0.5 accent-[var(--color-brand)]"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--color-ink)]">All Filtered Records ({totalRows.toLocaleString('en-US')} rows)</p>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">Export all records matching the active filter criteria.</p>
              </div>
            </label>
          </div>

          <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
            Files are exported in UTF-8 BOM CSV format for direct compatibility with Microsoft Excel.
          </p>

          {exportError && (
            <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{exportError}</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
