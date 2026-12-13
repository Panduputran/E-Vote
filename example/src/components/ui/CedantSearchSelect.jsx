import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

/** Searchable cedant picker shared by filters and validation forms. */
export default function CedantSearchSelect({
  options = [],
  value,
  onChange,
  allLabel,
  disabled = false,
  className = '',
  id,
}) {
  const generatedId = useId();
  const listId = `${id || generatedId}-options`;
  const wrapperRef = useRef(null);
  const popupRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [popupPosition, setPopupPosition] = useState(null);

  const choices = useMemo(() => [
    ...(allLabel ? [{ code: 'ALL', name: allLabel }] : []),
    ...options.filter((option) => option.code !== 'ALL'),
  ], [allLabel, options]);
  const selected = choices.find((option) => option.code === value);
  const filtered = choices.filter((option) => {
    const haystack = `${option.name || ''} ${option.label || ''} ${option.code || ''} ${option.comp_code || ''}`;
    return haystack.toLowerCase().includes(query.trim().toLowerCase());
  });

  const updatePopupPosition = useCallback(() => {
    const bounds = wrapperRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (bounds.bottom < -20 || bounds.top > viewportHeight + 20) {
      setOpen(false);
      return;
    }

    const itemsCount = Math.max(1, filtered.length);
    const desiredMenuHeight = Math.min(280, itemsCount * 36 + 16);

    const spaceBelow = Math.max(0, viewportHeight - bounds.bottom - 12);
    const spaceAbove = Math.max(0, bounds.top - 12);

    // Conditional flip: flip above if space below is tight and space above has room
    const fitsBelow = spaceBelow >= desiredMenuHeight;
    const fitsAbove = spaceAbove >= desiredMenuHeight;
    const shouldOpenAbove =
      (!fitsBelow && fitsAbove) ||
      (!fitsBelow && spaceAbove > spaceBelow) ||
      (spaceBelow < 240 && spaceAbove > spaceBelow);

    const targetWidth = Math.min(viewportWidth - 16, Math.max(bounds.width, 240));

    // Collision-aware horizontal clamping
    const safeLeft = Math.max(8, Math.min(viewportWidth - targetWidth - 8, bounds.left));

    let topPosition;
    let availableMaxHeight;
    let transform;

    if (shouldOpenAbove) {
      topPosition = bounds.top - 6;
      availableMaxHeight = Math.max(120, Math.min(desiredMenuHeight, spaceAbove - 6));
      transform = 'translateY(-100%)';
    } else {
      topPosition = bounds.bottom + 6;
      availableMaxHeight = Math.max(120, Math.min(desiredMenuHeight, spaceBelow - 6));
      transform = undefined;
    }

    setPopupPosition({
      left: safeLeft,
      top: topPosition,
      width: targetWidth,
      maxHeight: availableMaxHeight,
      transform,
    });
  }, [filtered.length]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target) && !popupRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('focusin', closeOnOutsideClick);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('focusin', closeOnOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', updatePopupPosition);
    window.addEventListener('scroll', updatePopupPosition, true);
    return () => {
      window.removeEventListener('resize', updatePopupPosition);
      window.removeEventListener('scroll', updatePopupPosition, true);
    };
  }, [open, updatePopupPosition]);

  const choose = (option) => {
    onChange(option.code);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapperRef} className={`relative min-w-0 ${className}`}>
      <div onClick={() => inputRef.current?.focus()} className="flex items-center min-h-9 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] shadow-xs focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/20">
        <Search className="w-4 h-4 text-[var(--color-ink-muted)] ml-3 shrink-0" />
        {selected?.comp_code && !open && (
          <span className="ml-2 px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] shrink-0">
            {selected.comp_code}
          </span>
        )}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-label="Search cedant"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          disabled={disabled}
          value={open ? query : (selected?.name || selected?.label || '')}
          placeholder={open ? 'Search company or code...' : 'Select cedant...'}
          onFocus={() => { updatePopupPosition(); setOpen(true); setQuery(''); setActiveIndex(0); }}
          onChange={(event) => { updatePopupPosition(); setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') { setOpen(false); setQuery(''); }
            if (event.key === 'ArrowDown') { event.preventDefault(); updatePopupPosition(); setOpen(true); setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0))); }
            if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(index - 1, 0)); }
            if (event.key === 'Enter' && open && filtered[activeIndex]) { event.preventDefault(); choose(filtered[activeIndex]); }
          }}
          className="w-full min-w-0 px-2.5 py-2 bg-transparent text-[length:var(--text-body-sm)] text-[var(--color-ink)] font-medium outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        <ChevronDown className="w-4 h-4 mr-3 shrink-0 text-[var(--color-ink-muted)] pointer-events-none" />
      </div>
      {open && !disabled && popupPosition && createPortal(
        <div ref={popupRef} id={listId} role="listbox" style={popupPosition} className="fixed z-[10050] flex flex-col overflow-y-auto p-1 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] soft-scroll">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">No cedant found.</p>
          ) : filtered.map((option, index) => (
            <button
              key={option.code}
              type="button"
              role="option"
              aria-selected={option.code === value}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-[var(--radius-control)] text-left text-[length:var(--text-caption)] cursor-pointer ${index === activeIndex || option.code === value ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]' : 'text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)]'}`}
            >
              {option.code !== 'ALL' && (
                <span className="shrink-0 px-1.5 py-0.5 font-mono text-[11px] font-semibold rounded border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                  {option.comp_code || option.code}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate">{option.name || option.label || option.code}</span>
              {option.code === value && <Check className="w-4 h-4 shrink-0" />}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
