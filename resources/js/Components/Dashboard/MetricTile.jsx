import React from 'react';
import Sparkline from './Sparkline';

export default function MetricTile({
    label,
    value,
    suffix = null,
    hint = null,
    icon: Icon = null,
    variant = 'default', // 'default' | 'brand'
    type = 'none', // 'none' | 'sparkline' | 'proportion'
    series = [],
    progressValue = 0,
    progressLabel = '',
    progressColor = '#17337A',
    className = '',
}) {
    const isBrand = variant === 'brand';

    return (
        <div
            className={`relative overflow-hidden rounded-[var(--radius-surface)] min-h-[126px] p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors duration-150 ${
                isBrand
                    ? 'bg-[var(--color-brand)] border border-[var(--color-brand)] text-white'
                    : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)]'
            } ${className}`}
        >
            <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                    <span
                        className={`text-xs font-medium ${
                            isBrand ? 'text-blue-100' : 'text-[var(--color-ink-muted)]'
                        }`}
                    >
                        {label}
                    </span>

                    {Icon && (
                        isBrand ? (
                            <span className="h-7 w-7 rounded-lg bg-white/15 text-white flex items-center justify-center shrink-0">
                                <Icon className="w-4 h-4" />
                            </span>
                        ) : (
                            <Icon className="w-4 h-4 text-[var(--color-ink-muted)] shrink-0" />
                        )
                    )}
                </div>

                <div className="flex items-baseline gap-1.5 min-w-0">
                    <span
                        className={`text-2xl font-semibold tabular-nums tracking-tight leading-none ${
                            isBrand ? 'text-white' : 'text-[var(--color-ink)]'
                        }`}
                    >
                        {value}
                    </span>
                    {suffix && (
                        <span
                            className={`text-xs font-medium tabular-nums ${
                                isBrand ? 'text-blue-100' : 'text-[#2563EB]'
                            }`}
                        >
                            {suffix}
                        </span>
                    )}
                </div>

                {hint && (
                    <p
                        className={`text-xs ${
                            isBrand ? 'text-blue-100/85' : 'text-[var(--color-ink-muted)]'
                        }`}
                    >
                        {hint}
                    </p>
                )}
            </div>

            {type === 'sparkline' && (
                <div className="pt-1 h-7 flex items-end">
                    <Sparkline
                        data={series}
                        color={isBrand ? '#FFFFFF' : '#17337A'}
                        height={26}
                        area
                        strokeWidth={1.6}
                    />
                </div>
            )}

            {type === 'proportion' && (
                <div className="pt-1 space-y-1.5">
                    <div
                        className={`flex items-center justify-between text-[11px] font-medium leading-none ${
                            isBrand ? 'text-blue-100' : 'text-[var(--color-ink-muted)]'
                        }`}
                    >
                        <span>{progressLabel}</span>
                        <span
                            className="tabular-nums font-semibold"
                            style={{ color: isBrand ? '#FFFFFF' : progressColor }}
                        >
                            {Number(progressValue || 0).toFixed(1)}%
                        </span>
                    </div>
                    <div
                        className={`h-1.5 w-full rounded-full overflow-hidden ${
                            isBrand ? 'bg-white/20' : 'bg-[var(--color-surface-sunken)]'
                        }`}
                    >
                        <div
                            className="h-full rounded-full transition-all duration-500 ease-[var(--ease-saas)]"
                            style={{
                                width: `${Math.min(100, Math.max(0, Number(progressValue) || 0))}%`,
                                backgroundColor: isBrand ? '#FFFFFF' : progressColor,
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
