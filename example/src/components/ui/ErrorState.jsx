import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = "Unable to load data",
  message = "A server or network error occurred while retrieving information.",
  onRetry,
  className = '',
  ...rest
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center py-6 px-5 sm:py-8 text-center bg-[var(--color-danger-soft)]/40 border border-[var(--color-danger)]/25 rounded-[var(--radius-card)] ${className}`}
      {...rest}
    >
      <div className="w-9 h-9 bg-[var(--color-danger-soft)] text-[var(--color-danger)] rounded-lg flex items-center justify-center mb-2.5 border border-[var(--color-danger)]/20">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>

      <h3 className="text-sm font-semibold text-[var(--color-ink)] tracking-tight">
        {title}
      </h3>
      {message && (
        <p className="text-xs text-[var(--color-ink-muted)] mt-1 max-w-md leading-relaxed">
          {typeof message === 'object' ? JSON.stringify(message) : String(message)}
        </p>
      )}

      {onRetry && (
        <div className="mt-3.5">
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={onRetry}
            className="h-8 px-3 text-xs font-medium"
          >
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
