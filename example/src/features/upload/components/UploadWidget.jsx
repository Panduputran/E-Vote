import { useState, useRef, useEffect, useMemo } from "react";
import { Search, X, UploadCloud, ArrowRight, FolderKanban, Layers, FileSpreadsheet, Clock, Calendar, AlertCircle } from "lucide-react";
import { COB_LIST, YEAR_LIST, QUARTER_OPTIONS, MONTH_OPTIONS } from "../../../constants/data";
import { useCedants } from "../../../hooks/useCedants";
import { inspectFile } from "../../../api/borderoApi";
import {
  detectPeriodAndYear,
  detectCobFromSheet,
  detectCategory,
} from "../../../utils/fileUtils";
import FileQueueItem from "./FileQueueItem";
import { Button, DropdownSelect } from "../../../components/ui";
import { formatApiErrorMessage } from "../../../utils/apiClient";
import { useSettings } from "../../../context/SettingsContext";

const SESSION_KEY = "etl_upload_widget_state";

export default function UploadWidget({
  onNext,
  uploadMode = "batch",
  setUploadMode,
}) {
  const [selectedCedant, setSelectedCedant] = useState(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    return saved ? JSON.parse(saved).selectedCedant : null;
  });

  const [uploadError, setUploadError] = useState(null);

  // User Settings preferences
  const { replaceExistingPeriod, setReplaceExistingPeriod, defaultPeriodFormat } = useSettings();

  // Browser File objects cannot be restored from JSON after a reload.
  const [files, setFiles] = useState([]);

  const [globalPeriodType, setGlobalPeriodType] = useState(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.globalPeriodType) return parsed.globalPeriodType;
      } catch {
        // ignore
      }
    }
    return defaultPeriodFormat || "quarterly";
  });

  const [globalCategory, setGlobalCategory] = useState("");
  const [globalCob, setGlobalCob] = useState("");
  const [globalSelectedSheet, setGlobalSelectedSheet] = useState("");
  const [globalPeriod, setGlobalPeriod] = useState("");
  const [globalYear, setGlobalYear] = useState("");

  const [cedantSearchQuery, setCedantSearchQuery] = useState("");
  const [isCedantDropdownOpen, setIsCedantDropdownOpen] = useState(false);

  const cedantWrapperRef = useRef(null);
  const fileInputRef = useRef(null);

  // Centralized Cedants & Comp Codes dari ClickHouse DB dengan auto-cache & instant fallback
  const { cedants: unifiedCedants, compCodeMap } = useCedants();

  useEffect(() => {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ selectedCedant, globalPeriodType }),
    );
  }, [selectedCedant, globalPeriodType]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        cedantWrapperRef.current &&
        !cedantWrapperRef.current.contains(e.target)
      ) {
        setIsCedantDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCedants = useMemo(() => {
    if (!cedantSearchQuery) return unifiedCedants;
    const q = cedantSearchQuery.toLowerCase();
    return unifiedCedants.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.searchAliases?.some((alias) => alias.toLowerCase().includes(q)) ||
        (compCodeMap[c.code] || c.comp_code || '').toLowerCase().includes(q),
    );
  }, [cedantSearchQuery, unifiedCedants, compCodeMap]);

  const uniqueAvailableSheets = useMemo(() => {
    const map = new Map();
    files.forEach((f) => {
      (f.available_cobs || []).forEach((c) => {
        if (
          c.sheetName &&
          c.sheetName !== "CSV_DATA" &&
          c.sheetName !== "PDF_DATA" &&
          !map.has(c.sheetName)
        ) {
          map.set(c.sheetName, c);
        }
      });
    });
    return Array.from(map.values());
  }, [files]);

  const isFormValid = useMemo(() => {
    if (!selectedCedant) return false;
    if (files.length === 0) return false;
    return files.every(
      (f) =>
        f.category &&
        f.period &&
        f.receivedDate &&
        !f.isInspecting &&
        !f.error &&
        f.file_id &&
        f.selectedSheet &&
        (f.available_sheets_columns?.[f.selectedSheet] || []).some((column) => !String(column).startsWith('unnamed_')),
    );
  }, [selectedCedant, files]);

  const handleAddFiles = async (newFileList) => {
    const addedFiles = Array.from(newFileList).filter((f) => {
      const lower = String(f.name || "").toLowerCase();
      return (
        lower.endsWith(".xlsx") ||
        lower.endsWith(".xls") ||
        lower.endsWith(".csv") ||
        lower.endsWith(".pdf")
      );
    });

    if (addedFiles.length === 0) {
      setUploadError("Only .xlsx, .xls, .csv, or .pdf files are supported.");
      return;
    }
    setUploadError(null);

    const defaultCob = selectedCedant ? selectedCedant.defaultCob : "FIRE";

    const preparedQueue = addedFiles.map((file, idx) => {
      const { period, year } = detectPeriodAndYear(
        file.name,
        globalPeriodType === "monthly" ? "M" : "Q",
      );
      const category = detectCategory(file.name);
      const lowerFileName = file.name.toLowerCase();
      const isCsv = lowerFileName.endsWith(".csv");
      const isPdf = lowerFileName.endsWith(".pdf");

      return {
        id: `${file.name}-${Date.now()}-${idx}`,
        rawFile: file,
        name: file.name,
        size: file.size,
        category: category,
        cob: defaultCob,
        selectedSheet: isCsv ? "CSV_DATA" : isPdf ? "PDF_DATA" : "",
        period: period,
        receivedDate: year,
        isInspecting: true,
        inspectData: null,
        available_sheets: isCsv ? ["CSV_DATA"] : isPdf ? ["PDF_DATA"] : [],
        available_cobs: [],
        file_id: null,
        error: null,
      };
    });

    setFiles((prev) => [...prev, ...preparedQueue]);

    for (let i = 0; i < preparedQueue.length; i++) {
      const item = preparedQueue[i];

      try {
        const res = await inspectFile(
          item.rawFile,
          item.category || "premi",
          selectedCedant?.code || "general"
        );
        if (res.status === "success") {
          const inspectData = res.data || res;
          const inspectedSheets =
            inspectData.available_sheets || inspectData.sheets || [];
          const sheetColumns = inspectData.sheet_columns || {};
          const nonemptySheets = inspectedSheets.filter((s) =>
            (sheetColumns[s] || []).some((column) => !String(column).startsWith('unnamed_')),
          );
          if (!inspectData.file_id || nonemptySheets.length === 0) {
            throw new Error('No columns found in this file. Please check sheets and header format.');
          }

          const dataSheets = nonemptySheets.filter((s) =>
            !/\b(master|summary|form|template|readme|instruction)\b/i.test(s),
          );
          const candidateSheets = dataSheets.length ? dataSheets : nonemptySheets;
          const matchingCobSheet = candidateSheets.find((s) =>
            detectCobFromSheet(s, '__UNKNOWN__') === defaultCob,
          );
          const matchedSheet =
            matchingCobSheet ||
            (candidateSheets.includes(inspectData.default_sheet) && inspectData.default_sheet) ||
            candidateSheets[0];
          const detectedCob = detectCobFromSheet(matchedSheet, defaultCob);

          const available_cobs = nonemptySheets.map((s) => ({
            sheetName: s,
            cobCode: detectCobFromSheet(s, defaultCob),
          }));

          setFiles((prev) => {
            return prev.map((queuedFile) => queuedFile.id === item.id ? {
                ...queuedFile,
                isInspecting: false,
                inspectData: inspectData,
                available_sheets: inspectedSheets,
                available_sheets_columns: sheetColumns,
                available_cobs: available_cobs,
                selectedSheet: matchedSheet,
                cob: detectedCob,
                file_id: inspectData.file_id || res.file_id,
                error: null,
              } : queuedFile);
          });
        } else {
          throw new Error('Failed to parse file structure.');
        }
      } catch (err) {
        console.error("[-] Inspect failed for file:", item.name, err);
        const errMsg = formatApiErrorMessage(err, "Inspection failed");
        setFiles((prev) => {
          return prev.map((queuedFile) => queuedFile.id === item.id ? {
              ...queuedFile,
              isInspecting: false,
              error: errMsg,
            } : queuedFile);
        });
      }
    }
  };

  const handleUpdateFileField = (index, field, value) => {
    setFiles((prev) => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], [field]: value };
        if (field === 'selectedSheet') {
          const detected = detectCobFromSheet(value, '');
          if (detected) {
            updated[index].cob = detected;
          }
        } else if (field === 'cob') {
          const matchingSheet = (updated[index].available_sheets || []).find((s) => {
            const cobFromSheet = detectCobFromSheet(s, '');
            return cobFromSheet && cobFromSheet.toUpperCase() === String(value).toUpperCase();
          });
          if (matchingSheet) {
            updated[index].selectedSheet = matchingSheet;
          }
        }
      }
      return updated;
    });
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearAll = () => {
    setFiles([]);
    sessionStorage.removeItem(SESSION_KEY);
  };

  const handleApplyAllCategory = () => {
    if (!globalCategory) return;
    setFiles((prev) =>
      prev.map((f) => ({ ...f, category: globalCategory })),
    );
  };

  const handleApplyAllCob = () => {
    if (!globalCob) return;
    setFiles((prev) =>
      prev.map((f) => ({ ...f, cob: globalCob })),
    );
  };

  const handleApplyAllSheet = () => {
    if (!globalSelectedSheet) return;
    setFiles((prev) =>
      prev.map((f) => (f.available_cobs?.some((item) => item.sheetName === globalSelectedSheet)
        ? { ...f, selectedSheet: globalSelectedSheet, cob: detectCobFromSheet(globalSelectedSheet, selectedCedant?.defaultCob || 'FIRE') }
        : f)),
    );
  };

  const handleApplyAllPeriod = () => {
    if (!globalPeriod) return;
    setFiles((prev) =>
      prev.map((f) => ({ ...f, period: globalPeriod })),
    );
  };

  const handleApplyAllYear = () => {
    if (!globalYear) return;
    setFiles((prev) =>
      prev.map((f) => ({ ...f, receivedDate: globalYear })),
    );
  };

  const handleGlobalPeriodTypeChange = (newType) => {
    setGlobalPeriodType(newType);
    setFiles((prev) =>
      prev.map((f) => {
        const { period, year } = detectPeriodAndYear(
          f.name,
          newType === "monthly" ? "M" : "Q",
        );
        return { ...f, period, receivedDate: year };
      }),
    );
  };

  const prevDefaultFormatRef = useRef(defaultPeriodFormat);
  useEffect(() => {
    if (defaultPeriodFormat && prevDefaultFormatRef.current !== defaultPeriodFormat) {
      prevDefaultFormatRef.current = defaultPeriodFormat;
      queueMicrotask(() => {
        handleGlobalPeriodTypeChange(defaultPeriodFormat);
      });
    }
  }, [defaultPeriodFormat]);

  const handleProceedToMapping = () => {
    if (!isFormValid) return;

    const fileList = files.map((f) => ({
      id: f.id,
      rawFile: f.rawFile,
      name: f.name,
      size: f.size,
      file_id: f.file_id,
      category: f.category,
      cob: (f.cob || selectedCedant?.defaultCob || "FIRE").toUpperCase(),
      selectedSheet: f.selectedSheet,
      available_sheets: f.available_sheets || [],
      available_sheets_columns:
        f.available_sheets_columns || f.inspectData?.sheet_columns || {},
      period: f.period,
      receivedDate: f.receivedDate,
      inspectData: f.inspectData,
    }));

    const payload = {
      selectedCedant,
      cedant: selectedCedant,
      globalPeriodType,
      files: fileList,
      queue: fileList,
    };

    sessionStorage.removeItem(SESSION_KEY);
    setFiles([]);
    setSelectedCedant(null);
    setGlobalCategory("");
    setGlobalCob("");
    setGlobalSelectedSheet("");

    if (onNext) {
      onNext(payload);
    }
  };

  const BATCH_CATEGORY_OPTIONS = useMemo(
    () => [
      { value: "premi", label: "Premium", color: "#3B82F6" },
      { value: "claim", label: "Claim", color: "#17365D" },
    ],
    []
  );

  const batchCobOptions = useMemo(
    () =>
      COB_LIST.map((c) => ({
        value: c.code,
        label: c.label,
        code: c.code,
        color: c.color,
        faIcon: c.faIcon,
      })),
    []
  );

  const batchSheetOptions = useMemo(
    () =>
      uniqueAvailableSheets.map((item) => ({
        value: item.sheetName,
        label: item.sheetName,
        color: "#10B981",
      })),
    [uniqueAvailableSheets]
  );

  const batchPeriodOptions = useMemo(() => {
    const raw =
      globalPeriodType === "monthly" ? MONTH_OPTIONS : QUARTER_OPTIONS;
    return raw.map((opt) => ({
      value: opt.value,
      label: opt.label,
      color: "#F59E0B",
    }));
  }, [globalPeriodType]);

  const batchYearOptions = useMemo(
    () =>
      YEAR_LIST.map((y) => ({
        value: y,
        label: String(y),
        color: "#6366F1",
      })),
    []
  );

  const selectedCompCode = useMemo(() => {
    if (!selectedCedant) return '';
    return compCodeMap[selectedCedant.code] || selectedCedant.comp_code || '';
  }, [selectedCedant, compCodeMap]);

  return (
    <div className="bg-[var(--color-surface)] p-5 sm:p-6 rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-card)] w-full space-y-6 text-[length:var(--text-body)]">
      {/* Header: Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[var(--color-line)] gap-2">
        <div>
          <h2 className="text-[length:var(--text-title)] font-bold text-[var(--color-ink)] tracking-tight">
            Upload Bordereau Files
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
            Select cedant insurance partner and upload bordereau files for column verification.
          </p>
        </div>

        {setUploadMode && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setUploadMode(uploadMode === "batch" ? "single" : "batch")
            }
          >
            Mode: {uploadMode === "batch" ? "Batch" : "Single"}
          </Button>
        )}
      </div>

      {/* Top Configuration: Cedant Picker & Status (Clean section with subtle divider) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pb-5 border-b border-[var(--color-line)]">
        {/* Cedant Selector */}
        <div className="lg:col-span-7 relative" ref={cedantWrapperRef}>
          <label className="block font-bold text-[var(--color-ink)] mb-1 text-xs">
            Insurance Company <span className="text-[var(--color-danger)]">*</span>
          </label>
          <div className="relative flex items-center bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] focus-within:border-[var(--color-brand)] focus-within:bg-[var(--color-surface)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/15 transition-all">
            <Search className="w-4 h-4 text-[var(--color-ink-muted)] ml-3 shrink-0" />
            {selectedCedant && (
              <span className="ml-2 font-mono text-xs uppercase tracking-wider font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] px-2 py-0.5 rounded-[var(--radius-control)] shrink-0">
                {selectedCompCode || selectedCedant.code.toUpperCase()}
              </span>
            )}
            <input
              type="text"
              placeholder={
                selectedCedant
                  ? selectedCedant.name
                  : "Search company name or code..."
              }
              value={selectedCedant ? selectedCedant.name : cedantSearchQuery}
              onChange={(e) => {
                setCedantSearchQuery(e.target.value);
                if (selectedCedant) setSelectedCedant(null);
                setIsCedantDropdownOpen(true);
              }}
              onFocus={() => setIsCedantDropdownOpen(true)}
              className="w-full py-2 px-3 bg-transparent text-xs sm:text-sm font-medium text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] outline-none"
            />
            {(selectedCedant || cedantSearchQuery) && (
              <button
                type="button"
                aria-label="Clear insurance company selection"
                onClick={() => {
                  setSelectedCedant(null);
                  setCedantSearchQuery("");
                  handleClearAll();
                }}
                className="mr-3 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isCedantDropdownOpen && (
            <div className="absolute left-0 right-0 mt-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] z-30 max-h-56 overflow-y-auto p-1 saas-popover-enter scrollbar-none">
              {filteredCedants.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-[var(--color-ink-muted)] italic">
                  No insurance company found.
                </div>
              ) : filteredCedants.map((cedant) => {
                const resolvedCompCode = compCodeMap[cedant.code] || cedant.comp_code || '';
                return (
                  <button
                    key={cedant.code}
                    type="button"
                    onClick={() => {
                      setSelectedCedant(cedant);
                      setUploadError(null);
                      setIsCedantDropdownOpen(false);
                      setCedantSearchQuery("");
                    }}
                    className={`w-full text-left px-3 py-2 rounded-[var(--radius-control)] text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      selectedCedant?.code === cedant.code
                        ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-bold"
                        : "hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs uppercase tracking-wider font-semibold px-2 py-0.5 rounded-[var(--radius-control)] border shrink-0 bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]">
                        {resolvedCompCode || 'N/A'}
                      </span>
                      <span className="truncate font-sans font-medium text-sm text-[var(--color-ink)]">{cedant.name}</span>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] font-bold shrink-0 ml-2">
                      {cedant.defaultCob}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pipeline Status Pill */}
        <div className="lg:col-span-5 flex items-center lg:justify-end self-end h-[38px]">
          {selectedCedant ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 h-[38px] rounded-[var(--radius-control)] text-xs bg-[var(--color-surface)] border border-[var(--color-line)] shadow-2xs transition-all">
              <span className="w-2 h-2 rounded-full bg-[var(--color-valid)] shrink-0 animate-pulse" />
              <span className="font-semibold text-[var(--color-ink)]">Ready for Upload</span>
              <span className="text-[var(--color-line-strong)] text-[10px]">•</span>
              <span className="text-[var(--color-ink-muted)] font-mono text-[11px]">IPR Auto-Harmonization Active</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 h-[38px] rounded-[var(--radius-control)] text-xs text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[var(--color-line-strong)] shrink-0" />
              <span className="font-medium text-xs">Awaiting Partner Selection</span>
            </div>
          )}
        </div>
      </div>

      {/* Accessible Inline Feedback Alert (UX-08) */}
      {uploadError && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-[var(--radius-surface)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)] text-xs font-semibold animate-in fade-in duration-150"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--color-danger)]" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="p-1 hover:bg-[var(--color-danger)]/15 rounded text-[var(--color-danger)] cursor-pointer transition-colors"
            aria-label="Dismiss error notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modern Breathable Dropzone (No redundant nested card) */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload bordereau files"
        aria-disabled={!selectedCedant}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!selectedCedant) {
            setUploadError("Please select an insurance company first.");
            return;
          }
          if (e.dataTransfer.files) handleAddFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!selectedCedant) {
            setUploadError("Please select an insurance company first.");
            return;
          }
          fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!selectedCedant) {
              setUploadError("Please select an insurance company first.");
              return;
            }
            fileInputRef.current?.click();
          }
        }}
        className={`border-2 border-dashed rounded-[var(--radius-surface)] p-8 flex flex-col items-center justify-center transition-all focus:outline-hidden focus:ring-2 focus:ring-[var(--color-brand)] focus:ring-offset-2 ${
          !selectedCedant
            ? "border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 opacity-60 cursor-not-allowed"
            : "border-[var(--color-line-strong)]/50 hover:border-[var(--color-brand)] bg-[var(--color-surface-sunken)]/25 hover:bg-[var(--color-brand-soft)]/15 cursor-pointer group"
        }`}
      >
        <input
          type="file"
          multiple={uploadMode === "batch"}
          ref={fileInputRef}
          disabled={!selectedCedant}
          accept=".xlsx,.xls,.csv,.pdf,.CSV,.XLSX,.XLS,.PDF"
          onChange={(e) => {
            if (e.target.files) handleAddFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
          <UploadCloud className="w-5 h-5" />
        </div>
        <p className="font-bold text-xs sm:text-sm text-[var(--color-ink)] text-center">
          {!selectedCedant
            ? "Please select an insurance company first"
            : "Drag & drop bordereau Excel, CSV, or PDF files here"}
        </p>
        <span className="mt-1 text-[11px] font-mono text-[var(--color-ink-muted)]">
          Maximum 50MB per file (.xlsx, .xls, .csv, .pdf)
        </span>
      </div>

      {/* File Queue & Controls Section (Clean flow without box-in-box nesting) */}
      <div className="space-y-4 pt-1">
        {/* Queue Header Row: Left side has Period Format & Period Mode side-by-side | Right side has File Queue & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
          {/* Left: Period Format & Period Mode Side-by-Side */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            {/* Period Format */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                Period Format:
              </span>
              <div className="flex bg-[var(--color-surface-sunken)] p-0.5 rounded-[var(--radius-control)] border border-[var(--color-line)]">
                <button
                  type="button"
                  onClick={() => handleGlobalPeriodTypeChange("quarterly")}
                  className={`px-2.5 py-1 text-xs font-bold rounded-[calc(var(--radius-control)-2px)] transition-all cursor-pointer ${
                    globalPeriodType === "quarterly"
                      ? "bg-[var(--color-surface)] text-[var(--color-brand)] shadow-2xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Quarterly
                </button>
                <button
                  type="button"
                  onClick={() => handleGlobalPeriodTypeChange("monthly")}
                  className={`px-2.5 py-1 text-xs font-bold rounded-[calc(var(--radius-control)-2px)] transition-all cursor-pointer ${
                    globalPeriodType === "monthly"
                      ? "bg-[var(--color-surface)] text-[var(--color-brand)] shadow-2xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            {/* Period Mode */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                Period Mode:
              </span>
              <div className="flex bg-[var(--color-surface-sunken)] p-0.5 rounded-[var(--radius-control)] border border-[var(--color-line)]">
                <button
                  type="button"
                  onClick={() => setReplaceExistingPeriod(true)}
                  title="Overwrite (Auto-Versioned): Existing period rows are archived into Version History before loading the new file"
                  className={`px-2.5 py-1 text-xs font-bold rounded-[calc(var(--radius-control)-2px)] transition-all cursor-pointer ${
                    replaceExistingPeriod
                      ? "bg-[var(--color-surface)] text-rose-600 dark:text-rose-400 shadow-2xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Overwrite
                </button>
                <button
                  type="button"
                  onClick={() => setReplaceExistingPeriod(false)}
                  title="Append: Retain existing data and append new records to the period"
                  className={`px-2.5 py-1 text-xs font-bold rounded-[calc(var(--radius-control)-2px)] transition-all cursor-pointer ${
                    !replaceExistingPeriod
                      ? "bg-[var(--color-surface)] text-[var(--color-valid)] shadow-2xs"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Append
                </button>
              </div>
            </div>
          </div>

          {/* Right: File Queue count & validation status */}
          <div className="flex items-center gap-2.5">
            <h4 className="text-xs font-bold text-[var(--color-ink)] uppercase tracking-wider">
              File Queue ({files.length})
            </h4>
            <span
              className={`text-xs font-semibold ${isFormValid ? "text-[var(--color-valid)]" : "text-[var(--color-warning)]"}`}
            >
              {files.length === 0
                ? ""
                : isFormValid
                  ? "✓ Ready to Process"
                  : "* Incomplete Attributes"}
            </span>
          </div>
        </div>

        {/* Dedicated Batch Apply Toolbar Row using DropdownSelect (ETL History Design System) */}
        {files.length > 1 && (
          <div className="flex flex-wrap items-center gap-2.5 py-2 px-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)]/70 text-xs animate-in fade-in duration-150">
            <span className="font-bold text-[var(--color-ink-muted)] uppercase tracking-wider text-[10px] shrink-0">
              Apply to All:
            </span>

            {/* Batch Category */}
            <div className="flex items-center gap-1">
              <DropdownSelect
                value={globalCategory}
                onChange={setGlobalCategory}
                options={BATCH_CATEGORY_OPTIONS}
                icon={FolderKanban}
                searchable={false}
                placeholder="Category..."
                className="w-32 h-8 text-xs font-semibold"
              />
              <button
                type="button"
                onClick={handleApplyAllCategory}
                disabled={!globalCategory}
                className="h-8 px-2.5 bg-[var(--color-brand)] text-white text-[11px] font-bold rounded-[var(--radius-control)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)] disabled:cursor-not-allowed shadow-2xs"
              >
                Set
              </button>
            </div>

            {/* Batch COB */}
            <div className="flex items-center gap-1">
              <DropdownSelect
                value={globalCob}
                onChange={setGlobalCob}
                options={batchCobOptions}
                icon={Layers}
                searchable={true}
                searchPlaceholder="Search COB..."
                placeholder="COB..."
                className="w-36 h-8 text-xs font-bold text-[var(--color-brand)]"
              />
              <button
                type="button"
                onClick={handleApplyAllCob}
                disabled={!globalCob}
                className="h-8 px-2.5 bg-[var(--color-brand)] text-white text-[11px] font-bold rounded-[var(--radius-control)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)] disabled:cursor-not-allowed shadow-2xs"
              >
                Set
              </button>
            </div>

            {/* Batch Sheet */}
            {uniqueAvailableSheets.length > 0 && (
              <div className="flex items-center gap-1">
                <DropdownSelect
                  value={globalSelectedSheet}
                  onChange={setGlobalSelectedSheet}
                  options={batchSheetOptions}
                  icon={FileSpreadsheet}
                  searchable={batchSheetOptions.length > 7}
                  searchPlaceholder="Search sheet..."
                  placeholder="Sheet..."
                  className="w-36 h-8 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={handleApplyAllSheet}
                  disabled={!globalSelectedSheet}
                  className="h-8 px-2.5 bg-[var(--color-brand)] text-white text-[11px] font-bold rounded-[var(--radius-control)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)] disabled:cursor-not-allowed shadow-2xs"
                >
                  Set
                </button>
              </div>
            )}

            {/* Batch Period */}
            <div className="flex items-center gap-1">
              <DropdownSelect
                value={globalPeriod}
                onChange={setGlobalPeriod}
                options={batchPeriodOptions}
                icon={Clock}
                searchable={false}
                placeholder="Period..."
                className="w-32 h-8 text-xs font-bold"
              />
              <button
                type="button"
                onClick={handleApplyAllPeriod}
                disabled={!globalPeriod}
                className="h-8 px-2.5 bg-[var(--color-brand)] text-white text-[11px] font-bold rounded-[var(--radius-control)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)] disabled:cursor-not-allowed shadow-2xs"
              >
                Set
              </button>
            </div>

            {/* Batch Year */}
            <div className="flex items-center gap-1">
              <DropdownSelect
                value={globalYear}
                onChange={setGlobalYear}
                options={batchYearOptions}
                icon={Calendar}
                searchable={false}
                placeholder="Year..."
                className="w-28 h-8 text-xs font-bold"
              />
              <button
                type="button"
                onClick={handleApplyAllYear}
                disabled={!globalYear}
                className="h-8 px-2.5 bg-[var(--color-brand)] text-white text-[11px] font-bold rounded-[var(--radius-control)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)] disabled:cursor-not-allowed shadow-2xs"
              >
                Set
              </button>
            </div>
          </div>
        )}

        {/* Queued Files List */}
        {files.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-[var(--color-line)] rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)]/30 text-[var(--color-ink-muted)] italic text-xs">
            No files currently in processing queue.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1 pb-12 scrollbar-none">
            {files.map((fileObj, index) => (
              <FileQueueItem
                key={fileObj.file_id || index}
                fileObj={fileObj}
                index={index}
                selectedCedant={selectedCedant ? { ...selectedCedant, comp_code: selectedCompCode } : null}
                globalPeriodType={globalPeriodType}
                onUpdateField={handleUpdateFileField}
                onRemove={handleRemoveFile}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer Navigation Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-line)]">
        <Button
          variant="ghost"
          onClick={handleClearAll}
          disabled={files.length === 0}
        >
          Clear All
        </Button>
        <Button
          variant="primary"
          disabled={!isFormValid}
          onClick={handleProceedToMapping}
          icon={ArrowRight}
        >
          Proceed to IPR Mapping
        </Button>
      </div>
    </div>
  );
}