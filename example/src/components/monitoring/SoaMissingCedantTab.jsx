import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TableRowsSkeleton } from '../ui';

const formatNumber = (val) => {
  const num = Number(val || 0);
  return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
};

export const StatusSoaBadge = ({ status }) => {
  const isAda = String(status || '').trim().toLowerCase() === 'ada';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isAda ? 'bg-[#E6F4EA] text-[#067647]' : 'bg-[#FDECEC] text-[#B42318]'
      }`}
    >
      {status || '-'}
    </span>
  );
};

export const PeriodTypeBadge = ({ period }) => {
  const label = String(period || '').trim();
  if (!label) {
    return <span className="text-slate-700">-</span>;
  }
  const isAnomali = label.toUpperCase().includes('ANOMALI');
  if (isAnomali) {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        {label}
      </span>
    );
  }
  return <span className="text-slate-700">{label}</span>;
};

export default function SoaMissingCedantTab({
  rows = [],
  total = 0,
  page = 1,
  size = 25,
  totalPages = 1,
  loading = false,
  onPageChange,
  onPageSizeChange,
}) {
  const startRow = total === 0 ? 0 : (page - 1) * size + 1;
  const endRow = Math.min(page * size, total);

  return (
    <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--color-ink)]">Daftar SOA per Cedant</h3>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Menampilkan {formatNumber(startRow)}–{formatNumber(endRow)} dari {formatNumber(total)} baris
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>Baris per halaman:</span>
          <select
            value={size}
            onChange={(e) => onPageSizeChange && onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0664D0] focus:outline-none"
          >
            {[15, 25, 50, 100].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
          <thead>
            <tr className="bg-[var(--color-brand)] text-white">
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">No</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Cedant Code</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Cedant Name</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Broker Code</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Broker Name</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">COB</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Credit Type</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold text-center">Year</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Period</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold">Detail Period</th>
              <th className="whitespace-nowrap px-3.5 py-3 font-semibold text-center">Status SOA Cedant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <TableRowsSkeleton rows={10} columns={11} />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-12 text-center text-sm text-slate-400">
                  Tidak ada data SOA Cedant untuk kombinasi filter saat ini.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const isMissing = String(row.status_cedant || '').trim().toLowerCase() === 'missing';
                return (
                  <tr
                    key={`${row.cedant_code || idx}-${row.broker_code || ''}-${row.year || ''}-${row.detail_period || ''}-${row.no || idx}`}
                    className={`transition-colors hover:bg-slate-50 ${
                      isMissing ? 'bg-[#FFF6F5] hover:bg-[#FEECE9]' : 'bg-white'
                    }`}
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{row.no}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium text-slate-700">
                      {row.cedant_code || '-'}
                    </td>
                    <td className="max-w-[260px] truncate px-3.5 py-2.5 font-medium text-slate-800" title={row.cedant_name || ''}>
                      {row.cedant_name || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-slate-600">
                      {row.broker_code || '-'}
                    </td>
                    <td className="max-w-[200px] truncate px-3.5 py-2.5 text-slate-700" title={row.broker_name || ''}>
                      {row.broker_name || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-700">{row.cob || '-'}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600">{row.credit_type || '-'}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-center font-medium text-slate-800">
                      {row.year ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <PeriodTypeBadge period={row.period} />
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-slate-700">
                      {row.detail_period || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-center">
                      <StatusSoaBadge status={row.status_cedant} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
        <div>
          Halaman <span className="font-semibold text-slate-900">{page}</span> dari{' '}
          <span className="font-semibold text-slate-900">{Math.max(1, totalPages)}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange && onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange && onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
