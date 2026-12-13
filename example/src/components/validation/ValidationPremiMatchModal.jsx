import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  Search,
  FileText,
  ArrowUpRight,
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
import { getClaimPremiMatch } from '../../api/borderoApi';
import { formatCurrencyDecimals, formatDate } from './validationConstants';

/**
 * Character-level visual diff highlighter for Policy Number / short text comparison.
 * Highlights the exact differing segment between Claim value and Premi value.
 */
function renderStringDiff(val, otherVal) {
  const a = String(val || '').trim();
  const b = String(otherVal || '').trim();
  if (!a) return <span className="text-[var(--color-ink-muted)] italic">(kosong)</span>;
  if (!b || a.toUpperCase() === b.toUpperCase()) {
    return <span>{a}</span>;
  }

  let prefixLen = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefixLen < minLen && a[prefixLen].toUpperCase() === b[prefixLen].toUpperCase()) {
    prefixLen += 1;
  }

  let suffixLen = 0;
  while (
    suffixLen < minLen - prefixLen &&
    a[a.length - 1 - suffixLen].toUpperCase() === b[b.length - 1 - suffixLen].toUpperCase()
  ) {
    suffixLen += 1;
  }

  const prefix = a.slice(0, prefixLen);
  const diffMid = a.slice(prefixLen, a.length - suffixLen);
  const suffix = suffixLen > 0 ? a.slice(a.length - suffixLen) : '';

  return (
    <span>
      {prefix}
      {diffMid && (
        <mark className="px-0.5 rounded bg-[var(--color-danger-soft)] text-[var(--color-danger)] font-bold underline decoration-[var(--color-danger)]/60">
          {diffMid}
        </mark>
      )}
      {suffix}
    </span>
  );
}

function normVal(v) {
  return String(v ?? '').trim().toUpperCase();
}

export default function ValidationPremiMatchModal({ isOpen, onClose, row }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [matchData, setMatchData] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const cedantCode = String(row?.CEDANT_CODE || '').trim();
  const policyNo = String(row?.POLICY_NUMBER || row?.['POLICY NUMBER'] || '').trim();
  const insuredName = String(row?.INSURED_NAME || row?.['INSURED NAME'] || '').trim();
  const premiPeriod = String(
    row?.PERIODE_BORDERO_PREMIUM ?? row?.['PERIODE BORDERO PREMIUM'] ?? ''
  ).trim();
  const uwYear = String(row?.UW_YEAR || row?.['UW YEAR'] || '').trim();
  const treatyCode = String(row?.TREATY_CODE || row?.['TREATY CODE'] || '').trim();
  const occCode = String(row?.OCCUPATION_CODE || row?.['OCCUPATION CODE'] || '').trim();
  const claimCurrency = String(row?.CURRENCY || 'IDR').trim().toUpperCase();
  const claimPoiStart = formatDate(row?.['PERIOD OF INSURANCE START'] ?? row?.INCEPTION_DATE);
  const claimPoiEnd = formatDate(row?.['PERIOD OF INSURANCE END'] ?? row?.EXPIRY_DATE);
  const notMatchNote = String(
    row?.PREMI_CLAIM_COLUMN_NOT_MATCH ?? row?.['PREMI CLAIM COLUMN NOT MATCH'] ?? ''
  ).trim();

  useEffect(() => {
    if (!isOpen || !row || !cedantCode) return;
    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      setLoading(true);
      setErrorMsg('');
      setMatchData(null);
      setSelectedIdx(0);
      try {
        const res = await getClaimPremiMatch({
          cedant_code: cedantCode,
          policy_number: policyNo,
          insured_name: insuredName,
          premi_period: premiPeriod,
          uw_year: uwYear,
          treaty_code: treatyCode,
          not_match_note: notMatchNote,
          limit: 50,
        });
        if (!ignore) {
          setMatchData(res);
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(
            String(
              err?.response?.data?.detail ||
                err?.message ||
                'Gagal memuat data pencocokan polis ke bordero premi.'
            )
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
  }, [isOpen, row, cedantCode, policyNo, insuredName, premiPeriod, uwYear, treatyCode, notMatchNote]);

  const rows = useMemo(() => matchData?.rows || [], [matchData]);
  const activePremiRow = rows[selectedIdx] || rows[0] || null;

  const comparisonFields = useMemo(() => {
    if (!activePremiRow) return [];
    const premiPoiStart = formatDate(activePremiRow.poi_start);
    const premiPoiEnd = formatDate(activePremiRow.poi_end);
    const list = [
      {
        key: 'POLICY_NUMBER',
        label: 'Policy Number',
        claimVal: policyNo,
        premiVal: activePremiRow.policy_number || '',
        charDiff: true,
        isMatch: normVal(policyNo) !== '' && normVal(policyNo) === normVal(activePremiRow.policy_number),
      },
      {
        key: 'INSURED_NAME',
        label: 'Insured Name',
        claimVal: insuredName,
        premiVal: activePremiRow.insured_name || '',
        charDiff: true,
        isMatch:
          !normVal(insuredName) ||
          !normVal(activePremiRow.insured_name) ||
          normVal(insuredName) === normVal(activePremiRow.insured_name),
      },
      {
        key: 'UW_YEAR',
        label: 'UW Year',
        claimVal: uwYear,
        premiVal: activePremiRow.uw_year || '',
        isMatch: normVal(uwYear) === normVal(activePremiRow.uw_year),
      },
      {
        key: 'CURRENCY',
        label: 'Currency',
        claimVal: claimCurrency,
        premiVal: activePremiRow.currency || '',
        isMatch: normVal(claimCurrency) === normVal(activePremiRow.currency),
      },
      {
        key: 'OCCUPATION_CODE',
        label: 'Occupation Code',
        claimVal: occCode,
        premiVal: activePremiRow.occupation_code || '',
        isMatch: normVal(occCode) === normVal(activePremiRow.occupation_code),
      },
      {
        key: 'POI',
        label: 'POI Start – End',
        claimVal: `${claimPoiStart} – ${claimPoiEnd}`,
        premiVal: `${premiPoiStart} – ${premiPoiEnd}`,
        isMatch: claimPoiStart === premiPoiStart && claimPoiEnd === premiPoiEnd,
      },
      {
        key: 'TREATY_CODE',
        label: 'Treaty Code',
        claimVal: treatyCode,
        premiVal: activePremiRow.treaty_code || '',
        isMatch: !normVal(treatyCode) || normVal(treatyCode) === normVal(activePremiRow.treaty_code),
      },
    ];
    // Sort mismatches first so differences stand out immediately
    return [...list].sort((a, b) => Number(a.isMatch) - Number(b.isMatch));
  }, [activePremiRow, policyNo, insuredName, uwYear, claimCurrency, occCode, claimPoiStart, claimPoiEnd, treatyCode]);

  if (!isOpen || !row) return null;

  const matchStatus = matchData?.match_status || '';
  const notMatchCols = matchData?.not_match_columns || [];
  const diffCount = comparisonFields.filter((f) => !f.isMatch).length;

  const handleOpenPremiInRecords = (targetPeriod = '', targetSearch = '') => {
    const params = new URLSearchParams();
    params.set('type', 'PREMIUM');
    if (cedantCode) params.set('cedant', cedantCode);
    if (targetPeriod && targetPeriod !== '-' && targetPeriod.toUpperCase() !== 'NOT FOUND') {
      params.set('period', targetPeriod);
    }
    if (targetSearch && targetSearch !== '-') {
      params.set('search', targetSearch);
    }
    params.set('from', 'premi-match');
    onClose?.();
    navigate(`/form/form-fire?${params.toString()}`);
  };

  const statusMeta =
    matchStatus === 'MATCHED'
      ? {
          tone: 'bg-[var(--color-valid-soft)] border-[var(--color-valid)]/30 text-[var(--color-valid)]',
          icon: <CheckCircle2 className="w-4 h-4 text-[var(--color-valid)] shrink-0" />,
          title: `Matched Period (${premiPeriod}) — Polis ditemukan di bordero_premi_fire_test`,
          desc: 'Nomor polis klaim dan periode premi cocok dengan catatan di tabel public.bordero_premi_fire_test.',
        }
      : matchStatus === 'NEAR_CANDIDATE_FOUND'
      ? {
          tone: 'bg-[var(--color-warning-soft)] border-[var(--color-warning)]/35 text-[var(--color-warning)]',
          icon: <AlertTriangle className="w-4 h-4 text-[var(--color-warning)] shrink-0" />,
          title: 'Exact Policy Tidak Cocok — Ditemukan Kandidat Polis Mirip di Bordero Premi',
          desc: 'Nomor polis klaim tidak sama persis dengan tabel Premi (misal beda spasi/strip/suffix), namun kandidat polis terdekat ditemukan untuk perbandingan di bawah.',
        }
      : matchStatus === 'FOUND_DIFFERENT_OR_BLANK_PERIOD'
      ? {
          tone: 'bg-[var(--color-warning-soft)] border-[var(--color-warning)]/35 text-[var(--color-warning)]',
          icon: <AlertTriangle className="w-4 h-4 text-[var(--color-warning)] shrink-0" />,
          title: 'Polis Ditemukan di Premi dengan Catatan Perbedaan Kolom / Periode',
          desc: 'Nomor polis ditemukan pada public.bordero_premi_fire_test, namun terdapat perbedaan atribut pencocokan atau PERIODE BORDERO PREMIUM kosong.',
        }
      : matchStatus === 'NOT_FOUND_CEDANT_MISSING'
      ? {
          tone: 'bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink)]',
          icon: <AlertTriangle className="w-4 h-4 text-[var(--color-warning)] shrink-0" />,
          title: `NOT FOUND — Data Premi Cedant ${cedantCode} Belum Tersedia`,
          desc: `Cedant ${cedantCode} belum memiliki data di public.bordero_premi_fire_test, sehingga klaim ini belum bisa dicocokkan ke polis premi.`,
        }
      : {
          tone: 'bg-[var(--color-danger-soft)] border-[var(--color-danger)]/30 text-[var(--color-danger)]',
          icon: <AlertTriangle className="w-4 h-4 text-[var(--color-danger)] shrink-0" />,
          title: 'NOT FOUND — Polis Tidak Ditemukan di Tabel Premi',
          desc: `Cedant ${cedantCode} sudah memiliki data premi di bordero_premi_fire_test, tetapi nomor polis "${policyNo || '-'}" tidak ditemukan.`,
        };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-6xl"
      title={
        <div className="flex items-center gap-2.5 flex-wrap">
          <Search className="w-4 h-4 text-[var(--color-brand)]" />
          <span>Detail Pencocokan Polis Klaim vs Bordero Premi</span>
          {premiPeriod ? (
            <Badge tone={premiPeriod.toUpperCase() === 'NOT FOUND' ? 'neutral' : 'valid'}>
              {premiPeriod}
            </Badge>
          ) : (
            <Badge tone="warning">Mismatch / Blank Period</Badge>
          )}
        </div>
      }
      description={`Cedant ${cedantCode} · Claim Period ${row.PERIOD || row.period || '-'} · Policy ${policyNo || '-'} · Treaty ${treatyCode || '-'}`}
    >
      <div className="space-y-4 text-xs">
        {/* Claim Reference Strip (Zip Code Dihapus sesuai revisi — 5 kolom simetris) */}
        <div className="p-3 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Cedant / Period</span>
            <span className="font-mono font-bold text-[var(--color-ink)]">
              {cedantCode} · {row.PERIOD || row.period || '-'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Policy Number (Klaim)</span>
            <span className="font-mono font-semibold text-[var(--color-brand)] break-all">
              {policyNo || '-'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">UW Year / Curr</span>
            <span className="font-mono font-semibold text-[var(--color-ink)]">
              {uwYear || '-'} · {claimCurrency}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Occupation Code</span>
            <span className="font-mono text-[var(--color-ink)]">
              {occCode || '-'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">POI Start – End</span>
            <span className="font-mono text-[var(--color-ink)]">
              {claimPoiStart} – {claimPoiEnd}
            </span>
          </div>
        </div>

        {loading ? (
          <TableCardSkeleton
            rows={5}
            columns={6}
            columnTypes={['code', 'text', 'badge', 'number', 'number', 'badge']}
          />
        ) : errorMsg ? (
          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)]">
            {errorMsg}
          </div>
        ) : (
          <>
            {/* Status Banner + Direct Open Premi Button */}
            <div className={`p-3.5 rounded-[var(--radius-surface)] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${statusMeta.tone}`}>
              <div className="flex items-start gap-2.5">
                {statusMeta.icon}
                <div>
                  <div className="font-bold text-xs">{statusMeta.title}</div>
                  <p className="text-[11px] opacity-90 mt-0.5 text-[var(--color-ink-body)]">{statusMeta.desc}</p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={ArrowUpRight}
                className="shrink-0 self-end sm:self-center"
                onClick={() =>
                  handleOpenPremiInRecords(
                    activePremiRow?.period || (premiPeriod.toUpperCase() !== 'NOT FOUND' ? premiPeriod : ''),
                    activePremiRow?.policy_number || policyNo
                  )
                }
              >
                Buka Premi di Bordereau Records
              </Button>
            </div>

            {/* PREMI_CLAIM_COLUMN_NOT_MATCH Pills */}
            {notMatchCols.length > 0 && (
              <div className="p-3 rounded-[var(--radius-surface)] bg-[var(--color-warning-soft)]/70 border border-[var(--color-warning)]/30 space-y-1.5">
                <span className="text-[11px] font-bold text-[var(--color-warning)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Kolom Tidak Cocok dari SAS (`PREMI_CLAIM_COLUMN_NOT_MATCH`):</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {notMatchCols.map((col) => (
                    <span
                      key={col}
                      className="px-2 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-warning)] border border-[var(--color-warning)]/40 font-mono text-[10px] font-bold"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Side-by-Side Field Diff Panel (Menunjukkan persis letak perbedaan Klaim vs Premi) */}
            {activePremiRow && (
              <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-[var(--color-brand)]" />
                    <span className="text-xs font-bold text-[var(--color-ink)]">
                      Perbandingan Atribut Klaim vs Premi ({activePremiRow.period} · {activePremiRow.treaty_code})
                    </span>
                    <Badge tone={diffCount === 0 ? 'valid' : 'warning'}>
                      {diffCount === 0 ? 'Semua Atribut Cocok' : `${diffCount} Atribut Berbeda`}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenPremiInRecords(activePremiRow.period, activePremiRow.policy_number)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                  >
                    <span>Lihat baris premi ini di Bordereau Records</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 text-[11px] text-[var(--color-ink-muted)]">
                        <th className="px-4 py-2 text-left font-semibold w-40">Atribut</th>
                        <th className="px-4 py-2 text-left font-semibold">Nilai di Klaim</th>
                        <th className="px-4 py-2 text-left font-semibold">Nilai di Premi</th>
                        <th className="px-4 py-2 text-center font-semibold w-28">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)]/60">
                      {comparisonFields.map((f) => (
                        <tr
                          key={f.key}
                          className={!f.isMatch ? 'bg-[var(--color-danger-soft)]/35' : ''}
                        >
                          <td className="px-4 py-2 font-semibold text-[var(--color-ink)] whitespace-nowrap">
                            {f.label}
                          </td>
                          <td className="px-4 py-2 font-mono text-xs text-[var(--color-ink)] break-all">
                            {f.charDiff && !f.isMatch
                              ? renderStringDiff(f.claimVal, f.premiVal)
                              : f.claimVal || <span className="text-[var(--color-ink-muted)] italic">(kosong)</span>}
                          </td>
                          <td className="px-4 py-2 font-mono text-xs text-[var(--color-ink)] break-all">
                            {f.charDiff && !f.isMatch
                              ? renderStringDiff(f.premiVal, f.claimVal)
                              : f.premiVal || <span className="text-[var(--color-ink-muted)] italic">(kosong)</span>}
                          </td>
                          <td className="px-4 py-2 text-center whitespace-nowrap">
                            <Badge tone={f.isMatch ? 'valid' : 'danger'}>
                              {f.isMatch ? 'Cocok' : 'Berbeda'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Matched / Candidate Premium Records Table (Zip Code Dihapus!) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-bold text-[var(--color-ink)] uppercase tracking-wide">
                  Data Polis di Bordero Premi ({rows.length} Baris Ditemukan)
                </h4>
                {rows.length > 1 && (
                  <span className="text-[11px] text-[var(--color-ink-muted)]">
                    Klik baris untuk membandingkan atributnya di panel atas
                  </span>
                )}
              </div>

              <div className="overflow-x-auto max-h-[340px] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead align="center">Match</TableHead>
                      <TableHead>Policy Number</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Treaty Code</TableHead>
                      <TableHead align="center">QS/SPL</TableHead>
                      <TableHead align="center">UW Year</TableHead>
                      <TableHead align="center">Curr</TableHead>
                      <TableHead numeric>100% TSI</TableHead>
                      <TableHead numeric>100% Premium</TableHead>
                      <TableHead numeric>100% Ceded</TableHead>
                      <TableHead numeric>RI Share Indore</TableHead>
                      <TableHead align="center">Occ Code</TableHead>
                      <TableHead align="center">POI Start – End</TableHead>
                      <TableHead align="center">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={14} align="center" className="py-8 text-[var(--color-ink-muted)] italic">
                          Tidak ada baris polis premi yang ditemukan pada public.bordero_premi_fire_test.
                        </TableCell>
                      </TableRow>
                    ) : (
                      rows.map((pr, idx) => {
                        const isSelected = idx === selectedIdx;
                        const isNear = pr.match_type === 'NEAR_POLICY_CANDIDATE';
                        return (
                          <TableRow
                            key={`${pr.period}_${pr.treaty_code}_${pr.policy_number}_${idx}`}
                            onClick={() => setSelectedIdx(idx)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--color-brand-soft)]/70'
                                : pr.is_exact_period_match
                                ? 'bg-[var(--color-valid-soft)]/40 hover:bg-[var(--color-surface-sunken)]'
                                : 'hover:bg-[var(--color-surface-sunken)]'
                            }`}
                          >
                            <TableCell align="center" className="whitespace-nowrap">
                              {pr.is_exact_period_match ? (
                                <Badge tone="valid">Exact Period</Badge>
                              ) : isNear ? (
                                <Badge tone="warning">Kandidat Mirip</Badge>
                              ) : (
                                <Badge tone="neutral">Same Policy</Badge>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap">
                              {isNear ? renderStringDiff(pr.policy_number, policyNo) : pr.policy_number}
                            </TableCell>
                            <TableCell className="font-mono text-xs font-bold whitespace-nowrap">{pr.period}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold whitespace-nowrap" title={pr.treaty_name}>
                              {pr.treaty_code}
                            </TableCell>
                            <TableCell align="center" className="font-mono text-xs whitespace-nowrap">{pr.treaty_type || '-'}</TableCell>
                            <TableCell align="center" className="font-mono text-xs">{pr.uw_year}</TableCell>
                            <TableCell align="center" className="font-mono text-xs">{pr.currency}</TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">{formatCurrencyDecimals(pr.tsi_100, 0)}</TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">{formatCurrencyDecimals(pr.premium_100, 2)}</TableCell>
                            <TableCell numeric className="font-mono text-xs tabular-nums">{formatCurrencyDecimals(pr.ceded_premium_100, 2)}</TableCell>
                            <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-brand)] tabular-nums">
                              {formatCurrencyDecimals(pr.indore_share, 2)}
                            </TableCell>
                            <TableCell align="center" className="font-mono text-xs">{pr.occupation_code || '-'}</TableCell>
                            <TableCell align="center" className="font-mono text-xs whitespace-nowrap">
                              {formatDate(pr.poi_start)} – {formatDate(pr.poi_end)}
                            </TableCell>
                            <TableCell align="center" className="whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenPremiInRecords(pr.period, pr.policy_number);
                                }}
                                title={`Buka polis ${pr.policy_number} periode ${pr.period} di Bordereau Records (Premium)`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                <span>Buka</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </TableCell>
                          </TableRow>
                        );
                      })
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
