import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  History,
  Info,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  Badge,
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
  getValidationData,
  getValidationCorrectionHistory,
  resetValidationCorrections,
  exportValidationCorrectionsExcel,
} from '../../api/borderoApi';
import {
  VAL_COLUMNS,
  CLAIM_VAL_COLUMNS,
  buildRowCompositeIdentity,
  formatCurrency,
  formatDate,
} from './validationConstants';
import {
  getFieldCorrectionMeta,
  getFieldCorrectionTooltip,
} from '../../utils/validationRuleDiagnostics';

function normValToken(val) {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'VALID' || s === '1' || s === 'TRUE' || s === 'PASSED') return 'VALID';
  if (s === 'INVALID' || s === 'ERROR' || s === '0' || s === 'FALSE' || s === 'FAILED') return 'INVALID';
  return '-';
}

export default function ValidationCorrectionTab({
  category = 'PREMI',
  cedant = 'ALL',
  period = 'ALL',
  treatyType = 'ALL',
  search = '',
  location = '',
  refreshTrigger = 0,
  resolveCedantName,
  onOpenReasonModal,
  onOpenCorrectionModal,
  onCorrectionMutated,
}) {
  const isClaim = String(category || 'PREMI').toUpperCase() === 'KLAIM';
  const [subView, setSubView] = useState('ANOMALY_QUEUE'); // ANOMALY_QUEUE | CORRECTED_ROWS | HISTORY_LOG
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [historyRows, setHistoryRows] = useState([]);
  const currentFilterKey = `${subView}|${category}|${cedant}|${period}|${treatyType}|${search}|${location}`;
  const [pageState, setPageState] = useState({ key: currentFilterKey, page: 1 });
  const page = pageState.key === currentFilterKey ? pageState.page : 1;
  const setPage = useCallback(
    (nextOrFn) => {
      setPageState((prev) => {
        const cur = prev.key === currentFilterKey ? prev.page : 1;
        const nextVal = typeof nextOrFn === 'function' ? nextOrFn(cur) : nextOrFn;
        return { key: currentFilterKey, page: nextVal };
      });
    },
    [currentFilterKey]
  );
  const [limit, setLimit] = useState(25);
  const [totalRows, setTotalRows] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const ruleCols = isClaim ? CLAIM_VAL_COLUMNS : VAL_COLUMNS;

  const fetchTabContent = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      try {
        if (subView === 'HISTORY_LOG') {
          const res = await getValidationCorrectionHistory(
            {
              category,
              cedant,
              period,
              search,
              limit,
              offset: (targetPage - 1) * limit,
            },
            true
          );
          if (res?.status === 'success') {
            setHistoryRows(res.rows || []);
            const tot = Number(res.total_rows || 0);
            setTotalRows(tot);
            setTotalPages(Math.max(1, Math.ceil(tot / limit)));
          }
        } else {
          const res = await getValidationData({
            page: targetPage,
            limit,
            category,
            cedant,
            cob: 'FIRE',
            period,
            status: subView === 'ANOMALY_QUEUE' ? 'FORMULA_ERROR' : 'ALL',
            treaty_type: treatyType,
            only_corrected: subView === 'CORRECTED_ROWS',
            search,
            location,
          });
          if (res?.status === 'success') {
            setRows(res.data || []);
            setTotalRows(res.total_rows || 0);
            setTotalPages(res.total_pages || 1);
            setPage(res.page || targetPage);
          }
        }
      } catch {
        setRows([]);
        setHistoryRows([]);
      } finally {
        setLoading(false);
      }
    },
    [subView, category, cedant, period, treatyType, search, location, limit, page, setPage]
  );

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchTabContent(page);
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchTabContent, page, refreshTrigger]);

  const handleResetHistoryItem = async (item) => {
    try {
      await resetValidationCorrections({
        category: item.category,
        items: [
          {
            category: item.category,
            cedant_code: item.cedant_code,
            period: item.period,
            row_no: item.row_no,
            policy_number: item.policy_number,
            claim_no: item.claim_no,
            treaty_code_qs: item.treaty_code_qs,
            treaty_code_surplus: item.treaty_code_surplus,
            note_tag: item.note_tag,
            field_name: item.field_name,
          },
        ],
      });
      setFeedback({
        type: 'success',
        message: `Field "${item.field_label || item.field_name}" has been reset to its original SAS value.`,
      });
      await fetchTabContent(page);
      if (onCorrectionMutated) onCorrectionMutated();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Failed to reset field correction.',
      });
    }
  };

  const handleExportLog = async () => {
    setExporting(true);
    try {
      await exportValidationCorrectionsExcel({
        category,
        cedant,
        period,
        search,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to export correction log.',
      });
    } finally {
      setExporting(false);
    }
  };

  const renderHighlightCell = (row, fieldKey, formattedText) => {
    const corrMeta = getFieldCorrectionMeta(row, fieldKey);
    if (!corrMeta) return formattedText;
    return (
      <div
        className="px-1.5 py-0.5 rounded bg-[var(--color-brand-soft)] border-l-2 border-[var(--color-brand)] inline-flex items-center gap-1"
        title={getFieldCorrectionTooltip(corrMeta)}
      >
        <span className="font-semibold text-[var(--color-brand)]">{formattedText}</span>
        <span className="px-1 rounded bg-[var(--color-brand)] text-white text-[8px] font-bold uppercase">Edited</span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Info Banner Non-Destruktif + Export Log */}
      <div className="p-3.5 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] flex items-center justify-between gap-3 flex-wrap text-xs">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[var(--color-ink)]">
              IPR Data Correction — Non-Destructive Mode (Separate Table)
            </p>
            <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
              All changes are stored in working table <code className="font-mono font-semibold">public.bordero_ipr_correction</code> without altering the SAS output tables. Validation Records, IPR Format, &amp; Excel Export automatically apply corrected values and re-evaluate <code className="font-mono">val_*</code> rules.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          loading={exporting}
          onClick={handleExportLog}
        >
          Export Correction Log (.xlsx)
        </Button>
      </div>

      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-[var(--radius-surface)] border text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold hover:underline cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {/* Sub-Pill Mode Switcher */}
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
          <div className="inline-flex items-center p-1 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] gap-1">
            <button
              type="button"
              onClick={() => setSubView('ANOMALY_QUEUE')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'ANOMALY_QUEUE'
                  ? 'bg-[var(--color-danger)] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Anomaly Queue (INVALID)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('CORRECTED_ROWS')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'CORRECTED_ROWS'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>User Corrected</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('HISTORY_LOG')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'HISTORY_LOG'
                  ? 'bg-[var(--color-claim)] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Correction History Log</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--color-ink-muted)]">
            <span>Total: <strong className="text-[var(--color-ink)]">{totalRows.toLocaleString('en-US')}</strong></span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded px-2 py-1 text-xs text-[var(--color-ink)] font-semibold cursor-pointer"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchTabContent(page)}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto max-w-full">
          {subView === 'HISTORY_LOG' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cedant</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead align="center">Row No</TableHead>
                  <TableHead>Policy / Claim No</TableHead>
                  <TableHead>IPR Field</TableHead>
                  <TableHead>Original Value (SAS)</TableHead>
                  <TableHead>Corrected Value</TableHead>
                  <TableHead>Correction Reason</TableHead>
                  <TableHead>Editor / Timestamp</TableHead>
                  <TableHead align="center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRowsSkeleton
                    rows={7}
                    columns={10}
                    columnTypes={['code', 'text', 'index', 'code', 'text', 'text', 'badge', 'text', 'text', 'action']}
                  />
                ) : historyRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} align="center" className="py-12 text-xs text-[var(--color-ink-muted)] italic">
                      No IPR data correction history found for the active filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  historyRows.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs font-bold">{item.cedant_code}</TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">{item.period}</TableCell>
                      <TableCell align="center" className="font-mono text-xs">#{item.row_no}</TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        <div className="font-semibold text-[var(--color-brand)]">{item.policy_number || '-'}</div>
                        {item.claim_no && <div className="text-[10px] text-[var(--color-ink-muted)]">{item.claim_no}</div>}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">{item.field_label || item.field_name}</TableCell>
                      <TableCell className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {item.original_value || '(empty)'}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <span className="px-2 py-0.5 rounded bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] font-bold text-[var(--color-brand)]">
                          {item.corrected_value}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={item.correction_reason}>
                        {item.correction_reason}
                      </TableCell>
                      <TableCell className="text-[11px] text-[var(--color-ink-muted)] whitespace-nowrap">
                        <div className="font-semibold text-[var(--color-ink)]">{item.updated_by}</div>
                        <div>{item.updated_at?.slice(0, 19).replace('T', ' ')}</div>
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={RotateCcw}
                          onClick={() => handleResetHistoryItem(item)}
                        >
                          Reset
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead align="center">No</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Cedant</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Policy / Claim</TableHead>
                  <TableHead align="center">UW Year</TableHead>
                  <TableHead align="center">POI Start - End</TableHead>
                  <TableHead numeric>{isClaim ? 'Total Incurred 100%' : '100% TSI'}</TableHead>
                  <TableHead align="center">Status</TableHead>
                  <TableHead>INVALID / Corrected Rules (Click for Reason)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRowsSkeleton
                    rows={7}
                    columns={10}
                    columnTypes={['index', 'action', 'code', 'text', 'code', 'badge', 'text', 'number', 'badge', 'text']}
                  />
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} align="center" className="py-12 text-xs text-[var(--color-ink-muted)] italic">
                      {subView === 'CORRECTED_ROWS'
                        ? 'No user-corrected rows found for the active filters.'
                        : 'No INVALID anomaly rows found for the active filters.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, idx) => {
                    const identity = buildRowCompositeIdentity(row, category);
                    const isValidNow = String(row.flag_validation_error || '').trim().toUpperCase() === 'VALID';
                    const invalidList = ruleCols.filter(
                      (c) => normValToken(row[c.key] ?? row[c.dbKey]) === 'INVALID'
                    );
                    const reEvalKeys = Object.keys(row.re_evaluated_rules || {});
                    const displayRuleCols = [
                      ...invalidList,
                      ...ruleCols.filter(
                        (c) => reEvalKeys.includes(c.dbKey) && !invalidList.some((x) => x.dbKey === c.dbKey)
                      ),
                    ];
                    const corrCount = Object.keys(row.corrected_fields || {}).length;

                    return (
                      <TableRow key={identity.rowKey || idx}>
                        <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                          {row.NO || (page - 1) * limit + idx + 1}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Edit3}
                            onClick={() => onOpenCorrectionModal(row, invalidList[0]?.dbKey || null)}
                          >
                            {corrCount > 0 ? `Edit (${corrCount})` : 'Data Correction'}
                          </Button>
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          <span className="font-mono font-bold">{row.CEDANT_CODE || '-'}</span>
                          <span className="text-[11px] text-[var(--color-ink-muted)] block max-w-[150px] truncate">
                            {resolveCedantName ? resolveCedantName(row) : row.CEDANT_NAME}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">{row.PERIOD || '-'}</TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          <div className="font-semibold text-[var(--color-brand)]">{row.POLICY_NUMBER || '-'}</div>
                          {isClaim && row.CLAIM_NO && (
                            <div className="text-[10px] text-[var(--color-ink-muted)]">{row.CLAIM_NO}</div>
                          )}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs">
                          {renderHighlightCell(row, 'UW YEAR', row.UW_YEAR || row['UW YEAR'] || '-')}
                        </TableCell>
                        <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                          <div className="flex flex-col items-center gap-0.5">
                            {renderHighlightCell(
                              row,
                              'PERIOD OF INSURANCE START',
                              formatDate(row['PERIOD OF INSURANCE START'] ?? row.PERIOD_OF_INSURANCE_START)
                            )}
                            {renderHighlightCell(
                              row,
                              'PERIOD OF INSURANCE END',
                              formatDate(row['PERIOD OF INSURANCE END'] ?? row.PERIOD_OF_INSURANCE_END)
                            )}
                          </div>
                        </TableCell>
                        <TableCell numeric className="font-mono text-xs">
                          {isClaim
                            ? renderHighlightCell(
                                row,
                                'TOTAL INCURED CLAIM 100%',
                                formatCurrency(row.TOTAL_INCURRED_CLAIM_100 ?? row['TOTAL INCURRED CLAIM 100%'])
                              )
                            : renderHighlightCell(
                                row,
                                '100% TSI',
                                formatCurrency(row['100% TSI'] ?? row._100_PCNT_TSI)
                              )}
                        </TableCell>
                        <TableCell align="center">
                          {isValidNow ? (
                            <Badge tone="valid" icon={CheckCircle2}>Valid</Badge>
                          ) : (
                            <Badge tone="danger" icon={AlertTriangle}>Invalid</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {displayRuleCols.length === 0 ? (
                              <span className="text-[11px] text-[var(--color-ink-muted)]">-</span>
                            ) : (
                              displayRuleCols.map((rc) => {
                                const st = normValToken(row[rc.key] ?? row[rc.dbKey]);
                                const wasReEval = Boolean(row.re_evaluated_rules?.[rc.dbKey]);
                                return (
                                  <button
                                    key={rc.dbKey}
                                    type="button"
                                    onClick={() => onOpenReasonModal(row, rc.dbKey)}
                                    title="Klik untuk melihat reason validasi"
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border cursor-pointer hover:ring-2 hover:ring-[var(--color-brand)]/40 transition-all ${
                                      st === 'VALID'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                        : 'bg-rose-50 text-rose-800 border-rose-300'
                                    }`}
                                  >
                                    <span>{rc.label}: {st}</span>
                                    {wasReEval && (
                                      <span className="px-1 rounded bg-[var(--color-brand)] text-white text-[8px] font-bold">
                                        C
                                      </span>
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3 border-t border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap bg-[var(--color-surface-sunken)]/50">
          <span className="text-xs text-[var(--color-ink-muted)]">
            Page <strong className="text-[var(--color-ink)]">{page}</strong> of{' '}
            <strong className="text-[var(--color-ink)]">{totalPages}</strong>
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
  );
}
