import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StatusSoaBadge, PeriodTypeBadge } from './SoaMissingCedantTab';
import { TableRowsSkeleton } from '../ui';

const formatCount = (val) => {
  const num = Number(val || 0);
  return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
};

const formatAmount = (val, decimals = 2) => {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (!Number.isFinite(num)) return '-';
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export default function SoaMissingTreatyTab({
  rows = [],
  totalNetBalanceIdr = 0,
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
          <h3 className="text-sm font-semibold text-[var(--color-ink)]">Daftar SOA per Treaty</h3>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Menampilkan {formatCount(startRow)}–{formatCount(endRow)} dari {formatCount(total)} baris detail treaty
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
          <span>Baris per halaman:</span>
          <select
            value={size}
            onChange={(e) => onPageSizeChange && onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none"
          >
            {[15, 25, 50, 100].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Horizontally Scrollable Table (23 Columns) */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[2250px] border-collapse text-left text-xs">
          <thead>
            <tr className="bg-[var(--color-brand)] text-white">
              <th className="whitespace-nowrap px-3 py-3 font-semibold">No</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Cedant Code</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Cedant Name</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Treaty Code</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Treaty Name</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Comm Date</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Expired Treaty</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Broker Code</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Broker Name</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Year</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Period</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Detail Period</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Period From</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Period To</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Currency</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Rate</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Premium</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Claim</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Commission</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Net Balance</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-right">Net Balance (IDR)</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Status SOA Cedant</th>
              <th className="whitespace-nowrap px-3 py-3 font-semibold text-center">Status SOA Treaty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <TableRowsSkeleton rows={10} columns={23} />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={23} className="px-4 py-12 text-center text-sm text-slate-400">
                  Tidak ada data Detail Treaty untuk kombinasi filter saat ini.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const isTreatyMissing = String(row.status_treaty || '').trim().toLowerCase() === 'missing';
                return (
                  <tr
                    key={`${row.treaty_code || idx}-${row.cedant_code || ''}-${row.year || ''}-${row.detail_period || ''}-${row.no || idx}`}
                    className={`transition-colors hover:bg-slate-50 ${
                      isTreatyMissing ? 'bg-[#FFF6F5] hover:bg-[#FEECE9]' : 'bg-white'
                    }`}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">{row.no}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono font-medium text-slate-700">
                      {row.cedant_code || '-'}
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-2.5 font-medium text-slate-800" title={row.cedant_name || ''}>
                      {row.cedant_name || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-[#0664D0]">
                      {row.treaty_code || '-'}
                    </td>
                    <td className="max-w-[240px] truncate px-3 py-2.5 text-slate-700" title={row.treaty_name || ''}>
                      {row.treaty_name || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-600">
                      {row.trt_comm_date || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-600">
                      {row.trt_exp_date || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-600">
                      {row.broker_code || '-'}
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-2.5 text-slate-700" title={row.broker_name || ''}>
                      {row.broker_name || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-medium text-slate-800">
                      {row.year ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <PeriodTypeBadge period={row.period} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-700">
                      {row.detail_period || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-600">
                      {row.stat_prd_from || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-600">
                      {row.stat_prd_to || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-slate-700">
                      {row.currency || '-'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-600">
                      {formatAmount(row.rate, 4)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                      {formatAmount(row.premium)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                      {formatAmount(row.claim)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-slate-800">
                      {formatAmount(row.commission)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-medium text-slate-900">
                      {formatAmount(row.net_balance)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[#0664D0]">
                      {formatAmount(row.net_balance_idr)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <StatusSoaBadge status={row.status_cedant} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <StatusSoaBadge status={row.status_treaty} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-800">
              <td colSpan={20} className="px-3.5 py-3 text-right">
                Total Net Balance (IDR) sesuai filter
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[#0664D0]">
                Rp {formatAmount(totalNetBalanceIdr)}
              </td>
              <td colSpan={2} />
            </tr>
          </tfoot>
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
