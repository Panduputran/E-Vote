import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Coins,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Layers,
  ArrowUpRight,
  Search,
  GitCompare,
} from 'lucide-react';
import {
  Modal,
  Badge,
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCardSkeleton,
} from '../ui';
import { getClaimCashcallDetail } from '../../api/borderoApi';
import { formatCurrencyDecimals, formatDate } from './validationConstants';

export default function ValidationCashCallModal({
  isOpen,
  onClose,
  row,
  onOpenPremiMatch,
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [detailData, setDetailData] = useState(null);

  const cedantCode = String(row?.CEDANT_CODE || '').trim();
  const policyNo = String(row?.POLICY_NUMBER || row?.['POLICY NUMBER'] || '').trim();
  const claimNo = String(
    row?.CLAIM_NO || row?.['CLAIM REFFERENCE NUMBER'] || row?.['CLAIM REFERENCE NUMBER'] || ''
  ).trim();
  const dolRaw = String(row?.DATE_OF_LOSS || row?.['DATE OF LOSS'] || '').trim();
  const treatyCode = String(row?.TREATY_CODE || row?.['TREATY CODE'] || '').trim();

  useEffect(() => {
    if (!isOpen || !row || !cedantCode) return;
    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      setLoading(true);
      setErrorMsg('');
      setDetailData(null);
      try {
        const res = await getClaimCashcallDetail({
          cedant_code: cedantCode,
          policy_number: policyNo,
          claim_no: claimNo,
          date_of_loss: dolRaw,
          treaty_code: treatyCode,
          limit: 50,
        });
        if (!ignore) {
          setDetailData(res);
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(
            String(err?.response?.data?.detail || err?.message || 'Gagal memuat rincian Cash Call.')
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, row, cedantCode, policyNo, claimNo, dolRaw, treatyCode]);

  if (!isOpen || !row) return null;

  const summary = detailData?.summary || {};
  const subtotals = detailData?.period_subtotals || [];
  const rows = detailData?.rows || [];
  const gt = summary.grand_totals || {};

  const ccStatus = String(
    summary.cashcall_status || row.CASHCALL_STATUS || row['CASHCALL STATUS'] || ''
  ).trim();
  const ccAmount =
    summary.cashcall_amount ?? Number(row.CASHCALL_AMOUNT ?? row['CASHCALL AMOUNT'] ?? 0);
  const claimAmtGrandTotal =
    gt.claim_amount ??
    rows.reduce((acc, r) => acc + Number(r.claim_amount ?? 0), 0);
  const ccLimit =
    summary.cashcall_limit ?? Number(row.CASHCALL_LIMIT ?? row['CASHCALL LIMIT'] ?? 0);
  const excess = Number(ccAmount || 0) - Number(ccLimit || 0);
  const isCashCallActive =
    ccStatus.toLowerCase().includes('cash call') && !ccStatus.toLowerCase().includes('non');
  const notePeriods =
    summary.note_periods?.length > 0
      ? summary.note_periods
      : String(row.NOTE_CASHCALL || row['NOTE CASHCALL'] || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  const activeCurr = summary.currency || row.CURRENCY || 'IDR';

  const premiPeriod = String(
    summary.premi_period ||
      row.PERIODE_BORDERO_PREMIUM ||
      row['PERIODE BORDERO PREMIUM'] ||
      ''
  ).trim();
  const notMatchCols =
    summary.not_match_columns?.length > 0
      ? summary.not_match_columns
      : String(row.PREMI_CLAIM_COLUMN_NOT_MATCH ?? row['PREMI CLAIM COLUMN NOT MATCH'] ?? '')
          .split('|')
          .map((s) => s.trim())
          .filter((s) => s && s.toUpperCase() !== 'UNKNOWN');
  const isPremiMismatch =
    notMatchCols.length > 0 ||
    !premiPeriod ||
    premiPeriod.toUpperCase() === 'NOT FOUND';

  const handleRedirectRecords = ({ type = 'KLAIM', period = '', search = '' } = {}) => {
    const params = new URLSearchParams();
    params.set('type', type);
    if (cedantCode) params.set('cedant', cedantCode);
    if (period && period !== '-' && period.toUpperCase() !== 'NOT FOUND') {
      params.set('period', period);
    }
    if (search && search !== '-') {
      params.set('search', search);
    }
    params.set('from', 'cashcall');
    onClose?.();
    navigate(`/form/form-fire?${params.toString()}`);
  };

  const handleOpenPremiDiff = () => {
    if (onOpenPremiMatch) {
      onClose?.();
      onOpenPremiMatch(row);
    } else {
      handleRedirectRecords({
        type: 'PREMIUM',
        period: premiPeriod && premiPeriod.toUpperCase() !== 'NOT FOUND' ? premiPeriod : '',
        search: policyNo,
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-6xl"
      title={
        <div className="flex items-center gap-2.5 flex-wrap">
          <Coins className={`w-4 h-4 ${isCashCallActive ? 'text-[var(--color-warning)]' : 'text-[var(--color-brand)]'}`} />
          <span>Rincian Komponen &amp; Akumulasi Cash Call</span>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
              isCashCallActive
                ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/40'
                : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
            }`}
          >
            {ccStatus || 'Status Kosong'}
          </span>
        </div>
      }
      description={`Cedant ${cedantCode} · Policy ${policyNo || '-'} · Claim ${claimNo || '-'} · DOL ${formatDate(dolRaw)} · Treaty ${treatyCode || '-'}`}
    >
      <div className="space-y-4 text-xs">
        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
            <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] block">
              Cash Call Total ({activeCurr})
            </span>
            <span className="text-base font-bold font-mono text-[var(--color-ink)] mt-1 block tabular-nums">
              {formatCurrencyDecimals(ccAmount, 2)}
            </span>
            {!loading && Math.abs(Number(claimAmtGrandTotal) - Number(ccAmount)) > 1 && (
              <span className="text-[10px] font-mono text-[var(--color-ink-muted)] mt-0.5 block">
                Sum Claim Amt tabel: {formatCurrencyDecimals(claimAmtGrandTotal, 2)}
              </span>
            )}
          </div>

          <div className="p-3.5 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
            <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] block">
              Cash Call Limit ({activeCurr})
            </span>
            <span className="text-base font-bold font-mono text-[var(--color-ink)] mt-1 block tabular-nums">
              {formatCurrencyDecimals(ccLimit, 2)}
            </span>
          </div>

          <div
            className={`p-3.5 rounded-[var(--radius-surface)] border ${
              excess > 0
                ? 'bg-[var(--color-warning-soft)] border-[var(--color-warning)]/35'
                : 'bg-[var(--color-valid-soft)] border-[var(--color-valid)]/30'
            }`}
          >
            <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] flex items-center gap-1">
              {excess > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--color-warning)]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-valid)]" />
              )}
              <span>{excess > 0 ? 'Excess Over Limit' : 'Di Bawah / Sisa Limit'}</span>
            </span>
            <span
              className={`text-base font-bold font-mono mt-1 block tabular-nums ${
                excess > 0 ? 'text-[var(--color-warning)]' : 'text-[var(--color-valid)]'
              }`}
            >
              {excess > 0 ? '+' : ''}
              {formatCurrencyDecimals(excess, 2)}
            </span>
          </div>

          <div className="p-3.5 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
            <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[var(--color-brand)]" />
              <span>Cakupan Akumulasi</span>
            </span>
            <span className="text-base font-bold font-mono text-[var(--color-ink)] mt-1 block tabular-nums">
              {summary.total_rows ?? rows.length} Baris · {summary.distinct_periods ?? subtotals.length} Kuartal
            </span>
          </div>
        </div>

        {/* Premi Reconciliation & Mismatch Action Bar (Langsung cek beda & buka Premi) */}
        <div
          className={`p-3 rounded-[var(--radius-surface)] border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
            isPremiMismatch
              ? 'bg-[var(--color-warning-soft)]/70 border-[var(--color-warning)]/35'
              : 'bg-[var(--color-surface)] border-[var(--color-line)]'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            <GitCompare
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isPremiMismatch ? 'text-[var(--color-warning)]' : 'text-[var(--color-brand)]'
              }`}
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[var(--color-ink)]">
                  Pencocokan Polis ke Bordero Premi:
                </span>
                <Badge tone={!isPremiMismatch ? 'valid' : 'warning'}>
                  {premiPeriod || 'Tidak Cocok / Blank Period'}
                </Badge>
              </div>
              {notMatchCols.length > 0 ? (
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[var(--color-ink-muted)]">
                  <span>Kolom berbeda:</span>
                  {notMatchCols.map((col) => (
                    <span
                      key={col}
                      className="px-1.5 py-0.2 rounded bg-[var(--color-surface)] border border-[var(--color-warning)]/40 font-mono text-[10px] font-bold text-[var(--color-warning)]"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--color-ink-muted)]">
                  {isPremiMismatch
                    ? 'Polis tidak ditemukan exact di tabel Premi — klik Detail Beda untuk melihat kandidat polis terdekat dan letak perbedaannya.'
                    : 'Polis klaim cocok dengan data bordero premi. Klik untuk meninjau perbandingan atau membuka data premi.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon={Search}
              onClick={handleOpenPremiDiff}
            >
              {isPremiMismatch ? 'Detail Beda & Cek Premi' : 'Lihat Detail Premi'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={ArrowUpRight}
              onClick={() =>
                handleRedirectRecords({
                  type: 'PREMIUM',
                  period: premiPeriod && premiPeriod.toUpperCase() !== 'NOT FOUND' ? premiPeriod : '',
                  search: policyNo,
                })
              }
            >
              Buka Premi
            </Button>
          </div>
        </div>

        {/* NOTE_CASHCALL Clickable Period Chips */}
        {notePeriods.length > 0 && (
          <div className="p-3 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-ink-muted)] mr-1">
                <Calendar className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                <span>Akumulasi Kuartal (`NOTE_CASHCALL`):</span>
              </span>
              {notePeriods.map((np) => (
                <button
                  key={np}
                  type="button"
                  onClick={() => handleRedirectRecords({ type: 'KLAIM', period: np })}
                  title={`Klik untuk membuka seluruh data Klaim ${cedantCode} periode ${np} di Bordereau Records`}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    isCashCallActive
                      ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/40 hover:bg-[var(--color-warning)] hover:text-white'
                      : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)] hover:bg-[var(--color-brand)] hover:text-white'
                  }`}
                >
                  <span>{np}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
            <span className="text-[10px] text-[var(--color-ink-muted)]">
              Klik periode untuk buka data lengkap di Bordereau Records
            </span>
          </div>
        )}

        {loading ? (
          <TableCardSkeleton
            rows={5}
            columns={7}
            columnTypes={['text', 'badge', 'number', 'number', 'number', 'number', 'number']}
          />
        ) : errorMsg ? (
          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)]">
            {errorMsg}
          </div>
        ) : (
          <>
            {/* Tabel 1: Subtotal per Periode / Kuartal */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-bold text-[var(--color-ink)] uppercase tracking-wide">
                  Ringkasan per Periode / Kuartal
                </h4>
                <span className="text-[11px] text-[var(--color-ink-muted)]">
                  Klik baris kuartal untuk membuka keseluruhan periode tsb di Bordereau Records
                </span>
              </div>
              <div className="overflow-x-auto border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead align="center">UW Year</TableHead>
                      <TableHead align="center">Rows</TableHead>
                      <TableHead numeric>Incurred 100%</TableHead>
                      <TableHead numeric>OR</TableHead>
                      <TableHead numeric>QS</TableHead>
                      <TableHead numeric>Surplus</TableHead>
                      <TableHead numeric>Paid SOA</TableHead>
                      <TableHead numeric>Paid Indore</TableHead>
                      <TableHead numeric>O/S Indore</TableHead>
                      <TableHead numeric>Claim Amt</TableHead>
                      <TableHead numeric>Limit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subtotals.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={12} align="center" className="py-6 text-[var(--color-ink-muted)] italic">
                          Tidak ada subtotal periode ditemukan.
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        {subtotals.map((sp) => (
                          <TableRow
                            key={sp.period}
                            onClick={() => handleRedirectRecords({ type: 'KLAIM', period: sp.period })}
                            title={`Klik untuk membuka seluruh data Klaim ${cedantCode} periode ${sp.period} di Bordereau Records`}
                            className="cursor-pointer hover:bg-[var(--color-brand-soft)]/55 transition-colors group"
                          >
                            <TableCell className="font-mono font-bold text-xs whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-[var(--color-brand)] group-hover:underline">
                                <span>{sp.period}</span>
                                <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:opacity-100" />
                              </span>
                            </TableCell>
                            <TableCell align="center" className="font-mono text-xs">{sp.uw_year}</TableCell>
                            <TableCell align="center" className="font-mono text-xs">{sp.row_count}</TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.incurred_100, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.spreading_or, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.spreading_qs, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.spreading_surplus, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.paid_soa ?? sp.paid_reins_share, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-brand)] tabular-nums">
                              {formatCurrencyDecimals(sp.paid_indore_share, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-claim)] tabular-nums">
                              {formatCurrencyDecimals(sp.os_indore_share, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                              {formatCurrencyDecimals(sp.claim_amount, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(sp.cashcall_limit, 0)}
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-[var(--color-brand-soft)]/70 font-bold border-t-2 border-[var(--color-brand)]/35">
                          <TableCell colSpan={3} className="text-xs font-bold text-[var(--color-brand)]">
                            GRAND TOTAL ({subtotals.length} Kuartal)
                          </TableCell>
                          <TableCell
                            numeric
                            className="font-mono text-xs font-bold tabular-nums"
                            title={
                              gt.incurred_100_dedup !== undefined && gt.incurred_100_dedup !== gt.incurred_100
                                ? `Total seluruh baris: ${formatCurrencyDecimals(gt.incurred_100, 0)} | Dedup (SUMMARY_FLAG_CLAIM=1): ${formatCurrencyDecimals(gt.incurred_100_dedup, 0)}`
                                : undefined
                            }
                          >
                            {formatCurrencyDecimals(gt.incurred_100 || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_or || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_qs || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_surplus || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.paid_soa ?? gt.paid_reins_share ?? 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                            {formatCurrencyDecimals(gt.paid_indore_share || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-claim)] tabular-nums">
                            {formatCurrencyDecimals(gt.os_indore_share || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                            {formatCurrencyDecimals(claimAmtGrandTotal, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(ccLimit, 0)}
                          </TableCell>
                        </TableRow>
                      </>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Tabel 2: Rincian Semua Baris Komponen */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-bold text-[var(--color-ink)] uppercase tracking-wide">
                  Rincian Baris Transaksi Pembentuk ({rows.length} Baris)
                </h4>
                <span className="text-[11px] text-[var(--color-ink-muted)]">
                  Claim Amt: OR + QS (QS) · OR + Surplus (SPL) · Klik baris untuk cari polis spesifik di Bordereau Records
                </span>
              </div>
              <div className="overflow-x-auto max-h-[320px] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead align="center">UW Year</TableHead>
                      <TableHead>Treaty Code</TableHead>
                      <TableHead align="center">QS/SPL</TableHead>
                      <TableHead numeric>Incurred 100%</TableHead>
                      <TableHead numeric>OR</TableHead>
                      <TableHead numeric>QS</TableHead>
                      <TableHead numeric>Surplus</TableHead>
                      <TableHead numeric>Paid SOA</TableHead>
                      <TableHead numeric>Paid Indore</TableHead>
                      <TableHead numeric>O/S Indore</TableHead>
                      <TableHead numeric>Claim Amt</TableHead>
                      <TableHead numeric>Limit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={13} align="center" className="py-8 text-[var(--color-ink-muted)] italic">
                          Tidak ada baris komponen ditemukan untuk kombinasi polis &amp; DOL ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        {rows.map((r, i) => (
                          <TableRow
                            key={`${r.period}_${r.treaty_code}_${r.row_no}_${i}`}
                            onClick={() =>
                              handleRedirectRecords({
                                type: 'KLAIM',
                                period: r.period,
                                search: r.policy_number || policyNo,
                              })
                            }
                            title={`Klik untuk membuka polis ${r.policy_number || policyNo} periode ${r.period} di Bordereau Records`}
                            className="cursor-pointer hover:bg-[var(--color-brand-soft)]/55 transition-colors group"
                          >
                            <TableCell className="font-mono text-xs font-semibold whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-[var(--color-brand)] group-hover:underline">
                                <span>{r.period}</span>
                                <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                              </span>
                            </TableCell>
                            <TableCell align="center" className="font-mono text-xs">{r.uw_year}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold whitespace-nowrap">{r.treaty_code}</TableCell>
                            <TableCell align="center" className="text-[11px] font-mono">
                              <span
                                className={`px-1.5 py-0.5 rounded font-bold border ${
                                  r.treaty_bucket === 'SPL'
                                    ? 'bg-[var(--color-claim-soft)] text-[var(--color-claim)] border-[var(--color-claim-line)]'
                                    : r.treaty_bucket === 'QS'
                                    ? 'bg-[var(--color-premi-soft)] text-[var(--color-premi)] border-[var(--color-premi-line)]'
                                    : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                                }`}
                              >
                                {r.treaty_type || r.treaty_bucket}
                              </span>
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.incurred_100, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.spreading_or, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.spreading_qs, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.spreading_surplus, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.paid_soa ?? r.paid_reins_share, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-brand)] tabular-nums">
                              {formatCurrencyDecimals(r.paid_indore_share, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-claim)] tabular-nums">
                              {formatCurrencyDecimals(r.os_indore_share, 0)}
                            </TableCell>
                            <TableCell
                              numeric
                              className="font-mono text-xs font-semibold text-[var(--color-ink)] tabular-nums"
                              title={
                                r.treaty_bucket === 'QS'
                                  ? `OR (${formatCurrencyDecimals(r.spreading_or, 0)}) + QS (${formatCurrencyDecimals(r.spreading_qs, 0)})`
                                  : r.treaty_bucket === 'SPL'
                                  ? `OR (${formatCurrencyDecimals(r.spreading_or, 0)}) + Surplus (${formatCurrencyDecimals(r.spreading_surplus, 0)})`
                                  : `OR + QS + Surplus`
                              }
                            >
                              {formatCurrencyDecimals(r.claim_amount, 0)}
                            </TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">
                              {formatCurrencyDecimals(r.cashcall_limit, 0)}
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-[var(--color-brand-soft)]/70 font-bold border-t-2 border-[var(--color-brand)]/35">
                          <TableCell colSpan={4} className="text-xs font-bold text-[var(--color-brand)]">
                            GRAND TOTAL ({rows.length} Baris)
                          </TableCell>
                          <TableCell
                            numeric
                            className="font-mono text-xs font-bold tabular-nums"
                            title={
                              gt.incurred_100_dedup !== undefined && gt.incurred_100_dedup !== gt.incurred_100
                                ? `Total seluruh baris: ${formatCurrencyDecimals(gt.incurred_100, 0)} | Dedup (SUMMARY_FLAG_CLAIM=1): ${formatCurrencyDecimals(gt.incurred_100_dedup, 0)}`
                                : undefined
                            }
                          >
                            {formatCurrencyDecimals(gt.incurred_100 || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_or || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_qs || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.spreading_surplus || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(gt.paid_soa ?? gt.paid_reins_share ?? 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                            {formatCurrencyDecimals(gt.paid_indore_share || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-claim)] tabular-nums">
                            {formatCurrencyDecimals(gt.os_indore_share || 0, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                            {formatCurrencyDecimals(claimAmtGrandTotal, 0)}
                          </TableCell>
                          <TableCell numeric className="font-mono text-xs font-bold tabular-nums">
                            {formatCurrencyDecimals(ccLimit, 0)}
                          </TableCell>
                        </TableRow>
                      </>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
