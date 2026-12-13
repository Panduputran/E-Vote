import React from 'react';

export default function ChartTooltip({
    active,
    payload,
    label,
    unit = 'suara',
    showPercentage = false,
    showTotal = false,
}) {
    if (!active || !payload || !payload.length) return null;

    const total = payload.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
    const headerLabel = payload[0]?.payload?.fullLabel || label;

    return (
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] shadow-[var(--shadow-overlay)] p-3 text-left min-w-[164px] select-none saas-popover-enter">
            {headerLabel && (
                <div className="text-xs font-semibold text-[var(--color-ink)] pb-1.5 mb-1.5 border-b border-[var(--color-line)]">
                    {headerLabel}
                </div>
            )}

            <div className="flex flex-col gap-1.5">
                {payload.map((entry, idx) => {
                    const val = Number(entry.value) || 0;
                    const pct = showPercentage && total > 0 ? ((val / total) * 100).toFixed(1) : null;
                    const color = entry.color || entry.payload?.fill || '#17337A';

                    return (
                        <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: color }}
                                />
                                <span className="text-[var(--color-ink-muted)] truncate">
                                    {entry.name || entry.dataKey}
                                </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 tabular-nums">
                                <span className="font-semibold text-[var(--color-ink)]">
                                    {val} {unit}
                                </span>
                                {pct !== null && (
                                    <span className="text-[var(--color-ink-faint)]">
                                        {pct}%
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}

                {showTotal && payload.length > 1 && (
                    <div className="pt-1.5 mt-1 border-t border-[var(--color-line)] flex items-center justify-between gap-3 text-xs font-semibold">
                        <span className="text-[var(--color-ink)]">Total</span>
                        <span className="text-[var(--color-ink)] tabular-nums">
                            {total} {unit}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
