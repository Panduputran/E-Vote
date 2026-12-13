import { useNavigate } from 'react-router-dom';
import { useJob } from '../../context/JobContext';
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  ChevronDown,
  X,
  ArrowRight,
  Clock,
  Layers,
  Pause,
  CheckCheck,
  Loader2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { findCob } from '../../constants/data';

/**
 * FloatingJobWidget — Enterprise background-processing monitoring console.
 * Displays live ingestion jobs, staged records, and operational execution status.
 */
export default function FloatingJobWidget() {
  const {
    jobs,
    isOpen,
    isMinimized,
    setIsMinimized,
    pauseJob,
    resumeJob,
    cancelJob,
    dismissJob,
    clearFinishedJobs,
  } = useJob();
  const navigate = useNavigate();

  if (!isOpen || !jobs || jobs.length === 0) {
    return null;
  }

  const processingCount = jobs.filter((j) => j.status === 'PROCESSING').length;
  const pendingCount = jobs.filter((j) => j.status === 'PENDING').length;
  const awaitingCommitCount = jobs.filter(
    (j) => j.status === 'AWAITING_COMMIT' || j.status === 'PAUSED'
  ).length;
  const completedCount = jobs.filter((j) => j.status === 'COMPLETED').length;
  const failedCount = jobs.filter((j) => j.status === 'FAILED').length;

  const leadJob =
    jobs.find(
      (j) =>
        j.status === 'PROCESSING' ||
        j.status === 'AWAITING_COMMIT' ||
        j.status === 'PAUSED'
    ) || jobs[0];

  return (
    <aside
      aria-label="Processing Queue Console"
      className="fixed bottom-5 right-5 z-50 w-[440px] max-w-[calc(100vw-2rem)] select-none font-sans"
    >
      {/* 1. Minimized Status Pill Bar */}
      {isMinimized ? (
        <div
          role="button"
          tabIndex={0}
          aria-expanded={false}
          onClick={() => setIsMinimized(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setIsMinimized(false);
          }}
          className="flex items-center justify-between gap-3 px-4 py-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-full shadow-[var(--shadow-overlay)] hover:border-[var(--color-brand)] transition-all cursor-pointer group animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {processingCount > 0 ? (
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-brand)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--color-brand)]" />
              </span>
            ) : awaitingCommitCount > 0 ? (
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-warning)] animate-pulse shrink-0" />
            ) : failedCount > 0 ? (
              <AlertCircle className="w-4 h-4 text-[var(--color-danger)] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[var(--color-valid)] shrink-0" />
            )}

            <div className="flex items-center gap-2 min-w-0 text-xs">
              <span className="font-bold text-[var(--color-ink)] truncate">
                Processing Queue ({jobs.length})
              </span>
              {processingCount > 0 && (
                <span className="text-[11px] text-[var(--color-brand)] font-mono font-semibold tabular-nums">
                  {leadJob?.progress || 0}%
                </span>
              )}
              {awaitingCommitCount > 0 && (
                <span className="text-[10px] font-semibold text-[var(--color-warning)] bg-[var(--color-warning-soft)] px-2 py-0.5 rounded-full">
                  Ready to Commit
                </span>
              )}
              {pendingCount > 0 && (
                <span className="text-[10.5px] text-[var(--color-ink-muted)]">
                  • {pendingCount} queued
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)]">
            <span className="font-semibold">Expand</span>
            <ChevronDown className="w-3.5 h-3.5 rotate-180 transition-transform duration-150" />
          </div>
        </div>
      ) : (
        /* 2. Expanded Processing Queue Console */
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col max-h-[80vh] saas-popover-enter">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[var(--color-surface-sunken)]/60 border-b border-[var(--color-line)] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-[var(--color-ink)] leading-tight truncate">
                    Processing Queue
                  </h4>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                    {jobs.length}
                  </span>
                </div>
                <p className="text-[10.5px] text-[var(--color-ink-muted)] truncate mt-0.5">
                  {processingCount > 0 ? `${processingCount} active` : 'All background tasks idle'}
                  {pendingCount > 0 ? ` • ${pendingCount} queued` : ''}
                  {awaitingCommitCount > 0 ? ` • ${awaitingCommitCount} awaiting approval` : ''}
                  {completedCount > 0 ? ` • ${completedCount} completed` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={clearFinishedJobs}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded hover:bg-[var(--color-surface)] transition-colors cursor-pointer mr-1"
                  title="Clear completed jobs"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
                title="Minimize queue console"
                aria-label="Minimize queue"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Process Items Scroll Area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 soft-scroll max-h-[420px]">
            {jobs.map((j) => {
              const cobObj = findCob(j.cob);
              const isProcessing = j.status === 'PROCESSING';
              const isPending = j.status === 'PENDING';
              const isAwaitingCommit = j.status === 'AWAITING_COMMIT';
              const isPaused = j.status === 'PAUSED';
              const isCompleted = j.status === 'COMPLETED';
              const isFailed = j.status === 'FAILED';
              const isCancelled = j.status === 'CANCELLED';

              return (
                <div
                  key={j.id}
                  className={`p-3 rounded-[var(--radius-control)] border transition-all space-y-2.5 ${
                    isProcessing
                      ? 'bg-[var(--color-surface)] border-[var(--color-brand-line)] shadow-2xs'
                      : isAwaitingCommit || isPaused
                      ? 'bg-[var(--color-warning-soft)]/30 border-[var(--color-warning)]/30'
                      : isCompleted
                      ? 'bg-[var(--color-surface)] border-[var(--color-line)]'
                      : isPending
                      ? 'bg-[var(--color-surface-sunken)]/60 border-[var(--color-line)]'
                      : isFailed
                      ? 'bg-[var(--color-danger-soft)]/40 border-[var(--color-danger)]/30'
                      : 'bg-[var(--color-surface-sunken)]/40 border-[var(--color-line)] opacity-75'
                  }`}
                >
                  {/* Item Header: Org, COB, Period & Status Badge */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs text-[var(--color-ink)] truncate leading-tight">
                          {j.cedantName || 'Cedant Partner'}
                        </span>
                        {j.cob && (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold tracking-wider uppercase"
                            style={{
                              backgroundColor: cobObj?.color ? `${cobObj.color}20` : 'var(--color-surface-sunken)',
                              color: cobObj?.color || 'var(--color-ink-muted)',
                              border: `1px solid ${cobObj?.color ? `${cobObj.color}40` : 'var(--color-line)'}`,
                            }}
                          >
                            <span>{j.cob}</span>
                          </span>
                        )}
                        {j.period && (
                          <span className="text-[10px] text-[var(--color-ink-muted)] font-mono font-semibold px-1.5 py-0.2 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded">
                            {j.period}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[10.5px] text-[var(--color-ink-muted)]">
                        <span>{j.totalFiles} bordereau {j.totalFiles === 1 ? 'file' : 'files'}</span>
                        {j.elapsedSec && isProcessing && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[var(--color-ink)] font-semibold">
                              {j.elapsedSec}s elapsed
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="shrink-0">
                      {isProcessing && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                          <Loader2 className="w-3 h-3 animate-spin text-[var(--color-brand)]" />
                          <span>Processing ({j.progress}%)</span>
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                          <Clock className="w-3 h-3 text-[var(--color-ink-muted)]" />
                          <span>Queued</span>
                        </span>
                      )}
                      {(isAwaitingCommit || isPaused) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30">
                          <Pause className="w-3 h-3 text-[var(--color-warning)]" />
                          <span>Ready to Commit</span>
                        </span>
                      )}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/30">
                          <CheckCircle2 className="w-3 h-3 text-[var(--color-valid)]" />
                          <span>Completed</span>
                        </span>
                      )}
                      {isFailed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-danger-soft)] text-[var(--color-danger)] border border-[var(--color-danger)]/30">
                          <AlertCircle className="w-3 h-3 text-[var(--color-danger)]" />
                          <span>Failed</span>
                        </span>
                      )}
                      {isCancelled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                          <XCircle className="w-3 h-3 text-[var(--color-ink-muted)]" />
                          <span>Cancelled</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Restrained Progress Bar (4px height) */}
                  {(isProcessing || isAwaitingCommit || isCompleted) && (
                    <div className="w-full h-1 bg-[var(--color-surface-sunken)] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ease-out rounded-full ${
                          isCompleted
                            ? 'bg-[var(--color-valid)]'
                            : isAwaitingCommit
                            ? 'bg-[var(--color-warning)]'
                            : 'bg-[var(--color-brand)]'
                        }`}
                        style={{ width: `${Math.max(4, j.progress)}%` }}
                      />
                    </div>
                  )}

                  {/* Contextual Staged Warning / Step Message */}
                  {isAwaitingCommit ? (
                    <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--color-warning-soft)]/50 border border-[var(--color-warning)]/20 text-xs text-[var(--color-ink)] space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-[var(--color-ink)]">
                        <ShieldAlert className="w-3.5 h-3.5 text-[var(--color-warning)] shrink-0" />
                        <span>
                          {j.rowsStaged ? `${Number(j.rowsStaged).toLocaleString('en-US')} records staged.` : 'Records staged.'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--color-ink-body)] leading-relaxed">
                        Data has been validated against IPR standards. Click &quot;Commit Data&quot; to write records into the official PostgreSQL bordereau table.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[var(--color-ink-muted)] truncate">
                      {j.error ? (
                        <span className="text-[var(--color-danger)] font-medium">{j.error}</span>
                      ) : (
                        j.stepMessage || 'Processing bordereau file stream...'
                      )}
                    </p>
                  )}

                  {/* Action Controls & History Link */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-line)]/50">
                    <div className="text-[10px] text-[var(--color-ink-faint)] font-mono">
                      {j.jobId ? `ID: ${j.jobId}` : 'ID: Local Queue'}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isProcessing && (
                        <>
                          <button
                            type="button"
                            onClick={() => pauseJob(j.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-semibold bg-[var(--color-warning-soft)] text-[var(--color-warning)] hover:opacity-90 transition-opacity cursor-pointer"
                            title="Hold staged records before committing"
                          >
                            <Pause className="w-3 h-3" />
                            <span>Hold Commit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelJob(j.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer"
                            title="Cancel this process"
                          >
                            <X className="w-3 h-3" />
                            <span>Cancel</span>
                          </button>
                        </>
                      )}

                      {(isAwaitingCommit || isPaused) && (
                        <>
                          <button
                            type="button"
                            onClick={() => resumeJob(j.id)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-[var(--radius-control)] text-xs font-bold text-white bg-[var(--color-valid)] hover:opacity-90 shadow-2xs transition-opacity cursor-pointer"
                            title="Approve and write staged records to database"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Commit Data</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelJob(j.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer"
                            title="Cancel and discard staged records"
                          >
                            <span>Discard</span>
                          </button>
                        </>
                      )}

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => cancelJob(j.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}

                      {isCompleted && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              dismissJob(j.id);
                              navigate('/history');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] transition-colors cursor-pointer"
                          >
                            <span>View History</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => dismissJob(j.id)}
                            className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded cursor-pointer"
                            title="Dismiss from queue"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {isFailed && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              dismissJob(j.id);
                              navigate('/history');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-bold text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer"
                            title="View error diagnostics in history"
                          >
                            <span>Error Details</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => dismissJob(j.id)}
                            className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded cursor-pointer"
                            title="Dismiss from queue"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {isCancelled && (
                        <button
                          type="button"
                          onClick={() => dismissJob(j.id)}
                          className="px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
