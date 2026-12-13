import React from 'react';

export default function Panel({
    title,
    description = null,
    badge = null,
    actions = null,
    padded = true,
    bodyClassName = '',
    className = '',
    children,
}) {
    const hasHeader = title || description || badge || actions;

    return (
        <section
            className={`bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] flex flex-col ${className}`}
        >
            {hasHeader && (
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--color-line)] shrink-0">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            {title && (
                                <h3 className="text-sm font-semibold text-[var(--color-ink)] tracking-tight">
                                    {title}
                                </h3>
                            )}
                            {badge && (
                                <span className="text-[11px] font-medium tabular-nums text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-2 py-0.5 rounded-full">
                                    {badge}
                                </span>
                            )}
                        </div>
                        {description && (
                            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                                {description}
                            </p>
                        )}
                    </div>

                    {actions && (
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {actions}
                        </div>
                    )}
                </header>
            )}

            <div className={`${padded ? 'p-5' : ''} flex-1 min-w-0 ${bodyClassName}`}>
                {children}
            </div>
        </section>
    );
}
