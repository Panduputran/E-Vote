import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { computePresetRange, formatDateShort } from '../../utils/dateRangeUtils';

const PRESET_OPTIONS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'custom', label: 'Custom Range' },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function isSameDay(d1, d2) {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

function isDateInRange(target, start, end) {
  if (!target || !start || !end) return false;
  const t = new Date(target).setHours(0, 0, 0, 0);
  const s = new Date(start).setHours(0, 0, 0, 0);
  const e = new Date(end).setHours(0, 0, 0, 0);
  return t >= s && t <= e;
}

/**
 * DateRangePicker — Enterprise SaaS calendar popover with presets and custom date range.
 */
export default function DateRangePicker({
  value,
  onChange,
  className = '',
  align = 'right',
}) {
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const componentId = useId();

  const [open, setOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState(null);

  // Active committed state
  const activeRange = useMemo(() => {
    if (!value) return computePresetRange('all');
    return value;
  }, [value]);

  // Draft state inside popover
  const [selectedPreset, setSelectedPreset] = useState(activeRange.id || 'all');
  const [draftStart, setDraftStart] = useState(activeRange.startDate || null);
  const [draftEnd, setDraftEnd] = useState(activeRange.endDate || null);
  const [hoverDate, setHoverDate] = useState(null);

  // Calendar view navigation (month and year)
  const initialViewDate = useMemo(() => {
    return activeRange.endDate || activeRange.startDate || new Date();
  }, [activeRange]);

  const [viewYear, setViewYear] = useState(initialViewDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialViewDate.getMonth());

  // Positioning logic
  const updatePosition = useCallback(() => {
    const bounds = triggerRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const menuWidth = 560; // 2-column calendar menu
    const menuHeight = 380;

    const spaceBelow = viewportHeight - bounds.bottom - 12;
    const spaceAbove = bounds.top - 12;

    const shouldOpenAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    // Horizontal placement with alignment
    let left;
    if (align === 'right') {
      left = bounds.right - menuWidth;
    } else {
      left = bounds.left;
    }

    // Clamp inside viewport
    const safeLeft = Math.max(12, Math.min(viewportWidth - menuWidth - 12, left));
    const safeTop = shouldOpenAbove ? bounds.top - 6 : bounds.bottom + 6;

    setPopupPosition({
      left: safeLeft,
      top: safeTop,
      width: Math.min(menuWidth, viewportWidth - 24),
      transform: shouldOpenAbove ? 'translateY(-100%)' : undefined,
    });
  }, [align]);

  const handleToggle = () => {
    if (!open) {
      updatePosition();
      setSelectedPreset(activeRange.id || 'all');
      setDraftStart(activeRange.startDate || null);
      setDraftEnd(activeRange.endDate || null);
      const refDate = activeRange.endDate || activeRange.startDate || new Date();
      setViewYear(refDate.getFullYear());
      setViewMonth(refDate.getMonth());
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handleClickOutside = (e) => {
      if (
        !triggerRef.current?.contains(e.target) &&
        !popupRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  // Calendar cells generation for the current viewMonth & viewYear
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ date: d, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(viewYear, viewMonth, i);
      cells.push({ date: d, isCurrentMonth: true });
    }

    // Next month padding to fill grid
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(viewYear, viewMonth + 1, i);
      cells.push({ date: d, isCurrentMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  // Handle Preset Click
  const handleSelectPreset = (presetId) => {
    setSelectedPreset(presetId);
    if (presetId === 'custom') return;

    const range = computePresetRange(presetId);
    setDraftStart(range.startDate);
    setDraftEnd(range.endDate);

    if (range.startDate) {
      setViewYear(range.startDate.getFullYear());
      setViewMonth(range.startDate.getMonth());
    }
  };

  // Handle Day Click in Calendar
  const handleDayClick = (cellDate) => {
    setSelectedPreset('custom');

    if (!draftStart || (draftStart && draftEnd)) {
      // Pick start date
      const s = new Date(cellDate);
      s.setHours(0, 0, 0, 0);
      setDraftStart(s);
      setDraftEnd(null);
    } else if (draftStart && !draftEnd) {
      // Pick end date
      const clicked = new Date(cellDate);
      if (clicked < draftStart) {
        const s = new Date(clicked);
        s.setHours(0, 0, 0, 0);
        const e = new Date(draftStart);
        e.setHours(23, 59, 59, 999);
        setDraftStart(s);
        setDraftEnd(e);
      } else {
        const e = new Date(clicked);
        e.setHours(23, 59, 59, 999);
        setDraftEnd(e);
      }
    }
  };

  // Month navigation
  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Apply Changes
  const handleApply = () => {
    if (selectedPreset !== 'custom') {
      const range = computePresetRange(selectedPreset);
      onChange?.(range);
    } else {
      const s = draftStart || new Date();
      const e = draftEnd || draftStart || new Date();
      const sClean = new Date(s);
      sClean.setHours(0, 0, 0, 0);
      const eClean = new Date(e);
      eClean.setHours(23, 59, 59, 999);

      onChange?.({
        id: 'custom',
        label: 'Custom Range',
        startDate: sClean,
        endDate: eClean,
        displayLabel: `${formatDateShort(sClean)} – ${formatDateShort(eClean)}`,
      });
    }
    setOpen(false);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} id={componentId}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleToggle}
        className={`h-9 px-3.5 inline-flex items-center gap-2.5 bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-line-strong)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-ink)] shadow-2xs hover:bg-[var(--color-surface-sunken)]/60 transition-all duration-150 cursor-pointer select-none ${
          open ? 'border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20' : ''
        }`}
        title="Filter dashboard by time range"
      >
        <CalendarIcon className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
        <span className="font-semibold text-[var(--color-ink)] tabular-nums truncate max-w-[210px]">
          {activeRange.displayLabel || activeRange.label || 'All Time'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--color-brand)]' : ''
          }`}
        />
      </button>

      {/* Popover Portal */}
      {open && popupPosition && createPortal(
        <div
          ref={popupRef}
          role="dialog"
          aria-label="Date Range Selector"
          style={popupPosition}
          className="fixed z-[10050] bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col saas-popover-enter font-sans"
        >
          {/* Main 2-Column Area: Left Presets + Right Calendar */}
          <div className="flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-line)]">
            {/* Column 1: Presets Menu */}
            <div className="w-full sm:w-44 p-2.5 bg-[var(--color-surface-sunken)]/40 flex flex-col gap-1 shrink-0">
              <span className="px-2 py-1 text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                Presets
              </span>
              {PRESET_OPTIONS.map((opt) => {
                const isActive = selectedPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPreset(opt.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-[calc(var(--radius-control)-3px)] text-xs font-medium text-left transition-colors cursor-pointer select-none ${
                      isActive
                        ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-bold'
                        : 'text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isActive && <Check className="w-3.5 h-3.5 text-[var(--color-brand)]" />}
                  </button>
                );
              })}
            </div>

            {/* Column 2: Interactive Calendar */}
            <div className="flex-1 p-3.5 flex flex-col min-w-0">
              {/* Calendar Header with Month/Year Navigation */}
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-[var(--color-line)]">
                <span className="text-xs font-bold text-[var(--color-ink)] tracking-tight">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={prevMonth}
                    className="p-1 rounded-[var(--radius-control)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={nextMonth}
                    className="p-1 rounded-[var(--radius-control)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Day Headers (Su, Mo, Tu, We, Th, Fr, Sa) */}
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {DAY_NAMES.map((day) => (
                  <span
                    key={day}
                    className="text-[10.5px] font-bold text-[var(--color-ink-muted)] uppercase py-1"
                  >
                    {day}
                  </span>
                ))}
              </div>

              {/* Day Grid */}
              <div className="grid grid-cols-7 gap-y-1 gap-x-0.5">
                {calendarCells.map((cell, idx) => {
                  const isCurrentMonth = cell.isCurrentMonth;
                  const isStart = draftStart && isSameDay(cell.date, draftStart);
                  const isEnd = draftEnd && isSameDay(cell.date, draftEnd);
                  const inRange =
                    draftStart &&
                    draftEnd &&
                    isDateInRange(cell.date, draftStart, draftEnd);

                  // Preview range on hover when start is picked but end is pending
                  const inHoverRange =
                    draftStart &&
                    !draftEnd &&
                    hoverDate &&
                    ((cell.date >= draftStart && cell.date <= hoverDate) ||
                      (cell.date <= draftStart && cell.date >= hoverDate));

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedPreset === 'all'}
                      onClick={() => handleDayClick(cell.date)}
                      onMouseEnter={() => setHoverDate(cell.date)}
                      onMouseLeave={() => setHoverDate(null)}
                      className={`h-7 w-full flex items-center justify-center text-xs font-medium transition-all select-none cursor-pointer ${
                        !isCurrentMonth
                          ? 'text-[var(--color-ink-faint)] opacity-40'
                          : 'text-[var(--color-ink)]'
                      } ${
                        isStart || isEnd
                          ? 'bg-[var(--color-brand)] text-white font-bold rounded-[calc(var(--radius-control)-4px)] z-10 shadow-2xs'
                          : inRange || inHoverRange
                          ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold rounded-none'
                          : 'hover:bg-[var(--color-surface-sunken)] hover:rounded-[calc(var(--radius-control)-4px)]'
                      } ${
                        isStart && draftEnd ? 'rounded-r-none' : ''
                      } ${
                        isEnd && draftStart ? 'rounded-l-none' : ''
                      } ${selectedPreset === 'all' ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      {cell.date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Action Footer */}
          <div className="px-3.5 py-2.5 bg-[var(--color-surface-sunken)]/60 border-t border-[var(--color-line)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                Selected:
              </span>
              <span className="text-xs font-semibold text-[var(--color-ink)] tabular-nums truncate">
                {selectedPreset === 'all'
                  ? 'All Time Records'
                  : draftStart && draftEnd
                  ? `${formatDateShort(draftStart)} – ${formatDateShort(draftEnd)}`
                  : draftStart
                  ? `From ${formatDateShort(draftStart)} (Select End Date)`
                  : 'Select range...'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-xs font-semibold text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-[var(--radius-control)] transition-colors shadow-2xs cursor-pointer"
              >
                Apply Range
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
