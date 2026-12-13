import { useCallback, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

/**
 * DropdownSelect — Custom SaaS portal dropdown with integrated search,
 * keyboard navigation, and semantic status feedback.
 */
export default function DropdownSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Select option...',
  icon: Icon,
  searchable,
  searchPlaceholder = 'Search...',
  className = '',
  menuClassName = '',
  disabled = false,
  align = 'left',
  id,
  status = 'default',
  clearable = false,
  showDots = false,
  onClear,
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const wrapperRef = useRef(null);
  const popupRef = useRef(null);
  const searchInputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [popupPosition, setPopupPosition] = useState(null);

  const normalizedOptions = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === 'object' && opt !== null) {
        return {
          value: opt.value ?? opt.code ?? opt.id,
          label: opt.label ?? opt.name ?? String(opt.value ?? opt.code ?? ''),
          code: opt.code,
          badge: opt.badge,
          icon: opt.icon,
          color: opt.color,
          faIcon: opt.faIcon,
        };
      }
      return {
        value: opt,
        label: String(opt),
      };
    });
  }, [options]);

  const selectedOption = useMemo(() => {
    if (value === '' || value === undefined || value === null) {
      return normalizedOptions.find((opt) => opt.value === '' || opt.value === null || opt.value === undefined);
    }
    return normalizedOptions.find((opt) => String(opt.value) === String(value));
  }, [normalizedOptions, value]);

  const isSearchable = searchable ?? (normalizedOptions.length > 7);

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return normalizedOptions;
    const q = query.toLowerCase().trim();
    return normalizedOptions.filter((opt) => {
      const label = String(opt.label || '').toLowerCase();
      const code = String(opt.code || opt.value || '').toLowerCase();
      return label.includes(q) || code.includes(q);
    });
  }, [normalizedOptions, query]);

  const updatePopupPosition = useCallback(() => {
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Trigger scrolled out of viewport: dismiss
    if (bounds.bottom < -20 || bounds.top > viewportHeight + 20) {
      setOpen(false);
      return;
    }

    const isSearch = isSearchable;
    const searchHeaderHeight = isSearch ? 48 : 0;
    const itemsCount = Math.max(1, filteredOptions.length);
    const estimatedItemsHeight = Math.min(360, itemsCount * 38);
    const desiredMenuHeight = searchHeaderHeight + estimatedItemsHeight + 16;

    const spaceBelow = Math.max(0, viewportHeight - bounds.bottom - 12);
    const spaceAbove = Math.max(0, bounds.top - 12);

    // Conditional vertical flip: flip above if space below cannot comfortably fit the menu
    const fitsBelow = spaceBelow >= desiredMenuHeight;
    const fitsAbove = spaceAbove >= desiredMenuHeight;
    const shouldOpenAbove =
      (!fitsBelow && (fitsAbove || spaceAbove > spaceBelow)) ||
      (spaceBelow < 280 && spaceAbove > spaceBelow);

    // Target width matches trigger width, with safe min (210px) and max bounds
    const targetWidth = Math.min(viewportWidth - 16, Math.max(bounds.width, 210));

    // Collision-aware horizontal placement: safeLeft + targetWidth <= viewportWidth - 8
    let calculatedLeft = align === 'right' ? bounds.right - targetWidth : bounds.left;
    const safeLeft = Math.max(8, Math.min(viewportWidth - targetWidth - 8, calculatedLeft));

    let topPosition;
    let availableMaxHeight;
    let transform;

    if (shouldOpenAbove) {
      topPosition = bounds.top - 6;
      availableMaxHeight = Math.max(200, Math.min(desiredMenuHeight, spaceAbove - 16));
      transform = 'translateY(-100%)';
    } else {
      topPosition = bounds.bottom + 6;
      availableMaxHeight = Math.max(200, Math.min(desiredMenuHeight, spaceBelow - 16));
      transform = undefined;
    }

    setPopupPosition({
      left: safeLeft,
      top: topPosition,
      width: targetWidth,
      minWidth: bounds.width,
      maxHeight: availableMaxHeight,
      transform,
    });
  }, [align, isSearchable, filteredOptions.length]);

  useLayoutEffect(() => {
    if (open) {
      updatePopupPosition();
    }
  }, [open, updatePopupPosition]);

  useEffect(() => {
    if (open && isSearchable) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, isSearchable]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (
        !wrapperRef.current?.contains(event.target) &&
        !popupRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setQuery('');
        setActiveIndex(-1);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
        setActiveIndex(-1);
      }
    };

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePopupPosition);
    window.addEventListener('scroll', updatePopupPosition, true);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePopupPosition);
      window.removeEventListener('scroll', updatePopupPosition, true);
    };
  }, [open, updatePopupPosition]);

  const handleSelect = (opt) => {
    onChange?.(opt.value);
    setOpen(false);
    setQuery('');
    setActiveIndex(-1);
  };

  const handleKeyDownTrigger = (event) => {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
      event.preventDefault();
      updatePopupPosition();
      setOpen(true);
      setActiveIndex(0);
    }
  };

  const handleKeyDownMenu = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && filteredOptions[activeIndex]) {
      event.preventDefault();
      handleSelect(filteredOptions[activeIndex]);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative text-left ${className?.includes('w-full') ? 'w-full block' : 'inline-block'}`} id={selectId}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          updatePopupPosition();
          setOpen((prev) => !prev);
          setQuery('');
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDownTrigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`h-9 px-3 inline-flex items-center justify-between gap-2.5 border rounded-[var(--radius-control)] text-xs font-semibold transition-all duration-150 select-none cursor-pointer shadow-2xs ${
          status === 'success'
            ? (open ? 'border-[var(--color-valid)] ring-2 ring-[var(--color-valid)]/20 bg-[var(--color-surface)] text-[var(--color-valid)]' : 'border-[var(--color-valid)]/40 bg-[var(--color-valid-soft)] text-[var(--color-valid)] hover:border-[var(--color-valid)]')
            : status === 'danger'
            ? (open ? 'border-[var(--color-danger)] ring-2 ring-[var(--color-danger)]/20 bg-[var(--color-surface)] text-[var(--color-danger)] font-semibold' : 'border-[var(--color-danger)]/45 bg-[var(--color-danger-soft)] text-[var(--color-danger)] font-semibold hover:border-[var(--color-danger)]')
            : status === 'warning'
            ? (open ? 'border-[var(--color-warning)] ring-2 ring-[var(--color-warning)]/20 bg-[var(--color-surface)] text-[var(--color-warning)]' : 'border-[var(--color-warning)]/40 bg-[var(--color-warning-soft)]/55 text-[var(--color-ink-muted)] hover:border-[var(--color-warning)]')
            : (open ? 'border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20 bg-[var(--color-surface)] text-[var(--color-ink)]' : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface-sunken)]/60')
        } ${disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''} ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.faIcon ? (
            <span
              className="w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px]"
              style={{
                backgroundColor: selectedOption.color ? `${selectedOption.color}20` : 'transparent',
                color: selectedOption.color || 'inherit',
              }}
            >
              <i className={selectedOption.faIcon} />
            </span>
          ) : selectedOption?.icon ? (
            <selectedOption.icon className="w-3.5 h-3.5 text-current shrink-0" />
          ) : showDots && selectedOption?.color ? (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selectedOption.color }}
            />
          ) : Icon ? (
            <Icon className="w-3.5 h-3.5 text-current shrink-0 opacity-75" />
          ) : null}
          <span className="truncate">
            {selectedOption?.label || placeholder}
          </span>
        </div>
        <div className={`flex items-center gap-1 shrink-0 ${clearable && value && !disabled ? 'pl-7' : ''}`}>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
              status === 'success'
                ? 'text-[var(--color-valid)]'
                : status === 'danger'
                ? 'text-[var(--color-danger)]'
                : status === 'warning'
                ? 'text-[var(--color-warning)]'
                : open
                ? 'text-[var(--color-brand)]'
                : 'text-[var(--color-ink-muted)]'
            } ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {clearable && value && !disabled && (
        <span
          role="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onChange?.('');
            onClear?.();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.stopPropagation();
              e.preventDefault();
              onChange?.('');
              onClear?.();
            }
          }}
          tabIndex={0}
          className="absolute right-8 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 rounded text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] cursor-pointer transition-colors z-10"
          title="Clear selection"
          aria-label="Clear selection"
        >
          <X className="w-3 h-3" />
        </span>
      )}

      {open && !disabled && popupPosition && createPortal(
        <div
          ref={popupRef}
          role="listbox"
          style={popupPosition}
          onKeyDown={handleKeyDownMenu}
          className={`fixed z-[10050] flex flex-col overflow-hidden p-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] saas-popover-enter ${menuClassName}`}
        >
          {isSearchable && (
            <div className="shrink-0 relative mb-1 pb-1.5 border-b border-[var(--color-line)] px-1">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-[var(--color-ink-muted)] pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]/20 transition-colors"
                />
                {query && (
                  <span
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setQuery('');
                        searchInputRef.current?.focus();
                      }
                    }}
                    tabIndex={0}
                    className="absolute right-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] p-0.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto space-y-0.5 pr-0.5 pb-2.5 soft-scroll overscroll-contain">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[var(--color-ink-muted)]">
                No matching options.
              </div>
            ) : (
              filteredOptions.map((opt, index) => {
                const isSelected = String(opt.value) === String(value);
                const isItemActive = index === activeIndex;

                return (
                  <div
                    key={String(opt.value)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[calc(var(--radius-control)-2px)] text-left text-xs transition-colors cursor-pointer select-none ${
                      isSelected
                        ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                        : isItemActive
                        ? 'bg-[var(--color-surface-sunken)] text-[var(--color-ink)] font-medium'
                        : 'text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-ink)] font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 truncate">
                      {opt.faIcon ? (
                        <span
                          className="w-5 h-5 rounded flex items-center justify-center shrink-0 text-[11px]"
                          style={{
                            backgroundColor: opt.color ? `${opt.color}18` : 'transparent',
                            color: opt.color || 'inherit',
                          }}
                        >
                          <i className={opt.faIcon} />
                        </span>
                      ) : opt.icon ? (
                        <opt.icon className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      ) : showDots && opt.color ? (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: opt.color }}
                        />
                      ) : null}
                      <span className="truncate">{opt.label}</span>
                      {opt.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                          {opt.badge}
                        </span>
                      )}
                    </div>

                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0 ml-1.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
