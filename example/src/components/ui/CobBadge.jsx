import { findCob } from '../../constants/data';

/**
 * CobBadge — Standardized Class of Business (COB) pill tag.
 * Displays the official FontAwesome icon, brand accent color, and uppercase code.
 * Used uniformly across Dashboard, Submission Matrix, and Processing History.
 */
export default function CobBadge({ cob, className = '' }) {
  const cobObj = findCob(cob);
  const color = cobObj?.color || '#0556B5';
  const label = cobObj?.label || (cob ? String(cob).toUpperCase() : 'COB');

  return (
    <span
      className={`inline-flex items-center justify-center gap-1.5 h-6 px-2 rounded-full text-[11px] font-semibold uppercase select-none bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink)] ${className}`}
      title={label}
    >
      {cobObj?.faIcon ? (
        <span
          className="w-4 h-4 rounded-[4px] flex items-center justify-center shrink-0 text-[10px]"
          style={{
            backgroundColor: `${color}18`,
            color: color,
          }}
          aria-hidden="true"
        >
          <i className={cobObj.faIcon} />
        </span>
      ) : (
        <span
          className="w-4 h-4 rounded-[4px] flex items-center justify-center shrink-0 text-[10px]"
          style={{
            backgroundColor: `${color}18`,
            color: color,
          }}
          aria-hidden="true"
        >
          <i className="fa-solid fa-layer-group" />
        </span>
      )}
      <span className="tracking-wide">{cob ? String(cob).toUpperCase() : '—'}</span>
    </span>
  );
}
