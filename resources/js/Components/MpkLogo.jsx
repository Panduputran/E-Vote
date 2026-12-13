import React from 'react';

export default function MpkLogo({
    variant = 'navbar',
    compact = false,
    collapsed = false,
    light = false,
    className = '',
}) {
    // Full official Logo.png artwork directly colored (no box wrapper)
    if (variant === 'full') {
        return (
            <img
                src="/assets/Logo.png"
                alt="E-Vote SMK Amaliah 1 & 2"
                className={`object-contain select-none ${light ? '' : 'logo-brand-navy'} ${className}`}
            />
        );
    }

    // Direct colored logo + clean brand typography (zero box wrapper)
    return (
        <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
            <img
                src="/assets/Logo.png"
                alt="E-Vote SMK Amaliah 1 & 2"
                className={`object-contain shrink-0 ${light ? '' : 'logo-brand-navy'} ${
                    collapsed ? 'h-9 w-9' : 'h-10 w-auto'
                }`}
            />

            {!collapsed && (
                <div className="min-w-0 leading-tight">
                    {compact ? (
                        <>
                            <p className={`text-[13.5px] font-semibold tracking-tight truncate ${light ? 'text-white' : 'text-[var(--color-ink)]'}`}>
                                E-Vote MPK
                            </p>
                            <p className={`text-[11px] font-medium truncate ${light ? 'text-blue-100/80' : 'text-[var(--color-ink-muted)]'}`}>
                                SMK Amaliah 1 &amp; 2
                            </p>
                        </>
                    ) : (
                        <div className="flex items-center gap-2">
                            <span className={`text-sm font-semibold tracking-tight ${light ? 'text-white' : 'text-[var(--color-ink)]'}`}>
                                E-Vote MPK
                            </span>
                            <span className={`text-xs font-medium hidden sm:inline ${light ? 'text-blue-100/80' : 'text-[var(--color-ink-muted)]'}`}>
                                SMK Amaliah 1 &amp; 2
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
