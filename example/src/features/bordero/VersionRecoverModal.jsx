import { useState, useEffect } from 'react';
import { RotateCcw, ShieldCheck, AlertCircle, ArrowRight, Database } from 'lucide-react';
import { Modal, Button } from '../../components/ui';
import { getVersionPreview, recoverDataVersion } from '../../api/borderoApi';
import { formatApiErrorMessage } from '../../utils/apiClient';
import { formatVersionLabel } from '../../utils/versionUtils';

export default function VersionRecoverModal({
  version,
  isOpen,
  onClose,
  onRecovered,
}) {
  const [backupCurrent, setBackupCurrent] = useState(true);
  const [notes, setNotes] = useState('');
  const [activeRows, setActiveRows] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !version) return;
    queueMicrotask(() => {
      setBackupCurrent(true);
      setNotes('');
      setError('');
      if (version.active_period_rows !== undefined && version.active_period_rows !== null) {
        setActiveRows(version.active_period_rows);
      } else {
        setActiveRows(null);
        getVersionPreview(version.id, { page: 1, limit: 1 })
          .then((res) => {
            if (res?.version?.active_period_rows !== undefined) {
              setActiveRows(res.version.active_period_rows);
            }
          })
          .catch(() => {});
      }
    });
  }, [isOpen, version]);

  if (!isOpen || !version) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await recoverDataVersion(version.id, {
        backup_current: backupCurrent,
        notes: notes.trim() || undefined,
      });
      if (onRecovered) onRecovered(res);
      onClose();
    } catch (err) {
      setError(formatApiErrorMessage(err, 'Failed to recover historical version.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={submitting ? () => {} : onClose}
      title={`Recover Data Version — ${formatVersionLabel(version)}`}
      description="Restore archived period records back into the active dataset"
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={RotateCcw}
            loading={submitting}
            onClick={handleConfirm}
          >
            Confirm &amp; Recover Data
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-1 text-xs">
        {error && (
          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Comparison Summary Box */}
        <div className="p-3.5 rounded-[var(--radius-card)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-ink-muted)] font-semibold uppercase tracking-wider text-[10px]">
              Target Dataset &amp; Period
            </span>
            <span className="font-mono font-bold text-[var(--color-brand)]">
              {version.source_table} • {version.period}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-2 pt-2 border-t border-[var(--color-line)]/70">
            <div className="sm:col-span-5 p-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-valid)]/30">
              <div className="text-[10px] font-bold uppercase text-[var(--color-valid)]">
                Historical Snapshot ({formatVersionLabel(version)})
              </div>
              <div className="text-sm font-mono font-bold text-[var(--color-ink)] mt-0.5 tabular-nums">
                {(version.row_count || 0).toLocaleString('en-US')} rows
              </div>
              <div className="text-[10px] font-mono text-[var(--color-ink-muted)] truncate">
                {version.period}
              </div>
            </div>

            <div className="sm:col-span-1 flex justify-center text-[var(--color-valid)]">
              <ArrowRight className="w-4 h-4" />
            </div>

            <div className="sm:col-span-5 p-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)]">
              <div className="text-[10px] font-bold uppercase text-[var(--color-ink-muted)] flex items-center gap-1">
                <Database className="w-3 h-3" /> Current Active Dataset
              </div>
              <div className="text-sm font-mono font-bold text-[var(--color-ink)] mt-0.5 tabular-nums">
                {activeRows !== null ? `${activeRows.toLocaleString('en-US')} rows` : 'Checking...'}
              </div>
              <div className="text-[10px] font-mono text-[var(--color-ink-muted)] truncate">
                {version.source_table}
              </div>
            </div>
          </div>
        </div>

        {/* Safety Backup Toggle */}
        <label className="flex items-start gap-3 p-3 rounded-[var(--radius-card)] border border-[var(--color-valid)]/30 bg-[var(--color-valid-soft)]/50 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={backupCurrent}
            onChange={(e) => setBackupCurrent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--color-valid)] rounded cursor-pointer"
          />
          <div className="space-y-0.5">
            <div className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-valid)]" />
              <span>Auto-backup current active records before recovery (Recommended)</span>
            </div>
            <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
              Active records for period <strong>{version.period}</strong> will be archived automatically as a new safety snapshot before being replaced, allowing you to undo this recovery anytime.
            </p>
          </div>
        </label>

        {/* Optional Audit Note */}
        <div className="space-y-1">
          <label className="block font-semibold text-[var(--color-ink)]">
            Recovery Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Revert to initial bordereau submission prior to cedant revision..."
            className="w-full px-3 py-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
          />
        </div>
      </div>
    </Modal>
  );
}
