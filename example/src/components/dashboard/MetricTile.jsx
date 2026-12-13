import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import Sparkline from './Sparkline';

const ACCENTS = {
  brand: 'var(--color-brand)',
  valid: 'var(--color-valid)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-danger)',
  premi: 'var(--color-premi)',
  claim: 'var(--color-claim)',
  klaim: 'var(--color-claim)',
  series2: 'var(--color-series-2)',
  series4: 'var(--color-series-1)',
  ink: 'var(--color-ink)',
};

/**
 * MetricTile — Enterprise SaaS KPI card with restrained typography,
 * subtle monochrome icon, numeric emphasis, and uniform height.
 */
export default function MetricTile({
  label,
  value,
  valueTitle,
  unit,
  hint,
  icon: Icon,
  series = [],
  accent = 'brand',
  variant = 'default',
  delta = null,
  invertDelta = false,
  loading = false,
  className = '',
  type = 'sparkline',
  progressValue = 0,
  progressLabel,
  progressColor,
  onClick,
  active = false,
  activeTone = 'brand',
  children,
  ...rest
}) {
  const isBrandHero = variant === 'brand';
  const isInteractive = typeof onClick === 'function';
  const accentColor = isBrandHero ? '#FFFFFF' : (ACCENTS[accent] || ACCENTS.brand);
  const Tag = isInteractive ? 'button' : 'div';

  const activeRingClass = !active
    ? ''
    : activeTone === 'valid'
      ? 'border-[var(--color-valid)] ring-2 ring-[var(--color-valid)]/20 bg-[var(--color-valid-soft)]/30'
      : 'border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20 bg-[var(--color-brand-soft)]/35';

  const interactiveClass = isInteractive
    ? 'text-left w-full cursor-pointer transition-colors duration-150 group hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/25 focus-visible:outline-2 focus-visible:outline-[var(--color-brand)] focus-visible:outline-offset-2'
    : 'cursor-default';

  const direction = delta?.direction ?? 'flat';
  const isPositive = invertDelta ? direction === 'down' : direction === 'up';
  const isNegative = invertDelta ? direction === 'up' : direction === 'down';

  const deltaBadgeClass = isBrandHero
    ? 'bg-white/15 text-white border-white/25'
    : isPositive
      ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/20'
      : isNegative
        ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/20'
        : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]';

  const DeltaIcon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;

  return (
    <Tag
      {...(isInteractive ? { type: 'button', onClick } : {})}
      className={`relative overflow-hidden rounded-[var(--radius-surface)] h-full min-h-[128px] p-4 sm:p-5 flex flex-col justify-between gap-3 ${
        isBrandHero
          ? 'bg-[var(--color-brand)] border border-[var(--color-brand)] text-white'
          : `bg-[var(--color-surface)] border border-[var(--color-line)] ${activeRingClass}`
      } ${interactiveClass} ${className}`}
      {...rest}
    >
      <div className="space-y-2 w-full">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs font-medium leading-snug ${
              isBrandHero
                ? 'text-sky-100'
                : isInteractive
                  ? 'text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)] transition-colors'
                  : 'text-[var(--color-ink-muted)]'
            }`}
          >
            {label}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {delta && !loading && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums font-mono ${deltaBadgeClass}`}
                title="Change compared to previous period"
              >
                <DeltaIcon className="w-3 h-3" />
                {Math.abs(delta.value).toLocaleString('en-US', { maximumFractionDigits: 1 })}%
              </span>
            )}
            {Icon && (
              isBrandHero ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
              ) : (
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isInteractive
                      ? 'text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)]'
                      : 'text-[var(--color-ink-muted)]'
                  }`}
                  aria-hidden="true"
                />
              )
            )}
          </div>
        </div>

        <div className="flex items-baseline gap-1.5 min-w-0">
          {loading ? (
            <span
              className={`h-7 w-28 rounded-[var(--radius-control)] ${
                isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'
              }`}
            />
          ) : (
            <>
              <span
                className={`text-2xl font-bold font-mono tabular-nums leading-none truncate ${
                  isBrandHero
                    ? 'text-white'
                    : accent === 'danger'
                      ? 'text-[var(--color-danger)]'
                      : 'text-[var(--color-ink)]'
                }`}
                title={valueTitle}
              >
                {value}
              </span>
              {unit && (
                <span
                  className={`text-xs font-medium shrink-0 ${
                    isBrandHero ? 'text-sky-100/90' : 'text-[var(--color-ink-muted)]'
                  }`}
                >
                  {unit}
                </span>
              )}
            </>
          )}
        </div>

        {hint && (
          loading ? (
            <div
              className={`h-3 w-36 rounded -mt-0.5 ${
                isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'
              }`}
            />
          ) : (
            <p
              className={`text-xs leading-snug -mt-0.5 ${
                isBrandHero ? 'text-sky-100/90' : 'text-[var(--color-ink-muted)]'
              }`}
            >
              {hint}
            </p>
          )
        )}
      </div>

      {children ? (
        <div className="mt-auto pt-1 w-full">{children}</div>
      ) : type === 'progress' || type === 'proportion' ? (
        <div className="mt-auto pt-1 h-7 w-full flex flex-col justify-end space-y-1.5">
          {loading ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className={`h-2.5 w-24 rounded ${isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'}`} />
                <span className={`h-2.5 w-10 rounded ${isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'}`} />
              </div>
              <div className={`h-1.5 w-full rounded-full ${isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'}`} />
            </>
          ) : (
            <>
              <div
                className={`flex items-center justify-between text-[11px] font-medium leading-none ${
                  isBrandHero ? 'text-sky-100/90' : 'text-[var(--color-ink-muted)]'
                }`}
              >
                <span>{progressLabel || (type === 'proportion' ? 'Volume Share' : 'Completeness')}</span>
                <span
                  className="tabular-nums font-semibold font-mono"
                  style={{ color: isBrandHero ? '#FFFFFF' : (progressColor || accentColor) }}
                >
                  {Number(progressValue || 0).toFixed(1)}%
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full overflow-hidden ${
                  isBrandHero ? 'bg-white/20' : 'bg-[var(--color-surface-sunken)]'
                }`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500 ease-[var(--ease-saas)]"
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(progressValue) || 0))}%`,
                    backgroundColor: isBrandHero ? '#FFFFFF' : (progressColor || accentColor),
                  }}
                />
              </div>
            </>
          )}
        </div>
      ) : type === 'sparkline' ? (
        <div className="mt-auto pt-1 h-7 flex items-end">
          {loading ? (
            <div
              className={`h-6 w-full rounded-[var(--radius-control)] ${
                isBrandHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer'
              }`}
            />
          ) : (
            <Sparkline data={series} color={accentColor} height={26} area={true} strokeWidth={1.6} />
          )}
        </div>
      ) : null}
    </Tag>
  );
}
