import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  FileSpreadsheet,
  FileText,
  Database,
  AlertCircle,
  RotateCcw,
  Layers,
  CheckCircle2,
  FileWarning,
} from 'lucide-react';
import { getLpcTreatyDetail, exportLpcTreatyDetailFile } from '../../api/monitoringApi';
import MultiYearDropdown from './MultiYearDropdown';
import { StatusSoaBadge, PeriodTypeBadge } from './SoaMissingCedantTab';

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

export default function LpcTreatyDetailModal({ isOpen, row, onClose }) {
  const [statusTreaty, setStatusTreaty] = useState('ALL');
  const [selectedYears, setSelectedYears] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exportingFmt, setExportingFmt] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [detailData, setDetailData] = useState({
    header: null,
    kpi: { total_periods: 0, treaty_ada: 0, treaty_missing: 0 },
    available_years: [],
    rows: [],
  });

  const treatyCode = row?.treaty_code || '';
  const cedantCode = row?.cedant_code || '';
  const brokerCode = row?.broker_code || '';

  // Reset modal-internal filters when opening a different treaty
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      setStatusTreaty('ALL');
      setSelectedYears([]);
      setErrorMsg('');
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, treatyCode, cedantCode]);

  // Escape key and body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose && onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  // Fetch treaty period detail
  useEffect(() => {
    if (!isOpen || !treatyCode) return;
    let ignore = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await getLpcTreatyDetail(treatyCode, {
          cedant_code: cedantCode,
          broker_code: brokerCode,
          status_treaty: statusTreaty,
          years: selectedYears,
        });
        if (!ignore && res) {
          setDetailData({
            header: res.header || null,
            kpi: res.kpi || { total_periods: 0, treaty_ada: 0, treaty_missing: 0 },
            available_years: Array.isArray(res.available_years) ? res.available_years : [],
            rows: Array.isArray(res.rows) ? res.rows : [],
          });
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(
            err?.response?.data?.detail || err?.message || 'Gagal memuat Detail Treaty Missing.'
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 0);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [isOpen, treatyCode, cedantCode, brokerCode, statusTreaty, selectedYears]);

  if (!isOpen || !row) return null;

  const header = detailData.header || row;
  const kpi = detailData.kpi || { total_periods: 0, treaty_ada: 0, treaty_missing: 0 };

  const handleExportDetail = async (fmt) => {
    setExportingFmt(fmt);
    setErrorMsg('');
    try {
      await exportLpcTreatyDetailFile(treatyCode, {
        format: fmt,
        cedant_code: cedantCode,
        broker_code: brokerCode,
        status_treaty: statusTreaty,
        years: selectedYears,
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal mengekspor Detail Treaty Missing.');
    } finally {
      setExportingFmt('');
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 dark:bg-black/65 p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose && onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Detail Treaty Missing"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08)] saas-popover-enter">
        {/* Clean Enterprise Header */}
        <div className="border-b border-[var(--color-line)] bg-[var(--color-surface)] px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-brand)]">
                  <Database className="h-3 w-3" />
                  Detail Treaty (Clickhouse)
                </span>
                {header?.trt_exp_lpc && (
                  <span className="rounded-md border border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ink-body)]">
                    {header.trt_exp_lpc}
                  </span>
                )}
              </div>

              <h2 className="text-base font-semibold text-[var(--color-ink)] sm:text-lg tracking-tight">
                <span className="font-mono text-[var(--color-brand)]">{header?.treaty_code || treatyCode}</span>
                {' — '}
                <span>{header?.treaty_name || row.treaty_name || '-'}</span>
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                <span>
                  <strong className="text-[var(--color-ink)]">Cedant:</strong>{' '}
                  {header?.cedant_name || row.cedant_name || '-'}{' '}
                  <span className="font-mono">({header?.cedant_code || cedantCode || '-'})</span>
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">Broker:</strong>{' '}
                  {header?.broker_name || row.broker_name || '-'}
                  {(header?.broker_code || brokerCode) ? ` (${header?.broker_code || brokerCode})` : ''}
                </span>
                <span>
                  <strong className="text-[var(--color-ink)]">Periode Kontrak:</strong>{' '}
                  <span className="font-mono">
                    {header?.comm_date || row.comm_date || '-'} s/d {header?.expired_date || row.expired_date || '-'}
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-ink)] cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#B42318]/30 bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#B42318]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 3 KPI Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-xl border border-[#0664D0]/25 bg-[var(--color-brand-soft)] p-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0664D0]">
                  TOTAL TREATY
                </p>
                <p className="mt-1 text-2xl font-bold text-[#0664D0]">{formatCount(kpi.total_periods)}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0664D0] text-white">
                <Layers className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#067647]/25 bg-[#E6F4EA] p-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#067647]">
                  TREATY ADA
                </p>
                <p className="mt-1 text-2xl font-bold text-[#067647]">{formatCount(kpi.treaty_ada)}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#067647] text-white">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#B42318]/25 bg-[#FDECEC] p-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B42318]">
                  TREATY MISSING
                </p>
                <p className="mt-1 text-2xl font-bold text-[#B42318]">{formatCount(kpi.treaty_missing)}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D9534A] text-white">
                <FileWarning className="h-4.5 w-4.5" />
              </div>
            </div>
          </div>

          {/* Filter + Export Controls */}
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-44">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Status Treaty
                </label>
                <select
                  value={statusTreaty}
                  onChange={(e) => setStatusTreaty(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-[#0664D0] focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Ada">Ada</option>
                  <option value="Missing">Missing</option>
                </select>
              </div>

              <div className="w-52">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Filter Tahun (Multi)
                </label>
                <MultiYearDropdown
                  years={detailData.available_years}
                  selectedYears={selectedYears}
                  onChange={setSelectedYears}
                  placeholder="Semua tahun"
                />
              </div>

              {(statusTreaty !== 'ALL' || selectedYears.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusTreaty('ALL');
                    setSelectedYears([]);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!!exportingFmt || loading}
                onClick={() => handleExportDetail('xlsx')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0664D0] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0556B5] disabled:opacity-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {exportingFmt === 'xlsx' ? 'Mengunduh...' : 'Export Detail (.xlsx)'}
              </button>
              <button
                type="button"
                disabled={!!exportingFmt || loading}
                onClick={() => handleExportDetail('csv')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0664D0]/35 bg-white px-3.5 text-xs font-semibold text-[#0664D0] transition-colors hover:bg-[var(--color-brand-soft)] disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {exportingFmt === 'csv' ? 'Mengunduh...' : 'CSV'}
              </button>
            </div>
          </div>

          {/* 13-Column Detail Period Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[var(--color-brand)] text-white">
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Treaty Code</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-center">Year</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Detail Period</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Type Period</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Stat Prd From</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Stat Prd To</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Comm Date</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-right">Rate</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-center">Currency</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-right">Premium</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-right">Claim</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-right">Commission</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-right">Net Balance</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-center">Status Treaty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan={14} className="px-4 py-10 text-center text-sm text-slate-400">
                        Memuat rincian periode SOA treaty...
                      </td>
                    </tr>
                  ) : detailData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="px-4 py-10 text-center text-sm text-slate-400">
                        Tidak ada catatan periode SOA untuk treaty dan filter ini.
                      </td>
                    </tr>
                  ) : (
                    detailData.rows.map((item, idx) => {
                      const isMissing =
                        String(item.status_treaty || '').trim().toLowerCase() === 'missing';
                      return (
                        <tr
                          key={`${item.year || ''}-${item.detail_period || ''}-${item.stat_prd_from || ''}-${idx}`}
                          className={`transition-colors ${
                            isMissing ? 'bg-[#FFF6F5] hover:bg-[#FEECE9]' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-[#0664D0]">
                            {header?.treaty_code || treatyCode || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-center font-medium text-slate-800">
                            {item.year ?? '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-slate-800">
                            {item.detail_period || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            <PeriodTypeBadge period={item.type_period} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600">
                            {item.stat_prd_from || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600">
                            {item.stat_prd_to || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600">
                            {item.comm_date || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-slate-600">
                            {formatAmount(item.rate, 4)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-center font-mono text-slate-700">
                            {item.currency || '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-slate-800">
                            {formatAmount(item.premium)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-slate-800">
                            {formatAmount(item.claim)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-slate-800">
                            {formatAmount(item.commission)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-semibold text-[#0664D0]">
                            {formatAmount(item.net_balance)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-center">
                            <StatusSoaBadge status={item.status_treaty} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)] px-6 py-3.5 text-xs text-[var(--color-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5 text-[var(--color-brand)]" />
            Menampilkan {formatCount(detailData.rows.length)} baris periode SOA treaty
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-1.5 font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
