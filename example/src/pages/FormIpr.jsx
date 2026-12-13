import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FileSpreadsheet,
  Database,
  Download,
  Copy,
  Check,
  AlertCircle,
  Building2,
  X,
  Filter,
  Layers,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  IPR_COMPARISON_MATRIX,
  getCedantsBySheet,
  getExcelVariationsBySheet,
  getExcelColumnForVariation,
  TRIPAKARTA_QUARTERLY_COMPARISON,
  ACA_QUARTERLY_COMPARISON,
  BUANA_PREMIUM_SHEET_COMPARISON,
  BUANA_CLAIM_SHEET_COMPARISON,
} from '../data/iprComparisonData';
import { PageHeader, Button, Modal } from '../components/ui';
import CedantSearchSelect from '../components/ui/CedantSearchSelect';
import { CEDANTS } from '../constants/data';
import { PREMIUM_REFERENCE } from '../data/premiumReference';
import { PREMIUM_VARIANT_BY_CEDANT } from '../data/premiumMappingRules';
import { buildCsvContent, triggerBlobDownload } from '../utils/downloadUtils';

// Exact pixel widths for frozen columns (immune to root rem font-size scaling)
const COL_NO_W = 48;
const COL_IPR_W = 268;
const COL_CEDANT_W = 212;
const LEFT_IPR = COL_NO_W;
const LEFT_STATUS = COL_NO_W + COL_IPR_W;
const STICKY_EDGE_SHADOW = '2px 0 6px -2px rgba(15, 23, 42, 0.18)';

export default function FormIpr({ defaultViewMode = 'excel' }) {
  const location = useLocation();

  const [viewMode, setViewMode] = useState(() => {
    if (location.pathname === '/compare-ipr-excel') return 'excel';
    if (location.pathname === '/form-ipr') return defaultViewMode || 'excel';
    return defaultViewMode || 'excel';
  });

  useEffect(() => {
    if (location.pathname === '/compare-ipr-excel') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setViewMode('excel');
    }
  }, [location.pathname]);

  const [activeSheet, setActiveSheet] = useState('FIRE_PREMIUM');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // ALL, MANDATORY, OPTIONAL
  const [selectedVariationFilter, setSelectedVariationFilter] = useState('ALL'); // ALL or cedantGroup
  const [copiedKey, setCopiedKey] = useState(null);
  const [isStatusCollapsed, setIsStatusCollapsed] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);
  const tableScrollRef = useRef(null);
  const tableRef = useRef(null);
  const topScrollBarRef = useRef(null);
  const topScrollTrackRef = useRef(null);
  const topScrollThumbRef = useRef(null);
  const scrollDragRef = useRef(null);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportPerspective, setExportPerspective] = useState('excel'); // 'excel' | 'database' | 'hybrid'
  const [exportScope, setExportScope] = useState('FILTERED'); // 'FILTERED' | 'ALL'
  const [selectedExportVariations, setSelectedExportVariations] = useState([]);

  const [isQuarterlyModalOpen, setIsQuarterlyModalOpen] = useState(false);
  const [activeQuarterlyCedant, setActiveQuarterlyCedant] = useState('tripakarta'); // 'tripakarta' | 'aca' | 'buanaindependent'
  const [buanaModalMode, setBuanaModalMode] = useState('premium'); // 'premium' | 'claim'

  const handleOpenQuarterlyModal = (cedant = 'tripakarta') => {
    setActiveQuarterlyCedant(cedant);
    if (cedant === 'buanaindependent') {
      setBuanaModalMode(activeSheet.includes('CLAIM') ? 'claim' : 'premium');
    }
    setIsQuarterlyModalOpen(true);
  };

  const sheets = useMemo(() => [
    { id: 'FIRE_PREMIUM', label: 'FIRE - PREMIUM', count: IPR_COMPARISON_MATRIX.FIRE_PREMIUM.length },
    { id: 'FIRE_CLAIM', label: 'FIRE - CLAIM', count: IPR_COMPARISON_MATRIX.FIRE_CLAIM.length },
    { id: 'CREDIT_PREMIUM', label: 'CREDIT - PREMIUM', count: IPR_COMPARISON_MATRIX.CREDIT_PREMIUM.length },
    { id: 'CREDIT_CLAIM', label: 'CREDIT - CLAIM (Unverified)', count: IPR_COMPARISON_MATRIX.CREDIT_CLAIM.length },
  ], []);

  const allExcelVariations = useMemo(() => {
    if (activeSheet.startsWith('CREDIT')) return [];
    return getExcelVariationsBySheet(activeSheet);
  }, [activeSheet]);

  const activeCedants = useMemo(() => {
    return getCedantsBySheet(activeSheet);
  }, [activeSheet]);

  const variationCedants = useMemo(() => {
    const groups = new Map();
    for (const variation of allExcelVariations) {
      if (groups.has(variation.cedantGroup)) continue;
      const cedant = CEDANTS.find((item) => item.code === variation.cedantGroup);
      groups.set(variation.cedantGroup, {
        code: variation.cedantGroup,
        name: cedant?.name || variation.shortLabel,
        comp_code: cedant?.comp_code || variation.comp_code,
      });
    }
    return [...groups.values()];
  }, [allExcelVariations]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedVariationFilter('ALL');
    setSelectedExportVariations(allExcelVariations.map(v => v.id));
  }, [activeSheet, allExcelVariations]);

  const visibleVariations = useMemo(() => {
    if (selectedVariationFilter === 'ALL') return allExcelVariations;
    return allExcelVariations.filter(v => v.cedantGroup === selectedVariationFilter);
  }, [allExcelVariations, selectedVariationFilter]);

  useEffect(() => {
    const tableScroll = tableScrollRef.current;
    const table = tableRef.current;
    const topScrollBar = topScrollBarRef.current;
    const topTrack = topScrollTrackRef.current;
    const topThumb = topScrollThumbRef.current;
    if (!tableScroll || !table || !topScrollBar || !topTrack || !topThumb) return;

    const syncThumb = () => {
      const maxScroll = Math.max(0, tableScroll.scrollWidth - tableScroll.clientWidth);
      const maxThumbLeft = Math.max(0, topTrack.clientWidth - topThumb.offsetWidth);
      topThumb.style.transform = `translateX(${maxScroll ? tableScroll.scrollLeft / maxScroll * maxThumbLeft : 0}px)`;
      topTrack.setAttribute('aria-valuenow', String(Math.round(tableScroll.scrollLeft)));
      topTrack.setAttribute('aria-valuemax', String(Math.round(maxScroll)));
    };

    const updateTrack = () => {
      const scrollWidth = tableScroll.scrollWidth;
      const hasOverflow = scrollWidth > tableScroll.clientWidth + 1;
      topScrollBar.style.display = hasOverflow ? '' : 'none';
      if (!hasOverflow) return;
      const thumbWidth = Math.min(topTrack.clientWidth, Math.max(48, topTrack.clientWidth * tableScroll.clientWidth / scrollWidth));
      topThumb.style.width = `${thumbWidth}px`;
      syncThumb();
    };
    const resizeObserver = new ResizeObserver(updateTrack);
    resizeObserver.observe(table);
    resizeObserver.observe(tableScroll);
    resizeObserver.observe(topTrack);
    tableScroll.addEventListener('scroll', syncThumb);
    updateTrack();

    return () => {
      resizeObserver.disconnect();
      tableScroll.removeEventListener('scroll', syncThumb);
    };
  }, [activeSheet, viewMode, visibleVariations, isStatusCollapsed]);

  const moveTableToPointer = (clientX) => {
    const tableScroll = tableScrollRef.current;
    const track = topScrollTrackRef.current;
    const thumb = topScrollThumbRef.current;
    const drag = scrollDragRef.current;
    if (!tableScroll || !track || !thumb || !drag) return;
    const maxThumbLeft = Math.max(0, track.clientWidth - thumb.offsetWidth);
    const thumbLeft = Math.min(maxThumbLeft, Math.max(0, clientX - track.getBoundingClientRect().left - drag.offset));
    const maxScroll = Math.max(0, tableScroll.scrollWidth - tableScroll.clientWidth);
    tableScroll.scrollLeft = maxThumbLeft ? thumbLeft / maxThumbLeft * maxScroll : 0;
  };

  const currentData = useMemo(() => IPR_COMPARISON_MATRIX[activeSheet] || [], [activeSheet]);

  const filteredRows = useMemo(() => {
    const variationsToSearch = selectedVariationFilter === 'ALL' ? allExcelVariations : visibleVariations;
    return currentData.filter((row) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) {
        if (filterType === 'MANDATORY') return row.required;
        if (filterType === 'OPTIONAL') return !row.required;
        return true;
      }

      const matchesSearch =
        row.iprLabel.toLowerCase().includes(q) ||
        row.dbField.toLowerCase().includes(q) ||
        (row.description && row.description.toLowerCase().includes(q)) ||
        (activeSheet !== 'FIRE_PREMIUM' && Object.values(row.cedants || {}).some(val => val && String(val).toLowerCase().includes(q))) ||
        variationsToSearch.some(v => {
          const colVal = getExcelColumnForVariation(row, v.id, activeSheet);
          return colVal && colVal !== '-' && String(colVal).toLowerCase().includes(q);
        });

      if (filterType === 'MANDATORY') return matchesSearch && row.required;
      if (filterType === 'OPTIONAL') return matchesSearch && !row.required;
      return matchesSearch;
    });
  }, [currentData, searchQuery, filterType, allExcelVariations, visibleVariations, selectedVariationFilter, activeSheet]);

  const totalMandatory = useMemo(() => currentData.filter(c => c.required).length, [currentData]);
  const totalOptional = currentData.length - totalMandatory;

  const statusColW = isStatusCollapsed ? 44 : 112;
  const computedTableWidth = useMemo(() => {
    const frozenW = COL_NO_W + COL_IPR_W + statusColW;
    if (viewMode === 'excel') {
      return frozenW + visibleVariations.length * COL_CEDANT_W;
    }
    return frozenW + 200 + 120 + 260 + 360;
  }, [statusColW, viewMode, visibleVariations.length]);

  const activeSheetMeta = useMemo(
    () => sheets.find((s) => s.id === activeSheet) || sheets[0],
    [sheets, activeSheet]
  );

  // Keyboard navigation for selected cell (Arrow keys + Escape), mirroring Bordereau Records UX
  useEffect(() => {
    if (!selectedCell || isExportModalOpen || isQuarterlyModalOpen) return;

    const handleKeyDown = (event) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'Escape') {
        setSelectedCell(null);
        return;
      }

      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;

      const rowIndex = filteredRows.findIndex((r) => r.no === selectedCell.rowNo);
      if (rowIndex === -1) return;

      const maxColIdx = viewMode === 'excel' ? 1 + visibleVariations.length : 5;
      let nextRowIndex = rowIndex;
      let nextColIdx = selectedCell.colIdx;

      if (event.key === 'ArrowUp') nextRowIndex = Math.max(0, rowIndex - 1);
      else if (event.key === 'ArrowDown') nextRowIndex = Math.min(filteredRows.length - 1, rowIndex + 1);
      else if (event.key === 'ArrowLeft') nextColIdx = Math.max(0, selectedCell.colIdx - 1);
      else if (event.key === 'ArrowRight') nextColIdx = Math.min(maxColIdx, selectedCell.colIdx + 1);

      if (nextRowIndex === rowIndex && nextColIdx === selectedCell.colIdx) return;
      event.preventDefault();

      const nextRow = filteredRows[nextRowIndex];
      if (!nextRow) return;

      let label = '';
      let value = '';
      if (nextColIdx === 0) {
        label = 'IPR Format Label';
        value = `${nextRow.iprLabel} (${nextRow.dbField})`;
      } else if (nextColIdx === 1) {
        label = 'Requirement';
        value = nextRow.required ? 'MANDATORY' : 'OPTIONAL';
      } else if (viewMode === 'excel') {
        const variation = visibleVariations[nextColIdx - 2];
        if (!variation) return;
        const rawColName = getExcelColumnForVariation(nextRow, variation.id, activeSheet);
        const isReference =
          (activeSheet === 'FIRE_PREMIUM' && Boolean(PREMIUM_REFERENCE[variation.id])) ||
          (variation.id === 'aca_claim' && activeSheet === 'FIRE_CLAIM');
        const isCalculated = isReference && rawColName === '';
        const isMapped = rawColName !== '-' && Boolean(rawColName && rawColName.trim());
        label = variation.shortLabel;
        value = isCalculated ? 'Populated via validation' : (isMapped ? rawColName : '-');
      } else if (nextColIdx === 2) {
        label = 'Field Key';
        value = nextRow.dbField;
      } else if (nextColIdx === 3) {
        label = 'SQL Data Type';
        value = nextRow.sqlType;
      } else if (nextColIdx === 4) {
        label = 'Canonical Cedant Mapping';
        value =
          activeCedants
            .slice(0, 3)
            .map((c) => {
              const refVar = activeSheet === 'FIRE_PREMIUM' && PREMIUM_VARIANT_BY_CEDANT[c.id];
              const m = refVar ? getExcelColumnForVariation(nextRow, refVar, activeSheet) : nextRow.cedants?.[c.id];
              return m && m !== '-' ? `${c.shortName}: ${m}` : null;
            })
            .filter(Boolean)
            .join(' | ') || '-';
      } else if (nextColIdx === 5) {
        label = 'Business Definition';
        value = nextRow.description || '-';
      }

      setSelectedCell({
        rowNo: nextRow.no,
        colIdx: nextColIdx,
        coord: `Row #${nextRow.no}`,
        label,
        value: String(value ?? ''),
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedCell,
    filteredRows,
    viewMode,
    visibleVariations,
    activeSheet,
    activeCedants,
    isExportModalOpen,
    isQuarterlyModalOpen,
  ]);

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleToggleExportVariation = (varId) => {
    setSelectedExportVariations(prev => (
      prev.includes(varId) ? prev.filter(id => id !== varId) : [...prev, varId]
    ));
  };

  const handleSelectAllExportVariations = () => {
    setSelectedExportVariations(allExcelVariations.map(v => v.id));
  };

  const handleClearAllExportVariations = () => {
    setSelectedExportVariations([]);
  };

  const executeExportCsv = () => {
    try {
      const targetRows = exportScope === 'FILTERED' ? filteredRows : currentData;

      let headers = [];
      let rows = [];

      const variationsToExport = allExcelVariations.filter(v =>
        selectedExportVariations.includes(v.id)
      );

      if (exportPerspective === 'excel') {
        headers = [
          'No',
          'IPR Format',
          'Requirement',
          ...variationsToExport.map(v => `[${v.comp_code}] ${v.label}`),
        ];

        rows = targetRows.map(r => [
          r.no,
          r.iprLabel,
          r.required ? 'MANDATORY' : 'OPTIONAL',
          ...variationsToExport.map(v => getExcelColumnForVariation(r, v.id, activeSheet)),
        ]);
      } else if (exportPerspective === 'database') {
        headers = [
          'No',
          'IPR Format',
          'Field Key',
          'Data Type',
          'Requirement',
          'Business Definition',
        ];

        rows = targetRows.map(r => [
          r.no,
          r.iprLabel,
          r.dbField,
          r.sqlType,
          r.required ? 'MANDATORY' : 'OPTIONAL',
          r.description || '',
        ]);
      } else {
        headers = [
          'No',
          'IPR Format',
          'Field Key',
          'Data Type',
          'Requirement',
          ...variationsToExport.map(v => `[${v.comp_code}] ${v.label}`),
          'Business Definition',
        ];

        rows = targetRows.map(r => [
          r.no,
          r.iprLabel,
          r.dbField,
          r.sqlType,
          r.required ? 'MANDATORY' : 'OPTIONAL',
          ...variationsToExport.map(v => getExcelColumnForVariation(r, v.id, activeSheet)),
          r.description || '',
        ]);
      }

      const csvContent = buildCsvContent(headers, rows, {
        delimiter: ',',
        includeSepDirective: false,
        includeBom: true,
      });
      const fileTag = exportPerspective.toUpperCase();
      triggerBlobDownload(
        csvContent,
        `IPR_COMPARE_${fileTag}_${activeSheet}_${Date.now()}.csv`,
        'text/csv;charset=utf-8;'
      );

      setIsExportModalOpen(false);
    } catch {
      // Export fallback
    }
  };

  const handleExportTripakartaQuarterlyCsv = () => {
    try {
      const headers = ['No', 'Q2 2025', 'Q3 2025', 'Q4 2025', 'Comparison'];
      const rows = TRIPAKARTA_QUARTERLY_COMPARISON.map(r => [
        r.no,
        r.q2 || '',
        r.q3 || '',
        r.q4 || '',
        r.perbandingan || '',
      ]);
      const csvContent = buildCsvContent(headers, rows, { delimiter: ',', includeBom: true });
      triggerBlobDownload(
        csvContent,
        'Tripakarta_Comparison_Q2_Q3_Q4_2025.csv',
        'text/csv;charset=utf-8;'
      );
    } catch {
      // Export fallback
    }
  };

  const handleExportAcaQuarterlyCsv = () => {
    try {
      const headers = ['No', 'Q1, Q2, Q3 2024 (ACA 1)', 'Q4 2024 (ACA 2)', 'Comparison'];
      const rows = ACA_QUARTERLY_COMPARISON.map(r => [
        r.no,
        r.q1_q3 || '',
        r.q4 || '',
        r.perbandingan || '',
      ]);
      const csvContent = buildCsvContent(headers, rows, { delimiter: ',', includeBom: true });
      triggerBlobDownload(
        csvContent,
        'ACA_Comparison_Q1_Q3_vs_Q4_2024.csv',
        'text/csv;charset=utf-8;'
      );
    } catch {
      // Export fallback
    }
  };

  const handleExportBuanaComparisonCsv = (type = 'premium') => {
    try {
      const isClaim = type === 'claim';
      const data = isClaim ? BUANA_CLAIM_SHEET_COMPARISON : BUANA_PREMIUM_SHEET_COMPARISON;
      const headers = ['No', 'Sheet QS', 'Sheet SPL / Surplus', 'Comparison'];
      const rows = data.map(r => [
        r.no,
        r.qs || '',
        r.spl || '',
        r.perbandingan || '',
      ]);
      const csvContent = buildCsvContent(headers, rows, { delimiter: ',', includeBom: true });
      triggerBlobDownload(
        csvContent,
        `Buana_Independent_${isClaim ? 'Claims' : 'Premium'}_Sheet_QS_vs_SPL.csv`,
        'text/csv;charset=utf-8;'
      );
    } catch {
      // Export fallback
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 font-sans text-[var(--color-ink)] saas-page-enter">
      {/* 1. Header Section */}
      <PageHeader
        title={viewMode === 'excel' ? 'IPR vs Source Excel Comparison' : 'IPR Standard Dictionary'}
        description={
          viewMode === 'excel'
            ? 'Side-by-side comparison of IPR standard attributes against ceding company Excel templates.'
            : 'Standardized IPR field definitions, data types, and business rules across treaty quadrants.'
        }
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setExportPerspective(viewMode === 'database' ? 'database' : 'excel');
              setIsExportModalOpen(true);
            }}
            icon={Download}
            className="h-9 px-3.5 font-medium"
          >
            Export Matrix (CSV)
          </Button>
        }
      />

      {/* 2. Prominent Quadrant Selector + Clean View Mode Underline Tabs */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3 border-b border-[var(--color-line)] pb-0">
        {/* Top 4-Quadrant Pills (Always Visible Above the Fold) */}
        <div
          role="tablist"
          aria-label="IPR Treaty Quadrant"
          className="flex items-center gap-1.5 pb-2.5 overflow-x-auto scrollbar-none"
        >
          {sheets.map((s) => {
            const isActive = activeSheet === s.id;
            const isUnverified = s.id === 'CREDIT_CLAIM';
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveSheet(s.id);
                  setSearchQuery('');
                  setFilterType('ALL');
                  setSelectedCell(null);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-control)] text-[12px] font-semibold border transition-colors cursor-pointer whitespace-nowrap select-none ${
                  isActive
                    ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-body)] border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]'
                }`}
              >
                <FileSpreadsheet className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[var(--color-ink-muted)]'}`} />
                <span>{isUnverified ? 'CREDIT - CLAIM' : s.label}</span>
                {isUnverified && (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold uppercase tracking-wide ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30'
                    }`}
                  >
                    Unverified
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.2 rounded text-[10.5px] font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]'
                  }`}
                >
                  {s.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean View Mode Underline Tabs */}
        <div role="tablist" aria-label="IPR View Mode" className="flex items-center gap-1 -mb-px shrink-0">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'excel'}
            onClick={() => {
              setViewMode('excel');
              setSelectedCell(null);
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[length:var(--text-body-sm)] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'excel'
                ? 'border-[var(--color-brand)] text-[var(--color-brand)]'
                : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]/60 hover:border-[var(--color-line-strong)]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Source Excel Columns</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'database'}
            onClick={() => {
              setViewMode('database');
              setSelectedCell(null);
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[length:var(--text-body-sm)] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'database'
                ? 'border-[var(--color-brand)] text-[var(--color-brand)]'
                : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]/60 hover:border-[var(--color-line-strong)]'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>Field Definitions</span>
          </button>
        </div>
      </div>

      {/* 3. Excel Workbook Container */}
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-card)] border border-[var(--color-line)] overflow-hidden flex flex-col">
        {activeSheet === 'CREDIT_PREMIUM' && (
          <div className="px-4 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-brand-soft)] text-[length:var(--text-body-sm)] text-[var(--color-ink)]">
            IPR standard matches the Credit Mapping reference sheet, columns A:B rows 3–51. Cedant column matches are hidden pending verification.
          </div>
        )}
        {activeSheet === 'CREDIT_CLAIM' && (
          <div className="px-4 py-2.5 border-b border-[var(--color-warning)]/30 bg-[var(--color-warning-soft)] text-[length:var(--text-body-sm)] text-[var(--color-ink)]">
            Credit Claim IPR format is not in the reference document. Columns below reflect legacy target fields pending IPR verification.
          </div>
        )}

        {/* Excel Toolbar Ribbon */}
        <div className="p-3.5 bg-[var(--color-surface-sunken)]/80 border-b border-[var(--color-line)] space-y-2.5">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-lg">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] pointer-events-none">
                <Filter className="w-3.5 h-3.5" />
              </div>
              <input
                type="text"
                placeholder={viewMode === 'excel' ? 'Filter IPR column, Excel header (e.g. policyno), or cedant...' : 'Filter IPR column, field key (e.g. policy_number), or type...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[length:var(--text-body-sm)] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 focus:border-[var(--color-brand)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] p-0.5 rounded cursor-pointer"
                  title="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] p-0.5">
                <button
                  type="button"
                  onClick={() => setFilterType('ALL')}
                  className={`px-3 py-1 rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer ${
                    filterType === 'ALL' ? 'bg-[var(--color-brand)] text-white' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  All ({currentData.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('MANDATORY')}
                  className={`px-3 py-1 rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer ${
                    filterType === 'MANDATORY' ? 'bg-[var(--color-brand)] text-white' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  Mandatory ({totalMandatory})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('OPTIONAL')}
                  className={`px-3 py-1 rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer ${
                    filterType === 'OPTIONAL' ? 'bg-[var(--color-brand)] text-white' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  Optional ({currentData.length - totalMandatory})
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-1.5 text-[12px] text-[var(--color-ink-muted)] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-1 rounded-[var(--radius-control)] cursor-default select-none">
                <span className="font-semibold text-[var(--color-ink)] tabular-nums">{filteredRows.length}</span>
                <span>rows</span>
              </div>
            </div>
          </div>

          {viewMode === 'excel' && allExcelVariations.length > 0 && (
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 pt-2.5 border-t border-[var(--color-line)]">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--color-ink-muted)] shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                  Cedant
                </span>
                <CedantSearchSelect
                  value={selectedVariationFilter}
                  onChange={(val) => {
                    setSelectedVariationFilter(val);
                    setSelectedCell(null);
                  }}
                  options={variationCedants}
                  allLabel={`All cedants (${allExcelVariations.length} variations)`}
                  className="w-full sm:w-80"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                {activeSheet === 'FIRE_PREMIUM' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenQuarterlyModal('tripakarta')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-all cursor-pointer active:scale-[0.98]"
                      title="Compare Tripakarta quarterly templates: Variant 1 (Q2/Q4) vs Variant 2 (Q3)"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                      <span>Tripakarta Comparison</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenQuarterlyModal('aca')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-all cursor-pointer active:scale-[0.98]"
                      title="Compare ACA quarterly templates: Variant 1 (Q1-Q3) vs Variant 2 (Q4)"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                      <span>ACA Comparison</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenQuarterlyModal('buanaindependent')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-all cursor-pointer active:scale-[0.98]"
                      title="Compare Buana Independent workbook sheets: Sheet QS vs Sheet SPL"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                      <span>Buana (QS vs SPL)</span>
                    </button>
                  </>
                )}

                {activeSheet === 'FIRE_CLAIM' && (
                  <button
                    type="button"
                    onClick={() => handleOpenQuarterlyModal('buanaindependent')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-all cursor-pointer active:scale-[0.98]"
                    title="Compare Buana Independent claim sheets: Sheet QS vs Sheet SPL"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                    <span>Buana Claims (QS vs SPL)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Cell Inspector Bar (fx) */}
        <div className="bg-[var(--color-surface)] border-b border-[var(--color-line)] flex items-stretch text-[12px] min-h-[36px]">
          <div
            className="min-w-[84px] px-2.5 py-1.5 border-r border-[var(--color-line)] bg-[var(--color-surface-sunken)]/70 font-mono font-semibold text-center text-[11.5px] text-[var(--color-ink)] flex items-center justify-center shrink-0 select-none"
            title="Selected row number"
          >
            {selectedCell?.coord || 'Inspector'}
          </div>
          <div
            className="px-2.5 py-1.5 border-r border-[var(--color-line)] bg-[var(--color-surface-sunken)] font-serif italic font-bold text-[12.5px] text-[var(--color-ink-muted)] flex items-center justify-center shrink-0 select-none"
            title="Value Inspector"
          >
            fx
          </div>
          <div className="flex-1 px-3 py-1.5 flex items-center justify-between gap-2 min-w-0">
            {selectedCell ? (
              <>
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[10px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)] shrink-0">
                    {selectedCell.label}
                  </span>
                  <span className="font-mono text-[12px] text-[var(--color-ink)] truncate select-all" title={selectedCell.value}>
                    {selectedCell.value}
                  </span>
                </div>
                {selectedCell.value && selectedCell.value !== '-' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedCell.value)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--color-line)] bg-[var(--color-surface-sunken)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] text-[11px] font-medium text-[var(--color-ink-muted)] transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === selectedCell.value ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--color-valid)]" />
                        <span className="text-[var(--color-valid)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </>
            ) : (
              <span className="text-[var(--color-ink-muted)] italic truncate">
                Select any cell in the worksheet below to inspect its exact attribute, column header, or definition.
              </span>
            )}
          </div>
        </div>

        {/* Excel Cell Status Legend — Unified Calm Brand Palette */}
        {viewMode === 'excel' && activeSheet === 'FIRE_PREMIUM' && visibleVariations.some((variation) => PREMIUM_REFERENCE[variation.id]) && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 px-4 py-1.5 text-[11px] text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)]/40 border-b border-[var(--color-line)]">
            <span className="inline-flex items-center">
              <span className="inline-block w-3 h-3 bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] rounded-xs mr-1.5" />
              Available in cedant file
            </span>
            <span className="inline-flex items-center">
              <span className="inline-block w-3 h-3 bg-[#E2E8F0] dark:bg-[#1E293B] border border-[var(--color-line-strong)] rounded-xs mr-1.5" />
              Populated via validation
            </span>
            <span className="inline-flex items-center">
              <span className="inline-block w-3 h-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-xs mr-1.5" />
              Not present in cedant file
            </span>
          </div>
        )}

        {/* Synced Quick Horizontal Scrollbar */}
        {viewMode === 'excel' && visibleVariations.length > 0 && (
          <div ref={topScrollBarRef} className="px-3 py-1.5 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60">
            <div
              ref={topScrollTrackRef}
              role="scrollbar"
              aria-label="Scroll cedant columns"
              aria-controls="ipr-comparison-table"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuenow={0}
              tabIndex={0}
              onPointerDown={(event) => {
                const thumb = topScrollThumbRef.current;
                if (!thumb) return;
                const thumbBounds = thumb.getBoundingClientRect();
                const overThumb = event.clientX >= thumbBounds.left && event.clientX <= thumbBounds.right;
                scrollDragRef.current = {
                  id: event.pointerId,
                  offset: overThumb ? event.clientX - thumbBounds.left : thumbBounds.width / 2,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
                moveTableToPointer(event.clientX);
              }}
              onPointerMove={(event) => {
                if (scrollDragRef.current?.id === event.pointerId) moveTableToPointer(event.clientX);
              }}
              onPointerUp={(event) => {
                if (scrollDragRef.current?.id === event.pointerId) scrollDragRef.current = null;
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerCancel={() => { scrollDragRef.current = null; }}
              onKeyDown={(event) => {
                const tableScroll = tableScrollRef.current;
                if (!tableScroll) return;
                if (event.key === 'ArrowLeft') tableScroll.scrollLeft -= 80;
                else if (event.key === 'ArrowRight') tableScroll.scrollLeft += 80;
                else if (event.key === 'Home') tableScroll.scrollLeft = 0;
                else if (event.key === 'End') tableScroll.scrollLeft = tableScroll.scrollWidth;
                else return;
                event.preventDefault();
              }}
              className="relative h-1.5 w-full rounded-full bg-[var(--color-line)] cursor-pointer touch-none focus-visible:outline-2 focus-visible:outline-[var(--color-brand)] focus-visible:outline-offset-2"
            >
              <div ref={topScrollThumbRef} className="absolute inset-y-0 left-0 min-w-12 rounded-full bg-[var(--color-muted)]/55 hover:bg-[var(--color-muted)]/85 transition-colors" />
            </div>
          </div>
        )}

        {/* Main Grid Viewport (Fixed Pixel Colgroup — Zero Sticky Overlap/Gap) */}
        <div id="ipr-comparison-table" ref={tableScrollRef} className="max-h-[68vh] overflow-auto table-scroll bg-[var(--color-surface)]">
          <table
            ref={tableRef}
            className="table-fixed text-left text-[12.5px] border-separate border-spacing-0"
            style={{ width: `${computedTableWidth}px`, minWidth: '100%' }}
          >
            <colgroup>
              <col style={{ width: `${COL_NO_W}px` }} />
              <col style={{ width: `${COL_IPR_W}px` }} />
              <col style={{ width: `${statusColW}px` }} />
              {viewMode === 'excel' &&
                visibleVariations.map((variation) => (
                  <col key={`col-${variation.id}`} style={{ width: `${COL_CEDANT_W}px` }} />
                ))}
              {viewMode === 'database' && (
                <>
                  <col style={{ width: '200px' }} />
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '260px' }} />
                  <col style={{ width: '360px' }} />
                </>
              )}
            </colgroup>

            <thead>
              {/* Single Clean Brand Blue Sticky Header Row */}
              <tr className="text-white text-[11.5px] font-bold bg-[var(--color-brand)]">
                <th
                  scope="col"
                  style={{ left: 0, width: COL_NO_W, minWidth: COL_NO_W, maxWidth: COL_NO_W }}
                  className="py-2.5 px-2 text-center bg-[var(--color-brand)] border-r border-b border-white/20 font-mono text-white/90 sticky top-0 z-40"
                >
                  #
                </th>

                <th
                  scope="col"
                  style={{ left: LEFT_IPR, width: COL_IPR_W, minWidth: COL_IPR_W, maxWidth: COL_IPR_W }}
                  className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white font-bold uppercase tracking-wider sticky top-0 z-40"
                >
                  FORMAT IPR
                </th>

                <th
                  scope="col"
                  style={{
                    left: LEFT_STATUS,
                    width: statusColW,
                    minWidth: statusColW,
                    maxWidth: statusColW,
                    boxShadow: STICKY_EDGE_SHADOW,
                  }}
                  className={`py-2.5 ${
                    isStatusCollapsed ? 'px-1' : 'px-2.5'
                  } text-center bg-[var(--color-brand)] border-r border-b border-white/25 text-white font-bold sticky top-0 z-40`}
                >
                  {isStatusCollapsed ? (
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => setIsStatusCollapsed(false)}
                        className="p-0.5 rounded hover:bg-white/15 text-white transition-colors cursor-pointer flex items-center justify-center"
                        title="Expand Status column"
                        aria-label="Expand Status column"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Status</span>
                      <button
                        type="button"
                        onClick={() => setIsStatusCollapsed(true)}
                        className="p-0.5 rounded hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                        title="Collapse Status column"
                        aria-label="Collapse Status column"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </th>

                {viewMode === 'excel' && visibleVariations.map((variation) => (
                  <th
                    key={variation.id}
                    scope="col"
                    className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white uppercase tracking-wider hover:bg-[var(--color-brand-hover)] transition-colors sticky top-0 z-30"
                    title={`${variation.label}: ${variation.description}`}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Building2 className="w-3.5 h-3.5 text-sky-100 shrink-0" />
                          <span className="font-bold text-[11.5px] truncate" title={variation.label}>
                            {variation.shortLabel}
                          </span>
                        </div>
                        {variation.comp_code && (
                          <span className="px-1.5 py-0.2 text-[10px] font-mono text-white bg-white/15 border border-white/25 rounded shrink-0">
                            {variation.comp_code}
                          </span>
                        )}
                      </div>

                      {variation.sourceQuarter && (
                        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/20 text-[10.5px] normal-case">
                          <span className="text-sky-100 font-medium truncate" title={variation.sourceQuarter}>
                            {variation.sourceQuarter}
                          </span>
                          {(variation.cedantGroup === 'tripakarta' || variation.cedantGroup === 'aca') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenQuarterlyModal(variation.cedantGroup);
                              }}
                              className="text-[10.5px] font-semibold text-white hover:text-sky-100 hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0 transition-colors"
                              title={`Open quarterly comparison for ${variation.shortLabel}`}
                            >
                              <span>Compare</span>
                              <ArrowRightLeft className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </th>
                ))}

                {viewMode === 'database' && (
                  <>
                    <th scope="col" className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white font-bold uppercase tracking-wider sticky top-0 z-30">
                      Field Key
                    </th>
                    <th scope="col" className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white font-bold uppercase tracking-wider text-center sticky top-0 z-30">
                      Data Type
                    </th>
                    <th scope="col" className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white uppercase tracking-wider sticky top-0 z-30">
                      Canonical Cedant Mapping
                    </th>
                    <th scope="col" className="py-2.5 px-3 bg-[var(--color-brand)] border-r border-b border-white/20 text-white uppercase tracking-wider sticky top-0 z-30">
                      Business Definition
                    </th>
                  </>
                )}
              </tr>
            </thead>

            <tbody className="font-sans text-[var(--color-ink)] bg-[var(--color-surface)]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={3 + (viewMode === 'excel' ? visibleVariations.length : 4)} className="py-16 text-center text-[var(--color-ink-muted)] italic border-b border-[var(--color-line)]">
                    No attributes match the search query &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const isEven = idx % 2 === 0;
                  const isRowSelected = selectedCell?.rowNo === row.no;
                  const rowBg = isEven ? 'bg-[var(--color-surface)]' : 'bg-[var(--color-surface-sunken)]/50';
                  // 100% solid opaque surfaces on frozen cells so scrolled text never bleeds through
                  const stickyBg = isEven
                    ? 'bg-[var(--color-surface)] group-hover:bg-[#F1F5F9] dark:group-hover:bg-[#16202F]'
                    : 'bg-[#F8FAFC] dark:bg-[#0F172A] group-hover:bg-[#F1F5F9] dark:group-hover:bg-[#16202F]';

                  const selectCell = (colIdx, label, value) => {
                    setSelectedCell({
                      rowNo: row.no,
                      colIdx,
                      coord: `Row #${row.no}`,
                      label,
                      value: String(value ?? ''),
                    });
                  };

                  return (
                    <tr
                      key={row.no}
                      className={`group transition-colors ${rowBg}`}
                    >
                      {/* Row Number Gutter */}
                      <td
                        style={{ left: 0, width: COL_NO_W, minWidth: COL_NO_W, maxWidth: COL_NO_W }}
                        className={`py-2 px-2 text-center font-mono font-semibold border-r border-b border-[var(--color-line)] text-[11px] select-none sticky z-20 ${
                          isRowSelected
                            ? 'bg-[#E6F0FD] dark:bg-[#162A45] text-[var(--color-brand)]'
                            : 'bg-[#F1F5F9] dark:bg-[#16202F] text-[var(--color-ink-muted)]'
                        }`}
                      >
                        {row.no}
                      </td>

                      {/* Col A: FORMAT IPR */}
                      <td
                        onClick={() => selectCell(0, 'IPR Format Label', `${row.iprLabel} (${row.dbField})`)}
                        style={{ left: LEFT_IPR, width: COL_IPR_W, minWidth: COL_IPR_W, maxWidth: COL_IPR_W }}
                        className={`py-2 px-3 border-r border-b border-[var(--color-line)] sticky z-20 cursor-cell overflow-hidden ${stickyBg} ${
                          selectedCell?.rowNo === row.no && selectedCell?.colIdx === 0
                            ? 'ring-2 ring-inset ring-[var(--color-brand)]'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 min-w-0">
                          <span className="font-bold text-[var(--color-ink)] text-[12.5px] leading-snug truncate" title={row.description || row.iprLabel}>
                            {row.iprLabel}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(row.dbField);
                            }}
                            title={`Copy field key: ${row.dbField}`}
                            aria-label={`Copy field key ${row.dbField}`}
                            className="text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer p-0.5 shrink-0"
                          >
                            {copiedKey === row.dbField ? (
                              <Check className="w-3.5 h-3.5 text-[var(--color-valid)]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="font-mono text-[10.5px] text-[var(--color-ink-muted)] truncate" title={row.dbField}>
                            {row.dbField}
                          </span>
                          {viewMode === 'excel' && (
                            <span className="text-[9.5px] font-mono px-1 rounded bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)] shrink-0">
                              {row.sqlType}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Col B: STATUS */}
                      <td
                        onClick={() => selectCell(1, 'Requirement', row.required ? 'MANDATORY' : 'OPTIONAL')}
                        style={{
                          left: LEFT_STATUS,
                          width: statusColW,
                          minWidth: statusColW,
                          maxWidth: statusColW,
                          boxShadow: STICKY_EDGE_SHADOW,
                        }}
                        className={`py-2 ${
                          isStatusCollapsed ? 'px-1' : 'px-2.5'
                        } text-center border-r border-b border-[var(--color-line)] whitespace-nowrap sticky z-20 cursor-cell overflow-hidden ${stickyBg} ${
                          selectedCell?.rowNo === row.no && selectedCell?.colIdx === 1
                            ? 'ring-2 ring-inset ring-[var(--color-brand)]'
                            : ''
                        }`}
                      >
                        {isStatusCollapsed ? (
                          row.required ? (
                            <span
                              className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-bold text-[11px] border border-[var(--color-brand-line)]"
                              title="Mandatory"
                            >
                              *
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] font-mono text-[10px] border border-[var(--color-line)]"
                              title="Optional"
                            >
                              -
                            </span>
                          )
                        ) : (
                          row.required ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>Mandatory</span>
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                              Optional
                            </span>
                          )
                        )}
                      </td>

                      {/* Col C..: Excel Variations */}
                      {viewMode === 'excel' && visibleVariations.map((variation, vIdx) => {
                        const rawColName = getExcelColumnForVariation(row, variation.id, activeSheet);
                        const isReference = (activeSheet === 'FIRE_PREMIUM' && Boolean(PREMIUM_REFERENCE[variation.id])) ||
                          (variation.id === 'aca_claim' && activeSheet === 'FIRE_CLAIM');
                        const isCalculated = isReference && rawColName === '';
                        const isMapped = rawColName !== '-' && Boolean(rawColName && rawColName.trim());
                        const colIdx = 2 + vIdx;
                        const isCellSelected = selectedCell?.rowNo === row.no && selectedCell?.colIdx === colIdx;

                        let cellClass = 'bg-[var(--color-surface-sunken)]/45 text-[var(--color-ink-faint)] text-center';
                        if (isReference) {
                          if (isCalculated) {
                            cellClass = 'bg-[#EEF2F7] dark:bg-[#1E293B] text-[var(--color-ink-body)] font-medium';
                          } else if (isMapped) {
                            cellClass = 'bg-[var(--color-brand-soft)]/55 text-[var(--color-ink)] font-medium';
                          } else {
                            cellClass = 'bg-[var(--color-surface-sunken)]/55 text-[var(--color-ink-faint)] text-center';
                          }
                        } else if (isMapped) {
                          cellClass = 'bg-[var(--color-surface)] text-[var(--color-ink)]';
                        }

                        return (
                          <td
                            key={variation.id}
                            onClick={() => selectCell(
                              colIdx,
                              variation.shortLabel,
                              isCalculated ? 'Populated via validation' : (isMapped ? rawColName : '-')
                            )}
                            className={`py-2 px-3 border-r border-b border-[var(--color-line)] font-mono text-[12px] cursor-cell transition-colors ${cellClass} ${
                              isCellSelected ? 'ring-2 ring-inset ring-[var(--color-brand)]' : ''
                            }`}
                            title={isCalculated ? 'Populated via validation' : (isMapped ? `${variation.label}: ${rawColName}` : 'Not present in cedant file')}
                          >
                            {isMapped ? (
                              <div className="flex items-center justify-between gap-1.5 group/cell">
                                <span className="font-semibold truncate">
                                  {rawColName}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopy(rawColName);
                                  }}
                                  title={`Copy raw column name: ${rawColName}`}
                                  aria-label={`Copy column name ${rawColName}`}
                                  className="opacity-0 group-hover/cell:opacity-100 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] transition cursor-pointer p-0.5 shrink-0"
                                >
                                  {copiedKey === rawColName ? (
                                    <Check className="w-3 h-3 text-[var(--color-valid)]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : isCalculated ? (
                              <span className="text-[11px] font-sans font-semibold italic opacity-85">
                                Validation
                              </span>
                            ) : (
                              <span>-</span>
                            )}
                          </td>
                        );
                      })}

                      {/* Col C..F: Field Definitions (IPR Dictionary) */}
                      {viewMode === 'database' && (
                        <>
                          <td
                            onClick={() => selectCell(2, 'Field Key', row.dbField)}
                            className={`py-2 px-3 border-r border-b border-[var(--color-line)] font-mono font-semibold text-[12px] text-[var(--color-brand)] cursor-cell ${
                              selectedCell?.rowNo === row.no && selectedCell?.colIdx === 2 ? 'ring-2 ring-inset ring-[var(--color-brand)]' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 group/cell">
                              <span className="truncate">{row.dbField}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopy(row.dbField);
                                }}
                                title={`Copy field key: ${row.dbField}`}
                                className="opacity-0 group-hover/cell:opacity-100 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] transition cursor-pointer p-0.5 shrink-0"
                              >
                                {copiedKey === row.dbField ? (
                                  <Check className="w-3 h-3 text-[var(--color-valid)]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td
                            onClick={() => selectCell(3, 'SQL Data Type', row.sqlType)}
                            className={`py-2 px-3 text-center border-r border-b border-[var(--color-line)] font-mono text-[11.5px] text-[var(--color-ink-muted)] cursor-cell ${
                              selectedCell?.rowNo === row.no && selectedCell?.colIdx === 3 ? 'ring-2 ring-inset ring-[var(--color-brand)]' : ''
                            }`}
                          >
                            <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                              {row.sqlType}
                            </span>
                          </td>
                          <td
                            onClick={() => {
                              const summary = activeCedants
                                .slice(0, 3)
                                .map((c) => {
                                  const refVar = activeSheet === 'FIRE_PREMIUM' && PREMIUM_VARIANT_BY_CEDANT[c.id];
                                  const m = refVar ? getExcelColumnForVariation(row, refVar, activeSheet) : row.cedants?.[c.id];
                                  return m && m !== '-' ? `${c.shortName}: ${m}` : null;
                                })
                                .filter(Boolean)
                                .join(' | ');
                              selectCell(4, 'Canonical Cedant Mapping', summary || '-');
                            }}
                            className={`py-2 px-3 border-r border-b border-[var(--color-line)] text-[11.5px] cursor-cell ${
                              selectedCell?.rowNo === row.no && selectedCell?.colIdx === 4 ? 'ring-2 ring-inset ring-[var(--color-brand)]' : ''
                            }`}
                          >
                            <div className="space-y-0.5">
                              {activeCedants.slice(0, 3).map((c) => {
                                const referenceVariant = activeSheet === 'FIRE_PREMIUM' && PREMIUM_VARIANT_BY_CEDANT[c.id];
                                const m = referenceVariant
                                  ? getExcelColumnForVariation(row, referenceVariant, activeSheet)
                                  : row.cedants?.[c.id];
                                if (!m || m === '-') return null;
                                return (
                                  <div key={c.id} className="flex items-center gap-1.5">
                                    <span className="font-semibold text-[var(--color-ink-muted)] text-[10px] w-20 truncate shrink-0">{c.shortName}:</span>
                                    <span className="font-mono text-[var(--color-ink)] truncate">{m}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                          <td
                            onClick={() => selectCell(5, 'Business Definition', row.description || '-')}
                            className={`py-2 px-3 border-r border-b border-[var(--color-line)] text-[12px] text-[var(--color-ink-body)] leading-relaxed cursor-cell ${
                              selectedCell?.rowNo === row.no && selectedCell?.colIdx === 5 ? 'ring-2 ring-inset ring-[var(--color-brand)]' : ''
                            }`}
                          >
                            {row.description || '-'}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Workbook Status Footer */}
        <div className="bg-[var(--color-surface-sunken)] border-t border-[var(--color-line)] px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] text-[var(--color-ink-muted)]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-[var(--color-ink)]">{activeSheetMeta?.label}</span>
            <span>•</span>
            <span>Tip: Click any cell and use Arrow Keys to navigate, or Esc to deselect.</span>
          </div>

          <div className="flex items-center gap-2 tabular-nums shrink-0">
            <span>Showing <strong>{filteredRows.length}</strong> of {currentData.length}</span>
            <span>•</span>
            <span><strong>{totalMandatory}</strong> Mandatory</span>
            <span>•</span>
            <span><strong>{totalOptional}</strong> Optional</span>
          </div>
        </div>
      </div>

      {/* 5. Interactive Export CSV Modal */}
      <Modal
        open={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Comparison Matrix (CSV)"
        description="Select a comparison perspective, cedant variations, and row scope to download."
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="secondary"
              onClick={() => setIsExportModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={Download}
              onClick={executeExportCsv}
            >
              Download CSV (UTF-8 BOM)
            </Button>
          </div>
        }
      >
        <div className="space-y-6 text-[var(--color-ink)]">
          <div className="space-y-2">
            <label className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] uppercase tracking-wider">
              1. Select Data Perspective
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                onClick={() => setExportPerspective('excel')}
                className={`p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${
                  exportPerspective === 'excel'
                    ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/40'
                    : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <FileSpreadsheet className={`w-4 h-4 ${exportPerspective === 'excel' ? 'text-[var(--color-brand)]' : 'text-[var(--color-ink-muted)]'}`} />
                  <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">Source Excel Columns</span>
                </div>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] leading-relaxed">
                  IPR standard columns compared side-by-side with raw Excel column names for each cedant.
                </p>
              </div>

              <div
                onClick={() => setExportPerspective('database')}
                className={`p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${
                  exportPerspective === 'database'
                    ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/40'
                    : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Database className={`w-4 h-4 ${exportPerspective === 'database' ? 'text-[var(--color-brand)]' : 'text-[var(--color-ink-muted)]'}`} />
                  <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">Field Definitions</span>
                </div>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] leading-relaxed">
                  IPR standard attributes with target field keys, data types, and mandatory/optional status.
                </p>
              </div>

              <div
                onClick={() => setExportPerspective('hybrid')}
                className={`p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${
                  exportPerspective === 'hybrid'
                    ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/40'
                    : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Layers className={`w-4 h-4 ${exportPerspective === 'hybrid' ? 'text-[var(--color-brand)]' : 'text-[var(--color-ink-muted)]'}`} />
                  <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">Complete (Hybrid)</span>
                </div>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] leading-relaxed">
                  Combines IPR format, field keys, data types, and all selected cedant Excel variations.
                </p>
              </div>
            </div>
          </div>

          {exportPerspective !== 'database' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] uppercase tracking-wider">
                  2. Select Cedant Variations ({selectedExportVariations.length}/{allExcelVariations.length})
                </label>
                <div className="flex items-center gap-2 text-[length:var(--text-caption)]">
                  <button
                    type="button"
                    onClick={handleSelectAllExportVariations}
                    className="text-[var(--color-brand)] font-semibold hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-[var(--color-line)]">|</span>
                  <button
                    type="button"
                    onClick={handleClearAllExportVariations}
                    className="text-[var(--color-ink-muted)] font-medium hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-[var(--color-line)] rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/50">
                {allExcelVariations.map((v) => {
                  const isChecked = selectedExportVariations.includes(v.id);
                  return (
                    <label
                      key={v.id}
                      className={`flex items-center gap-2.5 p-2 rounded-[calc(var(--radius-control)-2px)] border cursor-pointer transition select-none ${
                        isChecked
                          ? 'bg-[var(--color-surface)] border-[var(--color-brand)]/50 text-[var(--color-ink)]'
                          : 'bg-transparent border-transparent text-[var(--color-ink-muted)] hover:bg-[var(--color-surface)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleExportVariation(v.id)}
                        className="rounded border-[var(--color-line)] text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                      />
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold bg-[var(--color-brand-soft)] text-[var(--color-brand)] px-1 rounded">
                            {v.comp_code}
                          </span>
                          <span className="text-[length:var(--text-body-sm)] font-semibold truncate">{v.label}</span>
                        </div>
                        <span className="text-[10px] text-[var(--color-ink-muted)] truncate">{v.description}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] uppercase tracking-wider">
              {exportPerspective !== 'database' ? '3.' : '2.'} Row Scope
            </label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-[length:var(--text-body-sm)]">
                <input
                  type="radio"
                  name="exportScope"
                  value="FILTERED"
                  checked={exportScope === 'FILTERED'}
                  onChange={() => setExportScope('FILTERED')}
                  className="text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <span>Current Filtered Rows ({filteredRows.length} rows)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[length:var(--text-body-sm)]">
                <input
                  type="radio"
                  name="exportScope"
                  value="ALL"
                  checked={exportScope === 'ALL'}
                  onChange={() => setExportScope('ALL')}
                  className="text-[var(--color-brand)] focus:ring-[var(--color-brand)]"
                />
                <span>All Quadrant Rows ({currentData.length} rows)</span>
              </label>
            </div>
          </div>
        </div>
      </Modal>

      {/* 6. Cedant Template Comparison Modal */}
      <Modal
        open={isQuarterlyModalOpen}
        onClose={() => setIsQuarterlyModalOpen(false)}
        title={
          activeQuarterlyCedant === 'aca'
            ? 'Bordereau Template Comparison: ACA Variant 1 vs Variant 2'
            : activeQuarterlyCedant === 'buanaindependent'
              ? `Buana Independent Sheet Comparison: Sheet QS vs Sheet SPL (${buanaModalMode === 'claim' ? 'Claims' : 'Premium'})`
              : 'Bordereau Template Comparison: Tripakarta Variant 1 vs Variant 2'
        }
        size="xl"
        footer={
          <div className="flex items-center justify-between w-full gap-3 flex-wrap">
            <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
              {activeQuarterlyCedant === 'aca'
                ? 'Source: ACA Bordereau Files (Core Export vs Summary Layout)'
                : activeQuarterlyCedant === 'buanaindependent'
                  ? `Source: Buana Independent Excel Workbook (Sheet QS vs Sheet SPL — ${buanaModalMode === 'claim' ? 'Claims' : 'Premium'})`
                  : 'Source: Tripakarta 2025 Premium Bordereau Files (Marsh Re Broker Slip)'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setIsQuarterlyModalOpen(false)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                icon={Download}
                onClick={() => {
                  if (activeQuarterlyCedant === 'aca') {
                    handleExportAcaQuarterlyCsv();
                  } else if (activeQuarterlyCedant === 'buanaindependent') {
                    handleExportBuanaComparisonCsv(buanaModalMode);
                  } else {
                    handleExportTripakartaQuarterlyCsv();
                  }
                }}
              >
                Download Comparison CSV
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--color-line)] pb-3 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveQuarterlyCedant('tripakarta')}
              className={`px-3.5 py-1.5 rounded-[var(--radius-control)] text-[12px] font-semibold transition-colors cursor-pointer border ${
                activeQuarterlyCedant === 'tripakarta'
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-brand)]'
              }`}
            >
              Tripakarta (Q2, Q3, Q4 2025)
            </button>
            <button
              type="button"
              onClick={() => setActiveQuarterlyCedant('aca')}
              className={`px-3.5 py-1.5 rounded-[var(--radius-control)] text-[12px] font-semibold transition-colors cursor-pointer border ${
                activeQuarterlyCedant === 'aca'
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-brand)]'
              }`}
            >
              ACA (Q1-Q3 vs Q4 2024)
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveQuarterlyCedant('buanaindependent');
                setBuanaModalMode(activeSheet.includes('CLAIM') ? 'claim' : 'premium');
              }}
              className={`px-3.5 py-1.5 rounded-[var(--radius-control)] text-[12px] font-semibold transition-colors cursor-pointer border ${
                activeQuarterlyCedant === 'buanaindependent'
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-brand)]'
              }`}
            >
              Buana Indep (Sheet QS vs SPL)
            </button>
          </div>

          {activeQuarterlyCedant === 'aca' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      ACA Variant 1
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      Q1, Q2, Q3 2024
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Standard Core Template (21 Columns)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Initial underwriting layout with full column headers: <code>Reinsurer ID</code>, <code>Reinsurer Name</code>, <code>Type of Cover</code>, <code>Treaty ID</code>.
                  </p>
                </div>

                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      ACA Variant 2
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      Q4 2024
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Updated Schema Template (22 Columns)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Abbreviated column headers (<code>ID</code>, <code>Name</code>, <code>SubClass</code>, <code>TreatyType</code>) plus a trailing <code>BLANK</code> column at position #22.
                  </p>
                </div>
              </div>

              <div className="border border-[var(--color-line)] rounded-[var(--radius-control)] overflow-hidden max-h-[60vh] overflow-y-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead className="sticky top-0 bg-[var(--color-brand)] text-white z-10 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center border-r border-white/20">#</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Q1, Q2, Q3 2024 (ACA 1)</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Q4 2024 (ACA 2)</th>
                      <th className="py-2.5 px-4 min-w-[240px]">Comparison</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]/50 font-mono">
                    {ACA_QUARTERLY_COMPARISON.map((row) => {
                      const isMatch = row.status === 'match';
                      const isChanged = row.status === 'changed';
                      const isExtra = row.status === 'extra';

                      return (
                        <tr key={row.no} className="hover:bg-[var(--color-surface-sunken)]/60 transition-colors">
                          <td className="py-2 px-3 text-center border-r border-[var(--color-line)] font-bold text-[var(--color-ink-muted)]">
                            {row.no}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)]">
                            {row.q1_q3}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)] font-semibold">
                            {row.q4}
                          </td>
                          <td className="py-2 px-4 font-sans text-[11px]">
                            {isMatch && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isChanged && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isExtra && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeQuarterlyCedant === 'buanaindependent' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[var(--color-surface-sunken)] p-2.5 rounded-[var(--radius-control)] border border-[var(--color-line)] flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] font-bold text-[var(--color-ink)]">Bordereau Type:</span>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">
                    Sheet QS vs Sheet SPL comparison within a single source workbook
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-[var(--color-surface)] p-0.5 rounded-[var(--radius-control)] border border-[var(--color-line)]">
                  <button
                    type="button"
                    onClick={() => setBuanaModalMode('premium')}
                    className={`px-3 py-1 text-[11px] font-semibold rounded-[6px] cursor-pointer transition-colors ${
                      buanaModalMode === 'premium'
                        ? 'bg-[var(--color-brand)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                    }`}
                  >
                    Premium (Sheet QS vs SPL)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuanaModalMode('claim')}
                    className={`px-3 py-1 text-[11px] font-semibold rounded-[6px] cursor-pointer transition-colors ${
                      buanaModalMode === 'claim'
                        ? 'bg-[var(--color-brand)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                    }`}
                  >
                    Claims (Sheet QS vs SPL)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      Sheet QS (Quota Share)
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      {buanaModalMode === 'claim' ? 'Claim Bordereau' : 'Premium Bordereau'}
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Quota Share Reinsurance Treaty (treaty_type = QS)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    {buanaModalMode === 'claim'
                      ? 'Maps claim allocation to spreading_of_claim_qs and paid_claims_treaty_share.'
                      : 'Maps risk allocation to spreading_of_risk_qs and ceded premium to premium_reinsurer_share_qs.'}
                  </p>
                </div>

                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      Sheet SPL (Surplus Treaty)
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      {buanaModalMode === 'claim' ? 'Claim Bordereau' : 'Premium Bordereau'}
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Surplus Reinsurance Treaty (treaty_type = SPL)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    {buanaModalMode === 'claim'
                      ? 'Maps claim allocation to spreading_of_claim_surplus and surplus claim reserves.'
                      : 'Maps risk allocation to spreading_of_risk_surplus and ceded premium to premium_reinsurer_share_spl.'}
                  </p>
                </div>
              </div>

              <div className="border border-[var(--color-line)] rounded-[var(--radius-control)] overflow-hidden max-h-[60vh] overflow-y-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead className="sticky top-0 bg-[var(--color-brand)] text-white z-10 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center border-r border-white/20">#</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Sheet QS</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Sheet SPL / Surplus</th>
                      <th className="py-2.5 px-4 min-w-[240px]">Comparison & Allocation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]/50 font-mono">
                    {(buanaModalMode === 'claim' ? BUANA_CLAIM_SHEET_COMPARISON : BUANA_PREMIUM_SHEET_COMPARISON).map((row) => {
                      const isMatch = row.status === 'match';
                      const isChanged = row.status === 'changed';

                      return (
                        <tr key={row.no} className="hover:bg-[var(--color-surface-sunken)]/60 transition-colors">
                          <td className="py-2 px-3 text-center border-r border-[var(--color-line)] font-bold text-[var(--color-ink-muted)]">
                            {row.no}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)]">
                            {row.qs}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)] font-semibold">
                            {row.spl}
                          </td>
                          <td className="py-2 px-4 font-sans text-[11px]">
                            {isMatch && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isChanged && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      Tripakarta Variant 1
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      Q2 2025 & Q4 2025
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Standard Template (37 Columns)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Standard column sequence. Column #5 directly contains <code>INSURED NAME</code> without any empty column.
                  </p>
                </div>

                <div className="p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[var(--color-ink)]">
                      Tripakarta Variant 2
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)] rounded">
                      Q3 2025 (Shifted)
                    </span>
                  </div>
                  <p className="text-[12px] font-medium text-[var(--color-ink)]">
                    Shifted Template (38 Columns)
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Contains an <strong>empty column (Blank #5)</strong> immediately after <code>POLICY NUMBER</code>, shifting columns #6 through #38 one position to the right.
                  </p>
                </div>
              </div>

              <div className="border border-[var(--color-line)] rounded-[var(--radius-control)] overflow-hidden max-h-[60vh] overflow-y-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead className="sticky top-0 bg-[var(--color-brand)] text-white z-10 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center border-r border-white/20">#</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Q2 2025 (Standard)</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Q3 2025 (Shifted)</th>
                      <th className="py-2.5 px-4 min-w-[200px] border-r border-white/20">Q4 2025 (Standard)</th>
                      <th className="py-2.5 px-4 min-w-[240px]">Comparison & Analysis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]/50 font-mono">
                    {TRIPAKARTA_QUARTERLY_COMPARISON.map((row) => {
                      const isBlank = row.status === 'blank';
                      const isShifted = row.status === 'shifted';
                      const isExtra = row.status === 'extra';
                      const isMatch = row.status === 'match';

                      return (
                        <tr key={row.no} className="hover:bg-[var(--color-surface-sunken)]/60 transition-colors">
                          <td className="py-2 px-3 text-center border-r border-[var(--color-line)] font-bold text-[var(--color-ink-muted)]">
                            {row.no}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)]">
                            {row.q2}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)]">
                            {row.q3}
                          </td>
                          <td className="py-2 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)]">
                            {row.q4}
                          </td>
                          <td className="py-2 px-4 font-sans text-[11px]">
                            {isMatch && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isBlank && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isShifted && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                            {isExtra && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                                {row.perbandingan}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
