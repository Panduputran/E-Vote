import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, Check } from 'lucide-react';

/**
 * MultiYearDropdown — Filter drill-down multi-checkbox tahun yang rapi
 * sesuai arahan Kak Putri ("multicheck tahun tapi drill down supaya rapih").
 */
export default function MultiYearDropdown({
  years = [],
  selectedYears = [],
  onChange,
  placeholder = 'Semua tahun',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const sortedSelected = [...selectedYears].sort((a, b) => Number(b) - Number(a));

  let buttonText = placeholder;
  if (sortedSelected.length === 1 || sortedSelected.length === 2) {
    buttonText = sortedSelected.join(', ');
  } else if (sortedSelected.length > 2) {
    buttonText = `${sortedSelected.length} tahun dipilih`;
  }

  const toggleYear = (yr) => {
    const strYr = String(yr);
    const exists = selectedYears.map(String).includes(strYr);
    const next = exists
      ? selectedYears.filter((item) => String(item) !== strYr)
      : [...selectedYears, Number(yr)];
    onChange && onChange(next);
  };

  const handleClear = () => {
    onChange && onChange([]);
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full h-9 px-3 bg-[var(--color-surface-sunken)] border rounded-[var(--radius-control)] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          sortedSelected.length > 0
            ? 'border-[#0664D0] text-[#0664D0] dark:text-sky-300 font-semibold bg-[var(--color-brand-soft)]/70 dark:bg-sky-950/30'
            : 'border-[var(--color-line)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <Calendar className="w-3.5 h-3.5 shrink-0 opacity-75" />
          <span className="truncate">{buttonText}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-56 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in duration-100">
          <div className="px-3 py-2 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Pilih Tahun (Multi)
            </span>
            {sortedSelected.length > 0 && (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#0664D0] text-white">
                {sortedSelected.length}
              </span>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {years.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted)] text-center py-4 italic">
                Memuat daftar tahun...
              </p>
            ) : (
              years.map((yr) => {
                const checked = selectedYears.map(String).includes(String(yr));
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => toggleYear(yr)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[var(--color-brand-soft)] dark:bg-sky-950/50 text-[#0664D0] dark:text-sky-200 font-bold'
                        : 'text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                    }`}
                  >
                    <span>{yr}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        checked
                          ? 'bg-[#0664D0] border-[#0664D0] text-white'
                          : 'border-[var(--color-line-strong)] bg-[var(--color-surface)]'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-3 py-2 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[#B42318] transition-colors cursor-pointer"
            >
              Kosongkan
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1 rounded-md bg-[#0664D0] hover:bg-[#0556B5] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
