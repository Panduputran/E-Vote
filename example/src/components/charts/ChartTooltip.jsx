import { formatCompact } from './formatters';

export default function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter = formatCompact,
  showPercentage = false,
  showTotal = false,
  unit = '',
}) {
  if (!active || !payload || !payload.length) return null;

  const total = payload.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  const headerLabel = payload[0]?.payload?.fullLabel || label;

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] shadow-[var(--shadow-overlay)] p-3 text-left min-w-[168px] select-none z-50">
      {headerLabel && (
        <div className="text-[length:var(--text-caption)] font-semibold text-[var(--color-ink)] pb-1.5 mb-1.5 border-b border-[var(--color-line)]">
          {headerLabel}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        {payload.map((entry, index) => {
          const val = Number(entry.value) || 0;
          const pct = showPercentage && total > 0 ? ((val / total) * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) : null;
          const rawFill = typeof entry.fill === 'string' && !entry.fill.startsWith('url(') ? entry.fill : null;
          const entryColor = entry.color || rawFill || entry.stroke || 'var(--color-brand)';

          return (
            <div key={`tooltip-item-${index}`} className="flex items-center justify-between gap-3 text-[length:var(--text-caption)]">
              <div className="flex items-center gap-2 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entryColor }}
                />
                <span className="text-[var(--color-ink-muted)] truncate">
                  {entry.name || entry.dataKey}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-right">
                <span className="font-semibold font-mono text-[var(--color-ink)] tabular-nums">
                  {valueFormatter(val)} {unit}
                </span>
                {pct && (
                  <span className="text-[var(--color-ink-faint)] tabular-nums text-xs">
                    ({pct}%)
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {showTotal && payload.length > 1 && (
          <div className="pt-2 mt-1 border-t border-[var(--color-line)] flex items-center justify-between gap-3 text-[length:var(--text-caption)] font-semibold">
            <span className="text-[var(--color-ink)]">Total</span>
            <span className="text-[var(--color-ink)] tabular-nums font-mono">
              {valueFormatter(total)} {unit}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
