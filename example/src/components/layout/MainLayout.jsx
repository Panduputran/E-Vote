import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import RightActivityPanel from './RightActivityPanel';
import NotesModal from './NotesModal';
import SettingsModal from './SettingsModal';
import CommandPaletteModal from './CommandPaletteModal';
import ModuleRedirect from '../common/ModuleRedirect';
import FloatingJobWidget from '../common/FloatingJobWidget';
import FloatingValidationWidget from '../validation/FloatingValidationWidget';
import { useSidebar } from '../context/SidebarContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useNotes } from '../../context/NotesContext';
import {
  User,
  LogOut,
  Users,
  ChevronDown,
  Menu,
  X,
  HelpCircle,
  Sun,
  Moon,
  Bell,
  Search,
  PanelLeftClose,
  PanelLeft,
  NotebookPen,
  Settings,
} from 'lucide-react';

import { getPageMeta } from '../../constants/navigation';

const SasDashboard = lazy(() => import('../../pages/SasDashboard'));

export default function MainLayout() {
  const {
    isSidebarBlocked,
    isLeftCollapsed,
    toggleLeftSidebar,
    isRightOpen,
    setIsRightOpen,
    toggleRightSidebar,
  } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const { activeNotesCount } = useNotes();
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const { user, isAuthenticated, isAdmin, logout, loading } = useAuth();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleOpenNotes = () => {
      setIsRightOpen(false);
      setSettingsModalOpen(false);
      setUserMenuOpen(false);
      setNotesModalOpen(true);
    };
    window.addEventListener('indore:open-notes', handleOpenNotes);
    return () => window.removeEventListener('indore:open-notes', handleOpenNotes);
  }, [setIsRightOpen]);

  // Automatically close Notes, Settings, and User dropdowns whenever Notification panel opens
  useEffect(() => {
    if (isRightOpen) {
      queueMicrotask(() => {
        setNotesModalOpen(false);
        setSettingsModalOpen(false);
        setUserMenuOpen(false);
      });
    }
  }, [isRightOpen]);

  const menuRef = useRef(null);
  const notesDropdownRef = useRef(null);
  const settingsDropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const pageMeta = getPageMeta(location.pathname);

  const isSasDashboard = location.pathname === '/dashboard';
  const [hasVisitedSas, setHasVisitedSas] = useState(isSasDashboard);
  if (isSasDashboard && !hasVisitedSas) {
    setHasVisitedSas(true);
  }

  // Keyboard shortcut listener (Ctrl+K, Ctrl+B, Ctrl+J)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleLeftSidebar();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        toggleRightSidebar();
      } else if (e.key === 'Escape') {
        setNotesModalOpen(false);
        setSettingsModalOpen(false);
        setUserMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleLeftSidebar, toggleRightSidebar]);

  // Close user account menu, notes dropdown, and settings dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (notesDropdownRef.current && !notesDropdownRef.current.contains(event.target)) {
        setNotesModalOpen(false);
      }
      if (settingsDropdownRef.current && !settingsDropdownRef.current.contains(event.target)) {
        setSettingsModalOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!loading && !isAuthenticated) {
    return <ModuleRedirect />;
  }

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn('Logout network notice:', err);
    } finally {
      setUserMenuOpen(false);
      navigate('/login');
    }
  };

  const breadcrumbs = (pageMeta.breadcrumb || 'Overview').split(' / ');

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--color-canvas)]">
      {/* Skip to Main Content Bypass Link (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--color-brand)] focus:text-white focus:rounded-[var(--radius-control)] focus:shadow-lg focus:outline-hidden"
      >
        Skip to main content
      </a>

      {/* PANEL A: LEFT SIDEBAR */}
      <div className="hidden md:block h-full shrink-0">
        <Sidebar isBlocked={isSidebarBlocked} />
      </div>

      {/* MOBILE DRAWER SIDEBAR (< md) */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/45 dark:bg-black/60 transition-opacity"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-[280px] max-w-[85vw] bg-[var(--color-surface)] h-full shadow-[var(--shadow-overlay)] flex flex-col z-10 animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between px-5 h-[68px] border-b border-[var(--color-line)] shrink-0">
              <span className="font-semibold text-[var(--color-ink)] text-sm">Navigation</span>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-[var(--radius-control)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto sidebar-scroll">
              <Sidebar isBlocked={isSidebarBlocked} isMobileDrawer={true} />
            </div>
          </div>
        </div>
      )}

      {/* CENTER WORKSPACE: TOP TOOLBAR + MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
        {/* TOP TOOLBAR */}
        <header className="h-[68px] bg-[var(--color-surface)] border-b border-[var(--color-line)] flex items-center justify-between px-4 sm:px-6 shrink-0 gap-3">
          {/* Left Controls & Breadcrumbs */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open mobile navigation"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label={
                isLeftCollapsed ? 'Expand Navigation (Ctrl+B)' : 'Collapse Navigation (Ctrl+B)'
              }
              title={
                isLeftCollapsed ? 'Expand Navigation (Ctrl+B)' : 'Collapse Navigation (Ctrl+B)'
              }
              onClick={toggleLeftSidebar}
              className="hidden md:flex p-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
            >
              {isLeftCollapsed ? (
                <PanelLeft className="w-4 h-4 text-[var(--color-brand)]" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="hidden md:block h-4 w-px bg-[var(--color-line)] mx-0.5" />

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] truncate">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={idx} className="flex items-center gap-1.5 truncate">
                    {idx > 0 && (
                      <span className="text-[var(--color-ink-faint)] select-none">/</span>
                    )}
                    <span
                      className={`truncate ${
                        isLast
                          ? 'font-semibold text-[var(--color-ink)]'
                          : 'text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {crumb}
                    </span>
                  </span>
                );
              })}
            </nav>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop Minimal Search Trigger (Shortcut Badge Removed) */}
            <div className="hidden md:flex w-52 lg:w-64">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Quick search workspace"
                className="w-full h-9 flex items-center gap-2.5 px-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] hover:bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-line-strong)] text-[var(--color-ink-muted)] text-xs transition-all duration-150 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/20"
              >
                <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] group-hover:text-[var(--color-brand)] transition-colors shrink-0" />
                <span className="truncate text-left text-[12.5px] font-normal text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]">
                  Search workspace...
                </span>
              </button>
            </div>

            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Quick search"
              className="md:hidden w-9 h-9 flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Individual Action Icon Buttons (Enclosing Pill Removed) */}
            <div className="flex items-center gap-1">
              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                className="w-9 h-9 flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400 transition-transform duration-200 hover:rotate-45" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--color-ink-muted)] transition-transform duration-200 hover:-rotate-12" />
                )}
              </button>

              {/* Settings Dropdown */}
              <div className="relative" ref={settingsDropdownRef}>
                <button
                  type="button"
                  aria-expanded={settingsModalOpen}
                  onClick={() => {
                    const nextOpen = !settingsModalOpen;
                    setSettingsModalOpen(nextOpen);
                    setNotesModalOpen(false);
                    setUserMenuOpen(false);
                    if (nextOpen && isRightOpen) {
                      setIsRightOpen(false);
                    }
                  }}
                  aria-label="Open Workspace Settings"
                  title="Workspace Settings"
                  className={`w-9 h-9 flex items-center justify-center rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                    settingsModalOpen
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>

                <SettingsModal
                  isOpen={settingsModalOpen}
                  onClose={() => setSettingsModalOpen(false)}
                />
              </div>

              {/* Team Note Dropdown */}
              <div className="relative" ref={notesDropdownRef}>
                <button
                  type="button"
                  aria-expanded={notesModalOpen}
                  onClick={() => {
                    const nextOpen = !notesModalOpen;
                    setNotesModalOpen(nextOpen);
                    setSettingsModalOpen(false);
                    setUserMenuOpen(false);
                    if (nextOpen && isRightOpen) {
                      setIsRightOpen(false);
                    }
                  }}
                  aria-label="Open Team Note & Attachments"
                  title="Team Note & Attachments"
                  className={`relative w-9 h-9 flex items-center justify-center rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                    notesModalOpen
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  <NotebookPen className="w-4 h-4" />
                  {activeNotesCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[var(--color-brand)] text-white text-[9px] font-bold flex items-center justify-center leading-none ring-2 ring-[var(--color-surface)]">
                      {activeNotesCount > 9 ? '9+' : activeNotesCount}
                    </span>
                  )}
                </button>

                <NotesModal isOpen={notesModalOpen} onClose={() => setNotesModalOpen(false)} />
              </div>

              {/* Activity & Alerts Panel Toggle */}
              <button
                type="button"
                onClick={() => {
                  setNotesModalOpen(false);
                  setSettingsModalOpen(false);
                  setUserMenuOpen(false);
                  toggleRightSidebar();
                }}
                aria-label={
                  isRightOpen
                    ? 'Close activity & notification panel (Ctrl+J)'
                    : 'Open activity & notification panel (Ctrl+J)'
                }
                title={
                  unreadCount > 0
                    ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''} (Ctrl+J)`
                    : 'Notifications & Activity (Ctrl+J)'
                }
                className={`relative w-9 h-9 flex items-center justify-center rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                  isRightOpen
                    ? 'bg-[var(--color-surface-sunken)] text-[var(--color-brand)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--color-danger)] text-white text-[9.5px] font-bold font-mono tabular-nums flex items-center justify-center leading-none ring-2 ring-[var(--color-surface)]">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* User Profile Pill */}
            <div className="relative pl-0.5" ref={menuRef}>
              {isAuthenticated && user ? (
                <div className="relative">
                  <button
                    type="button"
                    aria-label="User account menu"
                    aria-expanded={userMenuOpen}
                    onClick={() => {
                      setUserMenuOpen(!userMenuOpen);
                      setNotesModalOpen(false);
                      setSettingsModalOpen(false);
                    }}
                    className="h-9 flex items-center gap-2.5 pl-1 pr-2 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-xs shrink-0">
                      {user.full_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                    </div>
                    <div className="text-left hidden lg:block max-w-[140px]">
                      <span className="text-xs font-semibold text-[var(--color-ink)] block leading-tight truncate">
                        {user.full_name || user.username}
                      </span>
                      <span className="text-[10.5px] text-[var(--color-ink-muted)] font-normal capitalize block leading-tight truncate">
                        {user.role || 'Operator'}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[var(--color-ink-muted)] transition-transform duration-150 ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* User Dropdown Menu */}
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-overlay)] py-1.5 z-50 saas-popover-enter font-sans">
                      <div className="px-4 py-2.5 border-b border-[var(--color-line)]">
                        <span className="text-xs font-semibold text-[var(--color-ink)] block truncate">
                          {user.full_name || user.username}
                        </span>
                        <span className="text-[11px] text-[var(--color-ink-muted)] block truncate mt-0.5">
                          {user.email || `${user.username}@indonesia-re.co.id`}
                        </span>
                      </div>

                      {isAdmin && (
                        <Link
                          to="/users"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors"
                        >
                          <Users className="w-4 h-4 text-[var(--color-ink-muted)]" />
                          <span>User Management</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSettingsModalOpen(true);
                        }}
                        className="w-full flex items-center justify-between px-4 py-2 text-xs text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Settings className="w-4 h-4 text-[var(--color-ink-muted)]" />
                          <span>Workspace Settings</span>
                        </div>
                      </button>

                      <Link
                        to="/user-guide"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors"
                      >
                        <HelpCircle className="w-4 h-4 text-[var(--color-ink-muted)]" />
                        <span>User Guide &amp; Help</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          toggleTheme();
                        }}
                        className="w-full flex items-center justify-between px-4 py-2 text-xs text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          {theme === 'dark' ? (
                            <Sun className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Moon className="w-4 h-4 text-[var(--color-ink-muted)]" />
                          )}
                          <span>Appearance</span>
                        </div>
                        <span className="text-[10px] text-[var(--color-ink-muted)] font-medium capitalize">
                          {theme}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-label="Sign out"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors text-left cursor-pointer border-t border-[var(--color-line)] mt-1 pt-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-3.5 py-1.5 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-[var(--color-on-brand)] rounded-full text-xs font-semibold transition-colors shadow-2xs"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* PANEL B: MAIN CONTENT WORKSPACE (Preserves SAS Keep-Alive DOM) */}
        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 min-h-0 min-w-0 flex flex-col focus:outline-hidden ${
            isSasDashboard ? 'overflow-hidden' : 'overflow-y-auto app-main-scroll'
          }`}
        >
          {hasVisitedSas && (
            <div
              style={{
                display: isSasDashboard ? 'flex' : 'none',
                flex: 1,
                minHeight: 0,
                flexDirection: 'column',
              }}
            >
              <Suspense fallback={null}>
                <SasDashboard />
              </Suspense>
            </div>
          )}
          <div style={{ display: isSasDashboard ? 'none' : 'block' }}>
            <div key={location.pathname} className="saas-page-enter">
              <Outlet />
            </div>
          </div>
        </main>

        {/* Floating Processing & Validation Docks */}
        <FloatingJobWidget />
        <FloatingValidationWidget />
      </div>

      {/* PANEL C: RIGHT SIDEBAR */}
      <RightActivityPanel />

      {/* GLOBAL MODALS */}
      <CommandPaletteModal
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  );
}
