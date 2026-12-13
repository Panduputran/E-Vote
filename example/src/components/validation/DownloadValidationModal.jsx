import { useState, useEffect } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  CheckSquare,
  Square,
  AlertCircle,
  Layers,
  Clock,
  Database,
  Zap,
  Loader2,
} from 'lucide-react';
import { Modal, Button, Badge } from '../ui';
import CedantSearchSelect from '../ui/CedantSearchSelect';
import {
  exportValidationData,
  getValidationFilters,
  estimateExportValidationRows,
} from '../../api/borderoApi';
import { triggerBlobDownload, extractBlobErrorMessage } from '../../utils/downloadUtils';

const ROW_LIMIT_OPTIONS = [
  { value: null, label: 'All Matching Records (Full Data)', shortLabel: 'Full Data' },
  { value: 1000, label: 'Top 1,000 Records (Quick Sample)', shortLabel: 'Top 1,000' },
  { value: 10000, label: 'Top 10,000 Records (Medium Sample)', shortLabel: 'Top 10,000' },
  { value: 50000, label: 'Top 50,000 Records (Max Fast Excel)', shortLabel: 'Top 50,000' },
];

export default function DownloadValidationModal({
  isOpen,
  onClose,
  cedants = [],
  periods = [],
  cedantPeriods = {},
  initialCedant = 'ALL',
  initialCob = 'FIRE',
  initialPeriod = 'ALL',
  initialStatus = 'ALL',
  initialTreatyType = 'ALL',
  category = 'PREMI',
}) {
  const normalizeCat = (cat) => {
    const up = String(cat || 'PREMI').trim().toUpperCase();
    return up === 'KLAIM' || up === 'CLAIM' ? 'KLAIM' : 'PREMI';
  };

  const [modalCategory, setModalCategory] = useState(() => normalizeCat(category));
  const [modalCedants, setModalCedants] = useState(cedants);
  const [modalPeriods, setModalPeriods] = useState(periods);
  const [modalCedantPeriods, setModalCedantPeriods] = useState(cedantPeriods);
  const [isLoadingFilters, setIsLoadingFilters] = useState(false);

  const [selectedCedant, setSelectedCedant] = useState(initialCedant);
  const [selectedCob, setSelectedCob] = useState(initialCob);
  const [selectedPeriods, setSelectedPeriods] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(initialStatus);
  const [selectedTreatyType, setSelectedTreatyType] = useState(initialTreatyType || 'ALL');
  const [cleanIbrOnly, setCleanIbrOnly] = useState(
    () => String(initialStatus || '').toUpperCase() === 'FLAG_ALL_VALID'
  );
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [maxRows, setMaxRows] = useState(null);

  const [estimatedTotalRows, setEstimatedTotalRows] = useState(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isClaimCategory = modalCategory === 'KLAIM';

  const availablePeriods =
    selectedCedant !== 'ALL' &&
    modalCedantPeriods &&
    modalCedantPeriods[selectedCedant]?.length > 0
      ? modalCedantPeriods[selectedCedant]
      : modalPeriods;

  // Sinkronisasi state awal saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    let ignore = false;
    const initCat = normalizeCat(category);

    Promise.resolve().then(() => {
      if (ignore) return;
      setModalCategory(initCat);
      setModalCedants(cedants);
      setModalPeriods(periods);
      setModalCedantPeriods(cedantPeriods);
      setSelectedCedant(initialCedant || 'ALL');
      setSelectedCob(initialCob || 'FIRE');
      setSelectedStatus(initialStatus || 'ALL');
      setSelectedTreatyType(initialTreatyType || 'ALL');
      setCleanIbrOnly(String(initialStatus || '').toUpperCase() === 'FLAG_ALL_VALID');
      setMaxRows(null);
      setErrorMessage('');

      const targetPeriods =
        initialCedant !== 'ALL' &&
        cedantPeriods &&
        cedantPeriods[initialCedant]?.length > 0
          ? cedantPeriods[initialCedant]
          : periods;

      if (initialPeriod && initialPeriod !== 'ALL') {
        setSelectedPeriods([initialPeriod]);
      } else {
        setSelectedPeriods([...targetPeriods]);
      }
    });

    return () => {
      ignore = true;
    };
  }, [
    isOpen,
    category,
    initialCedant,
    initialCob,
    initialPeriod,
    initialStatus,
    initialTreatyType,
    cedants,
    periods,
    cedantPeriods,
  ]);

  // Handler saat user mengganti Bordero Category (PREMI vs KLAIM) langsung di dalam modal
  const handleCategorySwitch = async (nextCategory) => {
    const normNext = normalizeCat(nextCategory);
    if (normNext === modalCategory) return;

    setModalCategory(normNext);
    setErrorMessage('');
    setIsLoadingFilters(true);

    try {
      const filterRes = await getValidationFilters(selectedCob || 'FIRE', normNext);
      const nextCedants = Array.isArray(filterRes?.cedants) ? filterRes.cedants : [];
      const nextPeriods = Array.isArray(filterRes?.periods) ? filterRes.periods : [];
      const nextCedantPeriods =
        filterRes?.cedant_periods && typeof filterRes.cedant_periods === 'object'
          ? filterRes.cedant_periods
          : {};

      setModalCedants(nextCedants);
      setModalPeriods(nextPeriods);
      setModalCedantPeriods(nextCedantPeriods);
      setSelectedCedant('ALL');
      setSelectedTreatyType('ALL');
      setSelectedPeriods([...nextPeriods]);
    } catch {
      setErrorMessage('Gagal memuat daftar filter untuk kategori yang dipilih.');
    } finally {
      setIsLoadingFilters(false);
    }
  };

  // Live Row Count Estimation setiap kali filter di dalam modal berubah
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    if (selectedPeriods.length === 0) {
      const zeroTimer = setTimeout(() => {
        if (!cancelled) {
          setEstimatedTotalRows(0);
          setIsEstimating(false);
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(zeroTimer);
      };
    }

    const periodsParam =
      availablePeriods.length > 0 && selectedPeriods.length === availablePeriods.length
        ? 'ALL'
        : selectedPeriods.join(',');

    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsEstimating(true);
      try {
        const res = await estimateExportValidationRows({
          category: modalCategory,
          cedant: selectedCedant || 'ALL',
          cob: selectedCob || 'FIRE',
          periods: periodsParam,
          status: selectedStatus || 'ALL',
          treaty_type: selectedTreatyType || 'ALL',
        });
        if (!cancelled) {
          setEstimatedTotalRows(
            typeof res?.total_rows === 'number' ? res.total_rows : 0
          );
        }
      } catch {
        if (!cancelled) {
          setEstimatedTotalRows(null);
        }
      } finally {
        if (!cancelled) {
          setIsEstimating(false);
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    isOpen,
    modalCategory,
    selectedCedant,
    selectedCob,
    selectedPeriods,
    selectedStatus,
    selectedTreatyType,
    availablePeriods.length,
  ]);

  const handleCedantChange = (newCedant) => {
    setSelectedCedant(newCedant);
    const targetPeriods =
      newCedant !== 'ALL' &&
      modalCedantPeriods &&
      modalCedantPeriods[newCedant]?.length > 0
        ? modalCedantPeriods[newCedant]
        : modalPeriods;
    setSelectedPeriods([...targetPeriods]);
  };

  const isAllPeriodsSelected =
    availablePeriods.length > 0 && selectedPeriods.length === availablePeriods.length;

  const handleSelectAllPeriods = () => {
    if (selectedPeriods.length === availablePeriods.length) {
      setSelectedPeriods([]);
    } else {
      setSelectedPeriods([...availablePeriods]);
    }
  };

  const handleTogglePeriod = (p) => {
    setSelectedPeriods((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  // Hitung baris efektif yang akan diekspor & estimasi waktu proses
  const effectiveExportRows =
    estimatedTotalRows === null
      ? null
      : maxRows && maxRows > 0
      ? Math.min(estimatedTotalRows, maxRows)
      : estimatedTotalRows;

  const getEstimatedDurationText = () => {
    if (effectiveExportRows === 0) return '0 detik (Tidak ada baris)';
    if (exportFormat === 'csv') {
      return '~1 - 3 detik (Fast Streaming)';
    }
    if (effectiveExportRows === null) {
      return '~5 - 15 detik';
    }
    if (effectiveExportRows <= 10000) {
      return '~2 - 5 detik';
    }
    if (effectiveExportRows <= 50000) {
      return '~10 - 25 detik';
    }
    return '~1 - 3 menit (Volume Data Besar)';
  };

  const showLargeExcelWarning =
    exportFormat === 'xlsx' &&
    typeof effectiveExportRows === 'number' &&
    effectiveExportRows > 50000;

  const handleExecuteDownload = async () => {
    if (selectedPeriods.length === 0) {
      setErrorMessage('Pilih minimal satu periode pelaporan (Reporting Period) untuk diekspor.');
      return;
    }

    setErrorMessage('');
    setIsDownloading(true);

    try {
      const periodsParam =
        selectedPeriods.length === availablePeriods.length
          ? 'ALL'
          : selectedPeriods.join(',');
      const blob = await exportValidationData({
        category: modalCategory,
        cedant: selectedCedant,
        cob: selectedCob,
        periods: periodsParam,
        status: selectedStatus,
        treaty_type: selectedTreatyType || 'ALL',
        format: exportFormat,
        max_rows: maxRows || undefined,
        clean_ibr_only: cleanIbrOnly,
      });

      const categoryLabel = isClaimCategory ? 'CLAIM' : 'PREMI';
      const cedantLabel = selectedCedant === 'ALL' ? 'ALL_CEDANTS' : selectedCedant;
      const periodLabel =
        selectedPeriods.length === availablePeriods.length
          ? 'ALL_PERIODS'
          : selectedPeriods.join('_').replace(/\s+/g, '_');
      const treatySuffix =
        selectedTreatyType && selectedTreatyType !== 'ALL' ? `_${selectedTreatyType}` : '';
      const cleanSuffix = cleanIbrOnly ? '_IBR_Clean' : '';
      const sampleLabel = maxRows && maxRows > 0 ? `_Sample_${maxRows}` : '';
      const filename = `Bordero_Validation_${categoryLabel}_${selectedCob}_${cedantLabel}_${periodLabel}${treatySuffix}${cleanSuffix}${sampleLabel}.${exportFormat}`;
      const mimeType =
        exportFormat === 'csv'
          ? 'text/csv;charset=utf-8;'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      triggerBlobDownload(new Blob([blob], { type: mimeType }), filename, mimeType);

      onClose();
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Gagal mengekspor data validasi. Silakan coba kembali.'
      );
      setErrorMessage(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Export Bordereau Validation Data"
      description="Download IPR-validated bordereau records as an Excel workbook or CSV file."
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isDownloading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleExecuteDownload}
            loading={isDownloading}
            disabled={isLoadingFilters || effectiveExportRows === 0}
            icon={Download}
          >
            {isDownloading
              ? 'Preparing Export...'
              : maxRows
              ? `Download Sample (${maxRows.toLocaleString()} Rows)`
              : 'Download File'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errorMessage && (
          <div className="p-3 bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/25 rounded-[var(--radius-control)] flex items-center gap-2.5 text-xs text-[var(--color-danger)] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 0. Bordero Category Switcher (PREMI vs KLAIM) */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] flex items-center justify-between mb-1.5">
            <span>Bordero Category (Target Dataset)</span>
            {isLoadingFilters && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-brand)] font-semibold">
                <Loader2 className="w-3 h-3 animate-spin" />
                Memuat filter kategori...
              </span>
            )}
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)]">
            <button
              type="button"
              onClick={() => handleCategorySwitch('PREMI')}
              disabled={isDownloading}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                !isClaimCategory
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'bg-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/70'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Premium Bordero (PREMI)</span>
            </button>

            <button
              type="button"
              onClick={() => handleCategorySwitch('KLAIM')}
              disabled={isDownloading}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                isClaimCategory
                  ? 'bg-[var(--color-claim)] text-white'
                  : 'bg-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/70'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Claim Bordero (KLAIM)</span>
            </button>
          </div>
        </div>

        {/* 1. Cedant & COB */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-semibold text-[var(--color-ink)] block mb-1.5">
              Ceding Company
            </label>
            <CedantSearchSelect
              value={selectedCedant}
              onChange={handleCedantChange}
              options={modalCedants}
              allLabel="All Cedants"
              className="w-full"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--color-ink)] block mb-1.5">
              Class of Business (COB)
            </label>
            <div className="flex items-center gap-2">
              <span className="px-3 py-2 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-ink)] flex-1 text-center font-mono">
                {selectedCob}
              </span>
              <Badge tone={isClaimCategory ? 'klaim' : 'premi'}>
                {isClaimCategory ? 'Claim RU' : 'Premium RU'}
              </Badge>
            </div>
          </div>
        </div>

        {/* 1B. Treaty Type (QS vs SPL) */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] block mb-1.5">
            Type Treaty
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'ALL', label: 'All (QS & SPL)' },
              { value: 'QS', label: 'QS (Quota Share)' },
              { value: 'SPL', label: 'SPL (Surplus)' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelectedTreatyType(opt.value)}
                disabled={isDownloading}
                className={`px-3 py-1.5 rounded-[var(--radius-control)] border text-xs font-semibold transition-all cursor-pointer ${
                  selectedTreatyType === opt.value
                    ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)] shadow-2xs'
                    : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Reporting Periods */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
              <span>Reporting Periods</span>
              <span className="text-[11px] font-normal text-[var(--color-ink-muted)]">
                ({selectedPeriods.length} selected)
              </span>
            </label>

            {availablePeriods.length > 1 && (
              <button
                type="button"
                onClick={handleSelectAllPeriods}
                className="text-xs text-[var(--color-brand)] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                {isAllPeriodsSelected ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Clear Selection</span>
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>Select All Periods</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)] max-h-36 overflow-y-auto">
            {isLoadingFilters ? (
              <span className="text-xs text-[var(--color-ink-muted)] col-span-full py-2 text-center">
                Loading periods for {isClaimCategory ? 'Claim' : 'Premium'} Bordero...
              </span>
            ) : availablePeriods.length === 0 ? (
              <span className="text-xs text-[var(--color-ink-muted)] col-span-full py-2 text-center">
                Tidak ada periode tersedia.
              </span>
            ) : (
              availablePeriods.map((p) => {
                const isChecked = selectedPeriods.includes(p);
                return (
                  <label
                    key={p}
                    className={`flex items-center gap-2 px-3 py-2 rounded-[var(--radius-control)] border text-xs font-medium cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-[var(--color-surface)] border-[var(--color-brand)] text-[var(--color-brand)] font-semibold shadow-2xs'
                        : 'bg-[var(--color-surface)]/70 border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTogglePeriod(p)}
                      className="sr-only"
                    />
                    <div
                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[var(--color-brand)] border-[var(--color-brand)] text-white'
                          : 'border-[var(--color-line-strong)] bg-[var(--color-surface)]'
                      }`}
                    >
                      {isChecked && <CheckSquare className="w-3 h-3 text-white" />}
                    </div>
                    <span className="truncate font-mono text-[11px]">{p}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* 3. Validation Status */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] block mb-1.5">
            Validation Status
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: 'ALL', label: 'All Records' },
              { id: 'VALID', label: 'Formula Valid' },
              { id: 'ERROR', label: 'Formula Discrepancy' },
              { id: 'COMPLETENESS', label: 'Completeness Notes' },
              { id: 'FLAG_ALL_VALID', label: 'Valid Satu Bordero (FLAG_ALL)' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setSelectedStatus(st.id);
                  if (st.id === 'FLAG_ALL_VALID') {
                    setCleanIbrOnly(true);
                  }
                }}
                className={`py-2 px-2.5 rounded-[var(--radius-control)] border text-xs font-medium transition-all cursor-pointer text-center ${
                  selectedStatus === st.id
                    ? 'bg-[var(--color-ink-solid)] border-[var(--color-ink-solid)] text-[var(--color-on-ink-solid)] font-semibold shadow-2xs'
                    : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3b. Export Column Template Mode (Full Audit vs Clean IBR Standard) */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] flex items-center justify-between mb-1.5">
            <span>Export Column Mode (Susunan Kolom)</span>
            <span className="text-[11px] font-normal text-[var(--color-ink-muted)]">
              {cleanIbrOnly
                ? 'Mulai dari CEDANT_CODE s/d NOTE tanpa kolom validasi'
                : 'Termasuk kolom pengecekan val_* & error'}
            </span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCleanIbrOnly(false)}
              className={`py-2 px-3 rounded-[var(--radius-control)] border text-xs transition-colors cursor-pointer text-left ${
                !cleanIbrOnly
                  ? 'bg-[var(--color-brand)] border-[var(--color-brand)] text-white font-semibold'
                  : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] font-medium'
              }`}
            >
              <span className="block leading-tight">Full Audit Format (With Validation Columns)</span>
              <span className={`text-[10px] block mt-0.5 ${!cleanIbrOnly ? 'text-sky-100' : 'text-[var(--color-ink-muted)]'}`}>
                Seluruh kolom IBR + Validation Audit Result (val_*)
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCleanIbrOnly(true)}
              className={`py-2 px-3 rounded-[var(--radius-control)] border text-xs transition-colors cursor-pointer text-left ${
                cleanIbrOnly
                  ? 'bg-[var(--color-claim)] border-[var(--color-claim)] text-white font-semibold'
                  : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] font-medium'
              }`}
            >
              <span className="block leading-tight">IBR Standard Clean Format (Tanpa Kolom Validasi)</span>
              <span className={`text-[10px] block mt-0.5 ${cleanIbrOnly ? 'text-slate-200' : 'text-[var(--color-ink-muted)]'}`}>
                Langsung dari CEDANT_CODE s/d NOTE (Khusus Data Clean)
              </span>
            </button>
          </div>
        </div>

        {/* 4. Row Limit / Sampling Mode */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] flex items-center justify-between mb-1.5">
            <span>Jumlah Baris Ekspor (Row Limit / Sampling Mode)</span>
            <span className="text-[11px] font-normal text-[var(--color-ink-muted)]">
              Gunakan sample untuk pengecekan cepat
            </span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ROW_LIMIT_OPTIONS.map((opt) => {
              const isSelected = maxRows === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setMaxRows(opt.value)}
                  title={opt.label}
                  className={`py-2 px-2.5 rounded-[var(--radius-control)] border text-xs transition-colors cursor-pointer text-center ${
                    isSelected
                      ? 'bg-[var(--color-brand)] border-[var(--color-brand)] text-white font-semibold'
                      : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] font-medium'
                  }`}
                >
                  <span className="block leading-tight">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Export Format */}
        <div>
          <label className="text-xs font-semibold text-[var(--color-ink)] block mb-1.5">
            File Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setExportFormat('xlsx')}
              className={`flex items-center gap-3 p-3 rounded-[var(--radius-card)] border text-left transition-all cursor-pointer ${
                exportFormat === 'xlsx'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/40 text-[var(--color-brand)]'
                  : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
              }`}
            >
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold block leading-tight">Excel Workbook</span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Formatted .xlsx file
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setExportFormat('csv')}
              className={`flex items-center gap-3 p-3 rounded-[var(--radius-card)] border text-left transition-all cursor-pointer ${
                exportFormat === 'csv'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/40 text-[var(--color-brand)]'
                  : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
              }`}
            >
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-blue-500/10 text-blue-600 border border-blue-500/20 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold block leading-tight">CSV (UTF-8 BOM)</span>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">
                  Fast streaming (&lt; 3s)
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* 6. Live Row Count & Time Estimation Card */}
        <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
              <Layers className="w-4 h-4 text-[var(--color-brand)] shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-600 block">
                  Target Data
                </span>
                <span className="font-bold text-slate-950 truncate block">
                  {isClaimCategory ? 'Claim Bordero' : 'Premium Bordero'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
              <Database className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-600 block">
                  Estimasi Jumlah Baris
                </span>
                <span className="font-bold text-slate-950 font-mono truncate block">
                  {isEstimating ? (
                    <span className="inline-flex items-center gap-1 text-slate-600 font-sans">
                      <Loader2 className="w-3 h-3 animate-spin" /> Menghitung...
                    </span>
                  ) : effectiveExportRows !== null ? (
                    maxRows && estimatedTotalRows > maxRows ? (
                      `${effectiveExportRows.toLocaleString()} / ${estimatedTotalRows.toLocaleString()} records`
                    ) : (
                      `${effectiveExportRows.toLocaleString()} records`
                    )
                  ) : (
                    '-'
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
              <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-600 block">
                  Estimasi Waktu Proses
                </span>
                <span className="font-bold text-slate-950 truncate block">
                  {isEstimating ? 'Menghitung...' : getEstimatedDurationText()}
                </span>
              </div>
            </div>
          </div>

          {/* Smart Speed Recommendation Banner (> 50,000 rows in XLSX) */}
          {showLargeExcelWarning && (
            <div className="p-3 rounded-lg bg-amber-300 border-2 border-amber-600 text-slate-950 text-xs leading-relaxed shadow-2xs">
              <div className="flex items-start gap-2.5">
                <Zap className="w-4 h-4 text-slate-950 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <p className="font-medium text-slate-950">
                    <strong className="font-extrabold">Rekomendasi Kecepatan:</strong> Data
                    mencapai{' '}
                    <strong className="font-extrabold font-mono">
                      {effectiveExportRows.toLocaleString()} baris
                    </strong>
                    . Untuk unduhan instan (&lt; 3 detik), gunakan format{' '}
                    <strong className="font-extrabold">CSV</strong> atau pilih{' '}
                    <strong className="font-extrabold">
                      Quick Sample (1.000 / 10.000 baris)
                    </strong>{' '}
                    jika hanya untuk pengecekan Excel.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExportFormat('csv')}
                      className="px-2.5 py-1 rounded-md bg-slate-950 text-white font-bold text-[11px] hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Gunakan CSV Instan
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaxRows(1000)}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-900 text-slate-950 font-bold text-[11px] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Pilih Quick Sample (1.000 Baris)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMaxRows(10000)}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-900 text-slate-950 font-bold text-[11px] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Pilih Medium Sample (10.000 Baris)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
