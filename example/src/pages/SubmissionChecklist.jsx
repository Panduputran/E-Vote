import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { buildCsvContent, triggerBlobDownload } from '../utils/downloadUtils';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Info,
  Layers,
  Minus,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';

import {
  Badge,
  Button,
  CobBadge,
  DropdownSelect,
  PageHeader,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  FileIdBadge,
  TableRowsSkeleton,
} from '../components/ui';
import { Panel, SegmentedControl } from '../components/dashboard';
import { getSubmissionMatrix, peekSubmissionMatrix } from '../api/borderoApi';
import { CEDANTS, COB_LIST, normalizeCobKey } from '../constants/data';
import CedantSearchSelect from '../components/ui/CedantSearchSelect';

const MONTH_COLUMNS = [
  { key: 'M1', label: 'Jan' },
  { key: 'M2', label: 'Feb' },
  { key: 'M3', label: 'Mar' },
  { key: 'M4', label: 'Apr' },
  { key: 'M5', label: 'May' },
  { key: 'M6', label: 'Jun' },
  { key: 'M7', label: 'Jul' },
  { key: 'M8', label: 'Aug' },
  { key: 'M9', label: 'Sep' },
  { key: 'M10', label: 'Oct' },
  { key: 'M11', label: 'Nov' },
  { key: 'M12', label: 'Dec' },
];

const QUARTER_COLUMNS = [
  { key: 'Q1', label: 'Q1' },
  { key: 'Q2', label: 'Q2' },
  { key: 'Q3', label: 'Q3' },
  { key: 'Q4', label: 'Q4' },
];

/**
 * Calculates anchor position for the quarterly popover outside scroll containers.
 */
function getQuarterPopoverCoords(triggerEl) {
  if (!triggerEl) return null;
  const triggerRect = triggerEl.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const popoverWidth = Math.min(460, viewportWidth - 24);
  const spaceBelow = viewportHeight - triggerRect.bottom - 12;
  const spaceAbove = triggerRect.top - 12;
  const shouldFlip = spaceBelow < 320 && spaceAbove > spaceBelow;

  const left = triggerRect.left + triggerRect.width / 2 - popoverWidth / 2;
  const safeLeft = Math.max(12, Math.min(viewportWidth - popoverWidth - 12, left));
  const safeTop = shouldFlip ? triggerRect.top - 8 : triggerRect.bottom + 8;

  return {
    left: safeLeft,
    top: safeTop,
    width: popoverWidth,
    transform: shouldFlip ? 'translateY(-100%)' : undefined,
  };
}

/**
 * Portaled detail popover for quarterly submission inspection.
 * Renders into document.body to avoid clipping inside scrollable tables and panels.
 */
function QuarterDetailPopover({ detail, onClose, navigate, selectedYear, formatDate }) {
  const popoverRef = useRef(null);
  const [coords, setCoords] = useState(() => getQuarterPopoverCoords(detail?.triggerEl));

  useEffect(() => {
    const handlePointerDown = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        !detail?.triggerEl?.contains(e.target)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const handleScrollOrResize = () => {
      if (detail?.triggerEl) {
        setCoords(getQuarterPopoverCoords(detail.triggerEl));
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [detail, onClose]);

  if (!detail || !coords) return null;

  const isUploaded = Boolean(detail.qData?.uploaded);
  const isPremi = detail.row.category === 'PREMI';
  const targetRoute =
    (detail.row.cob || '').toUpperCase() === 'FIRE'
      ? '/form/form-fire'
      : '/form/form-kredit';

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Quarter Submission Details: ${detail.quarterKey} ${selectedYear}`}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        width: coords.width,
        transform: coords.transform,
        zIndex: 120,
      }}
      className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] flex flex-col font-sans max-h-[min(540px,calc(100vh-32px))] overflow-y-auto saas-popover-enter"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--color-brand)]" />
          <h3 className="text-sm font-semibold text-[var(--color-ink)]">
            Period Submission: {detail.quarterKey} {selectedYear}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 inline-flex items-center justify-center rounded-[var(--radius-control)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          aria-label="Close details"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3.5 text-[length:var(--text-body-sm)]">
        {/* Partner identification */}
        <div className="p-3 bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--color-ink)] text-sm">
              {detail.row.cedant_name}
            </span>
            <Badge tone={isPremi ? 'premi' : 'claim'}>
              {isPremi ? 'Premium' : 'Claims'}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            <span>
              Comp Code:{' '}
              <strong className="text-[var(--color-ink)] font-mono">
                {detail.row.comp_code || '—'}
              </strong>
            </span>
            <span>•</span>
            <span>
              COB:{' '}
              <strong className="text-[var(--color-ink)]">{detail.row.cob}</strong>
            </span>
            <span>•</span>
            <span>
              Dataset:{' '}
              <code className="font-mono text-[11px] text-[var(--color-brand)]">
                {detail.qData?.table_name || detail.row.target_table}
              </code>
            </span>
          </div>
        </div>

        {/* Upload status */}
        {isUploaded ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)]">
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Total Records
                </span>
                <span className="text-lg font-bold text-[var(--color-ink)] tabular-nums font-mono block mt-0.5">
                  {(detail.qData.rows || 0).toLocaleString('en-US')}
                </span>
                <span className="text-[10px] text-[var(--color-valid)] block mt-0.5 font-medium">
                  ✓ Validated &amp; Archived
                </span>
              </div>

              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)]">
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Submission Date
                </span>
                <span className="text-xs font-semibold text-[var(--color-ink)] block mt-1 leading-snug">
                  {formatDate(detail.qData.last_upload)}
                </span>
              </div>
            </div>

            {detail.qData?.files && detail.qData.files.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider block">
                  Source Files ({detail.qData.files.length})
                </span>
                <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1.5 max-h-28 overflow-y-auto">
                  {detail.qData.files.map((fileItem, fidx) => {
                    const fileName =
                      typeof fileItem === 'object' ? fileItem.file_name : fileItem;
                    const fileId = typeof fileItem === 'object' ? fileItem.file_id : null;
                    return (
                      <div
                        key={fidx}
                        className="flex items-center justify-between gap-1.5 p-1.5 bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--color-valid)] shrink-0" />
                          <span
                            className="font-medium text-[var(--color-ink)] truncate text-[11px]"
                            title={fileName}
                          >
                            {fileName}
                          </span>
                        </div>
                        {fileId && fileId !== fileName && <FileIdBadge fileId={fileId} />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3.5 bg-[var(--color-warning-soft)] border border-[var(--color-warning)]/20 rounded-[var(--radius-control)] text-center space-y-1">
            <p className="font-semibold text-xs text-[var(--color-warning)]">
              Quarter {detail.quarterKey} Pending Submission
            </p>
            <p className="text-[11px] text-[var(--color-ink-body)]">
              No {isPremi ? 'premium' : 'claims'} bordereau submission has been recorded for this period yet.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
          {isUploaded ? (
            <span className="inline-flex items-center gap-1 text-[var(--color-valid)] font-semibold text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Verified in repository
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[var(--color-ink-muted)] text-[11px]">
              <Info className="w-3.5 h-3.5 shrink-0" />
              Pending submission
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} className="h-8 px-2.5 text-xs">
            Close
          </Button>
          {isUploaded ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                navigate(targetRoute);
              }}
              icon={ArrowUpRight}
              className="h-8 px-2.5 text-xs whitespace-nowrap"
            >
              View Data
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                navigate('/upload');
              }}
              icon={UploadCloud}
              className="h-8 px-2.5 text-xs whitespace-nowrap"
            >
              Upload File
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function getYearDropdownPos(triggerEl) {
  if (!triggerEl) return null;
  const rect = triggerEl.getBoundingClientRect();
  const menuWidth = Math.max(rect.width, 150);
  const viewportWidth = window.innerWidth;
  const safeLeft = Math.max(12, Math.min(viewportWidth - menuWidth - 12, rect.left));
  const safeTop = rect.bottom + 6;
  return {
    top: safeTop,
    left: safeLeft,
    width: menuWidth,
  };
}

export default function SubmissionChecklist({ hideHeader = false }) {
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(2025);
  const initialCachedMatrix = peekSubmissionMatrix({ year: 2025 });
  const [loading, setLoading] = useState(() => !initialCachedMatrix);
  const [viewMode, setViewMode] = useState('QUARTERLY'); // 'QUARTERLY' | 'MONTHLY'
  const [selectedCedant, setSelectedCedant] = useState('ALL');
  const [selectedCob, setSelectedCob] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL'); // 'ALL' | 'PREMI' | 'CLAIM'
  const [selectedCompliance, setSelectedCompliance] = useState('ALL'); // 'ALL' | 'COMPLETE' | 'PENDING'

  const isMonthly = viewMode === 'MONTHLY';
  const periodColumns = isMonthly ? MONTH_COLUMNS : QUARTER_COLUMNS;
  const maxPeriods = isMonthly ? 12 : 4;

  const isFiltered =
    selectedCedant !== 'ALL' ||
    selectedCob !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    selectedCompliance !== 'ALL';

  const handleResetFilters = () => {
    setSelectedCedant('ALL');
    setSelectedCob('ALL');
    setSelectedCategory('ALL');
    setSelectedCompliance('ALL');
  };

  const [matrixData, setMatrixData] = useState(() => initialCachedMatrix?.data || []);
  const [availableYears, setAvailableYears] = useState(() =>
    initialCachedMatrix?.available_years?.length > 0 ? initialCachedMatrix.available_years : [2026, 2025, 2024]
  );
  const [selectedQuarterDetail, setSelectedQuarterDetail] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());

  // Year picker popover state & refs
  const [isYearOpen, setIsYearOpen] = useState(false);
  const [yearPopupPos, setYearPopupPos] = useState(null);
  const yearTriggerRef = useRef(null);
  const yearMenuRef = useRef(null);

  const sortedYears = useMemo(() => {
    const list = [...availableYears];
    if (!list.includes(2025)) list.push(2025);
    if (!list.includes(2026)) list.push(2026);
    return list.sort((a, b) => b - a);
  }, [availableYears]);

  const minYear = useMemo(() => Math.min(...sortedYears, 2011), [sortedYears]);
  const maxYear = useMemo(() => Math.max(...sortedYears, 2026), [sortedYears]);

  const handleToggleYear = () => {
    if (!isYearOpen) {
      setYearPopupPos(getYearDropdownPos(yearTriggerRef.current));
      setIsYearOpen(true);
    } else {
      setIsYearOpen(false);
    }
  };

  useEffect(() => {
    if (!isYearOpen) return;

    const handlePointerDown = (e) => {
      if (
        yearMenuRef.current &&
        !yearMenuRef.current.contains(e.target) &&
        !yearTriggerRef.current?.contains(e.target)
      ) {
        setIsYearOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsYearOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      if (yearTriggerRef.current) {
        setYearPopupPos(getYearDropdownPos(yearTriggerRef.current));
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isYearOpen]);

  const loadMatrixData = useCallback(async (yearToFetch, force = false) => {
    const cached = !force ? peekSubmissionMatrix({ year: yearToFetch }) : null;
    if (cached && cached.status === 'success') {
      setMatrixData(cached.data || []);
      if (cached.available_years?.length > 0) setAvailableYears(cached.available_years);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await getSubmissionMatrix({ year: yearToFetch }, force);
      if (res && res.status === 'success') {
        setMatrixData(res.data || []);
        if (res.available_years && res.available_years.length > 0) {
          setAvailableYears(res.available_years);
        }
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.warn('[-] Failed to load submission matrix:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) {
        loadMatrixData(selectedYear);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [selectedYear, loadMatrixData]);

  const filteredMatrix = useMemo(() => {
    const filtered = matrixData.filter((row) => {
      const matchCedant =
        selectedCedant === 'ALL' ||
        (row.cedant_code || '').toLowerCase() === selectedCedant.toLowerCase();
      const matchCob =
        selectedCob === 'ALL' || normalizeCobKey(row.cob) === normalizeCobKey(selectedCob);
      const matchCategory =
        selectedCategory === 'ALL' || (row.category || '').toUpperCase() === selectedCategory;
      const doneCount = isMonthly
        ? Number(row.monthly_completed_count) || 0
        : Number(row.completed_count) || 0;
      const matchCompliance =
        selectedCompliance === 'ALL' ||
        (selectedCompliance === 'COMPLETE' ? doneCount === maxPeriods : doneCount < maxPeriods);
      return matchCedant && matchCob && matchCategory && matchCompliance;
    });

    if (isMonthly) {
      return [...filtered].sort((a, b) => {
        const diffM = (Number(b.monthly_completed_count) || 0) - (Number(a.monthly_completed_count) || 0);
        if (diffM !== 0) return diffM;
        const diffQ = (Number(b.completed_count) || 0) - (Number(a.completed_count) || 0);
        if (diffQ !== 0) return diffQ;
        return (a.cedant_name || '').localeCompare(b.cedant_name || '');
      });
    }
    return filtered;
  }, [matrixData, selectedCedant, selectedCob, selectedCategory, selectedCompliance, isMonthly, maxPeriods]);

  const summaryStats = useMemo(() => {
    const totalTracked = filteredMatrix.length;
    const getDone = (r) =>
      isMonthly ? Number(r.monthly_completed_count) || 0 : Number(r.completed_count) || 0;
    const completeCount = filteredMatrix.filter((r) => getDone(r) === maxPeriods).length;
    const pendingCount = totalTracked - completeCount;
    const totalCompletedSlots = filteredMatrix.reduce((sum, r) => sum + getDone(r), 0);
    const totalPossibleSlots = totalTracked * maxPeriods;
    const complianceRate =
      totalPossibleSlots > 0
        ? Math.round((totalCompletedSlots / totalPossibleSlots) * 1000) / 10
        : 0;
    const totalRows = filteredMatrix.reduce((sum, r) => sum + (Number(r.total_rows) || 0), 0);
    return {
      totalTracked,
      completeCount,
      pendingCount,
      complianceRate,
      totalRows,
    };
  }, [filteredMatrix, isMonthly, maxPeriods]);

  const formatCompactRows = (count) => {
    const n = Number(count) || 0;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
    return n.toLocaleString('en-US');
  };

  const handleExportCsv = () => {
    if (!filteredMatrix.length) return;

    const periodHeaders = periodColumns.flatMap((col) => [
      `${col.label} Status`,
      `${col.label} Records`,
    ]);

    const headers = [
      'No',
      'Cedant Code',
      'Company Name',
      'Comp Code',
      'Class of Business',
      'Category',
      'Dataset',
      'Year',
      'Mode',
      ...periodHeaders,
      isMonthly ? 'Completed Months' : 'Completed Quarters',
      'Compliance Rate (%)',
      'Total Records',
      'Last Upload Date',
    ];

    const rows = filteredMatrix.map((row, idx) => {
      const bucket = isMonthly ? row.months || {} : row.quarters || {};
      const periodValues = periodColumns.flatMap((col) => [
        bucket[col.key]?.uploaded ? 'YES' : 'NO',
        bucket[col.key]?.rows || 0,
      ]);
      const doneCount = isMonthly
        ? Number(row.monthly_completed_count) || 0
        : Number(row.completed_count) || 0;
      const compRate = isMonthly
        ? Number(row.monthly_completion_rate) || 0
        : Number(row.completion_rate) || 0;
      return [
        idx + 1,
        row.cedant_code || '',
        row.cedant_name || '',
        row.comp_code || '',
        row.cob || '',
        row.category || '',
        row.target_table || '',
        selectedYear,
        viewMode,
        ...periodValues,
        `${doneCount}/${maxPeriods}`,
        `${compRate}%`,
        row.total_rows || 0,
        row.latest_upload ? new Date(row.latest_upload).toLocaleString('en-US') : '',
      ];
    });

    const csvContent = buildCsvContent(headers, rows, {
      delimiter: ',',
      includeSepDirective: false,
      includeBom: true,
    });
    triggerBlobDownload(
      csvContent,
      `Bordereau_Submission_Matrix_${viewMode}_${selectedYear}_${selectedCedant}_${selectedCob}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'No submissions yet';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const renderPeriodCell = (periodKey, periodLabel, row) => {
    const bucket = isMonthly ? row.months : row.quarters;
    const pData = bucket?.[periodKey];
    const isUploaded = pData && pData.uploaded;

    if (!isUploaded) {
      return (
        <button
          type="button"
          onClick={(e) => {
            const btn = e.currentTarget;
            setSelectedQuarterDetail({ quarterKey: periodLabel, row, qData: null, triggerEl: btn });
          }}
          className={`inline-flex items-center justify-center ${
            isMonthly ? 'min-w-[34px] px-1' : 'min-w-[46px] px-2'
          } h-7 rounded-md text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer`}
          title={`${periodLabel} ${selectedYear}: Pending submission. Click for details.`}
          aria-label={`${row.cedant_name} ${row.cob} ${row.category} ${periodLabel} ${selectedYear} pending`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          const btn = e.currentTarget;
          setSelectedQuarterDetail({ quarterKey: periodLabel, row, qData: pData, triggerEl: btn });
        }}
        className={`inline-flex items-center justify-center gap-1 ${
          isMonthly ? 'min-w-[44px] px-1.5 text-[10.5px]' : 'min-w-[56px] px-2 text-[11px]'
        } h-7 rounded-md bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/25 text-[var(--color-valid)] hover:bg-[var(--color-valid)]/15 font-semibold tabular-nums transition-colors cursor-pointer`}
        title={`${periodLabel} ${selectedYear}: Submitted (${(pData.rows || 0).toLocaleString('en-US')} records). Click to inspect.`}
        aria-label={`${row.cedant_name} ${row.cob} ${row.category} ${periodLabel} ${selectedYear} submitted`}
      >
        <Check className="w-3 h-3 shrink-0" />
        <span>{formatCompactRows(pData.rows)}</span>
      </button>
    );
  };

  const yearStepperControl = (
    <div className="inline-flex items-center gap-1 select-none">
      <button
        type="button"
        onClick={() => setSelectedYear((prev) => Math.max(minYear, prev - 1))}
        disabled={selectedYear <= minYear}
        className="h-9 w-9 inline-flex items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/50 hover:border-[var(--color-brand)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        title="Previous Reporting Year"
        aria-label="Previous Reporting Year"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>

      <button
        ref={yearTriggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isYearOpen}
        onClick={handleToggleYear}
        className={`h-9 px-3.5 inline-flex items-center gap-2 bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-brand-soft)]/50 transition-colors cursor-pointer select-none ${
          isYearOpen ? 'border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20' : ''
        }`}
        title="Select reporting year"
      >
        <Calendar className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
        <span className="font-semibold text-[var(--color-ink)] font-mono tabular-nums">
          {selectedYear}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0 transition-transform duration-150 ${
            isYearOpen ? 'rotate-180 text-[var(--color-brand)]' : ''
          }`}
        />
      </button>

      <button
        type="button"
        onClick={() => setSelectedYear((prev) => Math.min(maxYear, prev + 1))}
        disabled={selectedYear >= maxYear}
        className="h-9 w-9 inline-flex items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/50 hover:border-[var(--color-brand)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        title="Next Reporting Year"
        aria-label="Next Reporting Year"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <div
      className={
        hideHeader
          ? 'w-full space-y-5'
          : 'mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter'
      }
      data-testid="submission-matrix-container"
    >
      {/* 1 — HEADER */}
      {!hideHeader && (
        <PageHeader
          eyebrow="Compliance & Tracking"
          title="Submission Matrix"
          description={`Quarterly bordereau compliance tracking (Q1–Q4 ${selectedYear}) across Premium and Claims.`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {yearStepperControl}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadMatrixData(selectedYear, true)}
                loading={loading}
                icon={RefreshCw}
                className="h-9 px-3.5 font-medium"
                title="Refresh submission matrix"
              >
                Refresh
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportCsv}
                disabled={!filteredMatrix.length}
                icon={Download}
                className="h-9 px-3.5 font-medium"
                title="Export matrix to CSV"
              >
                Export CSV
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/upload')}
                icon={UploadCloud}
                className="h-9 px-3.5 font-medium"
                title="Upload bordereau file"
              >
                Upload Bordereau
              </Button>
            </div>
          }
        />
      )}

      {/* 2 — UNBOXED EXECUTIVE COMPLIANCE STRIP */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-y-4 lg:gap-y-0 lg:divide-x divide-[var(--color-line)] pb-4 border-b border-[var(--color-line)]">
        <div className="pr-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Partners Tracked
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {summaryStats.totalTracked.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">datasets</span>
          </div>
        </div>

        <div className="lg:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Complete ({maxPeriods}/{maxPeriods})
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-valid)] tabular-nums">
              {summaryStats.completeCount.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">full year</span>
          </div>
        </div>

        <div className="pr-4 lg:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Pending / Partial
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {summaryStats.pendingCount.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">incomplete</span>
          </div>
        </div>

        <div className="lg:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Compliance Rate
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {summaryStats.complianceRate}%
            </span>
            <div className="w-16 h-1.5 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--color-valid)] transition-all duration-300"
                style={{ width: `${Math.min(100, summaryStats.complianceRate)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:pl-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Total Records ({selectedYear})
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[var(--color-ink)] tabular-nums">
              {summaryStats.totalRows.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">rows</span>
          </div>
        </div>
      </div>

      {/* 3 — CHECKLIST MATRIX PANEL */}
      <Panel
        padded={false}
        title={isMonthly ? 'Monthly Submission Checklist' : 'Quarterly Submission Checklist'}
        description={
          isMonthly
            ? `Monthly bordereau tracking (Jan–Dec ${selectedYear}) by ceding company and category`
            : `Quarterly bordereau tracking (Q1–Q4 ${selectedYear}) by ceding company and category`
        }
        badge={`${filteredMatrix.length} rows • ${selectedYear}`}
        data-testid="table-submission-checklist"
        actions={
          <div className="flex items-center gap-2.5">
            {hideHeader && yearStepperControl}
            <SegmentedControl
              size="sm"
              variant="surface"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'QUARTERLY', label: 'Quarterly (Q1–Q4)' },
                { value: 'MONTHLY', label: 'Monthly (Jan–Dec)' },
              ]}
            />
            <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] select-none">
              <Clock className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
              <span>Synced</span>
              <span className="font-semibold text-[var(--color-ink)] tabular-nums font-mono">
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })
                  : '—'}
              </span>
            </div>
          </div>
        }
      >
        {/* Spacious Filter Toolbar */}
        <div className="px-5 py-3 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/35 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
          {/* Left: Category & Status Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              size="sm"
              variant="surface"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { value: 'ALL', label: 'All' },
                { value: 'PREMI', label: 'Premium' },
                { value: 'CLAIM', label: 'Claims' },
              ]}
            />

            <SegmentedControl
              size="sm"
              variant="surface"
              value={selectedCompliance}
              onChange={setSelectedCompliance}
              options={[
                { value: 'ALL', label: 'All Status' },
                { value: 'COMPLETE', label: 'Complete' },
                { value: 'PENDING', label: 'Pending' },
              ]}
            />
          </div>

          {/* Right: Company & COB Filters + Reset */}
          <div className="flex flex-wrap items-center gap-2.5">
            <CedantSearchSelect
              value={selectedCedant}
              onChange={setSelectedCedant}
              options={CEDANTS}
              allLabel="All Companies"
              className="w-full sm:w-64"
            />

            <DropdownSelect
              value={selectedCob}
              onChange={setSelectedCob}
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

            {isFiltered && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetFilters}
                icon={X}
                className="h-9 px-2.5"
                title="Reset all filters"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="!bg-transparent hover:!bg-transparent">
              <TableHead className="sticky left-0 z-20 bg-[var(--color-brand)] border-r border-white/15 min-w-[230px]">
                Ceding Company
              </TableHead>
              <TableHead align="center" title="Class of Business (COB)">Class of Business</TableHead>
              <TableHead align="center">Category</TableHead>
              {periodColumns.map((col) => (
                <TableHead key={col.key} align="center">
                  {col.label}
                </TableHead>
              ))}
              <TableHead align="center">Compliance</TableHead>
              <TableHead numeric>Total Records</TableHead>
              <TableHead align="center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRowsSkeleton rows={10} columns={periodColumns.length + 6} />
            ) : filteredMatrix.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={periodColumns.length + 6}
                  align="center"
                  className="py-12 text-[var(--color-ink-muted)] text-[length:var(--text-body-sm)]"
                >
                  {isFiltered
                    ? 'No partners match the selected filter criteria.'
                    : 'No submission records found for this reporting year.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredMatrix.map((row) => {
                const isFire = (row.cob || '').toUpperCase() === 'FIRE';
                const isPremi = row.category === 'PREMI';
                const targetRoute = isFire ? '/form/form-fire' : '/form/form-kredit';
                const doneCount = isMonthly
                  ? Number(row.monthly_completed_count) || 0
                  : Number(row.completed_count) || 0;
                const compRate = isMonthly
                  ? Number(row.monthly_completion_rate) || 0
                  : Number(row.completion_rate) || 0;

                return (
                  <TableRow key={row.id}>
                    <TableCell className="sticky left-0 z-10 bg-[var(--color-surface)] border-r border-[var(--color-line)]">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center shrink-0">
                          <Building2 className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[length:var(--text-body-sm)] text-[var(--color-ink)]">
                              {row.cedant_name}
                            </span>
                            {row.comp_code && (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                                {row.comp_code}
                              </span>
                            )}
                          </div>
                          <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                            {row.short_name}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell align="center">
                      <CobBadge cob={row.cob} />
                    </TableCell>

                    <TableCell align="center">
                      <Badge tone={isPremi ? 'premi' : 'claim'}>
                        {isPremi ? 'Premium' : 'Claims'}
                      </Badge>
                    </TableCell>

                    {periodColumns.map((col) => (
                      <TableCell key={col.key} align="center">
                        {renderPeriodCell(col.key, col.label, row)}
                      </TableCell>
                    ))}

                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="font-semibold text-[var(--color-ink)] tabular-nums text-[length:var(--text-body-sm)]">
                          {doneCount}/{maxPeriods}
                        </span>
                        <span className="w-16 h-1.5 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                          <span
                            className={`block h-full rounded-full transition-all duration-300 ${
                              doneCount === maxPeriods
                                ? 'bg-[var(--color-valid)]'
                                : 'bg-[var(--color-brand)]'
                            }`}
                            style={{ width: `${compRate}%` }}
                          />
                        </span>
                        <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] tabular-nums w-8 text-right font-medium">
                          {compRate}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell numeric className="font-semibold text-[var(--color-ink)] tabular-nums">
                      {row.total_rows > 0 ? (
                        row.total_rows.toLocaleString('en-US')
                      ) : (
                        <span className="text-[var(--color-ink-muted)] font-normal text-[length:var(--text-caption)]">
                          —
                        </span>
                      )}
                    </TableCell>

                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-2">
                        {row.completed_count > 0 ? (
                          <Link
                            to={targetRoute}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--color-surface)] hover:bg-[var(--color-brand)] text-[var(--color-brand)] hover:text-white border border-[var(--color-brand)]/35 rounded-md text-[11px] font-semibold transition-colors"
                            title="Open in Bordereau Viewer"
                          >
                            <span>View</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        ) : (
                          <Link
                            to="/upload"
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--color-brand-soft)] hover:opacity-90 text-[var(--color-brand)] rounded-[var(--radius-control)] text-xs font-semibold transition-opacity"
                            title="Upload bordereau files for this partner"
                          >
                            <span>Upload</span>
                            <UploadCloud className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Panel>

      {/* 3 — YEAR PICKER LISTBOX PORTAL */}
      {isYearOpen &&
        yearPopupPos &&
        createPortal(
          <div
            ref={yearMenuRef}
            role="listbox"
            aria-label="Reporting Year Options"
            style={{
              position: 'fixed',
              top: yearPopupPos.top,
              left: yearPopupPos.left,
              width: yearPopupPos.width,
              zIndex: 130,
            }}
            className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] shadow-[var(--shadow-overlay)] p-1.5 flex flex-col gap-1 saas-popover-enter font-sans max-h-60 overflow-y-auto"
          >
            <div className="px-2 py-1 text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
              Reporting Years
            </div>
            {sortedYears.map((yr) => {
              const isSelected = yr === selectedYear;
              return (
                <button
                  key={yr}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedYear(yr);
                    setIsYearOpen(false);
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-[calc(var(--radius-control)-3px)] text-xs transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-bold'
                      : 'text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-ink)] font-medium'
                  }`}
                >
                  <span className="font-mono tabular-nums">{yr}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}

      {/* 4 — QUARTER SUBMISSION DETAIL PORTAL OVERLAY */}
      {selectedQuarterDetail && (
        <QuarterDetailPopover
          detail={selectedQuarterDetail}
          onClose={() => setSelectedQuarterDetail(null)}
          navigate={navigate}
          selectedYear={selectedYear}
          formatDate={formatDate}
        />
      )}
    </div>
  );
}
