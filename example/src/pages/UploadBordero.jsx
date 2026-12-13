import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useJob } from '../context/JobContext';
import { useSettings } from '../context/SettingsContext';
import UploadWidget from '../features/upload/components/UploadWidget';
import ColumnMapper from '../features/mapping/components/ColumnMapper';
import { getIprSchema } from '../data/iprMasterData';
import { autoMatchColumns, detectDualCededPremiumColumns } from '../features/mapping/utils/matcher';
import { cancelEtlJob } from '../api/borderoApi';
import { formatApiErrorMessage } from '../utils/apiClient';
import { useSidebar } from '../components/context/SidebarContext';
import { useCedants } from '../hooks/useCedants';
import { formatVersionLabel } from '../utils/versionUtils';
import { triggerBlobDownload } from '../utils/downloadUtils';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  LoaderCircle,
  Download,
  Flame,
  CreditCard,
  FileText,
  FileSpreadsheet,
  XCircle,
  X,
} from 'lucide-react';
import {
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  Modal,
  FileIdBadge,
} from '../components/ui';

const cleanPeriodName = (rawPeriodStr) => {
  if (!rawPeriodStr) return '';

  let cleaned = String(rawPeriodStr)
    .replace(/\b(marsh|marein)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  cleaned = cleaned.replace(/([^\s-]+)\s+(v\d+)/i, '$1 - $2');
  cleaned = cleaned.replace(/\s*-\s*/g, ' - ').trim();

  return cleaned;
};

const WIZARD_STEPS = [
  { id: 'UPLOAD', label: 'Upload Files', subtitle: 'Select partner & files' },
  { id: 'MAPPING', label: 'Map Columns', subtitle: 'Align to IPR standard' },
  { id: 'EXECUTING', label: 'Process & Save', subtitle: 'Validate & archive' },
];

export default function UploadBordero() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setIsSidebarBlocked, setIsRightOpen } = useSidebar();
  const { startJob, dismissJob, job: globalJob, elapsedSec } = useJob();
  const { replaceExistingPeriod } = useSettings();
  const { compCodeMap } = useCedants();
  const [successBanner, setSuccessBanner] = useState('');
  const [currentStep, setCurrentStep] = useState('UPLOAD');
  const abortControllerRef = useRef(null);
  const activeJobIdRef = useRef(null);
  const [uploadPayload, setUploadPayload] = useState(null);
  const [fileMappings, setFileMappings] = useState({});
  const [nonIprMappings, setNonIprMappings] = useState({});
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [etlReportResults, setEtlReportResults] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Built-in Themed Modals
  const [duplicateModal, setDuplicateModal] = useState({
    isOpen: false,
    message: '',
    payload: null,
  });
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  // Progress Bar & Stopwatch Timer State
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStatusText, setProgressStatusText] = useState('Preparing files...');
  const [completedFiles, setCompletedFiles] = useState(0);
  const [elapsedTimeSec, setElapsedTimeSec] = useState('0.0');
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  const handleUploadComplete = (payload) => {
    const rawFiles = payload?.files || payload?.queue || [];
    const rawCedant = payload?.cedant || payload?.selectedCedant || null;
    const normalizedPayload = {
      ...payload,
      cedant: rawCedant,
      files: rawFiles,
    };
    setUploadPayload(normalizedPayload);
    setErrorMessage('');

    const cleanCedant = String(rawCedant?.code || rawCedant?.name || '').toLowerCase();
    const initialMappings = {};
    const initialNonIprMappings = {};
    rawFiles.forEach((file, idx) => {
      const activeCob = file?.cob || rawCedant?.defaultCob || 'FIRE';
      const activeCat = file?.category || 'PREMIUM';
      const schema = getIprSchema(activeCob, activeCat);
      const isFireClaim = String(activeCob).toUpperCase().includes('FIRE') && /claim|klaim/i.test(activeCat);
      const isFirePremium = String(activeCob).toUpperCase().includes('FIRE') && /premi|premium/i.test(activeCat);
      const schemaKey = isFireClaim ? 'FIRE_CLAIM' : isFirePremium ? 'FIRE_PREMIUM' : '';
      const sourceCols = file?.available_sheets_columns?.[file?.selectedSheet] || [];
      const matched = autoMatchColumns(sourceCols, schema, cleanCedant, file?.selectedSheet, schemaKey);

      const dualPremi = detectDualCededPremiumColumns(sourceCols);
      if (dualPremi.hasDualColumns) {
        delete matched.ceded_premium_100;
        initialNonIprMappings[idx] = {
          [dualPremi.qsSourceCol]: {
            enabled: true,
            dbField: 'premi_qs',
            sqlType: 'NUMERIC(28, 6)',
          },
          [dualPremi.splSourceCol]: {
            enabled: true,
            dbField: 'premi_spl',
            sqlType: 'NUMERIC(28, 6)',
          },
        };
      }

      initialMappings[idx] = matched;
    });

    setFileMappings(initialMappings);
    setNonIprMappings(initialNonIprMappings);
    setActiveFileIndex(0);
    setCurrentStep('MAPPING');
  };

  useEffect(() => {
    if (!globalJob || currentStep !== 'EXECUTING') return;
    queueMicrotask(() => {
      if (globalJob.status === 'PROCESSING' || globalJob.status === 'QUEUED') {
        setProgressPercent(globalJob.progress || 0);
        setProgressStatusText(globalJob.stepMessage || 'Processing files...');
        setCompletedFiles(globalJob.currentFile || 1);
      } else if (globalJob.status === 'COMPLETED') {
        setProgressPercent(100);
        setProgressStatusText('All files saved successfully.');
        if (globalJob.results) {
          setEtlReportResults(globalJob.results);
        }
        setCurrentStep('SUCCESS');
      }
    });
  }, [globalJob, currentStep]);

  // Real-time stopwatch timer during EXECUTING step
  useEffect(() => {
    if (currentStep !== 'EXECUTING') {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (!startTimeRef.current) {
      startTimeRef.current = globalJob?.startedAt || Date.now();
    }

    const tick = () => {
      const start = startTimeRef.current || globalJob?.startedAt || Date.now();
      const diff = ((Date.now() - start) / 1000).toFixed(1);
      setElapsedTimeSec(diff);
    };
    tick();

    const interval = setInterval(tick, 200);
    timerRef.current = interval;

    return () => {
      clearInterval(interval);
      timerRef.current = null;
    };
  }, [currentStep, globalJob?.startedAt]);

  const handleMappingChangeForActiveFile = useCallback((newMap) => {
    setFileMappings((prev) => {
      const current = prev[activeFileIndex] || {};
      const next = typeof newMap === 'function' ? newMap(current) : newMap;
      return { ...prev, [activeFileIndex]: { ...next } };
    });
  }, [activeFileIndex]);

  const handleNonIprConfigChangeForActiveFile = useCallback((newNonIpr) => {
    setNonIprMappings((prev) => {
      const current = prev[activeFileIndex] || {};
      const next = typeof newNonIpr === 'function' ? newNonIpr(current) : newNonIpr;
      return { ...prev, [activeFileIndex]: { ...next } };
    });
  }, [activeFileIndex]);

  const handleSheetReinspectedForActiveFile = useCallback((reinspected) => {
    if (!reinspected || !uploadPayload?.files?.[activeFileIndex]) return;
    const targetFile = uploadPayload.files[activeFileIndex];
    const sheetName = reinspected.selected_sheet || targetFile.selectedSheet;
    const newCols = reinspected.columns || [];
    const newLayout = reinspected.layout || null;
    const newDetails = reinspected.column_details || [];
    const newRawRows = reinspected.raw_rows || [];
    const newPreviewRows = reinspected.preview_rows || [];

    setUploadPayload((prev) => {
      if (!prev?.files) return prev;
      const updatedFiles = prev.files.map((f, idx) => {
        if (idx !== activeFileIndex) return f;
        return {
          ...f,
          selectedSheet: sheetName,
          headerRowOverride: newLayout?.header_row ?? f.headerRowOverride,
          headerDepthOverride: newLayout?.depth ?? f.headerDepthOverride,
          available_sheets_columns: {
            ...(f.available_sheets_columns || {}),
            [sheetName]: newCols,
          },
          inspectData: {
            ...(f.inspectData || {}),
            sheet_columns: {
              ...(f.inspectData?.sheet_columns || {}),
              [sheetName]: newCols,
            },
            sheet_layouts: {
              ...(f.inspectData?.sheet_layouts || {}),
              [sheetName]: newLayout,
            },
            sheet_column_details: {
              ...(f.inspectData?.sheet_column_details || {}),
              [sheetName]: newDetails,
            },
            sheet_raw_rows: {
              ...(f.inspectData?.sheet_raw_rows || {}),
              [sheetName]: newRawRows,
            },
            sheet_previews: {
              ...(f.inspectData?.sheet_previews || {}),
              [sheetName]: newPreviewRows,
            },
          },
        };
      });
      return { ...prev, files: updatedFiles };
    });

    const cleanCedant = String(uploadPayload?.cedant?.code || uploadPayload?.cedant?.name || '').toLowerCase();
    const activeCob = targetFile?.cob || uploadPayload?.cedant?.defaultCob || 'FIRE';
    const activeCat = targetFile?.category || 'PREMIUM';
    const schema = getIprSchema(activeCob, activeCat);
    const isFireClaim = String(activeCob).toUpperCase().includes('FIRE') && /claim|klaim/i.test(activeCat);
    const isFirePremium = String(activeCob).toUpperCase().includes('FIRE') && /premi|premium/i.test(activeCat);
    const schemaKey = isFireClaim ? 'FIRE_CLAIM' : isFirePremium ? 'FIRE_PREMIUM' : '';
    const rematched = autoMatchColumns(newCols, schema, cleanCedant, sheetName, schemaKey);

    setFileMappings((prev) => ({
      ...prev,
      [activeFileIndex]: {
        ...rematched,
        period: prev[activeFileIndex]?.period,
      },
    }));
    setNonIprMappings((prev) => ({
      ...prev,
      [activeFileIndex]: {},
    }));
  }, [activeFileIndex, uploadPayload]);

  const handleExecuteDatabaseETL = async (options = {}) => {
    const allowDuplicate = options.allowDuplicate || false;
    const prebuiltPayload = options.savedPayload || null;
    if (!uploadPayload?.files?.length) return;
    for (const [idx, file] of uploadPayload.files.entries()) {
      const available = new Set(file?.available_sheets_columns?.[file?.selectedSheet] || []);
      const selected = Object.entries(fileMappings[idx] || {}).filter(([field, source]) => field !== 'period' && source);
      const invalid = selected.find(([, source]) => !available.has(source));
      if (invalid) {
        setActiveFileIndex(idx);
        setErrorMessage(`Mapping for ${file.name} is invalid: column "${invalid[1]}" does not exist in the selected sheet. Please verify column mappings.`);
        return;
      }
    }
    setCurrentStep('EXECUTING');
    abortControllerRef.current = new AbortController();
    setErrorMessage('');
    setProgressPercent(0);
    setCompletedFiles(0);
    setProgressStatusText('Preparing files...');
    setElapsedTimeSec('0.0');

    startTimeRef.current = Date.now();
    setElapsedTimeSec('0.0');

    try {
      const formattedFiles = uploadPayload.files.map((file, idx) => {
        const rawSheetCols = file?.available_sheets_columns?.[file?.selectedSheet] || [];
        const dualPremi = detectDualCededPremiumColumns(rawSheetCols);
        const currentMapping = { ...(fileMappings[idx] || {}) };
        if (dualPremi.hasDualColumns && (
          currentMapping.ceded_premium_100 === dualPremi.qsSourceCol ||
          currentMapping.ceded_premium_100 === dualPremi.splSourceCol
        )) {
          delete currentMapping.ceded_premium_100;
        }
        const availableColumns = new Set(rawSheetCols);
        const mappedIprSources = new Set(Object.values(currentMapping));
        const activeAdditionalColumns = Object.fromEntries(
          Object.entries(nonIprMappings[idx] || {}).filter(([source, cfg]) =>
            cfg?.enabled === true && availableColumns.has(source) && !mappedIprSources.has(source)
          ),
        );
        if (dualPremi.hasDualColumns) {
          if (!mappedIprSources.has(dualPremi.qsSourceCol) && !activeAdditionalColumns[dualPremi.qsSourceCol]) {
            activeAdditionalColumns[dualPremi.qsSourceCol] = {
              enabled: true,
              dbField: 'premi_qs',
              sqlType: 'NUMERIC(28, 6)',
            };
          }
          if (!mappedIprSources.has(dualPremi.splSourceCol) && !activeAdditionalColumns[dualPremi.splSourceCol]) {
            activeAdditionalColumns[dualPremi.splSourceCol] = {
              enabled: true,
              dbField: 'premi_spl',
              sqlType: 'NUMERIC(28, 6)',
            };
          }
        }
        const rawPeriod = String(file.period || 'TW1').trim();
        const rawYear = String(file.receivedDate || new Date().getFullYear()).trim();
        const fallbackPeriod = /\b20\d{2}\b/.test(rawPeriod) ? rawPeriod : `${rawPeriod} ${rawYear}`;

        const rawCustomPeriod = String(currentMapping.period || fallbackPeriod).toUpperCase();
        const activeCustomPeriod = cleanPeriodName(rawCustomPeriod);

        const resolvedCob = String(file.cob || uploadPayload?.cedant?.defaultCob || 'fire').toLowerCase();
        const sheetName = file.selectedSheet || '';
        const sheetLayout = file?.inspectData?.sheet_layouts?.[sheetName] || null;
        const sheetDetails = file?.inspectData?.sheet_column_details?.[sheetName] || [];
        const detailIdxByName = new Map(sheetDetails.map((d) => [d.name, d.index]));

        const columnIndices = {};
        Object.entries(currentMapping).forEach(([field, srcCol]) => {
          if (field !== 'period' && srcCol && detailIdxByName.has(srcCol)) {
            columnIndices[field] = detailIdxByName.get(srcCol);
          }
        });
        const nonIprIndices = {};
        Object.keys(activeAdditionalColumns).forEach((srcCol) => {
          if (detailIdxByName.has(srcCol)) {
            nonIprIndices[srcCol] = detailIdxByName.get(srcCol);
          }
        });

        const resolvedHeaderRow = file.headerRowOverride !== undefined
          ? file.headerRowOverride
          : (sheetLayout?.header_row ?? null);
        const resolvedHeaderDepth = file.headerDepthOverride !== undefined
          ? file.headerDepthOverride
          : (sheetLayout?.depth ?? null);

        return {
          file_id: file.file_id,
          file_name: file.name || file.fileName || file.file_id,
          category: file.category || 'premi',
          cob: resolvedCob,
          period: activeCustomPeriod,
          received_date: rawYear,
          selected_sheet: sheetName,
          header_row: resolvedHeaderRow,
          header_depth: resolvedHeaderDepth,
          column_mapping: {
            ...currentMapping,
            period: activeCustomPeriod,
          },
          column_indices: Object.keys(columnIndices).length > 0 ? columnIndices : null,
          non_ipr_mapping: activeAdditionalColumns,
          non_ipr_indices: Object.keys(nonIprIndices).length > 0 ? nonIprIndices : null,
        };
      });

      const body = {
        cedant_code: uploadPayload.cedant?.code || 'CEDANT',
        cedant_name: uploadPayload.cedant?.name || uploadPayload.cedant?.code?.toUpperCase() || 'CEDANT',
        activity_title: uploadPayload.activityTitle || 'BATCH-ETL',
        user_id: user?.id || null,
        uploaded_by: user?.full_name || user?.username || user?.email || 'Administrator',
        user_role: user?.role || 'operator',
      };

      const fullPayload = prebuiltPayload
        ? {
            ...prebuiltPayload,
            allow_duplicate_period: true,
            replace_existing_period: replaceExistingPeriod,
          }
        : {
            ...body,
            files: formattedFiles,
            allow_duplicate_period: allowDuplicate,
            replace_existing_period: replaceExistingPeriod,
          };

      let startRes = null;
      try {
        startRes = await startJob(fullPayload, {
          cedantName: uploadPayload.cedant?.name || uploadPayload.cedant?.code,
          cob: formattedFiles[0]?.cob || 'FIRE',
          period: formattedFiles[0]?.period || '',
        });
      } catch (startErr) {
        const errDetail = startErr?.response?.data?.detail || startErr?.message || '';
        const isDup =
          startErr?.response?.status === 409 ||
          String(errDetail).toLowerCase().includes('sudah tersimpan') ||
          String(errDetail).toLowerCase().includes('sudah ada') ||
          String(errDetail).toLowerCase().includes('periode ganda');

        if (isDup) {
          if (timerRef.current) clearInterval(timerRef.current);
          setDuplicateModal({
            isOpen: true,
            message: typeof errDetail === 'string' ? errDetail : 'This period already exists in the system. Would you like to overwrite it?',
            payload: fullPayload,
          });
          setCurrentStep('MAPPING');
          return;
        }
        throw startErr;
      }

      const initialJobId = startRes?.job_id;
      if (!initialJobId) {
        throw new Error('Failed to initiate processing queue on server.');
      }

      setUploadPayload(null);
      setFileMappings({});
      setNonIprMappings({});
      setActiveFileIndex(0);
      try {
        sessionStorage.removeItem('etl_upload_widget_state');
        sessionStorage.removeItem('active_etl_job_id');
      } catch (e) { void e; }

      setIsSidebarBlocked(false);
      if (abortControllerRef.current) abortControllerRef.current = null;
      if (timerRef.current) clearInterval(timerRef.current);

      setCurrentStep('UPLOAD');
      setSuccessBanner(
        `Bordereau import for ${uploadPayload.cedant?.name || 'Partner'} (${formattedFiles.length} file${formattedFiles.length > 1 ? 's' : ''}) has been queued in the background. You can monitor live progress or upload new files immediately.`
      );
      return;
    } catch (err) {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsSidebarBlocked(false);
      abortControllerRef.current = null;

      const isCanceled =
        err?.name === 'CanceledError' ||
        err?.code === 'ERR_CANCELED' ||
        err?.message?.toLowerCase().includes('canceled') ||
        err?.message?.toLowerCase().includes('aborted');

      if (isCanceled) {
        setErrorMessage('Request interrupted. Please check Processing History before re-uploading as records may have already been saved.');
      } else {
        const detail = formatApiErrorMessage(err, 'Failed to save files. Please try again.');
        setErrorMessage(detail);
      }
      setCurrentStep('MAPPING');
    }
  };

  const handleAbortEtl = () => {
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    setCancelModalOpen(false);
    if (activeJobIdRef.current) {
      try {
        await cancelEtlJob(activeJobIdRef.current);
      } catch {
        // ignore
      }
      activeJobIdRef.current = null;
    }
    try {
      sessionStorage.removeItem('active_etl_job_id');
    } catch {
      // ignore
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsSidebarBlocked(false);
    setErrorMessage('File processing cancelled by user.');
    setCurrentStep('MAPPING');
  };

  const handleConfirmOverwrite = async () => {
    const payloadToRetry = duplicateModal.payload;
    setDuplicateModal({ isOpen: false, message: '', payload: null });
    if (!payloadToRetry) return;

    setProgressStatusText('Preparing data update...');
    try {
      await handleExecuteDatabaseETL({ allowDuplicate: true, savedPayload: payloadToRetry });
    } catch (e) {
      console.warn('[-] Overwrite retry failed:', e);
    }
  };

  const handleCancelOverwrite = () => {
    setDuplicateModal({ isOpen: false, message: '', payload: null });
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeJobIdRef.current && dismissJob) {
      dismissJob(activeJobIdRef.current);
      activeJobIdRef.current = null;
    }
    try { sessionStorage.removeItem('active_etl_job_id'); } catch (e) { void e; }
    setCurrentStep('MAPPING');
    setErrorMessage('');
  };

  useEffect(() => {
    return () => {
      setIsSidebarBlocked(false);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [setIsSidebarBlocked]);

  useEffect(() => {
    if (currentStep !== 'EXECUTING') return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Bordereau processing is currently running. Leaving this page may interrupt processing.';
      return e.returnValue;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [currentStep]);

  const handleApplyToAllFiles = (sourceMapping, sourceNonIprConfig) => {
    const updatedFileMappings = {};
    const updatedNonIprMappings = {};

    const { period: _ignoredPeriod, ...mappingWithoutPeriod } = sourceMapping;

    uploadPayload.files.forEach((file, idx) => {
      const existingMapping = fileMappings[idx] || {};
      const fileColumns = file?.available_sheets_columns?.[file?.selectedSheet] || [];

      const exactMapping = {};
      Object.entries(mappingWithoutPeriod).forEach(([field, source]) => {
        if (source && fileColumns.includes(source)) {
          exactMapping[field] = source;
        }
      });

      const rawPeriod = String(file.period || 'TW1').trim();
      const rawYear = String(file.receivedDate || new Date().getFullYear()).trim();
      const fallbackPeriod = /\b20\d{2}\b/.test(rawPeriod) ? rawPeriod : `${rawPeriod} ${rawYear}`;
      const fileOwnPeriod = cleanPeriodName(existingMapping.period || fallbackPeriod.toUpperCase());

      updatedFileMappings[idx] = {
        ...exactMapping,
        period: fileOwnPeriod,
      };

      updatedNonIprMappings[idx] = Object.fromEntries(
        Object.entries(sourceNonIprConfig || {})
          .filter(([source]) => fileColumns.includes(source))
          .map(([source, cfg]) => [source, {
            ...cfg,
            enabled: cfg?.enabled === true,
          }]),
      );
    });

    setFileMappings(updatedFileMappings);
    setNonIprMappings(updatedNonIprMappings);
  };

  const handleApplyNonIprToAllFiles = (sourceNonIprConfig) => {
    const updatedNonIprMappings = {};
    uploadPayload.files.forEach((file, idx) => {
      const fileColumns = file?.available_sheets_columns?.[file?.selectedSheet] || [];
      updatedNonIprMappings[idx] = Object.fromEntries(
        Object.entries(sourceNonIprConfig || {})
          .filter(([source]) => fileColumns.includes(source))
          .map(([source, cfg]) => [source, {
            ...cfg,
            enabled: cfg?.enabled === true,
          }]),
      );
    });
    setNonIprMappings(updatedNonIprMappings);
  };

  const activeFile = uploadPayload?.files?.[activeFileIndex] || null;
  const activeSourceColumns = activeFile?.available_sheets_columns?.[activeFile?.selectedSheet] || [];

  const batchSummary = useMemo(() => {
    if (!etlReportResults || !etlReportResults.length) return null;
    const totalFiles = etlReportResults.length;
    const totalRows = etlReportResults.reduce((acc, curr) => acc + (curr.total_rows_loaded || 0), 0);
    const hasFire = etlReportResults.some(r => String(r.table_name).includes('_fire'));
    const hasCredit = etlReportResults.some(r => String(r.table_name).includes('_credit') || String(r.table_name).includes('_kredit'));
    const cedantName = etlReportResults[0]?.cedant_name || uploadPayload?.cedant?.name || 'Cedant';
    const compCode = uploadPayload?.cedant?.comp_code || (uploadPayload?.cedant?.code && compCodeMap[uploadPayload.cedant.code]) || (etlReportResults[0]?.cedant_code) || '';

    return {
      totalFiles,
      totalRows,
      hasFire,
      hasCredit,
      cedantName,
      compCode,
    };
  }, [etlReportResults, uploadPayload, compCodeMap]);

  const handleDownloadBatchJson = () => {
    if (!etlReportResults) return;
    const exportData = {
      batch_id: `BATCH_${Date.now()}`,
      cedant: uploadPayload?.cedant?.name || 'Cedant',
      execution_timestamp: new Date().toISOString(),
      total_duration_sec: elapsedTimeSec,
      total_files: etlReportResults.length,
      total_rows: batchSummary?.totalRows || 0,
      files: etlReportResults,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    triggerBlobDownload(
      blob,
      `BATCH_IMPORT_REPORT_${(uploadPayload?.cedant?.code || 'CEDANT').toUpperCase()}_${Date.now()}.json`,
      'application/json'
    );
  };

  const activeStepOrder = currentStep === 'SUCCESS' ? 3 : WIZARD_STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-6 saas-page-enter">
      {/* Success Notification Banner for Background Processing */}
      {successBanner && (
        <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] border-l-4 border-l-[var(--color-valid)] rounded-[var(--radius-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)] saas-popover-enter">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[var(--color-valid-soft)] text-[var(--color-valid)] flex items-center justify-center shrink-0 border border-[var(--color-valid)]/20 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[var(--color-ink)]">
                  Import Queued
                </span>
                <Badge tone="valid" dot>Background Job</Badge>
              </div>
              <p className="text-xs text-[var(--color-ink-body)] mt-1 leading-relaxed">
                {successBanner}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <Button
              variant="secondary"
              size="xs"
              icon={ArrowRight}
              onClick={() => setIsRightOpen && setIsRightOpen(true)}
            >
              Activity Panel
            </Button>
            <button
              type="button"
              onClick={() => setSuccessBanner('')}
              className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
              title="Dismiss"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modern SaaS Connected Step Wizard Bar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] px-5 py-3.5 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
        {WIZARD_STEPS.map((step, idx) => {
          const isCurrent = currentStep === step.id;
          const isCompleted = activeStepOrder > idx;
          return (
            <div key={step.id} className="flex items-center gap-3 flex-1 min-w-[180px]">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 transition-all ${
                  isCompleted
                    ? 'bg-[var(--color-valid)] text-white'
                    : isCurrent
                      ? 'bg-[var(--color-brand)] text-white shadow-xs'
                      : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
              </span>
              <div className="min-w-0">
                <div
                  className={`text-xs font-semibold leading-tight ${
                    isCurrent || isCompleted ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'
                  }`}
                >
                  {step.label}
                </div>
                <div className="text-[11px] text-[var(--color-ink-muted)] truncate">
                  {step.subtitle}
                </div>
              </div>
              {idx < WIZARD_STEPS.length - 1 && (
                <div className="hidden md:block flex-1 h-px bg-[var(--color-line)] ml-2" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/25 rounded-[var(--radius-surface)] flex items-center justify-between gap-3 text-[var(--color-danger)] text-[length:var(--text-body-sm)]">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-[var(--color-danger)]" />
            <span>{typeof errorMessage === 'string' ? errorMessage : String(errorMessage)}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="text-[var(--color-danger)] hover:underline font-medium text-[length:var(--text-caption)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {currentStep === 'UPLOAD' && (
        <UploadWidget onNext={handleUploadComplete} />
      )}

      {currentStep === 'MAPPING' && activeFile && (
        <div className="space-y-6">
          {uploadPayload.files.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              {uploadPayload.files.map((f, idx) => {
                const isActive = activeFileIndex === idx;
                const fileMap = fileMappings[idx] || {};
                const currentSchema = getIprSchema(f.cob || 'FIRE', f.category || 'premi');
                const reqCols = currentSchema.filter((c) => c.required && c.dbField !== 'period');
                const isFileComplete = reqCols.length > 0 && reqCols.every((c) => Boolean(fileMap[c.dbField]));

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveFileIndex(idx)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)] shadow-xs'
                        : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-line)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface-sunken)]'
                    }`}
                  >
                    {String(f.name || '').toLowerCase().endsWith('.pdf') ? (
                      <FileText className={`w-3.5 h-3.5 ${isActive ? 'text-current' : 'text-rose-500'}`} />
                    ) : (
                      <FileSpreadsheet className={`w-3.5 h-3.5 ${isActive ? 'text-current' : 'text-[var(--color-brand)]'}`} />
                    )}
                    <span className="truncate max-w-[170px]">{f.name}</span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isFileComplete ? 'bg-[var(--color-valid)]' : 'bg-rose-500 animate-pulse'
                      }`}
                      title={isFileComplete ? 'Mandatory columns complete' : 'Mandatory columns pending'}
                    />
                    {f.file_id && (
                      <FileIdBadge
                        fileId={f.file_id}
                        variant={isActive ? 'invert' : 'default'}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <ColumnMapper
            fileItem={activeFile}
            cob={activeFile?.cob || 'FIRE'}
            category={activeFile?.category || 'premi'}
            cedantName={uploadPayload?.cedant?.name || uploadPayload?.cedant?.code}
            sourceColumns={activeSourceColumns}
            mapping={fileMappings[activeFileIndex] || {}}
            nonIprConfig={nonIprMappings[activeFileIndex] || {}}
            onMappingChange={handleMappingChangeForActiveFile}
            onNonIprConfigChange={handleNonIprConfigChangeForActiveFile}
            onSheetReinspected={handleSheetReinspectedForActiveFile}
            onApplyToAllFiles={uploadPayload.files.length > 1 ? handleApplyToAllFiles : null}
            onApplyNonIprToAllFiles={uploadPayload.files.length > 1 ? handleApplyNonIprToAllFiles : null}
          />

          <div className="flex items-center justify-between pt-3">
            <Button
              variant="secondary"
              onClick={() => setCurrentStep('UPLOAD')}
              icon={ArrowLeft}
            >
              Back to Upload
            </Button>

            <Button
              variant="primary"
              onClick={handleExecuteDatabaseETL}
              icon={ArrowRight}
            >
              Save Data
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: EXECUTING */}
      {currentStep === 'EXECUTING' && (
        <div className="bg-[var(--color-surface)] p-6 md:p-8 rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-card)] space-y-6 max-w-2xl mx-auto saas-page-enter">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center mx-auto border border-[var(--color-brand-line)]">
              <LoaderCircle className="w-7 h-7 animate-spin" aria-hidden="true" />
            </div>
            <h2 className="text-[length:var(--text-title)] font-bold text-[var(--color-ink)] tracking-tight">
              Processing Bordereau Data
            </h2>
            <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] max-w-md mx-auto">
              Validating and saving records to the bordereau repository. Please wait until all files finish.
            </p>

            <div className="pt-2">
              <div className="inline-flex items-center gap-2 text-[var(--color-ink-muted)] text-[length:var(--text-caption)] tabular-nums">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>Elapsed time: {(elapsedSec && elapsedSec !== '0.0') ? elapsedSec : elapsedTimeSec}s</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[length:var(--text-caption)] font-semibold">
              <span className="text-[var(--color-ink)]" role="status" aria-live="polite">{progressStatusText}</span>
              <span className="text-[var(--color-brand)] text-[length:var(--text-body-sm)] tabular-nums">
                {completedFiles} of {uploadPayload?.files?.length || 0} files completed
              </span>
            </div>

            <div
              className="relative w-full h-2 bg-[var(--color-surface-sunken)] rounded-full overflow-hidden"
              role="progressbar"
              aria-label="Files processing completed"
              aria-valuenow={completedFiles}
              aria-valuemin={0}
              aria-valuemax={uploadPayload?.files?.length || 1}
            >
              <div
                className="h-full bg-[var(--color-brand)] rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
              {progressPercent < 100 && (
                <div className="absolute top-0 h-full overflow-hidden" style={{ left: `${progressPercent}%`, width: `${100 - progressPercent}%` }} aria-hidden="true">
                  <span className="bordero-progress-sweep" />
                </div>
              )}
            </div>
          </div>

          {/* Real-time file processing queue with File ID badges */}
          {uploadPayload?.files && uploadPayload.files.length > 0 && (
            <div className="p-3.5 bg-[var(--color-surface-sunken)]/70 rounded-[var(--radius-surface)] border border-[var(--color-line)] space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Files in Processing Queue
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto sidebar-scroll">
                {uploadPayload.files.map((f, idx) => {
                  const isDone = idx < completedFiles;
                  const isCurrent = idx === completedFiles;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate font-medium text-[var(--color-ink)] max-w-[280px]" title={f.name}>
                          {f.name}
                        </span>
                        {f.file_id && <FileIdBadge fileId={f.file_id} />}
                      </div>
                      <span className="text-[11px] shrink-0">
                        {isDone ? (
                          <Badge tone="valid" dot>Loaded</Badge>
                        ) : isCurrent ? (
                          <span className="text-[var(--color-brand)] font-semibold flex items-center gap-1">
                            <LoaderCircle className="w-3 h-3 animate-spin text-[var(--color-brand)]" />
                            Processing...
                          </span>
                        ) : (
                          <Badge tone="neutral">Queued</Badge>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--color-line)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
              You can monitor progress here or navigate freely while processing continues.
            </p>

            <Button
              variant="danger"
              size="md"
              onClick={handleAbortEtl}
              icon={XCircle}
              data-testid="btn-abort-etl"
            >
              Cancel Processing
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4: SUCCESS CONSOLIDATED BATCH REPORT */}
      {currentStep === 'SUCCESS' && batchSummary && (
        <div className="bg-[var(--color-surface)] p-6 md:p-8 rounded-[var(--radius-surface)] border border-[var(--color-line)] space-y-6 shadow-[var(--shadow-card)] saas-page-enter">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--color-line)] pb-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 mt-0.5 text-[var(--color-valid)] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-[length:var(--text-title)] font-bold tracking-tight text-[var(--color-ink)]">Bordereau Data Saved</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {batchSummary.compCode && (
                    <span className="font-mono text-xs uppercase tracking-wider font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] px-2 py-0.5 rounded-[var(--radius-control)] border border-[var(--color-brand-line)]">
                      {batchSummary.compCode}
                    </span>
                  )}
                  <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                    All {batchSummary.totalFiles} files from {batchSummary.cedantName} processed successfully.
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[length:var(--text-caption)] text-[var(--color-ink-muted)] shrink-0 tabular-nums">
              <Clock className="w-4 h-4 text-[var(--color-ink-muted)]" />
              <span>Execution time: {elapsedTimeSec}s</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-3 border-b border-[var(--color-line)] pb-5">
            <div className="flex items-baseline gap-2">
              <span className="text-[length:var(--text-title)] font-bold text-[var(--color-ink)] tabular-nums">{batchSummary.totalFiles}</span>
              <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">files completed</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[length:var(--text-title)] font-bold text-[var(--color-ink)] tabular-nums">{batchSummary.totalRows.toLocaleString('en-US')}</span>
              <span className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">rows loaded</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--color-brand)]" /> File Execution Details
              </h3>
            </div>

            <Table containerClassName="border border-[var(--color-line)] rounded-[var(--radius-surface)]">
              <TableHeader>
                <TableRow>
                  <TableHead>File Name</TableHead>
                  <TableHead>Dataset</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead align="center">IPR Columns</TableHead>
                  <TableHead align="center">Additional Columns</TableHead>
                  <TableHead numeric>Rows Loaded</TableHead>
                  <TableHead numeric>Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {etlReportResults.map((r, i) => {
                  const targetFileName = uploadPayload?.files?.[i]?.name || r.file_name || 'Bordereau Document';
                  const targetFileId = r.file_id || uploadPayload?.files?.[i]?.file_id;
                  return (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-[var(--color-ink)] font-medium">
                        <div className="flex items-center gap-2">
                          <span className="truncate max-w-[220px]" title={targetFileName}>
                            {targetFileName}
                          </span>
                          {targetFileId && <FileIdBadge fileId={targetFileId} />}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-[var(--color-brand)] font-semibold">{r.table_name}</TableCell>
                      <TableCell className="font-mono text-[var(--color-ink)] font-semibold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{r.period}</span>
                          {r.archived_version?.version_no && (
                            <Badge
                              tone="valid"
                              title={`Previous period archived as ${formatVersionLabel(r.archived_version)}`}
                            >
                              Archived {formatVersionLabel(r.archived_version)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell align="center">
                        <Badge tone="valid">
                          {r.ipr_mapped_count}
                        </Badge>
                      </TableCell>
                      <TableCell align="center">
                        <Badge tone="neutral">
                          {r.non_ipr_added_count}
                        </Badge>
                      </TableCell>
                      <TableCell numeric className="font-mono text-[var(--color-ink)] font-semibold">
                        {r.total_rows_loaded?.toLocaleString('en-US')}
                      </TableCell>
                      <TableCell numeric className="font-mono text-[var(--color-ink-muted)]">
                        {r.duration_ms ? `${r.duration_ms} ms` : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[var(--color-line)]">
            <Button
              variant="secondary"
              onClick={handleDownloadBatchJson}
              icon={Download}
            >
              Download Report (JSON)
            </Button>

            <div className="flex items-center gap-3">
              {batchSummary.hasFire && (
                <Button
                  variant="secondary"
                  onClick={() => navigate('/form/form-fire')}
                  icon={Flame}
                >
                  View Fire Data
                </Button>
              )}

              {batchSummary.hasCredit && (
                <Button
                  variant="secondary"
                  onClick={() => navigate('/form/form-kredit')}
                  icon={CreditCard}
                >
                  View Credit Data
                </Button>
              )}

              <Button
                variant="primary"
                onClick={() => setCurrentStep('UPLOAD')}
              >
                Upload New Files
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Built-in Modal: Duplicate Period Overwrite Confirmation */}
      <Modal
        open={duplicateModal.isOpen}
        onClose={handleCancelOverwrite}
        title="Existing Period Detected"
        description="Confirm data update for this reporting period"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button variant="secondary" onClick={handleCancelOverwrite}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmOverwrite}>
              Yes, Overwrite Data
            </Button>
          </div>
        }
      >
        <div className="space-y-3 py-2 text-[length:var(--text-body-sm)] text-[var(--color-ink)]">
          <div className="p-3 bg-[var(--color-warning-soft)] border border-[var(--color-warning)]/25 rounded-[var(--radius-control)] text-[var(--color-warning)] font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {duplicateModal.message || 'Data for this period has already been loaded.'}
            </p>
          </div>
          <div className="p-3 bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/25 rounded-[var(--radius-control)] text-xs text-[var(--color-ink)] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--color-valid)]" />
            <p className="leading-relaxed">
              <strong className="text-[var(--color-valid)]">Automatic Version Protection:</strong> Existing records for this period will not be lost — a complete snapshot is automatically saved to <strong>Version History</strong> so you can inspect, export to Excel/CSV, or restore it at any time.
            </p>
          </div>
          <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
            Selecting <strong>&quot;Yes, Overwrite Data&quot;</strong> will archive the previous period snapshot and update the active dataset with the files you are uploading.
          </p>
        </div>
      </Modal>

      {/* Built-in Modal: Cancel Job Confirmation */}
      <Modal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Confirm Cancellation"
        description="Stop background file processing"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setCancelModalOpen(false)}>
              Continue Processing
            </Button>
            <Button variant="danger" onClick={handleConfirmCancel}>
              Yes, Cancel
            </Button>
          </div>
        }
      >
        <p className="py-2 text-[length:var(--text-body-sm)] text-[var(--color-ink)] leading-relaxed">
          Are you sure you want to cancel processing? Unfinished files will not be committed to the repository.
        </p>
      </Modal>
    </div>
  );
}
