import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Download,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Database,
  Clock,
  FileSpreadsheet,
  X,
  Loader2,
} from 'lucide-react';
import { Modal, Button, Badge, TableCardSkeleton } from '../../components/ui';
import { getVersionPreview, exportVersionBackup } from '../../api/borderoApi';
import { formatVersionLabel } from '../../utils/versionUtils';
import { formatExactDecimal } from '../../utils/formatDecimal';

export default function VersionPreviewModal({
  version,
  isOpen,
  onClose,
  onRequestRecover,
  canRecover = true,
}) {
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [activePeriodRows, setActivePeriodRows] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [exportingFmt, setExportingFmt] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [search]);

  const versionId = version?.id ?? null;

  const fetchPreview = useCallback(async () => {
    if (!isOpen || !versionId) return;
    setLoading(true);
    try {
      const res = await getVersionPreview(versionId, {
        page,
        limit: 20,
        search: debouncedSearch,
      });
      if (res?.status === 'success') {
        setColumns(res.columns || []);
        setRows(res.rows || []);
        setTotalPages(res.total_pages || 1);
        setTotalRows(res.total_rows || 0);
        if (res.version?.active_period_rows !== undefined) {
          setActivePeriodRows(res.version.active_period_rows);
        }
      }
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [isOpen, versionId, page, debouncedSearch]);

  useEffect(() => {
    queueMicrotask(() => {
      if (isOpen && versionId) {
        fetchPreview();
      } else {
        setSearch('');
        setDebouncedSearch('');
        setPage(1);
      }
    });
  }, [isOpen, versionId, fetchPreview]);

  if (!isOpen || !version) return null;

  const handleDownload = async (fmt) => {
    setExportingFmt(fmt);
    try {
      await exportVersionBackup(version.id, fmt);
    } catch {
      // handled silently
    } finally {
      setExportingFmt('');
    }
  };

  const isNumericCol = (col) => {
    const c = String(col || '').toLowerCase();
    return (
      c.includes('tsi') ||
      c.includes('premi') ||
      c.includes('premium') ||
      c.includes('claim') ||
      c.includes('klaim') ||
      c.includes('amount') ||
      c.includes('share') ||
      c.includes('rate') ||
      c.includes('sum_insured') ||
      c.includes('plafon')
    );
  };

  const formatCell = (col, val) => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'number' || isNumericCol(col)) {
      return formatExactDecimal(val, {
        minDecimals: 0,
        maxDecimals: 6,
        emptyFallback: '—',
      });
    }
    return String(val);
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={`Historical Data Preview — ${formatVersionLabel(version)}`}
      description={`${version.cedant_name || version.cedant_code} • ${version.source_table} • Period ${version.period}`}
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={FileSpreadsheet}
              loading={exportingFmt === 'xlsx'}
              onClick={() => handleDownload('xlsx')}
            >
              Backup (.XLSX)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              loading={exportingFmt === 'csv'}
              onClick={() => handleDownload('csv')}
            >
              Backup (.CSV)
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {canRecover && onRequestRecover && (
              <Button
                variant="primary"
                size="sm"
                icon={RotateCcw}
                disabled={!version.is_recoverable}
                title={
                  version.is_recoverable
                    ? 'Restore this version to the active dataset'
                    : 'Locked as Archive Only (recovery disabled)'
                }
                onClick={() => {
                  onClose();
                  onRequestRecover({
                    ...version,
                    active_period_rows: activePeriodRows,
                  });
                }}
              >
                {version.is_recoverable ? 'Recover This Version' : 'Locked (Archive Only)'}
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 py-1">
        {/* Top Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-surface-sunken)]/70 border border-[var(--color-line)] text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2 py-0.5 rounded font-mono font-bold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/25" title={version.version_code}>
              {formatVersionLabel(version)}
            </span>
            <span className="text-[var(--color-line-strong)]">|</span>
            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--color-brand)]">
              <Database className="w-3.5 h-3.5" />
              {version.source_table}
            </span>
            <span className="text-[var(--color-line-strong)]">|</span>
            <span className="inline-flex items-center gap-1 text-[var(--color-ink)] font-semibold">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              {version.period}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={version.is_recoverable ? 'valid' : 'warning'}>
              {version.is_recoverable ? (
                <span className="inline-flex items-center gap-1">
                  <Unlock className="w-3 h-3" /> Recoverable
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Archive Only
                </span>
              )}
            </Badge>
            <span className="font-mono font-bold text-[var(--color-ink)]">
              {(version.row_count || 0).toLocaleString('en-US')} archived rows
            </span>
          </div>
        </div>

        {/* Search & Pagination Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search policy, insured, or values inside this snapshot..."
              className="w-full pl-8.5 pr-8 py-1.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-lg text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            <span className="font-mono">
              Showing {rows.length} of {totalRows.toLocaleString('en-US')} rows • {columns.length} cols
            </span>
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono px-1.5 font-semibold text-[var(--color-ink)]">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Tabular Data Grid */}
        <div className="border border-[var(--color-line)] rounded-xl overflow-hidden bg-[var(--color-surface)]">
          <div className="max-h-[420px] overflow-auto">
            {loading ? (
              <TableCardSkeleton
                rows={7}
                columns={6}
                columnTypes={['index', 'code', 'text', 'text', 'number', 'text']}
                className="border-0 rounded-none"
              />
            ) : rows.length === 0 ? (
              <div className="py-14 text-center text-xs text-[var(--color-ink-muted)] italic">
                No archived records match your search.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[var(--color-brand)] text-white">
                  <tr>
                    <th className="px-3 py-2.5 font-mono font-semibold text-[11px] uppercase text-white/90 border-r border-white/15 w-12 text-center">
                      #
                    </th>
                    {columns.map((col) => (
                      <th
                        key={col}
                        className={`px-3 py-2.5 font-mono font-semibold text-[11px] uppercase tracking-wider text-white whitespace-nowrap border-r border-white/15 last:border-r-0 ${
                          isNumericCol(col) ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]/60">
                  {rows.map((r, rIdx) => (
                    <tr
                      key={rIdx}
                      className="even:bg-[var(--color-surface-sunken)]/50 hover:bg-[var(--color-brand-soft)]/45 transition-colors"
                    >
                      <td className="px-3 py-1.5 text-center font-mono text-[11px] text-[var(--color-ink-muted)] border-r border-[var(--color-line)]/50">
                        {(page - 1) * 20 + rIdx + 1}
                      </td>
                      {columns.map((col) => (
                        <td
                          key={col}
                          className={`px-3 py-1.5 whitespace-nowrap max-w-[260px] truncate border-r border-[var(--color-line)]/40 last:border-r-0 ${
                            isNumericCol(col)
                              ? 'text-right font-mono tabular-nums text-[var(--color-ink)]'
                              : 'text-[var(--color-ink-body)]'
                          }`}
                          title={r[col] !== null && r[col] !== undefined ? String(r[col]) : ''}
                        >
                          {formatCell(col, r[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

