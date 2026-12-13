import * as React from 'react';
import { ResponsiveContainer } from 'recharts';
import { cn } from '../../lib/utils';

/**
 * Chart primitives — shadcn/ui pattern on top of Recharts.
 *
 * ChartContainer injects each series color from `config` as a scoped CSS
 * custom property (--color-<key>), so chart definitions can reference
 * `var(--color-<key>)` instead of repeating hex values. Point `config`
 * colors at existing tokens (e.g. SERIES.series1.color, 'var(--color-valid)')
 * rather than inventing new ones — this file defines no colors of its own.
 *
 * ChartTooltipContent / ChartLegendContent replace Recharts' default
 * tooltip and legend with versions themed off theme.css (surface, line,
 * radius-control, shadow-overlay) instead of Recharts' plain white box.
 */

const ChartContext = React.createContext(null);

function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error('Chart sub-components must be rendered inside <ChartContainer>.');
  return ctx;
}

function ChartContainer({ config = {}, className, children, ...props }) {
  const uid = React.useId();
  const chartId = `chart-${uid.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        className={cn(
          'h-full w-full text-[length:var(--text-caption)]',
          '[&_.recharts-cartesian-axis-tick_text]:fill-[var(--color-ink-muted)]',
          '[&_.recharts-radial-bar-background-sector]:fill-[var(--color-surface-sunken)]',
          '[&_.recharts-sector]:outline-none [&_.recharts-surface]:outline-none',
          className
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

function ChartStyle({ id, config }) {
  const entries = Object.entries(config).filter(([, cfg]) => cfg?.color);
  if (!entries.length) return null;

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `[data-chart="${id}"]{${entries.map(([key, cfg]) => `--color-${key}:${cfg.color};`).join('')}}`,
      }}
    />
  );
}

function ChartTooltipContent({ active, payload, label, valueFormatter = (v) => v, indicator = 'dot', className }) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;

  return (
    <div
      className={cn(
        'min-w-[10rem] rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 shadow-[var(--shadow-overlay)]',
        className
      )}
    >
      {label != null && label !== '' && (
        <p className="mb-1.5 text-[length:var(--text-caption)] font-medium text-[var(--color-ink-muted)]">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((item, idx) => {
          const key = item.dataKey || item.name;
          const itemConfig = config[key];
          const color = item.color || item.payload?.fill;
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                {indicator === 'dot' && (
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                )}
                <span className="text-[length:var(--text-caption)] text-[var(--color-ink-body)]">
                  {itemConfig?.label || item.name}
                </span>
              </div>
              <span className="text-[length:var(--text-caption)] font-semibold tabular-nums text-[var(--color-ink)]">
                {valueFormatter(item.value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChartLegendContent({ payload, onClick, hidden = {}, className }) {
  const { config } = useChart();
  if (!payload?.length) return null;

  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-4 pt-2', className)}>
      {payload.map((item) => {
        const key = item.dataKey || item.value;
        const itemConfig = config[key];
        const isHidden = hidden[key];
        return (
          <button
            key={key}
            type="button"
            onClick={() => onClick?.(item)}
            className={cn(
              'flex cursor-pointer items-center gap-1.5 text-[length:var(--text-caption)] font-medium transition-colors',
              isHidden
                ? 'text-[var(--color-ink-faint)] line-through'
                : 'text-[var(--color-ink-body)] hover:text-[var(--color-ink)]'
            )}
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
            {itemConfig?.label || item.value}
          </button>
        );
      })}
    </div>
  );
}

export { ChartContainer, ChartTooltipContent, ChartLegendContent };
