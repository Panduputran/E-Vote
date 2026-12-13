import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sun,
  Moon,
  Bell,
  UploadCloud,
  Building2,
  RefreshCw,
  CornerDownLeft,
  X,
  Flame,
  CreditCard,
  Layers,
} from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../constants/navigation';
import { CEDANTS } from '../../constants/data';
import { useTheme } from '../../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { cacheManager } from '../../utils/cacheManager';

function CommandPaletteDialog({ onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toggleRightSidebar } = useSidebar();

  const navItems = useMemo(() => {
    const items = [];
    NAVIGATION_GROUPS.forEach((group) => {
      group.items.forEach((item) => {
        if (item.subItems) {
          item.subItems.forEach((sub) => {
            items.push({
              id: sub.id,
              type: 'nav',
              title: sub.label,
              category: group.title,
              path: sub.path,
              description: sub.description,
              icon: sub.id === 'fire' ? Flame : CreditCard,
            });
          });
        } else {
          items.push({
            id: item.id,
            type: 'nav',
            title: item.label,
            category: group.title,
            path: item.path,
            description: item.description,
            icon: item.icon || Layers,
          });
        }
      });
    });
    return items;
  }, []);

  const quickActions = useMemo(
    () => [
      {
        id: 'action-upload',
        type: 'action',
        title: 'Upload New Bordereau',
        category: 'Quick Actions',
        description: 'Import Excel, CSV, or PDF bordereau files and map columns',
        icon: UploadCloud,
        action: () => navigate('/upload'),
      },
      {
        id: 'action-theme',
        type: 'action',
        title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        category: 'Quick Actions',
        description: 'Toggle workspace visual appearance',
        icon: theme === 'dark' ? Sun : Moon,
        action: () => toggleTheme(),
      },
      {
        id: 'action-notif',
        type: 'action',
        title: 'Open Notifications & Activity',
        category: 'Quick Actions',
        description: 'View alerts, active processing queue, and recent runs',
        icon: Bell,
        action: () => toggleRightSidebar(),
      },
      {
        id: 'action-clear-cache',
        type: 'action',
        title: 'Refresh Workspace Data',
        category: 'Quick Actions',
        description: 'Force-reload latest bordereau datasets and audit summaries',
        icon: RefreshCw,
        action: () => {
          cacheManager.clearAll();
          window.location.reload();
        },
      },
    ],
    [theme, toggleTheme, toggleRightSidebar, navigate]
  );

  const cedantItems = useMemo(() => {
    return CEDANTS.map((c) => ({
      id: `cedant-${c.id}`,
      type: 'cedant',
      title: c.name,
      compCode: c.compCode,
      category: `Cedant Partner (${c.cob})`,
      description: `Open ${c.cob === 'CREDIT' ? 'Credit' : 'Fire'} bordereau records`,
      icon: Building2,
      action: () => {
        if (c.cob === 'CREDIT') {
          navigate(`/form/form-kredit?cedant=${c.id}`);
        } else {
          navigate(`/form/form-fire?cedant=${c.id}`);
        }
      },
    }));
  }, [navigate]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...quickActions, ...navItems.slice(0, 6)];
    }

    const matchedActions = quickActions.filter(
      (a) => a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
    );

    const matchedNav = navItems.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.description && n.description.toLowerCase().includes(q))
    );

    const matchedCedants = cedantItems.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.compCode && c.compCode.toLowerCase().includes(q)) ||
        c.id.toLowerCase().includes(q)
    );

    return [...matchedActions, ...matchedNav, ...matchedCedants];
  }, [query, quickActions, navItems, cedantItems]);

  const executeItem = useCallback(
    (item) => {
      onClose();
      if (item.action) {
        item.action();
      } else if (item.path) {
        navigate(item.path);
      }
    },
    [navigate, onClose]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredResults.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(
          (prev) => (prev - 1 + filteredResults.length) % Math.max(1, filteredResults.length)
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredResults[selectedIndex];
        if (selected) {
          executeItem(selected);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredResults, selectedIndex, executeItem, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/45 dark:bg-black/60 animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Search"
        className="relative w-full max-w-xl bg-[var(--color-surface)] rounded-xl border border-[var(--color-line)] shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08)] overflow-hidden z-10 flex flex-col max-h-[75vh] saas-popover-enter"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-[var(--color-line)] gap-3 bg-[var(--color-surface)]">
          <Search className="w-4.5 h-4.5 text-[var(--color-brand)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search modules, cedants, or quick actions... (e.g. upload, aca, fire)"
            className="flex-1 bg-transparent text-[var(--color-ink)] text-sm placeholder-[var(--color-ink-muted)] outline-hidden font-medium"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-0.5 sidebar-scroll">
          {filteredResults.length === 0 ? (
            <div className="py-12 text-center text-[var(--color-ink-muted)] text-sm space-y-1">
              <p className="font-semibold text-[var(--color-ink)]">No results found</p>
              <p className="text-xs">
                Try another keyword such as &ldquo;Fire&rdquo;, &ldquo;Upload&rdquo;, or a cedant
                name.
              </p>
            </div>
          ) : (
            filteredResults.map((item, idx) => {
              const IconComp = item.icon || Layers;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  onClick={() => executeItem(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-control)] cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                      : 'hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                        isSelected
                          ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                          : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold truncate leading-tight">
                          {item.title}
                        </span>
                        {item.compCode && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-medium bg-[var(--color-surface)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                            {item.compCode}
                          </span>
                        )}
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]">
                          {item.category}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pl-2 shrink-0">
                    {isSelected && (
                      <span className="flex items-center gap-1 text-[10.5px] text-[var(--color-brand)] font-semibold">
                        Open <CornerDownLeft className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60 flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded text-[9px] font-mono">
                ↑
              </kbd>
              <kbd className="px-1 py-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded text-[9px] font-mono">
                ↓
              </kbd>{' '}
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded text-[9px] font-mono">
                ↵
              </kbd>{' '}
              Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded text-[9px] font-mono">
                ESC
              </kbd>{' '}
              Close
            </span>
          </div>
          <span className="font-medium text-[var(--color-ink-muted)]">Workspace Quick Search</span>
        </div>
      </div>
    </div>
  );
}

export default function CommandPaletteModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  return <CommandPaletteDialog onClose={onClose} />;
}
