import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileWarning,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Modal, Badge, Button } from '../ui';
import { buildRuleDiagnostic } from '../../utils/validationRuleDiagnostics';

export default function ValidationRuleReasonModal({
  isOpen,
  onClose,
  row,
  ruleKey,
  category = 'PREMI',
  onOpenCorrection,
}) {
  const diagnostic = useMemo(() => {
    if (!row || !ruleKey) return null;
    return buildRuleDiagnostic(row, ruleKey, category);
  }, [row, ruleKey, category]);

  if (!isOpen || !row || !diagnostic) return null;

  const isClaim = String(category || 'PREMI').toUpperCase() === 'KLAIM';
  const treatyDisp =
    row.TREATY_CODE ||
    [row.TREATY_CODE_QS, row.TREATY_CODE_SURPLUS].filter(Boolean).join(' / ') ||
    '-';

  const sourceBadge =
    diagnostic.statusSource === 'MANUAL_OVERRIDE' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-400">
        Manual Override Active
      </span>
    ) : diagnostic.statusSource === 'USER_CORRECTED' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-400">
        <Sparkles className="w-3 h-3" />
        <span>Re-evaluated (User Corrected)</span>
      </span>
    ) : (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
        SAS Default
      </span>
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5 flex-wrap">
          <span>Validation Reason: {diagnostic.ruleLabel}</span>
          {diagnostic.effectiveStatus === 'VALID' ? (
            <Badge tone="valid" icon={CheckCircle2}>Valid</Badge>
          ) : diagnostic.effectiveStatus === 'INVALID' ? (
            <Badge tone="danger" icon={AlertTriangle}>Invalid</Badge>
          ) : (
            <Badge tone="neutral">-</Badge>
          )}
          {sourceBadge}
        </div>
      }
      description={`Rule Key: ${diagnostic.ruleKey}`}
      maxWidth="max-w-2xl"
      footer={
        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] text-[var(--color-ink-muted)]">
            {diagnostic.relatedEditableFields.length > 0
              ? `Related IPR fields: ${diagnostic.relatedEditableFields.join(', ')}`
              : 'Contract / system reference rule'}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            {onOpenCorrection && (
              <Button
                variant="primary"
                size="sm"
                icon={Edit3}
                onClick={() => {
                  onClose();
                  onOpenCorrection(row, diagnostic.ruleKey);
                }}
              >
                Correct Row Data
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Identitas Singkat Baris */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Cedant / Period</span>
            <span className="font-mono font-bold text-[var(--color-ink)]">
              {row.CEDANT_CODE || '-'} · {row.PERIOD || '-'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Policy Number</span>
            <span className="font-mono font-semibold text-[var(--color-brand)] truncate block" title={row.POLICY_NUMBER}>
              {row.POLICY_NUMBER || '-'}
            </span>
          </div>
          {isClaim ? (
            <div>
              <span className="text-[10px] text-[var(--color-ink-muted)] block">Claim No</span>
              <span className="font-mono font-semibold text-[var(--color-ink)] truncate block">
                {row.CLAIM_NO || '-'}
              </span>
            </div>
          ) : (
            <div>
              <span className="text-[10px] text-[var(--color-ink-muted)] block">Row No</span>
              <span className="font-mono font-semibold text-[var(--color-ink)]">#{row.NO || '-'}</span>
            </div>
          )}
          <div>
            <span className="text-[10px] text-[var(--color-ink-muted)] block">Treaty Code</span>
            <span className="font-mono font-semibold text-[var(--color-ink)] truncate block">{treatyDisp}</span>
          </div>
        </div>

        {/* Ringkasan Auto-Diagnostic */}
        <div
          className={`p-3.5 rounded-[var(--radius-surface)] border flex items-start gap-2.5 ${
            diagnostic.effectiveStatus === 'INVALID'
              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
              : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
          }`}
        >
          {diagnostic.effectiveStatus === 'INVALID' ? (
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div>
            <span className="font-bold text-[var(--color-ink)] block mb-0.5">
              Automated Diagnostic Result (Actual DB Values)
            </span>
            <p className="text-[var(--color-ink)] leading-relaxed">{diagnostic.summaryText}</p>
          </div>
        </div>

        {/* Mini-Tabel Perbandingan Nilai */}
        {diagnostic.comparisons.length > 0 && (
          <div className="border border-[var(--color-line)] rounded-[var(--radius-surface)] overflow-hidden">
            <div className="px-3 py-2 bg-[var(--color-surface-sunken)] border-b border-[var(--color-line)] font-bold text-[11px] text-[var(--color-ink)]">
              Trigger Value vs Reference Comparison
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--color-surface-sunken)]/50 text-[10px] uppercase text-[var(--color-ink-muted)] border-b border-[var(--color-line)]">
                    <th className="px-3 py-2 font-semibold">Parameter</th>
                    <th className="px-3 py-2 font-semibold">Actual Value</th>
                    <th className="px-3 py-2 font-semibold">Reference / Details</th>
                    <th className="px-3 py-2 font-semibold text-right">Diff (Δ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  {diagnostic.comparisons.map((cmp, i) => (
                    <tr
                      key={i}
                      className={
                        cmp.status === 'ISSUE'
                          ? 'bg-rose-50/40 dark:bg-rose-950/20'
                          : ''
                      }
                    >
                      <td className="px-3 py-2 font-medium text-[var(--color-ink)]">{cmp.label}</td>
                      <td
                        className={`px-3 py-2 font-mono font-semibold ${
                          cmp.status === 'ISSUE'
                            ? 'text-rose-700 dark:text-rose-300'
                            : cmp.status === 'OK'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[var(--color-ink)]'
                        }`}
                      >
                        {cmp.actual}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-[var(--color-ink-muted)]">{cmp.reference}</td>
                      <td
                        className={`px-3 py-2 font-mono text-right font-semibold ${
                          cmp.status === 'ISSUE' && cmp.diff !== '-'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[var(--color-ink-muted)]'
                        }`}
                      >
                        {cmp.diff}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Audit Trail Data Correction / Override User */}
        {(diagnostic.correctionAudit.length > 0 || diagnostic.overrideAudit) && (
          <div className="p-3 rounded-[var(--radius-surface)] bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-300 dark:border-indigo-800 space-y-2">
            <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-600" />
              <span>User Data Correction History (Non-Destructive)</span>
            </span>
            {diagnostic.correctionAudit.map((ca) => (
              <div
                key={ca.fieldKey}
                className="text-[11px] bg-[var(--color-surface)] p-2 rounded border border-indigo-200 dark:border-indigo-800 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                    {ca.field_label || ca.fieldKey}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)]">
                    By: <strong>{ca.updated_by}</strong> ({ca.updated_at?.slice(0, 19).replace('T', ' ')})
                  </span>
                </div>
                <div className="font-mono">
                  <span className="text-[var(--color-ink-muted)]">SAS: {ca.original_value || '(empty)'}</span>
                  {' -> '}
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">{ca.corrected_value}</span>
                </div>
                <div className="text-[var(--color-ink-muted)] italic">Reason: &ldquo;{ca.reason}&rdquo;</div>
              </div>
            ))}
            {diagnostic.overrideAudit && (
              <div className="text-[11px] bg-amber-50/70 dark:bg-amber-950/30 p-2 rounded border border-amber-300 space-y-0.5">
                <div className="font-bold text-amber-900 dark:text-amber-200">
                  Manual Override Rule: {diagnostic.overrideAudit.original_value || '-'} {'->'} {diagnostic.overrideAudit.override_value}
                </div>
                {diagnostic.overrideAudit.reason && (
                  <div className="italic text-[var(--color-ink-muted)]">
                    Reason: &ldquo;{diagnostic.overrideAudit.reason}&rdquo; ({diagnostic.overrideAudit.updated_by})
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SAS Script Error & Cedant Note */}
        {(diagnostic.sasErrorSnippet || diagnostic.cedantNote) && (
          <div className="p-3 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] space-y-1.5">
            <span className="font-bold text-[11px] text-[var(--color-ink-muted)] flex items-center gap-1.5">
              <FileWarning className="w-3.5 h-3.5" />
              <span>SAS Script Error &amp; Cedant Note</span>
            </span>
            {diagnostic.sasErrorSnippet && (
              <p className="font-mono text-[11px] text-[var(--color-ink)] bg-[var(--color-surface)] p-2 rounded border border-[var(--color-line)]">
                VALIDATION ERROR (SAS): {diagnostic.sasErrorSnippet}
              </p>
            )}
            {diagnostic.cedantNote && (
              <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                Cedant NOTE: {diagnostic.cedantNote}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
