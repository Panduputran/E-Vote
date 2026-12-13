import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import indoreLogo from '../../assets/indore.png';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../constants/navigation';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';
import { moduleUrl } from '../../utils/moduleNavigation';

const footerButtonBaseClass =
  'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[var(--radius-control)] border transition-all duration-150 cursor-pointer text-[length:var(--text-caption)] font-medium';
const moduleButtonClass = `${footerButtonBaseClass} text-[var(--color-ink-body)] bg-[var(--color-surface-sunken)] border-[var(--color-line)] hover:text-[var(--color-ink)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface)]`;

export default function Sidebar({ isBlocked = false, isMobileDrawer = false }) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const { isLeftCollapsed, setIsLeftCollapsed } = useSidebar();
  const [dropdownOverrides, setDropdownOverrides] = useState({});

  const effectiveCollapsed = isMobileDrawer ? false : isLeftCollapsed;

  return (
    <aside
      className={`relative bg-[var(--color-surface)] border-r border-[var(--color-line)] h-full flex flex-col font-sans select-none transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        effectiveCollapsed ? 'w-[72px]' : 'w-[252px]'
      } ${isBlocked ? 'pointer-events-none opacity-60' : ''}`}
      aria-label="Main Navigation"
    >
      {/* Brand Lockup */}
      <div className="h-[68px] flex items-center px-4 border-b border-[var(--color-line)] shrink-0 overflow-hidden">
        <Link
          to="/analytics"
          className={`flex items-center gap-3 w-full transition-opacity hover:opacity-90 ${
            effectiveCollapsed ? 'justify-center' : ''
          }`}
          title="Indonesia Re — Treaty Workspace"
        >
          <img
            src={indoreLogo}
            alt="Indonesia Re"
            className="h-7 w-auto object-contain shrink-0"
          />
          {!effectiveCollapsed && (
            <div className="flex flex-col min-w-0 transition-opacity duration-150">
              <span className="font-semibold text-[var(--color-ink)] text-[13.5px] tracking-tight leading-tight truncate">
                Indonesia Re®
              </span>
              <span className="text-[10.5px] text-[var(--color-ink-muted)] font-medium tracking-wide mt-0.5 truncate">
                Treaty RU
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Grouped Navigation */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-5 sidebar-scroll">
        {NAVIGATION_GROUPS.map((group, groupIdx) => (
          <div key={group.id} className="space-y-1">
            {effectiveCollapsed ? (
              groupIdx > 0 && <div className="border-t border-[var(--color-line)] my-2 mx-2" />
            ) : (
              <p className="px-3 text-[10.5px] uppercase tracking-[0.06em] text-[var(--color-ink-faint)] font-semibold mb-1.5">
                {group.title}
              </p>
            )}

            <nav className="space-y-0.5">
              {group.items
                .filter((item) => !item.roles || !item.roles.includes('admin') || isAdmin)
                .map((item) => {
                  const IconComp = item.icon;
                  const hasSubItems = item.subItems && item.subItems.length > 0;

                  const isActive = hasSubItems
                    ? item.subItems.some(
                        (sub) =>
                          location.pathname === sub.path ||
                          location.pathname.startsWith(sub.path + '/')
                      )
                    : location.pathname === item.path ||
                      location.pathname.startsWith(item.path + '/');

                  const isOpen =
                    dropdownOverrides[item.id] !== undefined
                      ? dropdownOverrides[item.id]
                      : Boolean(item.defaultExpanded) || isActive;

                  const handleToggle = (e) => {
                    e.preventDefault();
                    if (isBlocked) return;
                    if (effectiveCollapsed) {
                      setIsLeftCollapsed(false);
                      setDropdownOverrides((prev) => ({ ...prev, [item.id]: true }));
                    } else {
                      setDropdownOverrides((prev) => ({ ...prev, [item.id]: !isOpen }));
                    }
                  };

                  return (
                    <div key={item.id} className="relative group/navitem space-y-0.5">
                      {hasSubItems ? (
                        <button
                          type="button"
                          onClick={handleToggle}
                          tabIndex={isBlocked ? -1 : 0}
                          aria-expanded={isOpen}
                          aria-label={item.label}
                          className={`w-full h-9 flex items-center justify-between px-3 rounded-[var(--radius-control)] text-[13px] transition-colors duration-150 cursor-pointer ${
                            isActive
                              ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                              : 'text-[var(--color-ink-body)] font-medium hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                          } ${effectiveCollapsed ? 'justify-center px-0' : ''}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <IconComp
                              className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                                isActive
                                  ? 'text-[var(--color-brand)]'
                                  : 'text-[var(--color-ink-muted)] group-hover/navitem:text-[var(--color-ink)]'
                              }`}
                            />
                            {!effectiveCollapsed && <span className="truncate">{item.label}</span>}
                          </div>
                          {!effectiveCollapsed && (
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-[var(--color-ink-muted)] transition-transform duration-200 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          )}
                        </button>
                      ) : (
                        <Link
                          to={isBlocked ? '#' : item.path}
                          tabIndex={isBlocked ? -1 : 0}
                          aria-label={item.label}
                          className={`w-full h-9 flex items-center gap-2.5 px-3 rounded-[var(--radius-control)] text-[13px] transition-colors duration-150 ${
                            isActive
                              ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                              : 'text-[var(--color-ink-body)] font-medium hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                          } ${effectiveCollapsed ? 'justify-center px-0' : ''}`}
                        >
                          <IconComp
                            className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                              isActive
                                ? 'text-[var(--color-brand)]'
                                : 'text-[var(--color-ink-muted)] group-hover/navitem:text-[var(--color-ink)]'
                            }`}
                          />
                          {!effectiveCollapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      )}

                      {/* Collapsed Desktop Tooltip */}
                      {effectiveCollapsed && (
                        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 hidden group-hover/navitem:block group-focus-within/navitem:block z-50 bg-[var(--color-ink-solid)] text-[var(--color-on-ink-solid)] text-[11px] font-medium px-2.5 py-1.5 rounded-[var(--radius-control)] shadow-[var(--shadow-overlay)] whitespace-nowrap pointer-events-none">
                          {item.label}
                        </div>
                      )}

                      {/* Sub-menu Links */}
                      {hasSubItems && isOpen && !effectiveCollapsed && (
                        <div className="ml-5 pl-3 border-l border-[var(--color-line)] py-1 space-y-0.5 animate-in fade-in duration-150">
                          {item.subItems.map((sub) => {
                            const isSubActive =
                              location.pathname === sub.path ||
                              location.pathname.startsWith(sub.path + '/');
                            return (
                              <Link
                                key={sub.id}
                                to={isBlocked ? '#' : sub.path}
                                tabIndex={isBlocked ? -1 : 0}
                                aria-label={sub.label}
                                className={`block px-2.5 py-1.5 rounded-[var(--radius-control)] text-[12.5px] transition-colors ${
                                  isSubActive
                                    ? 'text-[var(--color-brand)] bg-[var(--color-brand-soft)]/70 font-semibold'
                                    : 'text-[var(--color-ink-muted)] font-medium hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                                }`}
                              >
                                {sub.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom Footer: Back to Module */}
      <div className="p-3 border-t border-[var(--color-line)] shrink-0">
        {moduleUrl ? (
          <a
            href={moduleUrl}
            aria-label="Back to Module"
            title="Return to Main Portal"
            className={`${moduleButtonClass} ${effectiveCollapsed ? 'px-0 justify-center' : ''}`}
          >
            <ChevronLeft className="w-4 h-4 shrink-0 text-[var(--color-ink-muted)]" />
            {!effectiveCollapsed && <span>Back to Portal</span>}
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-label="Back to Portal"
            title="Portal return URL is not configured"
            className={`${moduleButtonClass} opacity-50 cursor-not-allowed ${
              effectiveCollapsed ? 'px-0 justify-center' : ''
            }`}
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            {!effectiveCollapsed && <span>Back to Portal</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
