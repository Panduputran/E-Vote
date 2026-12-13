import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import CedantSearchSelect from '../components/ui/CedantSearchSelect';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  Database,
  X,
  Maximize2,
  Minimize2,
  Download,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Calculator,
  FileSpreadsheet,
  FileText,
  Coins,
  Building2,
  Edit3,
  BarChart3,
  Layers,
  Filter,
  RotateCcw,
} from 'lucide-react';
import {
  PageHeader,
  Button,
  IconButton,
  Tabs,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  DropdownSelect,
  Modal,
  KpiGridSkeleton,
  TableRowsSkeleton,
} from '../components/ui';
import { MetricTile } from '../components/dashboard';
import ValidationIprFormatTab from '../components/validation/ValidationIprFormatTab';
const DownloadValidationModal = lazy(() => import('../components/validation/DownloadValidationModal'));
const ValidationDetailModal = lazy(() => import('../components/validation/ValidationDetailModal'));
const ValidateTriggerModal = lazy(() => import('../components/validation/ValidateTriggerModal'));
const ValidationStagingReconciliationTab = lazy(() => import('../components/validation/ValidationStagingReconciliationTab'));
const ValidationDqMetricsTab = lazy(() => import('../components/validation/ValidationDqMetricsTab'));
const ValidationRuleReasonModal = lazy(() => import('../components/validation/ValidationRuleReasonModal'));
const ValidationRowCorrectionModal = lazy(() => import('../components/validation/ValidationRowCorrectionModal'));
const ValidationCorrectionTab = lazy(() => import('../components/validation/ValidationCorrectionTab'));
const ValidationCashCallModal = lazy(() => import('../components/validation/ValidationCashCallModal'));
const ValidationPremiMatchModal = lazy(() => import('../components/validation/ValidationPremiMatchModal'));
import {
  getFieldCorrectionMeta,
  getFieldCorrectionTooltip,
} from '../utils/validationRuleDiagnostics';
import {
  FALLBACK_COMPANY_NAMES,
  VAL_COLUMNS,
  CLAIM_VAL_COLUMNS,
  cleanDiffNumber,
  formatCurrency,
  formatCurrencyDecimals,
  formatDate,
  extractCoreInsuredName,
  parseStackedTreatyDisplay,
  getNoteBadgeMeta,
} from '../components/validation/validationConstants';
import { useValidationJob } from '../context/ValidationJobContext';
import {
  getValidationStatus,
  peekValidationStatus,
  getValidationFilters,
  peekValidationFilters,
  getValidationData,
  peekValidationData,
  getValidationDqSummary,
  peekValidationDqSummary,
  clearValidationCache,
  getCedantCompCodes,
} from '../api/borderoApi';

function formatCompactFinancial(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return '0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(2)} T`;
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)} B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)} M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)} K`;
  return `${sign}${abs.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function normalizeValState(val) {
  if (val === null || val === undefined) return '-';
  const str = String(val).trim().toUpperCase();
  if (str === '' || str === 'MISSING' || str === 'NULL' || str === '-') return '-';
  if (str === 'VALID' || str === '1' || str === 'TRUE' || str === 'PASSED') return 'VALID';
  if (str === 'INVALID' || str === 'ERROR' || str === '0' || str === 'FALSE' || str === 'FAILED') return 'INVALID';
  return '-';
}

export default function ValidasiBordero() {
  const navigate = useNavigate();
  const { isValidationRunning, syncActiveValidationJob } = useValidationJob();
  const [selectedCategory, setSelectedCategory] = useState('PREMI'); // 'PREMI' (default) | 'KLAIM'
  const [activeTab, setActiveTab] = useState('DATA_VIEWER'); // 'DATA_VIEWER' | 'IPR_VIEWER' | 'CORRECTION' | 'DQ_METRICS' | 'STAGING_RECON'
  const [showInternalTabs, setShowInternalTabs] = useState(false);
  const [validationFeedback, setValidationFeedback] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [_iframeKey, setIframeKey] = useState(1);
  const containerRef = useRef(null);

  // Status Koneksi Mesin (SAS & DB) — hydrated synchronously from L1/L2 cache
  const [engineStatus, setEngineStatus] = useState(() => {
    const cached = peekValidationStatus('FIRE', 'PREMI');
    if (cached?.status === 'success') {
      return {
        dbConnected: cached.database?.connected ?? true,
        totalRecords: cached.database?.total_records ?? 227849,
        sasOnline: cached.sas_viya?.online ?? true,
        sasLatency: cached.sas_viya?.latency_ms ?? 170,
      };
    }
    return {
      dbConnected: true,
      totalRecords: 227849,
      sasOnline: true,
      sasLatency: 170,
    };
  });

  // Filter States — hydrated synchronously from L1/L2 cache
  const initialCachedFilters = useMemo(() => peekValidationFilters('FIRE', 'PREMI'), []);
  const initialCachedGrid = useMemo(
    () =>
      peekValidationData({
        page: 1,
        limit: 25,
        category: 'PREMI',
        cedant: 'ALL',
        cob: 'FIRE',
        period: 'ALL',
        status: 'ALL',
        ceded_premium_status: 'ALL',
        treaty_type: 'ALL',
        search: '',
        location: '',
      }),
    []
  );

  const [cedantOptions, setCedantOptions] = useState(() => {
    if (initialCachedFilters?.status === 'success' && Array.isArray(initialCachedFilters.cedants)) {
      return initialCachedFilters.cedants.map((c) => {
        const code = String(c.code || '').trim();
        const codeUpper = code.toUpperCase();
        const compName = FALLBACK_COMPANY_NAMES[codeUpper] || String(c.name || code).trim();
        return {
          ...c,
          code,
          comp_code: c.comp_code || code,
          name: compName,
          label: compName && compName !== code ? `${code} - ${compName}` : code,
        };
      });
    }
    return [];
  });
  const [companyNameMap, setCompanyNameMap] = useState(FALLBACK_COMPANY_NAMES);
  const [periodOptions, setPeriodOptions] = useState(() =>
    initialCachedFilters?.status === 'success' && Array.isArray(initialCachedFilters.periods)
      ? initialCachedFilters.periods
      : []
  );
  const [cedantPeriods, setCedantPeriods] = useState(() =>
    initialCachedFilters?.status === 'success' && initialCachedFilters.cedant_periods
      ? initialCachedFilters.cedant_periods
      : {}
  );
  const [selectedCedant, setSelectedCedant] = useState('ALL');
  const selectedCob = 'FIRE';
  const [selectedPeriod, setSelectedPeriod] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCededStatus, setSelectedCededStatus] = useState('ALL');
  const [selectedTreatyType, setSelectedTreatyType] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [accumulatedInsured, setAccumulatedInsured] = useState(null);

  // Table Data & KPI State — hydrated synchronously from L1/L2 cache for zero-spinner navigation
  const [tableData, setTableData] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.data || [] : []
  );
  const [loading, setLoading] = useState(() => !(initialCachedGrid?.status === 'success'));
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalRows, setTotalRows] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.total_rows || 0 : 0
  );
  const [totalPages, setTotalPages] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.total_pages || 1 : 1
  );
  const [calcValidTotal, setCalcValidTotal] = useState(() =>
    initialCachedGrid?.status === 'success'
      ? initialCachedGrid.calculation_valid ?? initialCachedGrid.valid_total ?? 0
      : 0
  );
  const [_calcErrorTotal, setCalcErrorTotal] = useState(() =>
    initialCachedGrid?.status === 'success'
      ? initialCachedGrid.calculation_error ?? initialCachedGrid.error_total ?? 0
      : 0
  );
  const [_compErrorTotal, setCompErrorTotal] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.completeness_error_total ?? 0 : 0
  );
  const [flagAllValidTotal, setFlagAllValidTotal] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.flag_all_valid_rows ?? 0 : 0
  );
  const [mandatoryCompleteTotal, setMandatoryCompleteTotal] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.mandatory_complete_rows ?? 0 : 0
  );
  const [cedantBreakdown, setCedantBreakdown] = useState(() =>
    initialCachedGrid?.status === 'success' && Array.isArray(initialCachedGrid.cedant_breakdown)
      ? initialCachedGrid.cedant_breakdown
      : []
  );
  const [totalFinancialAmount, setTotalFinancialAmount] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.total_financial_amount ?? 0 : 0
  );
  const [backendTotalCedants, setBackendTotalCedants] = useState(() =>
    initialCachedGrid?.status === 'success' ? initialCachedGrid.total_cedants ?? 0 : 0
  );

  // Data Quality Metrics State
  const [dqMetrics, setDqMetrics] = useState([]);

  // Modal States
  const [openDownloadModal, setOpenDownloadModal] = useState(false);
  const [isValidateModalOpen, setIsValidateModalOpen] = useState(false);
  const [isCedantBreakdownOpen, setIsCedantBreakdownOpen] = useState(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState(null);
  const [ruleReasonState, setRuleReasonState] = useState(null); // { row, ruleKey }
  const [rowCorrectionState, setRowCorrectionState] = useState(null); // { row, focusRuleKey }
  const [cashCallModalRow, setCashCallModalRow] = useState(null);
  const [premiMatchModalRow, setPremiMatchModalRow] = useState(null);
  const [correctionRefreshTrigger, setCorrectionRefreshTrigger] = useState(0);

  // Periode dinamis sesuai cedant yang aktif
  const availablePeriods = useMemo(() => {
    if (selectedCedant !== 'ALL' && cedantPeriods && cedantPeriods[selectedCedant]?.length > 0) {
      return cedantPeriods[selectedCedant];
    }
    return periodOptions;
  }, [selectedCedant, cedantPeriods, periodOptions]);

  // 1. Fetch Engine Status & Filter Dropdowns + clickhouse.company Lookup
  const loadInitialMetadata = useCallback(async (force = false) => {
    try {
      const [statusRes, filterRes, compRes] = await Promise.allSettled([
        getValidationStatus(selectedCob, selectedCategory, force),
        getValidationFilters(selectedCob, selectedCategory, force),
        getCedantCompCodes(),
      ]);

      const mergedCompMap = { ...FALLBACK_COMPANY_NAMES };
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value?.data)) {
        compRes.value.data.forEach((item) => {
          const code = String(item.comp_code || '').trim().toUpperCase();
          const name = String(item.comp_name || '').trim();
          if (code && name) {
            mergedCompMap[code] = name;
          }
        });
      }

      if (statusRes.status === 'fulfilled' && statusRes.value?.status === 'success') {
        const d = statusRes.value;
        setEngineStatus({
          dbConnected: d.database?.connected ?? true,
          totalRecords: d.database?.total_records ?? 227849,
          sasOnline: d.sas_viya?.online ?? true,
          sasLatency: d.sas_viya?.latency_ms ?? 170,
        });
      }

      if (filterRes.status === 'fulfilled' && filterRes.value?.status === 'success') {
        const f = filterRes.value;
        const enrichedCedants = (f.cedants || []).map((c) => {
          const code = String(c.code || '').trim();
          const codeUpper = code.toUpperCase();
          const compName = mergedCompMap[codeUpper] || String(c.name || code).trim();
          if (codeUpper && compName && compName !== code) {
            mergedCompMap[codeUpper] = compName;
          }
          return {
            ...c,
            code,
            comp_code: c.comp_code || code,
            name: compName,
            label: compName && compName !== code ? `${code} - ${compName}` : code,
          };
        });
        setCedantOptions(enrichedCedants);
        setPeriodOptions(f.periods || []);
        setCedantPeriods(f.cedant_periods || {});
      }

      setCompanyNameMap(mergedCompMap);
    } catch {
      // Fallback
    }
  }, [selectedCob, selectedCategory]);

  const resolveCedantName = useCallback((row) => {
    if (!row) return '-';
    const code = String(row.CEDANT_CODE || '').trim().toUpperCase();
    return (
      companyNameMap[code] ||
      row.CEDANT_COMPANY_NAME ||
      row.CEDANT_NAME ||
      FALLBACK_COMPANY_NAMES[code] ||
      '-'
    );
  }, [companyNameMap]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        loadInitialMetadata();
        syncActiveValidationJob();
      }
    });
    return () => {
      ignore = true;
    };
  }, [loadInitialMetadata, syncActiveValidationJob]);

  // 2. Fetch Validated Records Data (Zero-Spinner when cached in L1/L2)
  const applyGridResponse = useCallback((res, fallbackPage) => {
    if (res?.status !== 'success') return;
    setTableData(res.data || []);
    setTotalRows(res.total_rows || 0);
    setTotalPages(res.total_pages || 1);
    setCalcValidTotal(res.calculation_valid ?? res.valid_total ?? 0);
    setCalcErrorTotal(res.calculation_error ?? res.error_total ?? 0);
    setCompErrorTotal(res.completeness_error_total ?? 0);
    setFlagAllValidTotal(res.flag_all_valid_rows ?? 0);
    setMandatoryCompleteTotal(res.mandatory_complete_rows ?? 0);
    setCedantBreakdown(Array.isArray(res.cedant_breakdown) ? res.cedant_breakdown : []);
    setTotalFinancialAmount(res.total_financial_amount ?? 0);
    setBackendTotalCedants(res.total_cedants ?? 0);
    setPage(res.page || fallbackPage);
  }, []);

  const fetchDataGrid = useCallback(async (targetPage = page, force = false) => {
    const queryParams = {
      page: targetPage,
      limit,
      category: selectedCategory,
      cedant: selectedCedant,
      cob: selectedCob,
      period: selectedPeriod,
      status: selectedStatus,
      ceded_premium_status: selectedCategory === 'PREMI' ? selectedCededStatus : 'ALL',
      treaty_type: selectedTreatyType,
      search: searchQuery.trim(),
      location: locationFilter.trim(),
    };

    const cached = !force ? peekValidationData(queryParams) : null;
    if (cached?.status === 'success') {
      applyGridResponse(cached, targetPage);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const res = await getValidationData(queryParams, force);
      if (res?.status === 'success') {
        applyGridResponse(res, targetPage);
      }
    } catch {
      if (!cached) setTableData([]);
    } finally {
      setLoading(false);
    }
  }, [limit, selectedCategory, selectedCedant, selectedCob, selectedPeriod, selectedStatus, selectedCededStatus, selectedTreatyType, searchQuery, locationFilter, page, applyGridResponse]);

  useEffect(() => {
    if (activeTab !== 'DATA_VIEWER' && activeTab !== 'IPR_VIEWER') return;
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchDataGrid(page);
      }
    });
    return () => {
      ignore = true;
    };
  }, [activeTab, fetchDataGrid, page]);

  // 3. Fetch DQ Metrics saat beralih ke tab DQ_METRICS
  useEffect(() => {
    if (activeTab !== 'DQ_METRICS') return;
    let ignore = false;
    const dqParams = {
      category: selectedCategory,
      period: selectedPeriod,
      cedant: selectedCedant,
    };
    const cachedDq = peekValidationDqSummary(dqParams);
    if (cachedDq?.status === 'success') {
      setDqMetrics(cachedDq.metrics || []);
    }
    Promise.resolve().then(() => {
      if (ignore) return;
      getValidationDqSummary(dqParams)
        .then((res) => {
          if (!ignore && res?.status === 'success') {
            setDqMetrics(res.metrics || []);
          }
        })
        .catch(() => {
          if (!ignore && !cachedDq) setDqMetrics([]);
        });
    });
    return () => {
      ignore = true;
    };
  }, [activeTab, selectedCategory, selectedPeriod, selectedCedant]);

  // 4. Listen for background SAS Viya validation job completion to auto-refresh table & KPI cards
  useEffect(() => {
    const handleValidationCompleted = (e) => {
      const detail = e?.detail || {};
      const cedantLabel = detail.cedantName || detail.cedant || 'Selected Cedant';
      clearValidationCache();
      loadInitialMetadata(true);
      if (activeTab === 'DATA_VIEWER' || activeTab === 'IPR_VIEWER') {
        fetchDataGrid(1, true);
      }
      setIframeKey((k) => k + 1);
      if (activeTab === 'DQ_METRICS') {
        getValidationDqSummary(
          {
            category: selectedCategory,
            period: selectedPeriod,
            cedant: selectedCedant,
          },
          true
        )
          .then((res) => {
            if (res?.status === 'success') {
              setDqMetrics(res.metrics || []);
            }
          })
          .catch(() => {});
      }
      setValidationFeedback({
        type: 'success',
        title: 'SAS Viya Validation Completed',
        message: `Background validation for ${cedantLabel} has finished. Table records and summary cards have been refreshed.`,
      });
    };

    window.addEventListener('validation-job-completed', handleValidationCompleted);
    return () => {
      window.removeEventListener('validation-job-completed', handleValidationCompleted);
    };
  }, [loadInitialMetadata, fetchDataGrid, activeTab, selectedCategory, selectedPeriod, selectedCedant]);

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleCategoryChange = (newCategory) => {
    if (newCategory === selectedCategory) return;
    if (newCategory === 'KLAIM' && activeTab === 'STAGING_RECON') {
      setActiveTab('DATA_VIEWER');
    }
    setSelectedCategory(newCategory);
    setSelectedStatus('ALL');
    setSelectedCededStatus('ALL');
    setSelectedTreatyType('ALL');
    setSearchQuery('');
    setLocationFilter('');
    setAccumulatedInsured(null);
    setPage(1);
  };

  const handleCedantFilterChange = (newCedant) => {
    setSelectedCedant(newCedant);
    setSelectedPeriod('ALL');
    if (newCedant !== 'ALL') {
      setAccumulatedInsured(null);
    }
    setPage(1);
  };

  const handleInsuredClick = (rawInsuredName) => {
    const coreName = extractCoreInsuredName(rawInsuredName);
    if (!coreName) return;
    setSelectedCedant('ALL');
    setSelectedPeriod('ALL');
    setSearchQuery(coreName);
    setAccumulatedInsured({
      raw: String(rawInsuredName || '').trim(),
      query: coreName,
    });
    setPage(1);
  };

  const handleClearAccumulatedInsured = () => {
    setAccumulatedInsured(null);
    setSearchQuery('');
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedCedant('ALL');
    setSelectedPeriod('ALL');
    setSelectedStatus('ALL');
    setSelectedCededStatus('ALL');
    setSelectedTreatyType('ALL');
    setSearchQuery('');
    setLocationFilter('');
    setAccumulatedInsured(null);
    setPage(1);
  };

  // Manual Override Handlers (Mode Edit Validasi)
  const activeValColumns = selectedCategory === 'KLAIM' ? CLAIM_VAL_COLUMNS : VAL_COLUMNS;

  const getCellEffectiveVal = useCallback((row, vCol) => {
    const rawVal =
      row[vCol.key] ??
      row[vCol.dbKey] ??
      row[vCol.key.toUpperCase()] ??
      row[vCol.dbKey.toUpperCase()];
    return normalizeValState(rawVal);
  }, []);

  // Evaluasi status baris secara live dengan logika AND
  const evaluateRowLiveStatus = useCallback(
    (row) => {
      if (!row.has_manual_override) {
        const hasFormulaError =
          selectedCategory === 'KLAIM'
            ? String(row.flag_validation_error || '').trim().toUpperCase() !== 'VALID'
            : Boolean(row.VALIDATION_ERROR && row.VALIDATION_ERROR.trim() !== '');
        return { isValid: !hasFormulaError, isModified: false };
      }

      const anyInvalid = activeValColumns.some(
        (vCol) => getCellEffectiveVal(row, vCol) === 'INVALID'
      );
      return { isValid: !anyInvalid, isModified: false };
    },
    [activeValColumns, getCellEffectiveVal, selectedCategory]
  );

  const renderCorrectedDataCell = (row, fieldKey, formattedNode) => {
    const corrMeta = getFieldCorrectionMeta(row, fieldKey);
    if (!corrMeta) return formattedNode;
    return (
      <span
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--color-brand-soft)] border-l-2 border-[var(--color-brand)] text-[var(--color-brand)] font-semibold"
        title={getFieldCorrectionTooltip(corrMeta)}
      >
        <span>{formattedNode}</span>
        <span className="px-1 rounded bg-[var(--color-brand)] text-white text-[8px] font-bold uppercase">Edited</span>
      </span>
    );
  };

  const renderInteractiveValCell = (row, vCol) => {
    const savedOverride = row.overridden_rules?.[vCol.dbKey];
    const reEvalMeta = row.re_evaluated_rules?.[vCol.dbKey];
    const effectiveVal = getCellEffectiveVal(row, vCol);

    if (effectiveVal === '-') {
      return <span className="text-[var(--color-ink-muted)] font-mono text-xs">-</span>;
    }

    const isValidBadge = effectiveVal === 'VALID';
    const isInvalidBadge = effectiveVal === 'INVALID';

    const tooltipParts = [];
    if (savedOverride) {
      tooltipParts.push(`Manual Override Aktif (Nilai Awal SAS: ${savedOverride.original_value || '-'})`);
      if (savedOverride.reason) {
        tooltipParts.push(`Catatan: ${savedOverride.reason}`);
      }
    } else if (reEvalMeta) {
      tooltipParts.push(`Re-evaluated (${reEvalMeta.original_status} -> ${reEvalMeta.new_status}) dari koreksi user`);
    }
    tooltipParts.push('Klik untuk melihat alasan validasi');

    const badgeContent = isValidBadge ? (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-control)] text-[10px] font-semibold font-mono border border-dashed border-[var(--color-valid)]/45 bg-[var(--color-valid-soft)] text-[var(--color-valid)] group-hover/rule:border-solid group-hover/rule:border-[var(--color-brand)] transition-colors">
        <span className="underline decoration-dotted underline-offset-2">Valid</span>
        {reEvalMeta && (
          <span className="px-1 rounded bg-[var(--color-brand)] text-white text-[8px] font-bold uppercase" title="Re-evaluated from User Correction">
            C
          </span>
        )}
        {savedOverride && (
          <span className="px-1 rounded bg-amber-200 text-amber-950 text-[8px] font-bold uppercase">
            M
          </span>
        )}
      </span>
    ) : isInvalidBadge ? (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-control)] text-[10px] font-semibold font-mono border border-dashed border-[var(--color-danger)]/50 bg-[var(--color-danger-soft)] text-[var(--color-danger)] group-hover/rule:border-solid group-hover/rule:border-[var(--color-brand)] transition-colors">
        <span className="underline decoration-dotted underline-offset-2">Invalid</span>
        {reEvalMeta && (
          <span className="px-1 rounded bg-[var(--color-brand)] text-white text-[8px] font-bold uppercase" title="Re-evaluated from User Correction">
            C
          </span>
        )}
        {savedOverride && (
          <span className="px-1 rounded bg-amber-200 text-amber-950 text-[8px] font-bold uppercase">
            M
          </span>
        )}
      </span>
    ) : (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono text-[var(--color-ink-muted)] border border-dashed border-[var(--color-line)] group-hover/rule:border-[var(--color-brand)] group-hover/rule:text-[var(--color-brand)] transition-colors">
        -
      </span>
    );

    return (
      <button
        type="button"
        onClick={() => setRuleReasonState({ row, ruleKey: vCol.dbKey })}
        title={tooltipParts.join(' · ')}
        className="group/rule cursor-pointer hover:ring-2 hover:ring-[var(--color-brand)]/30 rounded-[var(--radius-control)] transition-colors focus:outline-none"
      >
        {badgeContent}
      </button>
    );
  };

  const isFiltered =
    selectedCedant !== 'ALL' ||
    selectedPeriod !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selectedTreatyType !== 'ALL' ||
    (selectedCategory === 'PREMI' && selectedCededStatus !== 'ALL') ||
    searchQuery.trim() !== '' ||
    locationFilter.trim() !== '';

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (selectedCedant !== 'ALL') {
      const opt = cedantOptions.find((c) => c.code === selectedCedant);
      chips.push({ key: 'cedant', label: 'Cedant', value: opt?.label || selectedCedant });
    }
    if (selectedPeriod !== 'ALL') {
      chips.push({ key: 'period', label: 'Period', value: selectedPeriod });
    }
    if (selectedStatus !== 'ALL') {
      const statusLabels = {
        FORMULA_VALID: 'Valid Only',
        FORMULA_ERROR: 'Invalid Only',
        COMPLETENESS: 'Completeness Notes Only',
        FLAG_ALL_VALID: 'Valid Satu Bordero (FLAG_ALL)',
      };
      chips.push({ key: 'status', label: 'Status', value: statusLabels[selectedStatus] || selectedStatus });
    }
    if (selectedTreatyType !== 'ALL') {
      chips.push({ key: 'treaty_type', label: 'Treaty Type', value: selectedTreatyType });
    }
    if (selectedCategory === 'PREMI' && selectedCededStatus !== 'ALL') {
      chips.push({ key: 'ceded_status', label: '100% Ceded Prem', value: selectedCededStatus });
    }
    if (searchQuery.trim()) {
      chips.push({ key: 'search', label: 'Search', value: searchQuery.trim() });
    }
    if (locationFilter.trim()) {
      chips.push({ key: 'location', label: 'Location', value: locationFilter.trim() });
    }
    return chips;
  }, [
    selectedCedant,
    cedantOptions,
    selectedPeriod,
    selectedStatus,
    selectedTreatyType,
    selectedCategory,
    selectedCededStatus,
    searchQuery,
    locationFilter,
  ]);

  const clearSingleChip = (key) => {
    if (key === 'cedant') {
      setSelectedCedant('ALL');
      setSelectedPeriod('ALL');
    } else if (key === 'period') {
      setSelectedPeriod('ALL');
    } else if (key === 'status') {
      setSelectedStatus('ALL');
    } else if (key === 'treaty_type') {
      setSelectedTreatyType('ALL');
    } else if (key === 'ceded_status') {
      setSelectedCededStatus('ALL');
    } else if (key === 'search') {
      setSearchQuery('');
      setAccumulatedInsured(null);
    } else if (key === 'location') {
      setLocationFilter('');
    }
    setPage(1);
  };

  const totalCedantCount = useMemo(() => {
    if (selectedCedant !== 'ALL') {
      return 1;
    }
    if (backendTotalCedants > 0) {
      return backendTotalCedants;
    }
    if (selectedPeriod !== 'ALL') {
      let count = 0;
      Object.entries(cedantPeriods || {}).forEach(([_, periods]) => {
        if (periods?.includes(selectedPeriod)) count++;
      });
      if (count > 0) return count;
    }
    if (cedantOptions?.length > 0) {
      return cedantOptions.length;
    }
    const periodKeys = Object.keys(cedantPeriods || {});
    if (periodKeys.length > 0) {
      return periodKeys.length;
    }
    if (tableData?.length > 0) {
      const uniqueInRows = new Set(
        tableData.map((r) => r.CEDANT_CODE || r.CEDANT_NAME).filter(Boolean)
      );
      if (uniqueInRows.size > 0) return uniqueInRows.size;
    }
    return 0;
  }, [selectedCedant, backendTotalCedants, selectedPeriod, cedantOptions, cedantPeriods, tableData]);

  const formulaMatchRate = totalRows > 0 ? ((calcValidTotal / totalRows) * 100).toFixed(1) : '0.0';
  const flagAllRate = totalRows > 0 ? ((flagAllValidTotal / totalRows) * 100).toFixed(1) : '0.0';
  const mandatoryCompleteRate = totalRows > 0 ? ((mandatoryCompleteTotal / totalRows) * 100).toFixed(1) : '0.0';

  const tabItems = useMemo(() => {
    const items = [
      { value: 'DATA_VIEWER', label: 'Validation Records', icon: Database },
      { value: 'IPR_VIEWER', label: 'IPR Standard Format', icon: FileSpreadsheet },
      { value: 'CORRECTION', label: 'Data Correction', icon: Edit3 },
      { value: 'DQ_METRICS', label: 'Data Quality Summary', icon: Calculator },
    ];
    if (showInternalTabs && selectedCategory === 'PREMI') {
      items.push({ value: 'STAGING_RECON', label: 'Staging Reconciliation', icon: Layers });
    }
    return items;
  }, [selectedCategory, showInternalTabs]);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter" ref={containerRef}>
      <Suspense fallback={null}>
      {/* 1. Header Section & Action Bar */}
      <PageHeader
        eyebrow="Bordereau Audit & Validation"
        title="Bordereau Validation"
        description="Audit kepatuhan rumus aktuaria, kelengkapan kolom wajib IPR, dan rekonsiliasi premi/klaim lintas Ceding Company."
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live SAS Connection Indicator */}
            <div className="hidden sm:inline-flex items-center gap-2 px-3 h-9 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-full text-xs text-[var(--color-ink-muted)] select-none">
              <span className={`w-2 h-2 rounded-full ${engineStatus.sasOnline ? 'bg-[var(--color-valid)] animate-pulse' : 'bg-[var(--color-danger)]'}`} />
              <span className="font-medium">SAS Viya:</span>
              <span className="font-semibold text-[var(--color-ink)]">
                {engineStatus.sasOnline ? `Connected (${engineStatus.sasLatency}ms)` : 'Offline'}
              </span>
            </div>

            {/* Validate Button (Locked when background validation job is running) */}
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsValidateModalOpen(true)}
              icon={ShieldCheck}
              loading={isValidationRunning}
              disabled={isValidationRunning}
              className="h-9 px-3.5 font-medium"
              title={
                isValidationRunning
                  ? 'SAS Viya validation is currently running in the background'
                  : 'Trigger SAS Viya validation job for selected Ceding Company'
              }
            >
              {isValidationRunning ? 'Validation Running...' : 'Validate'}
            </Button>

            {/* Download Data Button */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenDownloadModal(true)}
              icon={Download}
              className="h-9 px-3.5 font-medium"
              title="Export validation records with active filters"
            >
              <span className="hidden sm:inline">Download Data</span>
            </Button>

            {/* Refresh Grid Button */}
            <IconButton
              variant="secondary"
              size="toolbar"
              icon={RefreshCw}
              spinIcon={loading}
              onClick={() => {
                clearValidationCache();
                loadInitialMetadata(true);
                fetchDataGrid(page, true);
                setIframeKey((k) => k + 1);
              }}
              label="Refresh validation records"
            />

            {/* Eye Toggle for Internal Tabs (Staging Reconciliation) */}
            <IconButton
              variant="secondary"
              size="toolbar"
              active={showInternalTabs}
              icon={showInternalTabs ? EyeOff : Eye}
              onClick={() => {
                setShowInternalTabs((prev) => {
                  const next = !prev;
                  if (!next && activeTab === 'STAGING_RECON') {
                    setActiveTab('DATA_VIEWER');
                  }
                  return next;
                });
              }}
              label="Tampilkan/Sembunyikan Tab Internal (Staging Reconciliation)"
            />

            {/* Toggle Fullscreen */}
            <IconButton
              variant="secondary"
              size="toolbar"
              active={isFullscreen}
              icon={isFullscreen ? Minimize2 : Maximize2}
              onClick={handleToggleFullscreen}
              label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
            />
          </div>
        }
      />

      {/* Validation Feedback Banner */}
      {validationFeedback && (
        <div className={`p-4 rounded-[var(--radius-surface)] border flex items-center justify-between gap-3 text-xs font-medium transition-all ${
          validationFeedback.type === 'success'
            ? 'bg-[var(--color-valid-soft)] border-[var(--color-valid)]/30 text-[var(--color-valid)]'
            : validationFeedback.type === 'info'
            ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]/30 text-[var(--color-brand)]'
            : 'bg-[var(--color-danger-soft)] border-[var(--color-danger)]/30 text-[var(--color-danger)]'
        }`}>
          <div className="flex items-center gap-3">
            {validationFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--color-valid)] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[var(--color-warning)] shrink-0" />
            )}
            <div>
              <p className="font-bold text-[var(--color-ink)]">{validationFeedback.title}</p>
              <p className="text-[var(--color-ink-muted)] mt-0.5">{validationFeedback.message}</p>
            </div>
          </div>
          <IconButton
            icon={X}
            onClick={() => setValidationFeedback(null)}
            label="Dismiss notification"
          />
        </div>
      )}

      {/* 3. Global Filter Bar (Category + COB, Ceding Company, Period) — Flat Enterprise Panel */}
      <div className="bg-[var(--color-surface)] p-4 sm:p-5 rounded-[var(--radius-surface)] border border-[var(--color-line)] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink)]">
            <Filter className="h-4 w-4 text-[var(--color-brand)]" />
            <span>Filter Validasi Bordero</span>
            {activeFilterChips.length > 0 && (
              <span className="rounded-full bg-[var(--color-brand-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-brand)] cursor-default">
                {activeFilterChips.length} aktif
              </span>
            )}
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-danger)]/50 hover:text-[var(--color-danger)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filter
            </button>
          )}
        </div>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Left Group: Bordero Category Switcher + COB */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Flat 8px Segmented Switcher (PREMI vs KLAIM) */}
            <div
              className="inline-flex items-center p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] gap-0.5 shrink-0"
              role="group"
              aria-label="Bordero Category"
            >
              <button
                type="button"
                onClick={() => handleCategoryChange('PREMI')}
                className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'PREMI'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/75 font-medium'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Premium</span>
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange('KLAIM')}
                className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'KLAIM'
                    ? 'bg-[var(--color-brand)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/75 font-medium'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Claims</span>
              </button>
            </div>

            {/* Static COB Tag */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-bold text-[var(--color-ink)] font-mono cursor-default select-none">
              <span className="text-[var(--color-ink-muted)] font-medium">COB:</span>
              <span>{selectedCob}</span>
            </div>
          </div>

          {/* Right Group: Global Cedant + Period */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Ceding Company Filter */}
            <CedantSearchSelect
              value={selectedCedant}
              onChange={handleCedantFilterChange}
              options={cedantOptions}
              allLabel="All Cedants"
              className="w-full sm:w-64"
            />

            {/* Dynamic Period Filter */}
            <DropdownSelect
              value={selectedPeriod}
              onChange={(val) => {
                setSelectedPeriod(val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'All Periods' },
                ...(selectedPeriod !== 'ALL' && !availablePeriods.includes(selectedPeriod)
                  ? [{ value: selectedPeriod, label: selectedPeriod }]
                  : []),
                ...availablePeriods.map((p) => ({ value: p, label: p })),
              ]}
              className="w-40 sm:w-44"
            />
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--color-line)]/70">
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-brand)]"
              >
                <span className="opacity-75">{chip.label}:</span>
                <strong className="font-semibold max-w-[180px] truncate">{chip.value}</strong>
                <button
                  type="button"
                  onClick={() => clearSingleChip(chip.key)}
                  className="ml-0.5 rounded-full p-0.5 hover:bg-[var(--color-brand)] hover:text-white transition-colors cursor-pointer"
                  aria-label={`Hapus filter ${chip.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 4. Tab Navigation Header */}
      <Tabs
        items={tabItems}
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* Detail Filter Sub-Bar (Only for Data Viewer, IPR Format, and Koreksi Data) */}
      {(activeTab === 'DATA_VIEWER' || activeTab === 'IPR_VIEWER' || activeTab === 'CORRECTION') && (
        <div className="bg-[var(--color-surface)] px-4 py-3 rounded-[var(--radius-surface)] border border-[var(--color-line)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={
                selectedCategory === 'KLAIM'
                  ? 'Search policy no, claim no, insured, cause of loss, or error...'
                  : 'Search policy no, certificate, insured, error, or missing field...'
              }
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (!val.trim()) setAccumulatedInsured(null);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-all font-medium"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Status Filter */}
            <DropdownSelect
              value={selectedStatus}
              onChange={(val) => {
                setSelectedStatus(val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'All Status' },
                { value: 'FORMULA_VALID', label: 'Valid Only' },
                { value: 'FORMULA_ERROR', label: 'Invalid Only' },
                { value: 'COMPLETENESS', label: 'Completeness Notes Only' },
                { value: 'FLAG_ALL_VALID', label: 'Valid Satu Bordero / Clean (FLAG_ALL)' },
              ]}
              className="w-44 sm:w-56"
            />

            {/* Treaty Type Filter (QS vs SPL) */}
            <DropdownSelect
              value={selectedTreatyType}
              onChange={(val) => {
                setSelectedTreatyType(val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Treaty Type: All (QS & SPL)' },
                { value: 'QS', label: 'QS (Quota Share)' },
                { value: 'SPL', label: 'SPL (Surplus)' },
                { value: 'BOTH', label: 'BOTH (QS & SPL)' },
              ]}
              className="w-48 sm:w-52"
            />

            {/* 100% Ceded Premium Status Filter (Khusus PREMI) */}
            {selectedCategory === 'PREMI' && (
              <DropdownSelect
                value={selectedCededStatus}
                onChange={(val) => {
                  setSelectedCededStatus(val);
                  setPage(1);
                }}
                options={[
                  { value: 'ALL', label: '100% Ceded Prem: All' },
                  { value: 'VALID', label: '100% Ceded Prem: Valid' },
                  { value: 'INVALID', label: '100% Ceded Prem: Invalid' },
                ]}
                className="w-44 sm:w-52"
              />
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: DATA VIEWER & DISCREPANCIES GRID (PRIMARY) */}
      {/* ========================================================================= */}
      {activeTab === 'DATA_VIEWER' && (
        <div className="space-y-4 saas-tab-enter">
          {/* 5 Top KPI Cards — Unified MetricTile Design Identical to Analytics / Monitoring Data */}
          <section
            aria-label="Bordereau validation key metrics"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4"
          >
            {/* 1. Total Records (Brand Blue Solid Hero — Identical to Analytics Card 1) */}
            <MetricTile
              variant="brand"
              label="Total Records"
              value={totalRows.toLocaleString('en-US')}
              hint={selectedCategory === 'KLAIM' ? 'Audited claim rows' : 'Audited premium rows'}
              icon={Database}
              type="proportion"
              progressValue={totalRows > 0 ? 100 : 0}
              progressLabel={selectedCategory === 'KLAIM' ? 'Claims Scope' : 'Premium Scope'}
              loading={loading}
            />

            {/* 2. Active Cedants (Clickable — Opens Breakdown per Ceding Company Modal) */}
            <MetricTile
              label="Active Cedants"
              value={totalCedantCount.toLocaleString('en-US')}
              unit="partners"
              hint="Ceding company portfolio"
              icon={Building2}
              accent="brand"
              loading={loading}
              onClick={() => setIsCedantBreakdownOpen(true)}
              title="Klik untuk melihat rincian jumlah baris per Ceding Company"
            >
              {loading ? (
                <div className="h-4 w-32 rounded skeleton-shimmer" />
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-[var(--color-line)]/70 text-[11px] font-semibold text-[var(--color-brand)]">
                  <span className="group-hover:underline">Lihat rincian cedant</span>
                  <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              )}
            </MetricTile>

            {/* 3. Valid Records (Formula) — Clean White MetricTile with Proportion Bar */}
            <MetricTile
              label="Valid Records (Formula)"
              value={calcValidTotal.toLocaleString('en-US')}
              hint={
                selectedStatus === 'FORMULA_VALID'
                  ? 'Filter aktif · klik untuk reset'
                  : 'Klik untuk filter baris valid'
              }
              icon={CheckCircle2}
              accent="valid"
              type="proportion"
              progressValue={Number(formulaMatchRate) || 0}
              progressLabel={selectedStatus === 'FORMULA_VALID' ? 'Filter Aktif' : 'Formula Match'}
              active={selectedStatus === 'FORMULA_VALID'}
              activeTone="valid"
              loading={loading}
              onClick={() => {
                setSelectedStatus((prev) => (prev === 'FORMULA_VALID' ? 'ALL' : 'FORMULA_VALID'));
                setPage(1);
              }}
              title="Klik untuk memfilter baris yang lolos validasi rumus (Formula Valid)"
            />

            {/* 4. Valid Satu Bordero (FLAG_ALL) — Clean White MetricTile with Proportion Bar */}
            <MetricTile
              label="Valid Satu Bordero"
              value={flagAllValidTotal.toLocaleString('en-US')}
              hint={`Kolom Wajib ${mandatoryCompleteRate}% · ${
                selectedStatus === 'FLAG_ALL_VALID' ? 'Filter aktif' : 'Klik filter'
              }`}
              icon={ShieldCheck}
              accent="brand"
              type="proportion"
              progressValue={Number(flagAllRate) || 0}
              progressLabel={selectedStatus === 'FLAG_ALL_VALID' ? 'Filter Aktif' : 'Data Clean Rate'}
              active={selectedStatus === 'FLAG_ALL_VALID'}
              activeTone="brand"
              loading={loading}
              onClick={() => {
                setSelectedStatus((prev) => (prev === 'FLAG_ALL_VALID' ? 'ALL' : 'FLAG_ALL_VALID'));
                setPage(1);
              }}
              title={`Baris Valid Rumus & Lengkap Kolom Wajib (${mandatoryCompleteTotal.toLocaleString('en-US')} wajib lengkap)`}
            />

            {/* 5. Financial KPI Card — Compact Headline + Full Currency Footer (Zero Truncation) */}
            <MetricTile
              label={selectedCategory === 'KLAIM' ? 'Incurred Claim (100%)' : 'Premi Indore Share'}
              value={formatCompactFinancial(totalFinancialAmount)}
              valueTitle={formatCurrency(totalFinancialAmount)}
              hint={selectedCategory === 'KLAIM' ? '100% incurred total' : 'SUM(Indore Share Calc)'}
              icon={Coins}
              accent={Number(totalFinancialAmount) < 0 ? 'danger' : 'premi'}
              loading={loading}
            >
              {loading ? (
                <div className="h-4 w-36 rounded skeleton-shimmer" />
              ) : (
                <div
                  className="pt-2 border-t border-[var(--color-line)]/70 flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--color-ink-muted)]"
                  title={formatCurrency(totalFinancialAmount)}
                >
                  <span className="truncate">{formatCurrency(totalFinancialAmount)}</span>
                </div>
              )}
            </MetricTile>
          </section>

          {/* Active Cross-Cedant Risk Accumulation Banner Pill */}
          {accumulatedInsured && (
            <div className="px-4 py-2.5 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] border border-[var(--color-brand)]/35 flex items-center justify-between gap-3 flex-wrap text-xs">
              <div className="flex items-center gap-2 text-[var(--color-ink)]">
                <Building2 className="w-4 h-4 text-[var(--color-brand)] shrink-0" />
                <span>
                  Menampilkan akumulasi lintas-cedant untuk Insured:{' '}
                  <strong className="font-mono font-bold text-[var(--color-brand)]">
                    {accumulatedInsured.query}
                  </strong>{' '}
                  <span className="text-[var(--color-ink-muted)]">
                    ({totalRows.toLocaleString('en-US')} polis/klaim di {totalCedantCount} cedant)
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearAccumulatedInsured}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-surface)] border border-[var(--color-brand)]/30 text-[11px] font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Klik untuk reset</span>
              </button>
            </div>
          )}

          {/* Audit Records Table Card */}
          <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] overflow-hidden">
            {/* Table Toolbar Header */}
            <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[var(--color-ink)]">
                    {selectedCategory === 'KLAIM'
                      ? 'Claim Bordero Integrity & Validation Audit Records'
                      : 'Bordero Integrity & Validation Audit Records'}
                  </span>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">
                    (Showing {tableData.length} of {totalRows.toLocaleString('en-US')} rows)
                  </span>
                </div>
              </div>

              {/* Page Limit Selector */}
              <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                <span>Rows per page:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded px-2 py-1 text-xs text-[var(--color-ink)] font-semibold cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* Paginated Data Grid */}
            <div className="overflow-x-auto max-w-full">
              {selectedCategory === 'KLAIM' ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead align="center" className="w-24">Detail</TableHead>
                      <TableHead>Cedant</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Treaty Code</TableHead>
                      <TableHead align="center">UW Year</TableHead>
                      <TableHead>Policy No</TableHead>
                      <TableHead>Claim No</TableHead>
                      <TableHead>Insured Name</TableHead>
                      <TableHead align="center">Date of Loss</TableHead>
                      <TableHead>Cause of Loss</TableHead>
                      <TableHead numeric>Total Incurred Claim 100%</TableHead>
                      <TableHead numeric>Cedant Share</TableHead>
                      <TableHead numeric>Spreading QS/SPL</TableHead>
                      <TableHead numeric>Paid Indore Share</TableHead>
                      <TableHead numeric>O/S Indore Share</TableHead>
                      <TableHead align="center">Cash Call</TableHead>
                      <TableHead>Cash Call Note</TableHead>
                      <TableHead align="center">Premi Period Match</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead align="center">Validation Status</TableHead>
                      {CLAIM_VAL_COLUMNS.map((cCol) => (
                        <TableHead key={cCol.key} align="center" title={cCol.title}>
                          <div className="flex flex-col items-center gap-1">
                            <span>{cCol.label}</span>
                          </div>
                        </TableHead>
                      ))}
                      <TableHead numeric>Diff Incurred Claim</TableHead>
                      <TableHead numeric>Diff Spreading</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead align="center">Zip Code</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRowsSkeleton rows={10} columns={25 + CLAIM_VAL_COLUMNS.length} />
                    ) : tableData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={25 + CLAIM_VAL_COLUMNS.length} align="center" className="py-12 text-[var(--color-ink-muted)] italic text-xs">
                          No claim validation records match the active filter criteria.
                        </TableCell>
                      </TableRow>
                    ) : (
                      tableData.map((row, idx) => {
                        const liveStatus = evaluateRowLiveStatus(row);
                        const hasFormulaError = !liveStatus.isValid;
                        const diffIncurred = cleanDiffNumber(row.dif_TOTAL_INCURRED_CLAIM, 1);
                        const diffSpreading = cleanDiffNumber(row.dif_CEDANT_SHARE_SPREADING, 1);
                        const missingTags = row.COMPLETENESS_ERROR
                          ? row.COMPLETENESS_ERROR.split('|').map((s) => s.trim()).filter(Boolean)
                          : [];
                        const stackedCode = (row.TREATY_CODE || '').trim();
                        const stackedTypeRaw = String(
                          row.TREATY_TYPE ?? row['TREATY TYPE'] ?? row['Kategori (QS/Surplus)'] ?? ''
                        ).trim();
                        const parsedClaimTreaty = parseStackedTreatyDisplay(
                          stackedCode,
                          stackedTypeRaw,
                          row.TREATY_NAME
                        );
                        const stackedBucket = stackedCode ? parsedClaimTreaty.bucket : '';
                        const qsCode = (row.TREATY_CODE_QS || '').trim();
                        const splCode = (row.TREATY_CODE_SURPLUS || '').trim();
                        const spreadingQs = Number(row.SPREADING_OF_CLAIM_QS || 0);
                        const spreadingSpl = Number(row.SPREADING_OF_CLAIM_SURPLUS || 0);
                        const paidIndore =
                          row.PAID_CLAIMS_INDORE_SHARE ??
                          row['PAID CLAIMS INDORE SHARE'] ??
                          (Number(row.PAID_CLAIMS_INDORE_SHARE_QS || 0) + Number(row.PAID_CLAIMS_INDORE_SHARE_SPL || 0));
                        const osIndore =
                          row.OS_CLAIMS_INDORE_SHARE ??
                          row['OS CLAIMS INDORE SHARE'] ??
                          (Number(row.OS_CLAIMS_INDORE_SHARE_QS || 0) + Number(row.OS_CLAIMS_INDORE_SHARE_SPL || 0));
                        const ccStatus = String(row.CASHCALL_STATUS ?? row['CASHCALL STATUS'] ?? '').trim();
                        const ccAmount = row.CASHCALL_AMOUNT ?? row['CASHCALL AMOUNT'];
                        const ccLimit = row.CASHCALL_LIMIT ?? row['CASHCALL LIMIT'];
                        const ccNote = String(row.NOTE_CASHCALL ?? row['NOTE CASHCALL'] ?? '').trim();
                        const premiPeriodRaw = String(
                          row.PERIODE_BORDERO_PREMIUM ?? row['PERIODE BORDERO PREMIUM'] ?? ''
                        ).trim();
                        const premiNotMatch = String(
                          row.PREMI_CLAIM_COLUMN_NOT_MATCH ?? row['PREMI CLAIM COLUMN NOT MATCH'] ?? ''
                        ).trim();
                        const ccIsActive =
                          ccStatus.toLowerCase().includes('cash call') && !ccStatus.toLowerCase().includes('non');
                        const insuredVal = (row.INSURED_NAME || row['INSURED NAME'] || '').trim();
                        const noteMeta = getNoteBadgeMeta(row.NOTE);

                        return (
                          <TableRow
                            key={idx}
                            className={
                              liveStatus.isModified
                                ? 'bg-amber-50/40 dark:bg-amber-950/20'
                                : hasFormulaError
                                ? 'bg-[var(--color-danger-soft)]/20 hover:bg-[var(--color-danger-soft)]/30'
                                : ''
                            }
                          >
                            <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                              {row.NO || (page - 1) * limit + idx + 1}
                            </TableCell>

                            <TableCell align="center" className="whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedRecordForDetail(row)}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--color-brand)]/35 bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)] transition-colors hover:bg-[var(--color-brand)] hover:text-white cursor-pointer whitespace-nowrap"
                                title="View full claim validation & completeness details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Detail
                              </button>
                            </TableCell>

                            <TableCell className="text-xs whitespace-nowrap">
                              {(() => {
                                const cedCode = (row.CEDANT_CODE || '').trim();
                                const compName = resolveCedantName(row);
                                const showCompName = compName && compName !== '-' && compName !== cedCode;
                                return (
                                  <div
                                    className="flex items-center gap-1.5"
                                    title={showCompName ? `${cedCode} - ${compName}` : cedCode}
                                  >
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-bold text-[var(--color-ink)] shrink-0">
                                      {cedCode || '-'}
                                    </span>
                                    {showCompName && (
                                      <span className="text-[11px] font-medium text-[var(--color-ink-muted)] max-w-[150px] truncate">
                                        {compName}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </TableCell>

                            <TableCell className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                              {row.PERIOD || '-'}
                            </TableCell>

                            <TableCell className="font-mono text-xs whitespace-nowrap">
                              <div className="flex flex-col gap-0.5">
                                {stackedCode ? (
                                  parsedClaimTreaty.isDual ? (
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span
                                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]"
                                        title={`QS · ${row.TREATY_NAME || parsedClaimTreaty.qsCode}`}
                                      >
                                        QS: {renderCorrectedDataCell(row, 'TREATY_CODE', parsedClaimTreaty.qsCode)}
                                      </span>
                                      <span
                                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]"
                                        title={`SPL · ${row.TREATY_NAME || parsedClaimTreaty.splCode}`}
                                      >
                                        SPL: {parsedClaimTreaty.splCode}
                                      </span>
                                    </div>
                                  ) : (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                        stackedBucket === 'BOTH'
                                          ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                                          : stackedBucket === 'SPL'
                                          ? 'bg-[var(--color-claim-soft)] text-[var(--color-claim)] border-[var(--color-claim-line)]'
                                          : stackedBucket === 'QS'
                                          ? 'bg-[var(--color-premi-soft)] text-[var(--color-premi)] border-[var(--color-premi-line)]'
                                          : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                                      }`}
                                      title={`${stackedTypeRaw || stackedBucket} · ${row.TREATY_NAME || stackedCode}`}
                                    >
                                      {stackedBucket === 'BOTH'
                                        ? 'BOTH'
                                        : stackedBucket === 'SPL'
                                        ? 'SPL'
                                        : stackedBucket === 'QS'
                                        ? 'QS'
                                        : stackedTypeRaw || 'TRT'}
                                      : {renderCorrectedDataCell(row, 'TREATY_CODE', stackedCode)}
                                    </span>
                                  )
                                ) : (
                                  <>
                                    {qsCode && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                        QS: {qsCode}
                                      </span>
                                    )}
                                    {splCode && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                        SPL: {splCode}
                                      </span>
                                    )}
                                    {!qsCode && !splCode && <span className="text-[var(--color-ink-muted)]">-</span>}
                                  </>
                                )}
                              </div>
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                              {renderCorrectedDataCell(row, 'UW YEAR', row.UW_YEAR || row['UW YEAR'] || '-')}
                            </TableCell>

                            <TableCell className="font-mono font-semibold text-xs text-[var(--color-brand)] whitespace-nowrap">
                              {row.POLICY_NUMBER || '-'}
                            </TableCell>

                            <TableCell className="font-mono font-semibold text-xs text-[var(--color-ink)] whitespace-nowrap">
                              {row.CLAIM_NO || '-'}
                            </TableCell>

                            <TableCell className="text-xs max-w-[220px]">
                              {insuredVal && insuredVal !== '-' ? (
                                <button
                                  type="button"
                                  onClick={() => handleInsuredClick(insuredVal)}
                                  className="group inline-flex items-center gap-1.5 text-left font-medium text-[var(--color-ink)] hover:text-[var(--color-brand)] transition-colors cursor-pointer max-w-full"
                                  title={`Klik untuk melacak akumulasi risiko lintas-cedant atas Insured: ${insuredVal}`}
                                >
                                  <span className="truncate underline decoration-dotted underline-offset-2 group-hover:decoration-solid">
                                    {insuredVal}
                                  </span>
                                  <Search className="w-3 h-3 text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)] shrink-0 opacity-60 group-hover:opacity-100" />
                                </button>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">-</span>
                              )}
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                              {renderCorrectedDataCell(row, 'DATE OF LOSS', formatDate(row.DATE_OF_LOSS))}
                            </TableCell>

                            <TableCell
                              className="text-xs font-medium text-[var(--color-ink)] max-w-[180px] truncate"
                              title={row.CAUSE_OF_LOSS || row.PROXIMATE_CAUSE}
                            >
                              {row.CAUSE_OF_LOSS || row.PROXIMATE_CAUSE || '-'}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                              {renderCorrectedDataCell(row, 'TOTAL INCURED CLAIM 100%', formatCurrency(row.TOTAL_INCURRED_CLAIM_100))}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs">
                              {renderCorrectedDataCell(row, "CEDANT'S SHARE IN AMOUNT", formatCurrency(row.CEDANT_S_SHARE_IN_AMOUNT))}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs whitespace-nowrap">
                              <div className="flex flex-col items-end gap-0.5 text-[11px]">
                                <span>QS: {renderCorrectedDataCell(row, 'SPREADING OF CLAIM QS', formatCurrency(spreadingQs))}</span>
                                <span className="text-[var(--color-ink-muted)]">SPL: {renderCorrectedDataCell(row, 'SPREADING OF CLAIM SURPLUS', formatCurrency(spreadingSpl))}</span>
                              </div>
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-brand)] whitespace-nowrap">
                              {formatCurrency(paidIndore)}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-claim)] whitespace-nowrap">
                              {formatCurrency(osIndore)}
                            </TableCell>

                            <TableCell align="center" className="text-xs whitespace-nowrap">
                              <div className="flex flex-col items-center gap-0.5">
                                {ccStatus && ccStatus !== 'None' ? (
                                  <button
                                    type="button"
                                    onClick={() => setCashCallModalRow(row)}
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer hover:ring-2 hover:ring-amber-400/50 transition-all ${
                                      ccIsActive
                                        ? 'bg-amber-100 text-amber-950 border-amber-400 dark:bg-amber-950/70 dark:text-amber-200'
                                        : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)] hover:border-amber-300'
                                    }`}
                                    title={`Klik untuk melihat rincian akumulasi Cash Call · Amount: ${formatCurrency(ccAmount)} · Limit: ${formatCurrency(ccLimit)}`}
                                  >
                                    {ccStatus}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setCashCallModalRow(row)}
                                    title="Klik untuk melihat rincian komponen klaim & Cash Call"
                                    className="text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:underline cursor-pointer"
                                  >
                                    -
                                  </button>
                                )}
                                {(ccAmount != null || ccLimit != null) && (
                                  <span
                                    className="font-mono text-[10px] text-[var(--color-ink-muted)]"
                                    title={`Cash Call Amount: ${formatCurrency(ccAmount)} · Limit: ${formatCurrency(ccLimit)}`}
                                  >
                                    Amt: {formatCurrency(ccAmount)} / Lim: {formatCurrency(ccLimit)}
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            <TableCell
                              className="text-xs font-mono text-[var(--color-ink)] max-w-[180px] truncate"
                              title={ccNote || '-'}
                            >
                              {ccNote || <span className="text-[var(--color-ink-muted)]">-</span>}
                            </TableCell>

                            <TableCell align="center" className="text-xs whitespace-nowrap">
                              {(!premiPeriodRaw || premiPeriodRaw === '-') && !premiNotMatch ? (
                                <span className="text-[var(--color-ink-muted)]">-</span>
                              ) : (!premiPeriodRaw || premiPeriodRaw === '-') && premiNotMatch ? (
                                <button
                                  type="button"
                                  onClick={() => setPremiMatchModalRow(row)}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border cursor-pointer bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200 transition-colors"
                                  title={`Klik untuk melihat kecocokan polis & mismatch: ${premiNotMatch}`}
                                >
                                  Mismatch Info
                                </button>
                              ) : premiPeriodRaw.toUpperCase() === 'NOT FOUND' ? (
                                <button
                                  type="button"
                                  onClick={() => setPremiMatchModalRow(row)}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border cursor-pointer bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)] hover:border-amber-400 hover:text-[var(--color-ink)] transition-colors"
                                  title={
                                    premiNotMatch
                                      ? `Klik untuk detail · Not Match: ${premiNotMatch}`
                                      : 'Klik untuk memeriksa status pencocokan di tabel premi'
                                  }
                                >
                                  NOT FOUND
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPremiMatchModalRow(row)}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border cursor-pointer bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400 hover:ring-2 hover:ring-emerald-400/50 transition-all"
                                  title={
                                    premiNotMatch && premiNotMatch.toUpperCase() !== 'UNKNOWN'
                                      ? `Klik untuk melihat polis premi (${premiPeriodRaw}) · Col Not Match: ${premiNotMatch}`
                                      : `Klik untuk melihat polis premi (${premiPeriodRaw})`
                                  }
                                >
                                  {premiPeriodRaw}
                                </button>
                              )}
                            </TableCell>

                            {/* Notes */}
                            <TableCell className="text-xs">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {missingTags.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecordForDetail(row)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono bg-[var(--color-danger-soft)] text-[var(--color-danger)] border border-[var(--color-danger)]/40 rounded-[var(--radius-control)] hover:bg-[var(--color-danger)] hover:text-white hover:border-[var(--color-danger)] transition-colors font-semibold cursor-pointer whitespace-nowrap"
                                    title="View missing field & validation details"
                                  >
                                    <Eye className="w-3.5 h-3.5 shrink-0" />
                                    <span>{missingTags.length} Missing Fields</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecordForDetail(row)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--color-valid)] bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/35 rounded-[var(--radius-control)] hover:bg-[var(--color-valid)] hover:text-white hover:border-[var(--color-valid)] transition-colors cursor-pointer whitespace-nowrap"
                                    title="View claim record validation details"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Complete</span>
                                  </button>
                                )}
                                {noteMeta && (
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border whitespace-nowrap ${
                                      noteMeta.isDummyClean
                                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400'
                                        : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200 border-sky-300 dark:border-sky-800'
                                    }`}
                                    title={noteMeta.tooltip}
                                  >
                                    {noteMeta.label}
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            {/* Validation Status (Computed via AND Logic) */}
                            <TableCell align="center">
                              <div className="inline-flex items-center gap-1">
                                {hasFormulaError ? (
                                  <Badge tone="danger" icon={AlertTriangle}>
                                    Invalid
                                  </Badge>
                                ) : (
                                  <Badge tone="valid" icon={CheckCircle2}>
                                    Valid
                                  </Badge>
                                )}
                              </div>
                            </TableCell>

                            {/* Claim val_* Columns */}
                            {CLAIM_VAL_COLUMNS.map((cCol) => (
                              <TableCell key={cCol.key} align="center">
                                {renderInteractiveValCell(row, cCol)}
                              </TableCell>
                            ))}

                            <TableCell numeric className="font-mono text-xs">
                              {diffIncurred !== 0 ? (
                                <span className="font-bold text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-1.5 py-0.5 rounded">
                                  {formatCurrency(diffIncurred)}
                                </span>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">0</span>
                              )}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs">
                              {diffSpreading !== 0 ? (
                                <span className="font-bold text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-1.5 py-0.5 rounded">
                                  {formatCurrency(diffSpreading)}
                                </span>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">0</span>
                              )}
                            </TableCell>

                            <TableCell
                              className="text-xs text-[var(--color-ink)] max-w-[200px] truncate"
                              title={row.LOCATION || row.RISK_LOCATION || ''}
                            >
                              {row.LOCATION || row.RISK_LOCATION || '-'}
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                              {row.ZIP_CODE || row['ZIP CODE'] || '-'}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead align="center" className="w-24">Detail</TableHead>
                      <TableHead>Cedant</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Treaty Code</TableHead>
                      <TableHead align="center">UW Year</TableHead>
                      <TableHead>Policy Number</TableHead>
                      <TableHead>Insured Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead align="center">Zip Code</TableHead>
                      <TableHead align="center" className="w-20">Currency</TableHead>
                      <TableHead numeric>100% Ceded Prem</TableHead>
                      <TableHead numeric>Ceded Prem Calc</TableHead>
                      <TableHead numeric>Indore Share</TableHead>
                      <TableHead numeric>Indore Share Calc</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead align="center">Validation Status</TableHead>
                      {/* Flag Validasi val_* */}
                      {VAL_COLUMNS.map((vCol) => (
                        <TableHead key={vCol.key} align="center" title={vCol.title}>
                          <div className="flex flex-col items-center gap-1">
                            <span>{vCol.label}</span>
                          </div>
                        </TableHead>
                      ))}
                      <TableHead numeric>Diff SI vs TSI</TableHead>
                      <TableHead numeric>Diff Cedant Share</TableHead>
                      <TableHead numeric>Diff Spreading</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRowsSkeleton rows={10} columns={20 + VAL_COLUMNS.length} />
                    ) : tableData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={20 + VAL_COLUMNS.length} align="center" className="py-12 text-[var(--color-ink-muted)] italic text-xs">
                          No validation records match the active filter criteria.
                        </TableCell>
                      </TableRow>
                    ) : (
                      tableData.map((row, idx) => {
                        const liveStatus = evaluateRowLiveStatus(row);
                        const hasFormulaError = !liveStatus.isValid;
                        const diffSi = cleanDiffNumber(row.dif_TSI_BREAKDOWN_SI, 1);
                        const diffCedant = cleanDiffNumber(row.dif_TSI_CEDANT_SHARE, 1);
                        const diffSpreading = cleanDiffNumber(row.dif_CEDANT_SHARE_SPREADING, 1);
                        const qsCode = (row.TREATY_CODE_QS || '').trim();
                        const splCode = (row.TREATY_CODE_SURPLUS || '').trim();
                        const stackedTreatyCode = String(row.TREATY_CODE || '').trim();
                        const treatyTypeRaw = String(row.TREATY_TYPE ?? row['TREATY TYPE'] ?? '').trim();
                        const treatyNameRaw = String(row.TREATY_NAME || '').trim();
                        const parsedPremTreaty = parseStackedTreatyDisplay(
                          stackedTreatyCode,
                          treatyTypeRaw,
                          treatyNameRaw
                        );
                        const treatyBucket = parsedPremTreaty.bucket;
                        const cededPrem100 = row._100_CEDED_PREMIUM ?? row['PREMIUM 100% CEDED PREMIUM'];
                        const cededPremCalc = row.PREMI_100_CEDED_PREMIUM_CALC ?? row['PREMI 100% CEDED PREMIUM CALC'];
                        const indoreSharePrem = row.PREMIUM_INDORE_SHARE ?? row['PREMIUM INDORE SHARE'];
                        const indoreShareCalc = row.PREMIUM_INDORE_SHARE_CALC ?? row['PREMIUM INDORE SHARE CALC'];
                        const insuredVal = (row.INSURED_NAME || row['INSURED NAME'] || '').trim();
                        const missingTags = row.COMPLETENESS_ERROR
                          ? row.COMPLETENESS_ERROR.split('|').map((s) => s.trim()).filter(Boolean)
                          : [];
                        const noteMeta = getNoteBadgeMeta(row.NOTE);

                        return (
                          <TableRow
                            key={idx}
                            className={
                              liveStatus.isModified
                                ? 'bg-amber-50/40 dark:bg-amber-950/20'
                                : hasFormulaError
                                ? 'bg-[var(--color-danger-soft)]/20 hover:bg-[var(--color-danger-soft)]/30'
                                : ''
                            }
                          >
                            <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                              {row.NO || (page - 1) * limit + idx + 1}
                            </TableCell>

                            <TableCell align="center" className="whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedRecordForDetail(row)}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--color-brand)]/35 bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)] transition-colors hover:bg-[var(--color-brand)] hover:text-white cursor-pointer whitespace-nowrap"
                                title="View full premium validation & completeness details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Detail
                              </button>
                            </TableCell>

                            <TableCell className="text-xs whitespace-nowrap">
                              {(() => {
                                const cedCode = (row.CEDANT_CODE || '').trim();
                                const compName = resolveCedantName(row);
                                const showCompName = compName && compName !== '-' && compName !== cedCode;
                                return (
                                  <div
                                    className="flex items-center gap-1.5"
                                    title={showCompName ? `${cedCode} - ${compName}` : cedCode}
                                  >
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-bold text-[var(--color-ink)] shrink-0">
                                      {cedCode || '-'}
                                    </span>
                                    {showCompName && (
                                      <span className="text-[11px] font-medium text-[var(--color-ink-muted)] max-w-[160px] truncate">
                                        {compName}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </TableCell>

                            <TableCell className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                              {row.PERIOD || '-'}
                            </TableCell>

                            <TableCell className="font-mono text-xs whitespace-nowrap">
                              {qsCode || splCode ? (
                                <div className="flex flex-col gap-0.5">
                                  {qsCode && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-slate-950 border border-sky-400">
                                      QS: {qsCode}
                                    </span>
                                  )}
                                  {splCode && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 text-slate-950 border border-amber-500">
                                      SPL: {splCode}
                                    </span>
                                  )}
                                </div>
                              ) : parsedPremTreaty.isDual ? (
                                <div
                                  className="inline-flex items-center gap-1 flex-wrap"
                                  title={
                                    parsedPremTreaty.displayName !== '-'
                                      ? parsedPremTreaty.displayName
                                      : treatyTypeRaw || stackedTreatyCode
                                  }
                                >
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                    QS: {renderCorrectedDataCell(row, 'TREATY_CODE', parsedPremTreaty.qsCode)}
                                  </span>
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                    SPL: {parsedPremTreaty.splCode}
                                  </span>
                                </div>
                              ) : (
                                <div
                                  className="inline-flex items-center gap-1.5"
                                  title={
                                    parsedPremTreaty.displayName !== '-'
                                      ? parsedPremTreaty.displayName
                                      : treatyTypeRaw || stackedTreatyCode || 'Unmapped'
                                  }
                                >
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                      treatyBucket === 'BOTH'
                                        ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                                        : treatyBucket === 'SPL'
                                        ? 'bg-[var(--color-claim-soft)] text-[var(--color-claim)] border-[var(--color-claim-line)]'
                                        : treatyBucket === 'QS'
                                        ? 'bg-[var(--color-premi-soft)] text-[var(--color-premi)] border-[var(--color-premi-line)]'
                                        : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                                    }`}
                                  >
                                    {treatyBucket}
                                  </span>
                                  <span className="font-mono font-semibold text-[var(--color-ink)]">
                                    {renderCorrectedDataCell(row, 'TREATY_CODE', stackedTreatyCode || '-')}
                                  </span>
                                </div>
                              )}
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                              {renderCorrectedDataCell(row, 'UW YEAR', row.UW_YEAR || row['UW YEAR'] || '-')}
                            </TableCell>

                            <TableCell className="font-mono font-semibold text-xs text-[var(--color-brand)]">
                              {row.POLICY_NUMBER || '-'}
                            </TableCell>

                            <TableCell className="text-xs max-w-xs">
                              {insuredVal && insuredVal !== '-' ? (
                                <button
                                  type="button"
                                  onClick={() => handleInsuredClick(insuredVal)}
                                  className="group inline-flex items-center gap-1.5 text-left font-medium text-[var(--color-ink)] hover:text-[var(--color-brand)] transition-colors cursor-pointer max-w-full"
                                  title={`Klik untuk melacak akumulasi risiko lintas-cedant atas Insured: ${insuredVal}`}
                                >
                                  <span className="truncate underline decoration-dotted underline-offset-2 group-hover:decoration-solid">
                                    {insuredVal}
                                  </span>
                                  <Search className="w-3 h-3 text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)] shrink-0 opacity-60 group-hover:opacity-100" />
                                </button>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">-</span>
                              )}
                            </TableCell>

                            <TableCell
                              className="text-xs text-[var(--color-ink)] max-w-[200px] truncate"
                              title={row.LOCATION || row.RISK_LOCATION || ''}
                            >
                              {row.LOCATION || row.RISK_LOCATION || '-'}
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                              {row.ZIP_CODE || row['ZIP CODE'] || '-'}
                            </TableCell>

                            <TableCell align="center" className="font-mono text-xs">
                              <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] font-semibold text-[var(--color-ink)]">
                                {row.CURRENCY || 'IDR'}
                              </span>
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs whitespace-nowrap text-[var(--color-ink)]">
                              {renderCorrectedDataCell(row, 'PREMIUM 100% CEDED PREMIUM', formatCurrencyDecimals(cededPrem100, 2))}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs whitespace-nowrap text-[var(--color-ink-muted)]">
                              {formatCurrencyDecimals(cededPremCalc, 2)}
                            </TableCell>

                            <TableCell
                              numeric
                              className={`font-mono text-xs whitespace-nowrap font-bold ${
                                Number(indoreSharePrem) < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-brand)]'
                              }`}
                            >
                              {formatCurrencyDecimals(indoreSharePrem, 2)}
                            </TableCell>

                            <TableCell
                              numeric
                              className={`font-mono text-xs whitespace-nowrap font-semibold ${
                                Number(indoreShareCalc) < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink-muted)]'
                              }`}
                              title={
                                indoreSharePrem != null && indoreShareCalc != null
                                  ? `|Bordero − Calc|: ${formatCurrencyDecimals(Math.abs(Number(indoreSharePrem) - Number(indoreShareCalc)), 2)}`
                                  : undefined
                              }
                            >
                              {formatCurrencyDecimals(indoreShareCalc, 2)}
                            </TableCell>

                            {/* Notes (Clarified Cedant Note vs DUMMY DATA CLEAN) */}
                            <TableCell className="text-xs">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {missingTags.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecordForDetail(row)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono bg-[var(--color-danger-soft)] text-[var(--color-danger)] border border-[var(--color-danger)]/40 rounded-[var(--radius-control)] hover:bg-[var(--color-danger)] hover:text-white hover:border-[var(--color-danger)] transition-colors font-semibold cursor-pointer whitespace-nowrap"
                                    title="View missing field & validation details"
                                  >
                                    <Eye className="w-3.5 h-3.5 shrink-0" />
                                    <span>{missingTags.length} Missing Fields</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecordForDetail(row)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--color-valid)] bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/35 rounded-[var(--radius-control)] hover:bg-[var(--color-valid)] hover:text-white hover:border-[var(--color-valid)] transition-colors cursor-pointer whitespace-nowrap"
                                    title="View record validation details"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Complete</span>
                                  </button>
                                )}
                                {noteMeta && (
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border whitespace-nowrap ${
                                      noteMeta.isDummyClean
                                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400'
                                        : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200 border-sky-300 dark:border-sky-800'
                                    }`}
                                    title={noteMeta.tooltip}
                                  >
                                    {noteMeta.label}
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            {/* Validation Status Badge (Computed via AND Logic) */}
                            <TableCell align="center">
                              {hasFormulaError ? (
                                <Badge tone="danger" icon={AlertTriangle}>
                                  Invalid
                                </Badge>
                              ) : (
                                <Badge tone="valid" icon={CheckCircle2}>
                                  Valid
                                </Badge>
                              )}
                            </TableCell>

                            {/* Flag Validasi val_* Columns */}
                            {VAL_COLUMNS.map((vCol) => (
                              <TableCell key={vCol.key} align="center">
                                {renderInteractiveValCell(row, vCol)}
                              </TableCell>
                            ))}

                            <TableCell numeric className="font-mono text-xs">
                              {diffSi !== 0 ? (
                                <span className="font-bold text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-1.5 py-0.5 rounded">
                                  {formatCurrency(diffSi)}
                                </span>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">0</span>
                              )}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs">
                              {diffCedant !== 0 ? (
                                <span className="font-bold text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-1.5 py-0.5 rounded">
                                  {formatCurrency(diffCedant)}
                                </span>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">0</span>
                              )}
                            </TableCell>

                            <TableCell numeric className="font-mono text-xs">
                              {diffSpreading !== 0 ? (
                                <span className="font-bold text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-1.5 py-0.5 rounded">
                                  {formatCurrency(diffSpreading)}
                                </span>
                              ) : (
                                <span className="text-[var(--color-ink-muted)]">0</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Pagination Controls Footer */}
            <div className="px-5 py-3 border-t border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
              <span className="text-xs text-[var(--color-ink-muted)]">
                Page <span className="font-bold text-[var(--color-ink)]">{page}</span> of{' '}
                <span className="font-bold text-[var(--color-ink)]">{totalPages}</span>
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || loading}
                  icon={ChevronLeft}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || loading}
                  icon={ChevronRight}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB INTERNAL (HIDDEN BY DEFAULT): STAGING RECONCILIATION */}
      {/* ========================================================================= */}
      {showInternalTabs && selectedCategory === 'PREMI' && activeTab === 'STAGING_RECON' && (
        <ValidationStagingReconciliationTab />
      )}

      {/* ========================================================================= */}
      {/* TAB 3: IPR STANDARD FORMAT (SEPARATED PREMI VS KLAIM) */}
      {/* ========================================================================= */}
      {activeTab === 'IPR_VIEWER' && (
        <ValidationIprFormatTab
          category={selectedCategory}
          tableData={tableData}
          loading={loading}
          page={page}
          limit={limit}
          totalRows={totalRows}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(newLim) => {
            setLimit(newLim);
            setPage(1);
          }}
          onOpenDownloadModal={() => setOpenDownloadModal(true)}
          onInspectRecord={setSelectedRecordForDetail}
          resolveCedantName={resolveCedantName}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 3B: KOREKSI DATA IPR (NON-DESTRUKTIF & LAZY-LOAD) */}
      {/* ========================================================================= */}
      {activeTab === 'CORRECTION' && (
        <ValidationCorrectionTab
          category={selectedCategory}
          cedant={selectedCedant}
          period={selectedPeriod}
          treatyType={selectedTreatyType}
          search={searchQuery.trim()}
          location={locationFilter.trim()}
          refreshTrigger={correctionRefreshTrigger}
          resolveCedantName={resolveCedantName}
          onOpenReasonModal={(row, ruleKey) => setRuleReasonState({ row, ruleKey })}
          onOpenCorrectionModal={(row, focusRuleKey) => setRowCorrectionState({ row, focusRuleKey })}
          onCorrectionMutated={() => {
            setCorrectionRefreshTrigger((c) => c + 1);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 4: DATA QUALITY SUMMARY METRICS */}
      {/* ========================================================================= */}
      {activeTab === 'DQ_METRICS' && (
        <ValidationDqMetricsTab dqMetrics={dqMetrics} />
      )}

      {/* Validate Trigger Modal */}
      <ValidateTriggerModal
        isOpen={isValidateModalOpen}
        onClose={() => setIsValidateModalOpen(false)}
        defaultCedant={selectedCedant !== 'ALL' ? selectedCedant : 'LT043'}
        defaultCategory={selectedCategory}
        onValidationSuccess={(cedant) => {
          fetchDataGrid(1);
          setIframeKey((k) => k + 1);
          setValidationFeedback({
            type: 'success',
            title: 'SAS Viya Validation Successfully Initiated',
            message: `Validation job for ${cedant} triggered successfully. Validated records refreshed.`,
          });
        }}
      />

      {/* Download Multi-Period Modal (Excel .xlsx default) */}
      <DownloadValidationModal
        isOpen={openDownloadModal}
        onClose={() => setOpenDownloadModal(false)}
        cedants={cedantOptions}
        periods={periodOptions}
        cedantPeriods={cedantPeriods}
        initialCedant={selectedCedant}
        initialCob={selectedCob}
        initialPeriod={selectedPeriod}
        initialStatus={selectedStatus}
        initialTreatyType={selectedTreatyType}
        category={selectedCategory}
      />

      {/* Record Inspection Detail Modal */}
      <ValidationDetailModal
        isOpen={Boolean(selectedRecordForDetail)}
        onClose={() => setSelectedRecordForDetail(null)}
        record={selectedRecordForDetail}
        category={selectedCategory}
        onOverrideSuccess={async () => {
          await fetchDataGrid(page);
        }}
        onOpenCorrection={(row, focusRuleKey) => setRowCorrectionState({ row, focusRuleKey })}
        onOpenCashCallModal={(row) => setCashCallModalRow(row)}
        onOpenPremiMatchModal={(row) => setPremiMatchModalRow(row)}
      />

      {/* Interactive Claim Cash Call Accumulation Modal */}
      <ValidationCashCallModal
        isOpen={Boolean(cashCallModalRow)}
        onClose={() => setCashCallModalRow(null)}
        row={cashCallModalRow}
        onOpenPremiMatch={(row) => setPremiMatchModalRow(row)}
      />

      {/* Interactive Claim vs Premi Match Modal */}
      <ValidationPremiMatchModal
        isOpen={Boolean(premiMatchModalRow)}
        onClose={() => setPremiMatchModalRow(null)}
        row={premiMatchModalRow}
      />

      {/* Interactive Rule Reason Modal */}
      <ValidationRuleReasonModal
        isOpen={Boolean(ruleReasonState)}
        onClose={() => setRuleReasonState(null)}
        row={ruleReasonState?.row}
        ruleKey={ruleReasonState?.ruleKey}
        category={selectedCategory}
        onOpenCorrection={(row, focusRuleKey) => setRowCorrectionState({ row, focusRuleKey })}
      />

      {/* Row IPR Data Correction Modal */}
      <ValidationRowCorrectionModal
        isOpen={Boolean(rowCorrectionState)}
        onClose={() => setRowCorrectionState(null)}
        row={rowCorrectionState?.row}
        focusRuleKey={rowCorrectionState?.focusRuleKey}
        category={selectedCategory}
        onSuccess={async (info) => {
          setCorrectionRefreshTrigger((c) => c + 1);
          if (activeTab === 'DATA_VIEWER' || activeTab === 'IPR_VIEWER') {
            await fetchDataGrid(page);
          }
          setValidationFeedback({
            type: 'success',
            title: info?.type === 'apply' ? 'IPR Data Correction Saved' : 'IPR Data Correction Reset',
            message:
              info?.type === 'apply'
                ? `${info.count || 1} IPR field(s) saved in separate working table and validation rules re-evaluated.`
                : 'Field value restored to original SAS data.',
          });
        }}
      />

      {/* Breakdown per Ceding Company Modal */}
      <Modal
        isOpen={isCedantBreakdownOpen}
        onClose={() => setIsCedantBreakdownOpen(false)}
        title={
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[var(--color-brand)]" />
            <span>Breakdown per Ceding Company</span>
            <Badge tone="premi">{cedantBreakdown.length || totalCedantCount} Cedants</Badge>
          </div>
        }
        description={`Rincian volume baris, kelengkapan rumus, dan nilai finansial per Ceding Company (${selectedCategory === 'KLAIM' ? 'Claims' : 'Premium'} · ${selectedPeriod === 'ALL' ? 'All Periods' : selectedPeriod}). Klik baris cedant untuk memfilter tabel utama.`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4 py-1">
          <div className="max-h-[420px] overflow-y-auto border border-[var(--color-line)] rounded-[var(--radius-surface)]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ceding Company</TableHead>
                  <TableHead numeric>Total Rows</TableHead>
                  <TableHead numeric>Valid (Formula)</TableHead>
                  <TableHead numeric>Lolos Kolom Wajib</TableHead>
                  <TableHead numeric>
                    {selectedCategory === 'KLAIM' ? 'Incurred Claim (100%)' : 'Premi Indore Share (Calc)'}
                  </TableHead>
                  <TableHead align="center">Filter</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cedantBreakdown.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" className="py-8 text-xs text-[var(--color-ink-muted)] italic">
                      Tidak ada data rincian cedant untuk filter aktif saat ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  cedantBreakdown.map((item) => {
                    const code = String(item.cedant_code || '').trim();
                    const name = companyNameMap[code.toUpperCase()] || item.cedant_name || code;
                    const rows = Number(item.total_rows || 0);
                    const valid = Number(item.valid_rows || 0);
                    const validPct = rows > 0 ? ((valid / rows) * 100).toFixed(1) : '0.0';
                    const mandatoryOk = Number(item.mandatory_complete_rows || 0);
                    const mandatoryPct = rows > 0 ? ((mandatoryOk / rows) * 100).toFixed(1) : '0.0';
                    const isSelected = selectedCedant === code;

                    return (
                      <TableRow
                        key={code}
                        onClick={() => {
                          handleCedantFilterChange(code);
                          setIsCedantBreakdownOpen(false);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--color-brand-soft)]/40 hover:bg-[var(--color-brand-soft)]/60'
                            : 'hover:bg-[var(--color-surface-sunken)]/70'
                        }`}
                      >
                        <TableCell className="text-xs">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono font-bold text-[var(--color-ink)]">
                              {code}
                            </span>
                            <span className="font-semibold text-[var(--color-ink)]">{name}</span>
                          </div>
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)]">
                          {rows.toLocaleString('en-US')}
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs text-[var(--color-valid)]">
                          {valid.toLocaleString('en-US')} ({validPct}%)
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs text-[var(--color-ink)]">
                          {mandatoryOk.toLocaleString('en-US')} ({mandatoryPct}%)
                        </TableCell>
                        <TableCell
                          numeric
                          className={`font-mono text-xs font-semibold ${
                            Number(item.total_financial_amount) < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {formatCurrency(item.total_financial_amount)}
                        </TableCell>
                        <TableCell align="center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                            <span>{isSelected ? 'Aktif' : 'Pilih'}</span>
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--color-line)]">
            {selectedCedant !== 'ALL' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  handleCedantFilterChange('ALL');
                  setIsCedantBreakdownOpen(false);
                }}
              >
                Tampilkan Semua Cedant (ALL)
              </Button>
            ) : (
              <span className="text-xs text-[var(--color-ink-muted)]">
                Klik pada baris perusahaan untuk memfilter dashboard ke cedant tersebut.
              </span>
            )}
            <Button variant="secondary" size="sm" onClick={() => setIsCedantBreakdownOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
      </Suspense>
    </div>
  );
}
