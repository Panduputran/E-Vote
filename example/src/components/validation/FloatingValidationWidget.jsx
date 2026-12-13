import { useNavigate, useLocation } from 'react-router-dom';
import { useValidationJob } from '../../context/ValidationJobContext';
import { useJob } from '../../context/JobContext';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ChevronDown,
  X,
  ArrowRight,
  Clock,
} from 'lucide-react';

export default function FloatingValidationWidget() {
  const {
    validationJob,
    isValOpen,
    isValMinimized,
    valElapsedSec,
    setIsValMinimized,
    cancelValidation,
    dismissValidation,
  } = useValidationJob();

  const { isOpen: isEtlWidgetOpen } = useJob();
  const navigate = useNavigate();
  const location = useLocation();

  if (!isValOpen || !validationJob) {
    return null;
  }

  const isValProcessing =
    validationJob.status === 'PROCESSING' || validationJob.status === 'QUEUED';
  const isValCompleted = validationJob.status === 'COMPLETED';
  const isValFailed = validationJob.status === 'FAILED';
  const isValCancelled = validationJob.status === 'CANCELLED';

  const valCedantSubtitle = (() => {
    const code = String(validationJob.cedant || '').trim();
    const name = String(validationJob.cedantName || '').trim();
    if (code && name && !name.toUpperCase().startsWith(code.toUpperCase())) {
      return `${code} — ${name}`;
    }
    return name || code || 'Bordereau';
  })();

  const positionClass = isEtlWidgetOpen
    ? 'fixed bottom-5 right-5 md:right-[452px] z-50 w-96 max-w-[calc(100vw-2.5rem)]'
    : 'fixed bottom-5 right-5 z-50 w-96 max-w-[calc(100vw-2.5rem)]';

  return (
    <aside
      aria-label="Bordereau validation job status"
      className={`${positionClass} bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none font-sans`}
    >
      {/* 1. Fixed Header Bar */}
      <div
        className={`flex items-center justify-between px-4 py-3 bg-[var(--color-surface-sunken)]/70 transition-colors duration-200 ${
          isValMinimized
            ? 'cursor-pointer hover:bg-[var(--color-surface-sunken)]'
            : 'border-b border-[var(--color-line)]'
        }`}
        onClick={isValMinimized ? () => setIsValMinimized(false) : undefined}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          {isValProcessing && (
            <ShieldCheck className="w-4 h-4 text-[var(--color-brand)] shrink-0 animate-pulse" />
          )}
          {isValCompleted && (
            <CheckCircle2 className="w-4 h-4 text-[var(--color-valid)] shrink-0" />
          )}
          {isValFailed && (
            <AlertCircle className="w-4 h-4 text-[var(--color-danger)] shrink-0" />
          )}
          {isValCancelled && (
            <XCircle className="w-4 h-4 text-[var(--color-warning)] shrink-0" />
          )}

          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
              {isValProcessing &&
                (isValMinimized
                  ? `Bordereau Validation (${validationJob.progress}%)`
                  : 'Bordereau Validation')}
              {isValCompleted && 'Validation Completed'}
              {isValFailed && 'Validation Failed'}
              {isValCancelled && 'Validation Cancelled'}
            </h4>
            <p className="text-[11px] text-[var(--color-ink-muted)] truncate">
              {valCedantSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsValMinimized(!isValMinimized);
            }}
            className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-[var(--radius-control)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
            title={isValMinimized ? 'Expand window' : 'Minimize window'}
            aria-label={isValMinimized ? 'Expand validation status' : 'Minimize validation status'}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isValMinimized ? 'rotate-180' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissValidation();
            }}
            className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-[var(--radius-control)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
            title="Close"
            aria-label="Close validation status"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Smoothly Unfolding Body */}
      <div
        className="grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ gridTemplateRows: isValMinimized ? '0fr' : '1fr' }}
      >
        <div
          className={`overflow-hidden min-h-0 transition-opacity duration-200 ${
            isValMinimized ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="p-4 space-y-3 bg-[var(--color-surface)]">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-[var(--color-ink)] font-medium leading-relaxed">
                {isValFailed
                  ? validationJob.error ||
                    validationJob.stepMessage ||
                    'An error occurred during bordereau validation.'
                  : validationJob.stepMessage || 'Evaluating treaty validation rules...'}
              </p>
              <span className="text-xs font-semibold text-[var(--color-ink)] shrink-0 tabular-nums">
                {isValFailed ? '!' : `${validationJob.progress}%`}
              </span>
            </div>

            <div className="w-full bg-[var(--color-surface-sunken)] h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ease-out rounded-full ${
                  isValCompleted
                    ? 'bg-[var(--color-valid)]'
                    : isValFailed
                    ? 'bg-[var(--color-danger)]'
                    : isValCancelled
                    ? 'bg-[var(--color-warning)]'
                    : 'bg-[var(--color-brand)]'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(0, validationJob.progress || 0))}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)] pt-0.5 tabular-nums">
              <span>
                {validationJob.category === 'KLAIM' ? 'Claims Bordereau' : 'Premium Bordereau'} •{' '}
                {validationJob.cob || 'FIRE'}
              </span>
              <span className="flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3 text-[var(--color-ink-muted)]" />
                {valElapsedSec}s
              </span>
            </div>

            {isValProcessing && (
              <div className="p-2.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[11px] text-[var(--color-ink-muted)] flex items-center justify-between">
                <span>You can safely continue working on other pages.</span>
                <button
                  type="button"
                  onClick={cancelValidation}
                  className="text-[var(--color-danger)] hover:underline font-semibold text-[11px] cursor-pointer ml-2 shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}

            {(isValFailed || isValCancelled) && (
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={dismissValidation}
                  className="px-3.5 py-1.5 text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface-sunken)] hover:bg-[var(--color-line)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}

            {isValCompleted && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 text-[11px] text-[var(--color-valid)] font-semibold bg-[var(--color-valid-soft)] px-3 py-2 rounded-[var(--radius-control)]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Validation audit results have been updated</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {location.pathname !== '/validasi-bordero' && (
                    <button
                      type="button"
                      onClick={() => {
                        dismissValidation();
                        navigate('/validasi-bordero');
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
                    >
                      <span>Open Validation Audit</span>
                      <ArrowRight className="w-3 h-3 text-[var(--color-ink-muted)]" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={dismissValidation}
                    className="px-3.5 py-1.5 text-[11px] font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-[var(--radius-control)] transition-colors cursor-pointer ml-auto"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
