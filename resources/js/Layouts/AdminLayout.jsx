import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import MpkLogo from '@/Components/MpkLogo';
import {
    Activity,
    FileText,
    LogOut,
    Menu,
    PanelLeft,
    PanelLeftClose,
    Presentation,
    UserCheck,
    Users,
    X,
} from 'lucide-react';

export default function AdminLayout({ title, subtitle = '', headerActions = null, children }) {
    const { election, flash } = usePage().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    // Ctrl+B keyboard shortcut to toggle sidebar collapse (from example/MainLayout)
    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                e.preventDefault();
                setCollapsed((prev) => !prev);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const navItems = [
        {
            name: 'Dashboard',
            href: route('admin.dashboard'),
            active: route().current('admin.dashboard'),
            icon: Activity,
        },
        {
            name: 'Data Paslon',
            href: route('admin.candidates.index'),
            active: route().current('admin.candidates.*'),
            icon: Users,
        },
        {
            name: 'Data Pemilih',
            href: route('admin.voters.index'),
            active: route().current('admin.voters.*'),
            icon: UserCheck,
        },
        {
            name: 'Rekapitulasi',
            href: route('admin.recapitulation.index'),
            active: route().current('admin.recapitulation.*'),
            icon: FileText,
        },
        {
            name: 'Buka Hasil',
            href: route('admin.reveal'),
            active: route().current('admin.reveal'),
            icon: Presentation,
        },
    ];

    const handleLogout = () => {
        router.post(route('logout'));
    };

    const SidebarContent = ({ isMobile = false }) => {
        const isCollapsed = isMobile ? false : collapsed;
        return (
            <div className="flex flex-col h-full bg-[var(--color-surface)] border-r border-[var(--color-line)] select-none">
                {/* Brand Header */}
                <div className={`h-16 px-4 border-b border-[var(--color-line)] flex items-center shrink-0 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
                    <Link href={route('admin.dashboard')} className="min-w-0 hover:opacity-90 transition-opacity">
                        <MpkLogo compact collapsed={isCollapsed} />
                    </Link>
                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                            aria-label="Tutup menu"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Navigation */}
                <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 sidebar-scroll">
                    {!isCollapsed && (
                        <p className="px-3 text-[10.5px] uppercase tracking-[0.06em] text-[var(--color-ink-faint)] font-semibold mb-2">
                            Menu Utama
                        </p>
                    )}
                    <nav className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div key={item.name} className="relative group/navitem">
                                    <Link
                                        href={item.href}
                                        onClick={() => setSidebarOpen(false)}
                                        className={`h-9 flex items-center gap-2.5 rounded-[var(--radius-control)] text-[13px] transition-colors duration-150 whitespace-nowrap ${
                                            isCollapsed ? 'justify-center px-0' : 'px-3'
                                        } ${
                                            item.active
                                                ? 'bg-[var(--color-brand)] text-white font-semibold'
                                                : 'text-[var(--color-ink-body)] font-medium hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                                        }`}
                                    >
                                        <Icon
                                            className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                                                item.active
                                                    ? 'text-white'
                                                    : 'text-[var(--color-ink-muted)] group-hover/navitem:text-[var(--color-ink)]'
                                            }`}
                                        />
                                        {!isCollapsed && <span>{item.name}</span>}
                                    </Link>

                                    {/* Collapsed Tooltip */}
                                    {isCollapsed && (
                                        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 hidden group-hover/navitem:block z-50 bg-slate-900 text-white text-[11px] font-medium px-2.5 py-1.5 rounded-[var(--radius-control)] shadow-[var(--shadow-overlay)] whitespace-nowrap pointer-events-none saas-popover-enter">
                                            {item.name}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </nav>
                </div>

                {/* Footer: Booth Status + Admin Identity + Subtle Ghost Logout */}
                <div className="p-3 border-t border-[var(--color-line)] space-y-2.5 shrink-0">
                    <div
                        className={`flex items-center rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] ${
                            isCollapsed ? 'justify-center py-2' : 'justify-between px-2.5 py-2'
                        }`}
                        title={election?.is_voting_open ? 'Bilik Suara Dibuka' : 'Bilik Suara Ditutup'}
                    >
                        {!isCollapsed && (
                            <span className="text-xs font-medium text-[var(--color-ink-muted)]">Status Bilik</span>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink)]">
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                    election?.is_voting_open ? 'bg-emerald-500' : 'bg-[#C8232C]'
                                }`}
                            />
                            {!isCollapsed && (election?.is_voting_open ? 'Dibuka' : 'Ditutup')}
                        </span>
                    </div>

                    <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between gap-2 px-1'}`}>
                        {!isCollapsed && (
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--color-ink)] truncate">Panitia Pusat</p>
                                <p className="text-[11px] font-medium text-[var(--color-ink-muted)] truncate">Administrator</p>
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={handleLogout}
                            title="Keluar"
                            className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[#C8232C] hover:bg-[var(--color-surface-sunken)] transition-colors shrink-0 ${
                                isCollapsed ? 'h-8 w-8' : 'px-2.5 py-1.5'
                            }`}
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            {!isCollapsed && <span>Keluar</span>}
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--color-canvas)] text-[var(--color-ink)]">
            {/* Collapsible Desktop Sidebar (252px <-> 72px) */}
            <aside
                className={`hidden lg:block h-full shrink-0 transition-[width] duration-200 ease-[var(--ease-saas)] ${
                    collapsed ? 'w-[72px]' : 'w-[252px]'
                }`}
            >
                <SidebarContent />
            </aside>

            {/* Mobile Drawer */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-slate-950/45 transition-opacity"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <div className="relative w-[264px] max-w-[85vw] h-full z-10 shadow-[var(--shadow-overlay)]">
                        <SidebarContent isMobile />
                    </div>
                </div>
            )}

            {/* Main Viewport */}
            <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                <header className="h-16 bg-[var(--color-surface)] border-b border-[var(--color-line)] shrink-0 px-4 sm:px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-[var(--radius-control)] border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors"
                            aria-label="Buka menu"
                        >
                            <Menu className="w-4 h-4" />
                        </button>

                        <button
                            type="button"
                            onClick={() => setCollapsed((prev) => !prev)}
                            className="hidden lg:inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-control)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors"
                            title="Toggle sidebar (Ctrl+B)"
                            aria-label="Toggle sidebar"
                        >
                            {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                        </button>

                        <div className="min-w-0">
                            <h1 className="text-xl font-semibold text-[var(--color-ink)] tracking-tight truncate leading-tight">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="text-xs font-medium text-[var(--color-ink-muted)] truncate mt-0.5">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {headerActions && (
                        <div className="flex items-center gap-2 shrink-0">
                            {headerActions}
                        </div>
                    )}
                </header>

                <div className="flex-1 overflow-y-auto app-main-scroll">
                    {(flash?.success || flash?.error) && (
                        <div className="px-4 sm:px-6 pt-4 max-w-[1520px] mx-auto w-full">
                            {flash?.success && (
                                <div className="px-4 py-3 rounded-[var(--radius-control)] bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium saas-tab-enter">
                                    {flash.success}
                                </div>
                            )}
                            {flash?.error && (
                                <div className="px-4 py-3 rounded-[var(--radius-control)] bg-red-50 border border-red-200 text-[#C8232C] text-sm font-medium saas-tab-enter">
                                    {flash.error}
                                </div>
                            )}
                        </div>
                    )}

                    <main className="p-4 sm:p-6 max-w-[1520px] mx-auto w-full saas-page-enter">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
