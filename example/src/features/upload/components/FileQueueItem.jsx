import { useMemo } from "react";
import {
  Trash2,
  Loader2,
  Sparkles,
  FileCode2,
  Layers,
  FolderKanban,
  FileSpreadsheet,
  Clock,
  Calendar,
} from "lucide-react";
import {
  YEAR_LIST,
  QUARTER_OPTIONS,
  MONTH_OPTIONS,
  COB_LIST,
} from "../../../constants/data";
import { formatBytes } from "../../../utils/fileUtils";
import DropdownSelect from "../../../components/ui/DropdownSelect";
import { FileIdBadge } from "../../../components/ui";

const CATEGORY_OPTIONS = [
  { value: "premi", label: "Premium" },
  { value: "claim", label: "Claim" },
];

export default function FileQueueItem({
  fileObj,
  index,
  selectedCedant,
  globalPeriodType,
  onUpdateField,
  onRemove,
}) {
  const fileName = fileObj.name || "";
  const ext = fileName.split(".").pop()?.toUpperCase() || "XLSX";
  const isCsv = ext === "CSV";
  const isPdf = ext === "PDF";
  const pdfMeta = fileObj.inspectData?.pdf_meta || null;

  const cobOptions = useMemo(
    () =>
      COB_LIST.map((c) => ({
        value: c.code,
        label: c.label,
        code: c.code,
        color: c.color,
        faIcon: c.faIcon,
      })),
    [],
  );

  const sheetOptions = useMemo(() => {
    if (isCsv) {
      return [{ value: "CSV_DATA", label: "CSV Data Stream" }];
    }
    const sheets = fileObj.available_sheets || [];
    if (isPdf && sheets.length <= 1) {
      return [
        {
          value: sheets[0] || "PDF_DATA",
          label: "PDF Extracted Table",
        },
      ];
    }
    if (sheets.length === 0) {
      return [{ value: "", label: "No sheets available" }];
    }
    return sheets.map((s) => ({
      value: s,
      label: s,
    }));
  }, [isCsv, isPdf, fileObj.available_sheets]);

  const periodOptions = useMemo(() => {
    const rawOpts =
      globalPeriodType === "monthly" ? MONTH_OPTIONS : QUARTER_OPTIONS;
    return rawOpts.map((opt) => ({
      value: opt.value,
      label: opt.label,
    }));
  }, [globalPeriodType]);

  const yearOptions = useMemo(
    () =>
      YEAR_LIST.map((y) => ({
        value: y,
        label: String(y),
      })),
    [],
  );

  return (
    <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] hover:border-[var(--color-brand-line)] transition-all space-y-2.5 shadow-2xs">
      {/* Row 1: File Identity, Size, Inspection State, and Delete Button */}
      <div className="flex items-start justify-between gap-3 pb-2 border-b border-[var(--color-line)]">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Extension Badge */}
          <div
            className={`w-7 h-7 rounded-[var(--radius-control)] flex items-center justify-center font-mono font-bold text-[10px] tracking-wider shrink-0 border ${
              isPdf
                ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                : isCsv
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30"
                : ext === "XLS"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                : "bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30"
            }`}
          >
            {ext}
          </div>

          {/* Name & Inspection Info */}
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <p
                className="font-bold text-[var(--color-ink)] truncate text-xs sm:text-[13px]"
                title={fileObj.name}
              >
                {fileObj.name}
              </p>
              {fileObj.file_id && (
                <FileIdBadge fileId={fileObj.file_id} />
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[var(--color-ink-muted)] flex-wrap">
              <span className="font-mono">{formatBytes(fileObj.size)}</span>
              {selectedCedant && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="font-mono text-xs uppercase tracking-wider font-semibold text-[var(--color-brand)]">
                      {selectedCedant.comp_code || selectedCedant.code?.toUpperCase()}
                    </span>
                    <span className="font-sans font-medium text-[var(--color-ink)] truncate max-w-[160px] sm:max-w-[240px]">
                      {selectedCedant.name}
                    </span>
                  </span>
                </>
              )}
              <span>•</span>
              {fileObj.isInspecting ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-warning)]">
                  <Loader2 className="w-3 h-3 animate-spin text-[var(--color-warning)]" />
                  <span>Analyzing structure...</span>
                </span>
              ) : fileObj.error ? (
                <span className="font-semibold text-[var(--color-danger)] truncate" role="alert">
                  Failed: {fileObj.error}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--color-valid)]">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {isCsv
                      ? "CSV Data Stream"
                      : isPdf
                      ? `PDF Document${pdfMeta?.total_pages ? ` • ${pdfMeta.total_pages} Pages` : ""} (${fileObj.available_sheets?.length || 1} Table${(fileObj.available_sheets?.length || 1) > 1 ? "s" : ""})`
                      : `${fileObj.available_sheets?.length || 0} Sheets Detected`}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Remove Button */}
        <button
          type="button"
          aria-label={`Remove file ${fileObj.name} from queue`}
          onClick={() => onRemove(index)}
          title="Remove file from queue"
          className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]/20 rounded-[var(--radius-control)] transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Row 2: 5 Uniform Parameter Dropdowns using DropdownSelect (ETL History Design System) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {/* 1. Category */}
        <div className="flex flex-col space-y-1 min-w-0">
          <label className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1 truncate">
            <FolderKanban className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" />
            <span>Category</span>
          </label>
          <DropdownSelect
            value={fileObj.category}
            onChange={(val) => onUpdateField(index, "category", val)}
            options={CATEGORY_OPTIONS}
            icon={FolderKanban}
            searchable={false}
            placeholder="Select Category"
            className="w-full h-8 text-xs font-semibold"
          />
        </div>

        {/* 2. COB Line */}
        <div className="flex flex-col space-y-1 min-w-0">
          <label className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1 truncate">
            <Layers className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" />
            <span>COB Line</span>
          </label>
          <DropdownSelect
            value={fileObj.cob || "FIRE"}
            onChange={(val) => onUpdateField(index, "cob", val)}
            options={cobOptions}
            icon={Layers}
            searchable={true}
            searchPlaceholder="Search COB..."
            placeholder="Select COB"
            className="w-full h-8 text-xs font-bold text-[var(--color-brand)]"
          />
        </div>

        {/* 3. Sheet Data */}
        <div className="flex flex-col space-y-1 min-w-0">
          <label className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1 truncate">
            <FileSpreadsheet className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" />
            <span>Data Sheet</span>
          </label>
          <DropdownSelect
            disabled={
              isCsv ||
              fileObj.isInspecting ||
              !fileObj.available_sheets?.length ||
              fileObj.available_sheets.length <= 1
            }
            value={
              isCsv
                ? "CSV_DATA"
                : fileObj.selectedSheet || fileObj.available_sheets?.[0] || ""
            }
            onChange={(val) => onUpdateField(index, "selectedSheet", val)}
            options={sheetOptions}
            icon={FileSpreadsheet}
            searchable={sheetOptions.length > 7}
            searchPlaceholder="Search sheet..."
            placeholder="Select Sheet"
            className="w-full h-8 text-xs font-semibold"
          />
        </div>

        {/* 4. Period */}
        <div className="flex flex-col space-y-1 min-w-0">
          <label className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1 truncate">
            <Clock className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" />
            <span>Period</span>
          </label>
          <DropdownSelect
            value={fileObj.period}
            onChange={(val) => onUpdateField(index, "period", val)}
            options={periodOptions}
            icon={Clock}
            searchable={false}
            placeholder="Select Period"
            className="w-full h-8 text-xs font-bold text-[var(--color-ink)]"
          />
        </div>

        {/* 5. Year */}
        <div className="flex flex-col space-y-1 min-w-0 col-span-2 sm:col-span-1">
          <label className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1 truncate">
            <Calendar className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" />
            <span>Year</span>
          </label>
          <DropdownSelect
            value={fileObj.receivedDate}
            onChange={(val) => onUpdateField(index, "receivedDate", val)}
            options={yearOptions}
            icon={Calendar}
            searchable={false}
            placeholder="Select Year"
            className="w-full h-8 text-xs font-bold text-[var(--color-ink)]"
          />
        </div>
      </div>
    </div>
  );
}
