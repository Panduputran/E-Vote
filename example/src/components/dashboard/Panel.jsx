/**
 * Panel — Unified SaaS dashboard card container with balanced header rhythm,
 * subtle 1px hairline border, and clean flat enterprise surface.
 */
export default function Panel({
  title,
  description,
  actions,
  badge,
  padded = true,
  bodyClassName = '',
  className = '',
  children,
  ...rest
}) {
  const hasHeader = title || description || actions || badge;

  return (
    <section
      className={`bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] flex flex-col overflow-hidden ${className}`}
      {...rest}
    >
      {hasHeader && (
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--color-line)]/80 shrink-0">
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              {title && (
                <h3 className="text-[length:var(--text-body-lg)] font-semibold text-[var(--color-ink)] tracking-tight truncate">
                  {title}
                </h3>
              )}
              {badge && (
                <span className="text-[11px] font-semibold tabular-nums text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-2.5 py-0.5 rounded-full shrink-0 font-mono">
                  {badge}
                </span>
              )}
            </div>
            {description && (
              <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
          )}
        </header>
      )}

      <div className={`${padded ? 'p-5' : ''} flex-1 min-w-0 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
