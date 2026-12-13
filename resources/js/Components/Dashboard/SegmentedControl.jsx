import React from 'react';

export default function SegmentedControl({
    options = [],
    value,
    onChange,
    size = 'sm',
    variant = 'surface', // 'surface' | 'pill'
    className = '',
}) {
    const pad = size === 'sm' ? 'px-2.5 h-7 text-xs' : 'px-3 h-8 text-xs';

    return (
        <div
            role="tablist"
            className={`inline-flex items-center gap-0.5 p-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] ${className}`}
        >
            {options.map((opt) => {
                const active = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange?.(opt.value)}
                        className={`${pad} inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer select-none ${
                            active
                                ? variant === 'surface'
                                    ? 'bg-[var(--color-brand)] text-white'
                                    : 'bg-[var(--color-surface)] text-[var(--color-ink)] ring-1 ring-[var(--color-line)]'
                                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/75'
                        }`}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
}
