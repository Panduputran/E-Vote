import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  Eye,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableRowsSkeleton,
} from '../ui';
import {
  formatCurrency,
  formatCurrencyDecimals,
  formatDate,
  formatPercent,
  parseStackedTreatyDisplay,
  getNoteBadgeMeta,
} from './validationConstants';
import {
  getFieldCorrectionMeta,
  getFieldCorrectionTooltip,
} from '../../utils/validationRuleDiagnostics';

function renderIprFieldValue(row, fieldKey, displayText) {
  const corrMeta = getFieldCorrectionMeta(row, fieldKey);
  if (!corrMeta) return displayText;
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50/90 dark:bg-indigo-950/50 border-l-2 border-indigo-500 text-indigo-900 dark:text-indigo-200 font-semibold"
      title={getFieldCorrectionTooltip(corrMeta)}
    >
      <span>{displayText}</span>
      <span className="px-1 rounded bg-indigo-600 text-white text-[8px] font-bold uppercase">Edited</span>
    </span>
  );
}

export default function ValidationIprFormatTab({
  category = 'PREMI',
  tableData = [],
  loading = false,
  page = 1,
  limit = 25,
  totalRows = 0,
  totalPages = 1,
  onPageChange,
  onLimitChange,
  onOpenDownloadModal,
  onInspectRecord,
  resolveCedantName,
}) {
  const isClaim = String(category || 'PREMI').toUpperCase() === 'KLAIM';

  return (
    <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-raised)] overflow-hidden">
      {/* Table Toolbar Header */}
      <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--color-ink)] flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-[var(--color-brand)]" />
            <span>
              {isClaim
                ? 'IPR Standard Claim Bordereau Table (Claim Master Columns)'
                : 'IPR Standard Premium Bordereau Table (53 Master Columns)'}
            </span>
          </span>
          <span className="text-[11px] text-[var(--color-ink-muted)]">
            (Showing {tableData.length} of {totalRows.toLocaleString('en-US')} rows)
          </span>
        </div>

        {/* Actions: Download Button & Page Limit Selector */}
        <div className="flex items-center gap-3 text-xs text-[var(--color-ink-muted)]">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenDownloadModal}
            icon={Download}
            title="Download IPR Standard Data (Excel .xlsx / CSV)"
          >
            <span>Download Excel</span>
          </Button>

          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={limit}
              onChange={(e) => {
                onLimitChange(Number(e.target.value));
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
      </div>

      {/* Paginated IPR Data Grid with 2-Level Header (Separated by Category: PREMI vs KLAIM) */}
      <div className="overflow-x-auto max-w-full">
        {isClaim ? (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-white/15">
                <TableHead rowSpan={2} className="w-12 text-center align-middle whitespace-nowrap border-r border-white/15">No</TableHead>
                <TableHead rowSpan={2} align="center" className="w-28 align-middle whitespace-nowrap border-r border-white/15">Action / Completeness</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">CEDANT_CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">CEDANT_NAME</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">TREATY_CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">TREATY_NAME</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">TREATY TYPE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">PERIOD</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*COB</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*CLAIM REFERENCE NUMBER</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*POLICY NUMBER</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">CERTIFICATE NUMBER</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">REFF NO OF BORDEREAUX PREMIUM</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*INSURED NAME</TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *PERIOD OF INSURANCE
                </TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">*UW YEAR</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*OCCUPATION CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">OCCUPATION</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*LOCATION</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*ZIP CODE</TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  COORDINATES
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*COVERAGE AFFECTED</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">*DATE OF LOSS</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap">SETTLED DATE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">PROXIMATE CAUSE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*CAUSE OF LOSS</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">*CURRENCY</TableHead>
                <TableHead colSpan={7} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *CLAIM 100% BREAKDOWN
                </TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">*TOTAL INCURRED CLAIM 100%</TableHead>
                <TableHead colSpan={4} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  CASH CALL
                </TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *CEDANT&apos;S SHARE
                </TableHead>
                <TableHead colSpan={4} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *SPREADING OF CLAIM
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">TYPE OF LOSS</TableHead>
                <TableHead colSpan={4} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *REINS &amp; INDORE SHARE (PAID &amp; O/S CLAIMS)
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">PERIODE BORDERO PREMIUM</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">NOTE</TableHead>
              </TableRow>
              <TableRow className="bg-[var(--color-brand-hover)] text-[11px]">
                {/* Sub-kolom *PERIOD OF INSURANCE */}
                <TableHead align="center" className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">START</TableHead>
                <TableHead align="center" className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">END</TableHead>
                {/* Sub-kolom COORDINATES */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">Latitude</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">Longitude</TableHead>
                {/* Sub-kolom *CLAIM 100% BREAKDOWN */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">MD/Building</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">Machinery</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">Stock</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">TPL</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">BI</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">Other</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">Adjuster Fee</TableHead>
                {/* Sub-kolom CASH CALL */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">Amount</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">Limit</TableHead>
                <TableHead align="center" className="text-[11px] whitespace-nowrap font-semibold">Status</TableHead>
                <TableHead className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">Note</TableHead>
                {/* Sub-kolom *CEDANT'S SHARE */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">%</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">IN AMOUNT</TableHead>
                {/* Sub-kolom *SPREADING OF CLAIM */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">OR</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">QS</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">SURPLUS</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">OTHERS</TableHead>
                {/* Sub-kolom *REINS & INDORE SHARE */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">Paid SOA</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">O/S Reins Share</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold text-emerald-200">Paid Indore Share</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold text-amber-200 border-r border-white/15">O/S Indore Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton rows={10} columns={54} />
              ) : tableData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={54} align="center" className="py-12 text-[var(--color-ink-muted)] italic text-xs">
                    No claim validation records match the active filter criteria.
                  </TableCell>
                </TableRow>
              ) : (
                tableData.map((row, idx) => {
                  const missingTags = row.COMPLETENESS_ERROR
                    ? row.COMPLETENESS_ERROR.split('|').map((s) => s.trim()).filter(Boolean)
                    : [];
                  const noteMeta = getNoteBadgeMeta(row.NOTE);

                  return (
                    <TableRow key={idx} className="hover:bg-[var(--color-surface-sunken)]/40">
                      <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {row.NO || (page - 1) * limit + idx + 1}
                      </TableCell>
                      <TableCell align="center">
                        {missingTags.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(row)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-rose-100 text-rose-950 dark:bg-rose-950/80 dark:text-rose-100 border border-rose-400 dark:border-rose-600 rounded hover:bg-rose-200 font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                          >
                            <Eye className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0" />
                            <span>{missingTags.length} Missing</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(row)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50 rounded hover:bg-emerald-100 font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Complete</span>
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold">{row.CEDANT_CODE || '-'}</TableCell>
                      <TableCell className="text-xs font-medium max-w-xs truncate" title={resolveCedantName(row)}>
                        {resolveCedantName(row)}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {(() => {
                          const rawType = row.TREATY_TYPE ?? row['TREATY TYPE'] ?? row['Kategori (QS/Surplus)'] ?? '';
                          const fallbackCode =
                            row.TREATY_CODE ||
                            [row.TREATY_CODE_QS, row.TREATY_CODE_SURPLUS].filter(Boolean).join(' ') ||
                            '';
                          const parsed = parseStackedTreatyDisplay(fallbackCode, rawType, row.TREATY_NAME);
                          if (parsed.isDual) {
                            return (
                              <div className="inline-flex items-center gap-1">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-slate-950 border border-sky-400">
                                  QS: {parsed.qsCode}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-950 border border-emerald-400">
                                  SPL: {parsed.splCode}
                                </span>
                              </div>
                            );
                          }
                          return parsed.rawCode || '-';
                        })()}
                      </TableCell>
                      <TableCell
                        className="text-xs max-w-xs truncate"
                        title={
                          row.TREATY_NAME ||
                          [row.TREATY_NAME_QS, row.TREATY_NAME_SURPLUS].filter(Boolean).join(' / ') ||
                          ''
                        }
                      >
                        {String(
                          row.TREATY_NAME ||
                            [row.TREATY_NAME_QS, row.TREATY_NAME_SURPLUS].filter(Boolean).join(' / ') ||
                            ''
                        ).trim() || '-'}
                      </TableCell>
                      <TableCell align="center" className="text-xs whitespace-nowrap">
                        {(() => {
                          const rawType = String(
                            row.TREATY_TYPE ?? row['TREATY TYPE'] ?? row['Kategori (QS/Surplus)'] ?? ''
                          ).trim();
                          const parsed = parseStackedTreatyDisplay(row.TREATY_CODE, rawType, row.TREATY_NAME);
                          if (!rawType && parsed.bucket === 'UNMAPPED') {
                            return <span className="text-[var(--color-ink-muted)]">-</span>;
                          }
                          return (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                                parsed.bucket === 'BOTH'
                                  ? 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-200 border-violet-400'
                                  : parsed.bucket === 'SPL'
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                                  : parsed.bucket === 'QS'
                                  ? 'bg-sky-100 text-sky-900 border-sky-400'
                                  : 'bg-slate-100 text-slate-700 border-slate-300'
                              }`}
                            >
                              {parsed.displayType}
                            </span>
                          );
                        })()}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">{row.PERIOD || '-'}</TableCell>
                      <TableCell className="font-mono text-xs">{row.COB || 'FIRE'}</TableCell>
                      <TableCell className="font-mono font-semibold text-xs text-[var(--color-ink)] whitespace-nowrap">
                        {row.CLAIM_NO || row['CLAIM REFFERENCE NUMBER'] || '-'}
                      </TableCell>
                      <TableCell className="font-mono font-semibold text-xs text-[var(--color-brand)] whitespace-nowrap">
                        {row.POLICY_NUMBER || row['POLICY NUMBER'] || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row.CERTIFICATE_NUMBER || row['CERTIFICATE NUMBER'] || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row.REFF_BORDERO_PREMI || row['REFF NO OF BORDEREAUX PREMIUM'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-[var(--color-ink)] max-w-xs truncate" title={row.INSURED_NAME}>
                        {row.INSURED_NAME || row['INSURED NAME'] || '-'}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'PERIOD OF INSURANCE START', formatDate(row['PERIOD OF INSURANCE START']))}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'PERIOD OF INSURANCE END', formatDate(row['PERIOD OF INSURANCE END']))}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs">
                        {renderIprFieldValue(row, 'UW YEAR', row.UW_YEAR || row['UW YEAR'] || '-')}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'OCCUPATION CODE', row.OCCUPATION_CODE || row['OCCUPATION CODE'] || '-')}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.OCCUPATION}>
                        {renderIprFieldValue(row, 'OCCUPATION', row.OCCUPATION || '-')}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.LOCATION || row.RISK_LOCATION}>
                        {row.LOCATION || row.RISK_LOCATION || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row.ZIP_CODE || row['ZIP CODE'] || '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {row.LATITUDE != null ? row.LATITUDE : '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {row.LONGITUDE != null ? row.LONGITUDE : '-'}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {row.COVERAGE_AFFECTED || row['COVERAGE AFFECTED'] || '-'}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'DATE OF LOSS', formatDate(row.DATE_OF_LOSS || row['DATE OF LOSS']))}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {formatDate(row.SETTLED_DATE || row['SETTLED DATE'])}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.PROXIMATE_CAUSE || row['PROXIMATE CAUSE']}>
                        {row.PROXIMATE_CAUSE || row['PROXIMATE CAUSE'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.CAUSE_OF_LOSS || row['CAUSE OF LOSS']}>
                        {row.CAUSE_OF_LOSS || row['CAUSE OF LOSS'] || '-'}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] font-semibold">
                          {row.CURRENCY || 'IDR'}
                        </span>
                      </TableCell>
                      {/* *CLAIM 100% BREAKDOWN */}
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_MD_BUILDING ?? row['CLAIM 100% MD/BUILDING'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_MACHINERY ?? row['CLAIM 100% MACHINERY'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_STOCK ?? row['CLAIM 100% STOCK'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_TPL ?? row['CLAIM 100% TPL'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_BI ?? row['CLAIM 100% BI'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_OTHER ?? row['CLAIM 100% OTHER'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CLAIM_100_ADJUSTER_FEE ?? row['CLAIM 100% ADJUSTER FEE'])}
                      </TableCell>
                      {/* TOTAL INCURRED CLAIM 100% */}
                      <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                        {renderIprFieldValue(row, 'TOTAL INCURED CLAIM 100%', formatCurrency(row.TOTAL_INCURRED_CLAIM_100 ?? row['TOTAL INCURRED CLAIM 100%']))}
                      </TableCell>
                      {/* CASH CALL */}
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CASHCALL_AMOUNT ?? row['CASHCALL AMOUNT'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.CASHCALL_LIMIT ?? row['CASHCALL LIMIT'])}
                      </TableCell>
                      <TableCell align="center" className="text-xs whitespace-nowrap">
                        {(() => {
                          const st = String(row.CASHCALL_STATUS ?? row['CASHCALL STATUS'] ?? '').trim();
                          const isCc = st.toLowerCase().includes('cash call') && !st.toLowerCase().includes('non');
                          if (!st || st === 'None') return <span className="text-[var(--color-ink-muted)]">-</span>;
                          return (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                                isCc
                                  ? 'bg-amber-100 text-amber-950 border-amber-400'
                                  : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                              }`}
                            >
                              {st}
                            </span>
                          );
                        })()}
                      </TableCell>
                      <TableCell className="text-xs max-w-[180px] truncate" title={row.NOTE_CASHCALL || ''}>
                        {row.NOTE_CASHCALL || '-'}
                      </TableCell>
                      {/* *CEDANT'S SHARE */}
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, "CEDANT'S SHARE %", formatPercent(row.CEDANT_S_SHARE_PERCENT ?? row["CEDANT'S SHARE PERCENT"]))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, "CEDANT'S SHARE IN AMOUNT", formatCurrency(row.CEDANT_S_SHARE_IN_AMOUNT ?? row["CEDANT'S SHARE IN AMOUNT"]))}
                      </TableCell>
                      {/* *SPREADING OF CLAIM */}
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF CLAIM OR', formatCurrency(row.SPREADING_OF_CLAIM_OR ?? row['SPREADING OF CLAIM OR']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF CLAIM QS', formatCurrency(row.SPREADING_OF_CLAIM_QS ?? row['SPREADING OF CLAIM QS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF CLAIM SURPLUS', formatCurrency(row.SPREADING_OF_CLAIM_SURPLUS ?? row['SPREADING OF CLAIM SURPLUS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF CLAIM OTHERS', formatCurrency(row.SPREADING_OF_CLAIM_OTHERS ?? row['SPREADING OF CLAIM OTHERS']))}
                      </TableCell>
                      {/* TYPE OF LOSS */}
                      <TableCell className="text-xs whitespace-nowrap">
                        {row.TYPE_OF_LOSS || row['TYPE OF LOSS'] || '-'}
                      </TableCell>
                      {/* *REINS & INDORE SHARE (STACKED) */}
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(
                          row.PAID_CLAIMS_REINS_SHARE ??
                            row['PAID CLAIMS REINS SHARE'] ??
                            (Number(row.PAID_CLAIMS_REINS_SHARE_QS || 0) + Number(row.PAID_CLAIMS_REINS_SHARE_SPL || 0))
                        )}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(
                          row.OS_CLAIMS_REINS_SHARE ??
                            row['OS CLAIMS REINS SHARE'] ??
                            (Number(row.OS_CLAIMS_REINS_SHARE_QS || 0) + Number(row.OS_CLAIMS_REINS_SHARE_SPL || 0))
                        )}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-semibold text-[#0f766e] dark:text-teal-300">
                        {formatCurrency(
                          row.PAID_CLAIMS_INDORE_SHARE ??
                            row['PAID CLAIMS INDORE SHARE'] ??
                            (Number(row.PAID_CLAIMS_INDORE_SHARE_QS || 0) + Number(row.PAID_CLAIMS_INDORE_SHARE_SPL || 0))
                        )}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                        {formatCurrency(
                          row.OS_CLAIMS_INDORE_SHARE ??
                            row['OS CLAIMS INDORE SHARE'] ??
                            (Number(row.OS_CLAIMS_INDORE_SHARE_QS || 0) + Number(row.OS_CLAIMS_INDORE_SHARE_SPL || 0))
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row.PERIODE_BORDERO_PREMIUM || row['PERIODE BORDERO PREMIUM'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {noteMeta ? (
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border ${
                              noteMeta.isDummyClean
                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400'
                                : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200 border-sky-300'
                            }`}
                            title={noteMeta.tooltip}
                          >
                            {noteMeta.label}
                          </span>
                        ) : (
                          '-'
                        )}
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
              <TableRow className="border-b border-white/15">
                <TableHead rowSpan={2} className="w-12 text-center align-middle whitespace-nowrap border-r border-white/15">No</TableHead>
                <TableHead rowSpan={2} align="center" className="w-28 align-middle whitespace-nowrap border-r border-white/15">Action / Completeness</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">CEDANT_CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">CEDANT_NAME</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">TREATY_CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">TREATY_NAME</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">TREATY TYPE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">PERIOD</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*COB</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*POLICY NUMBER</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">CERTIFICATE NUMBER</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*INSURED NAME</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">INSURED AFFILIATION</TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *PERIOD OF INSURANCE
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*UW YEAR</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*COVERAGE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">POLICY TYPE</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">*CURRENCY</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">ROE IDR</TableHead>
                <TableHead colSpan={6} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *BREAKDOWN OF SI
                </TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">*100% TSI</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*BASIS OF INDEMNITY</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap">LOL / PML / EML (amount)</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap">LOL / PML / EML (%)</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">*EQ ZONE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*OCCUPATION CODE</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">OCCUPATION</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*LOCATION</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*ZIP CODE</TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  COORDINATES
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*CONSTRUCTION CLASS</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*SOURCE (DIRECT/INWARD)</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*ENDORSEMENT (YES/ NO)</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">Effective Date of Endorsement</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">Description</TableHead>
                <TableHead colSpan={2} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *CEDANT&apos;S SHARE
                </TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">TOTAL CO-INSURANCE PANELS</TableHead>
                <TableHead colSpan={4} align="center" className="bg-[var(--color-brand-hover)] font-bold border-b border-x border-white/15 text-center text-xs whitespace-nowrap">
                  *SPREADING OF RISK
                </TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">*100% Premium</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">*Premium Gross Rate</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap">Discount</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">First Loss Scale</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap">Premium Net Rate</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">*Premium (100% Ceded Premium)</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">PREMI 100% CEDED PREMIUM CALC</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">PREMIUM INDORE SHARE</TableHead>
                <TableHead rowSpan={2} numeric className="align-middle whitespace-nowrap font-bold">PREMIUM INDORE SHARE CALC</TableHead>
                <TableHead rowSpan={2} align="center" className="align-middle whitespace-nowrap font-bold">val_100% CEDED PREMIUM</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap font-bold">*SPECIAL ACCEPTANCE (YES / NO)</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">Description (reason/ subjectivities)</TableHead>
                <TableHead rowSpan={2} className="align-middle whitespace-nowrap">NOTE</TableHead>
              </TableRow>
              <TableRow className="bg-[var(--color-brand-hover)] text-[11px]">
                {/* Sub-kolom *PERIOD OF INSURANCE */}
                <TableHead align="center" className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">START</TableHead>
                <TableHead align="center" className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">END</TableHead>
                {/* Sub-kolom *BREAKDOWN OF SI */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">MD/Building</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">Machinery</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">STOCK</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">TPL</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">BI</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">OTHERS</TableHead>
                {/* Sub-kolom COORDINATES */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">Latitude</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">Longitude</TableHead>
                {/* Sub-kolom *CEDANT'S SHARE */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">%</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">IN AMOUNT</TableHead>
                {/* Sub-kolom *SPREADING OF RISK */}
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-l border-white/15">OR</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">QS</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold">SURPLUS</TableHead>
                <TableHead numeric className="text-[11px] whitespace-nowrap font-semibold border-r border-white/15">OTHERS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton rows={10} columns={62} />
              ) : tableData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={62} align="center" className="py-12 text-[var(--color-ink-muted)] italic text-xs">
                    No validation records match the active filter criteria.
                  </TableCell>
                </TableRow>
              ) : (
                tableData.map((row, idx) => {
                  const missingTags = row.COMPLETENESS_ERROR
                    ? row.COMPLETENESS_ERROR.split('|').map((s) => s.trim()).filter(Boolean)
                    : [];
                  const noteMeta = getNoteBadgeMeta(row.NOTE);
                  const stackedTreatyCode =
                    row.TREATY_CODE ||
                    [row.TREATY_CODE_QS, row.TREATY_CODE_SURPLUS].filter(Boolean).join(' ') ||
                    '';
                  const stackedTreatyName =
                    row.TREATY_NAME ||
                    [row.TREATY_NAME_QS, row.TREATY_NAME_SURPLUS].filter(Boolean).join(' / ') ||
                    '';
                  const rawTreatyType = row.TREATY_TYPE ?? row['TREATY TYPE'] ?? '';
                  const parsedTreaty = parseStackedTreatyDisplay(stackedTreatyCode, rawTreatyType, stackedTreatyName);
                  const treatyBucket = parsedTreaty.bucket;
                  const roeIdrVal = row.ROE_IDR ?? row['ROE IDR'];
                  const cededPremCalc = row.PREMI_100_CEDED_PREMIUM_CALC ?? row['PREMI 100% CEDED PREMIUM CALC'];
                  const indoreSharePrem =
                    row.PREMIUM_INDORE_SHARE ??
                    row['PREMIUM INDORE SHARE'] ??
                    (row.PREMIUM_INDORE_SHARE_QS != null || row.PREMIUM_INDORE_SHARE_SURPLUS != null
                      ? Number(row.PREMIUM_INDORE_SHARE_QS || 0) + Number(row.PREMIUM_INDORE_SHARE_SURPLUS || 0)
                      : null);
                  const indoreShareCalc = row.PREMIUM_INDORE_SHARE_CALC ?? row['PREMIUM INDORE SHARE CALC'];
                  const valCededRaw = String(row['val_100% CEDED PREMIUM'] ?? '').trim().toUpperCase();
                  const valCededNorm =
                    valCededRaw === 'VALID' || valCededRaw === '1' || valCededRaw === 'TRUE' || valCededRaw === 'PASSED'
                      ? 'VALID'
                      : valCededRaw === 'INVALID' || valCededRaw === '0' || valCededRaw === 'FALSE' || valCededRaw === 'ERROR' || valCededRaw === 'FAILED'
                      ? 'INVALID'
                      : '-';

                  return (
                    <TableRow key={idx} className="hover:bg-[var(--color-surface-sunken)]/40">
                      <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {row.NO || (page - 1) * limit + idx + 1}
                      </TableCell>
                      <TableCell align="center">
                        {missingTags.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(row)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-rose-100 text-rose-950 dark:bg-rose-950/80 dark:text-rose-100 border border-rose-400 dark:border-rose-600 rounded hover:bg-rose-200 dark:hover:bg-rose-900 font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                            title="View missing field details"
                          >
                            <Eye className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0" />
                            <span>{missingTags.length} Missing</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(row)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50 rounded hover:bg-emerald-100 font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                            title="View record details"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Complete</span>
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold">{row.CEDANT_CODE || '-'}</TableCell>
                      <TableCell className="text-xs font-medium max-w-xs truncate" title={resolveCedantName(row)}>{resolveCedantName(row)}</TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {parsedTreaty.isDual ? (
                          <div className="inline-flex items-center gap-1">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-slate-950 border border-sky-400">
                              QS: {parsedTreaty.qsCode}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-950 border border-emerald-400">
                              SPL: {parsedTreaty.splCode}
                            </span>
                          </div>
                        ) : (
                          parsedTreaty.rawCode || '-'
                        )}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={parsedTreaty.displayName === '-' ? '' : parsedTreaty.displayName}>
                        {parsedTreaty.displayName}
                      </TableCell>
                      <TableCell align="center" className="whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border ${
                            treatyBucket === 'BOTH'
                              ? 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-200 border-violet-400'
                              : treatyBucket === 'SPL'
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                              : treatyBucket === 'QS'
                              ? 'bg-sky-100 text-sky-900 border-sky-400'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                          title={String(rawTreatyType || treatyBucket)}
                        >
                          {parsedTreaty.displayType}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[var(--color-ink-muted)] whitespace-nowrap">{row.PERIOD || '-'}</TableCell>
                      <TableCell className="font-mono text-xs">{row.COB || 'FIRE'}</TableCell>
                      <TableCell className="font-mono font-semibold text-xs text-[var(--color-brand)] whitespace-nowrap">
                        {row.POLICY_NUMBER || row['POLICY NUMBER'] || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row.CERTIFICATE_NUMBER || row['CERTIFICATE NUMBER'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-[var(--color-ink)] max-w-xs truncate" title={row.INSURED_NAME}>
                        {row.INSURED_NAME || row['INSURED NAME'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                        {row['INSURED AFFILIATION'] || '-'}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'PERIOD OF INSURANCE START', formatDate(row['PERIOD OF INSURANCE START']))}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'PERIOD OF INSURANCE END', formatDate(row['PERIOD OF INSURANCE END']))}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs">
                        {renderIprFieldValue(row, 'UW YEAR', row['UW YEAR'] || '-')}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row.COVERAGE || '-'}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row['POLICY TYPE'] || '-'}</TableCell>
                      <TableCell align="center" className="font-mono text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] font-semibold">
                          {row.CURRENCY || 'IDR'}
                        </span>
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {formatCurrencyDecimals(roeIdrVal, 2)}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI MD BUILDING', formatCurrency(row['BREAKDOWN OF SI MD BUILDING']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI MACHINERY', formatCurrency(row['BREAKDOWN OF SI MACHINERY']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI STOCK', formatCurrency(row['BREAKDOWN OF SI STOCK']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI TPL', formatCurrency(row['BREAKDOWN OF SI TPL']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI BI', formatCurrency(row['BREAKDOWN OF SI BI']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'BREAKDOWN OF SI OTHERS', formatCurrency(row['BREAKDOWN OF SI OTHERS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                        {renderIprFieldValue(row, '100% TSI', formatCurrency(row['100% TSI'] ?? row._100_PCNT_TSI))}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row['BASIS OF INDEMNITY'] || '-'}</TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row['LOL/PML/EML AMOUNT'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatPercent(row['LOL/PML/EML %'])}
                      </TableCell>
                      <TableCell align="center" className="font-mono text-xs">
                        {row['EQ ZONE'] != null ? row['EQ ZONE'] : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {renderIprFieldValue(row, 'OCCUPATION CODE', row['OCCUPATION CODE'] || row.OCCUPATION_CODE || '-')}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.OCCUPATION}>
                        {renderIprFieldValue(row, 'OCCUPATION', row.OCCUPATION || '-')}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.LOCATION || row.RISK_LOCATION}>
                        {row.LOCATION || row.RISK_LOCATION || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {row['ZIP CODE'] || '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {row['COORDINATES LATITUDE'] != null ? row['COORDINATES LATITUDE'] : '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {row['COORDINATES LONGITUDE'] != null ? row['COORDINATES LONGITUDE'] : '-'}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row['CONSTRUCTION CLASS'] || '-'}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row.SOURCE || '-'}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row.ENDORSEMENT || '-'}</TableCell>
                      <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                        {formatDate(row['ENDORSEMENT EFFECTIVE DATE'])}
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row.DESCRIPTION}>
                        {row.DESCRIPTION || '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, "CEDANT'S SHARE %", formatPercent(row["CEDANT'S SHARE %"]))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, "CEDANT'S SHARE IN AMOUNT", formatCurrency(row["CEDANT'S SHARE IN AMOUNT"]))}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {row['TOTAL CO-INSURANCE_PANELS'] || row['TOTAL CO-INSURANCE PANELS'] || '-'}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF RISK OR', formatCurrency(row['SPREADING OF RISK OR']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF RISK QS', formatCurrency(row['SPREADING OF RISK QS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF RISK SURPLUS', formatCurrency(row['SPREADING OF RISK SURPLUS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'SPREADING OF RISK OTHERS', formatCurrency(row['SPREADING OF RISK OTHERS']))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                        {renderIprFieldValue(row, '100% PREMIUM', formatCurrency(row['100% PREMIUM'] ?? row._100_PCNT_PREMIUM))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatPercent(row['PREMIUM GROSS RATE'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatCurrency(row.DISCOUNT)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row['FIRST LOSS SCALE'] || '-'}</TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {formatPercent(row['PREMIUM NET RATE'])}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs">
                        {renderIprFieldValue(row, 'PREMIUM 100% CEDED PREMIUM', formatCurrency(row['PREMIUM 100% CEDED PREMIUM'] ?? row._100_CEDED_PREMIUM))}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {formatCurrencyDecimals(cededPremCalc, 2)}
                      </TableCell>
                      <TableCell
                        numeric
                        className={`font-mono text-xs font-semibold ${
                          Number(indoreSharePrem) < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-brand)]'
                        }`}
                      >
                        {formatCurrencyDecimals(indoreSharePrem, 2)}
                      </TableCell>
                      <TableCell
                        numeric
                        className={`font-mono text-xs font-semibold ${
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
                      <TableCell align="center" className="whitespace-nowrap">
                        {valCededNorm === 'VALID' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <span>Valid</span>
                            {row.re_evaluated_rules?.['val_100% CEDED PREMIUM'] && (
                              <span className="px-1 rounded bg-indigo-600 text-white text-[8px] font-bold" title="Re-evaluated from User Correction">
                                C
                              </span>
                            )}
                          </span>
                        ) : valCededNorm === 'INVALID' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-rose-100 text-rose-800 border border-rose-300">
                            <span>Invalid</span>
                            {row.re_evaluated_rules?.['val_100% CEDED PREMIUM'] && (
                              <span className="px-1 rounded bg-indigo-600 text-white text-[8px] font-bold" title="Re-evaluated from User Correction">
                                C
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[var(--color-ink-muted)] font-mono text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row['SPECIAL ACCEPTANCE'] || '-'}</TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={row['DESCRIPTION (REASON/SUBJECT)']}>
                        {row['DESCRIPTION (REASON/SUBJECT)'] || '-'}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {noteMeta ? (
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border ${
                              noteMeta.isDummyClean
                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400'
                                : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200 border-sky-300'
                            }`}
                            title={noteMeta.tooltip}
                          >
                            {noteMeta.label}
                          </span>
                        ) : (
                          '-'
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
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1 || loading}
            icon={ChevronLeft}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages || loading}
            icon={ChevronRight}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

