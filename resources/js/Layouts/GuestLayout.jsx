import React from 'react';
import MpkLogo from '@/Components/MpkLogo';
import { usePage } from '@inertiajs/react';

export default function GuestLayout({ children, headerRight = null, maxWidth = 'max-w-6xl' }) {
    const { flash } = usePage().props;

    return (
        <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] flex flex-col">
            {/* Minimalist Flat Top Navbar */}
            <header className="sticky top-0 z-30 bg-[var(--color-surface)]/95 backdrop-blur-sm border-b border-[var(--color-line)]">
                <div className={`${maxWidth} mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4`}>
                    <MpkLogo />
                    {headerRight && (
                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            {headerRight}
                        </div>
                    )}
                </div>
            </header>

            {/* Flash Alerts */}
            {(flash?.error || flash?.success) && (
                <div className={`${maxWidth} w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4`}>
                    {flash?.error && (
                        <div className="px-4 py-3 rounded-[var(--radius-control)] bg-red-50 border border-red-200 text-[#C8232C] text-sm font-medium saas-tab-enter">
                            {flash.error}
                        </div>
                    )}
                    {flash?.success && (
                        <div className="px-4 py-3 rounded-[var(--radius-control)] bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium saas-tab-enter">
                            {flash.success}
                        </div>
                    )}
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 saas-page-enter">
                {children}
            </main>
        </div>
    );
}
