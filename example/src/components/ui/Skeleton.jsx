/**
 * Unified Composite Shimmer Skeleton System (Light & Dark Mode Safe, Zero-CLS)
 * Mirrors real enterprise card, chart, and table geometry during genuine cold-load / cache-miss states.
 */
export default function Skeleton({
  variant = 'text',
  className = '',
  count = 1,
  ...rest
}) {
  const variants = {
    text: 'h-4 w-full rounded-[6px]',
    caption: 'h-3 w-3/4 rounded-[6px]',
    title: 'h-6 w-1/2 rounded-[6px]',
    block: 'h-24 w-full rounded-[var(--radius-surface)]',
    chart: 'h-[280px] w-full rounded-[var(--radius-surface)]',
    avatar: 'w-9 h-9 rounded-lg shrink-0',
  };

  const baseStyle = 'skeleton-shimmer';

  if (count > 1) {
    return (
      <div className="flex flex-col gap-2 w-full" {...rest}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className={`${baseStyle} ${variants[variant] || variants.text} ${className}`}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`${baseStyle} ${variants[variant] || variants.text} ${className}`}
      {...rest}
    />
  );
}

/**
 * Large KPI Card Grid Skeleton matching SoaMissingDashboard, ValidasiBordero,
 * LpcDashboard, HistoryView, MasterMapping, and UserManagement KPI cards.
 */
export function KpiGridSkeleton({
  count = 5,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
  heroIndex = -1,
  minHeight = 'min-h-[116px]',
  showFooterBar = false,
  className = '',
}) {
  return (
    <div
      className={`grid gap-3 sm:gap-4 ${columnsClass} ${className}`}
      role="status"
      aria-busy="true"
      aria-label="Loading metrics"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const isHero = idx === heroIndex;
        const barClass = isHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer';
        return (
          <div
            key={idx}
            className={`rounded-[var(--radius-surface)] border p-4 sm:p-5 flex flex-col justify-between gap-3 ${minHeight} ${
              isHero
                ? 'bg-[var(--color-brand)] border-[var(--color-brand)]'
                : 'bg-[var(--color-surface)] border-[var(--color-line)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className={`h-3 w-24 rounded ${barClass}`} />
                <div className={`h-7 w-28 rounded ${barClass}`} />
                <div className={`h-2.5 w-32 max-w-full rounded ${barClass}`} />
              </div>
              <div className={`h-9 w-9 shrink-0 rounded-lg ${barClass}`} />
            </div>
            {showFooterBar && (
              <div className="pt-2 border-t border-[var(--color-line)]/60 flex items-center justify-between gap-2">
                <div className={`h-2.5 w-16 rounded ${barClass}`} />
                <div className={`h-2.5 w-20 rounded ${barClass}`} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Exact 2-Row Composite KPI Skeleton for Executive Summary 2 (3 Overview + 4 Financial/Calc Cards).
 */
export function SummaryV2KpiSkeleton({ className = '' }) {
  return (
    <div className={`space-y-4 ${className}`} role="status" aria-busy="true" aria-label="Loading summary KPIs">
      {/* Row 1: 3 Large Overview Cards (Card 1 Brand Blue Hero) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, idx) => {
          const isHero = idx === 0;
          const shimmer = isHero ? 'skeleton-shimmer-on-brand' : 'skeleton-shimmer';
          return (
            <div
              key={`s2-r1-${idx}`}
              className={`rounded-[var(--radius-surface)] p-5 min-h-[136px] flex flex-col justify-between gap-3 border ${
                isHero
                  ? 'bg-[var(--color-brand)] border-[var(--color-brand)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2.5 flex-1">
                  <div className={`h-3 w-32 rounded ${shimmer}`} />
                  <div className={`h-7 w-40 rounded ${shimmer}`} />
                </div>
                <div className={`h-9 w-9 rounded-lg shrink-0 ${shimmer}`} />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className={`h-2.5 w-44 max-w-full rounded ${shimmer}`} />
                <div className={`h-2 w-full rounded-full ${shimmer}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 2: 4 Large Financial & Calc Cards with Sub-Pill Placeholders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => {
          const isBrandAccent = idx >= 2;
          return (
            <div
              key={`s2-r2-${idx}`}
              className={`bg-[var(--color-surface)] rounded-[var(--radius-surface)] p-4 sm:p-5 min-h-[144px] flex flex-col justify-between gap-3 border ${
                isBrandAccent ? 'border-[var(--color-brand-line)]' : 'border-[var(--color-line)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="h-3 w-32 max-w-full rounded skeleton-shimmer" />
                  <div className="h-7 w-28 rounded skeleton-shimmer" />
                </div>
                <div className="h-8 w-8 rounded-lg skeleton-shimmer shrink-0" />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-36 rounded skeleton-shimmer" />
                <div className="h-6 w-full rounded-md skeleton-shimmer" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Collapsible Guide Strip Placeholder */}
      <div className="h-10 px-4 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-between">
        <div className="h-3 w-56 rounded skeleton-shimmer" />
        <div className="h-3 w-16 rounded skeleton-shimmer" />
      </div>
    </div>
  );
}

/**
 * Large Multi-Row Financial Currency Grand Total Cards Skeleton for Summary 1.
 */
export function CurrencyCardsSkeleton({ count = 3, className = '' }) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${className}`}
      role="status"
      aria-busy="true"
      aria-label="Loading currency totals"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`curr-sk-${idx}`}
          className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] p-5 min-h-[212px] flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg skeleton-shimmer shrink-0" />
              <div className="space-y-1.5">
                <div className="h-3 w-28 rounded skeleton-shimmer" />
                <div className="h-4 w-16 rounded-full skeleton-shimmer" />
              </div>
            </div>
            <div className="h-6 w-20 rounded-full skeleton-shimmer" />
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((__, rIdx) => (
              <div key={rIdx} className="flex items-center justify-between gap-3">
                <div className="h-3 w-28 rounded skeleton-shimmer" />
                <div className="h-3.5 w-32 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
          <div className="pt-2.5 border-t border-[var(--color-line)] flex items-center justify-between gap-2">
            <div className="h-3 w-24 rounded skeleton-shimmer" />
            <div className="h-4 w-36 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

const CELL_WIDTH_PATTERN = ['w-8', 'w-16', 'w-28', 'w-20', 'w-32', 'w-24', 'w-16', 'w-20', 'w-24', 'w-14'];

/**
 * Realistic Table Rows Shimmer Skeleton rendered directly inside <TableBody> or <tbody>.
 * Supports typed column shapes: 'index' | 'text' | 'code' | 'badge' | 'number' | 'action'
 */
export function TableRowsSkeleton({
  rows = 8,
  columns = 8,
  dense = false,
  columnTypes = null,
}) {
  const padClass = dense ? 'px-3 py-2.5' : 'px-3.5 py-3';
  const safeCols = Math.max(1, Number(columns) || 6);
  const safeRows = Math.max(1, Number(rows) || 6);

  return (
    <>
      {Array.from({ length: safeRows }).map((_, rIdx) => (
        <tr
          key={`sk-row-${rIdx}`}
          className={rIdx % 2 === 1 ? 'bg-[var(--color-surface-sunken)]/45' : ''}
          aria-hidden="true"
        >
          {Array.from({ length: safeCols }).map((__, cIdx) => {
            const colType = Array.isArray(columnTypes) ? columnTypes[cIdx] : null;
            if (colType === 'index') {
              return (
                <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                  <div className="h-3.5 w-6 mx-auto rounded skeleton-shimmer" />
                </td>
              );
            }
            if (colType === 'badge') {
              return (
                <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                  <div className="h-5 w-16 mx-auto rounded-full skeleton-shimmer" />
                </td>
              );
            }
            if (colType === 'action') {
              return (
                <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                  <div className="h-7 w-16 mx-auto rounded-md skeleton-shimmer" />
                </td>
              );
            }
            if (colType === 'number') {
              const numWidths = ['w-20', 'w-24', 'w-16', 'w-28'];
              return (
                <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                  <div className={`h-3.5 ml-auto rounded skeleton-shimmer ${numWidths[(rIdx + cIdx) % numWidths.length]}`} />
                </td>
              );
            }
            if (colType === 'code') {
              return (
                <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                  <div className="h-5 w-20 rounded-md skeleton-shimmer" />
                </td>
              );
            }
            const widthClass =
              cIdx === 0
                ? 'w-7 mx-auto'
                : CELL_WIDTH_PATTERN[(cIdx + rIdx) % CELL_WIDTH_PATTERN.length];
            return (
              <td key={`sk-cell-${rIdx}-${cIdx}`} className={padClass}>
                <div className={`h-3.5 rounded skeleton-shimmer ${widthClass}`} />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

/**
 * Full Brand-Header Table Card Skeleton for standalone loading states.
 */
export function TableCardSkeleton({
  rows = 7,
  columns = 6,
  columnTypes = null,
  className = '',
}) {
  return (
    <div
      className={`rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] overflow-hidden ${className}`}
      role="status"
      aria-busy="true"
      aria-label="Loading data table"
    >
      <div className="h-10 bg-[var(--color-brand)]/85 px-4 flex items-center justify-between gap-4">
        {Array.from({ length: Math.min(columns, 7) }).map((_, idx) => (
          <div key={idx} className="h-3 w-20 rounded skeleton-shimmer-on-brand" />
        ))}
      </div>
      <table className="w-full border-collapse">
        <tbody className="divide-y divide-[var(--color-line)]/70">
          <TableRowsSkeleton rows={rows} columns={columns} columnTypes={columnTypes} />
        </tbody>
      </table>
    </div>
  );
}

/**
 * Versatile Large Chart Card Skeleton matching Bar, Area, Donut, and Horizontal Progress-Bar Analytics Panels.
 */
export function ChartCardSkeleton({
  height = 256,
  bars = 7,
  variant = 'bar',
  withChrome = false,
  className = '',
}) {
  const barHeights = [44, 76, 56, 88, 64, 92, 50, 78, 60];
  const hWidths = ['86%', '72%', '61%', '49%', '38%', '29%'];

  const body =
    variant === 'donut' ? (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 h-full px-4 py-3">
        <div className="relative h-40 w-40 shrink-0 rounded-full skeleton-shimmer flex items-center justify-center">
          <div className="h-24 w-24 rounded-full bg-[var(--color-surface)]" />
        </div>
        <div className="flex-1 w-full max-w-[200px] space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1">
                <div className="h-2.5 w-2.5 rounded-full skeleton-shimmer shrink-0" />
                <div className="h-3 w-20 rounded skeleton-shimmer" />
              </div>
              <div className="h-3 w-12 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>
    ) : variant === 'horizontal-bars' ? (
      <div className="flex flex-col justify-between gap-3.5 h-full py-2 px-1">
        {Array.from({ length: Math.min(Math.max(bars, 4), 7) }).map((_, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="h-3 w-40 max-w-[55%] rounded skeleton-shimmer" />
              <div className="h-3 w-24 rounded skeleton-shimmer" />
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
              <div
                className="h-full rounded-full skeleton-shimmer"
                style={{ width: hWidths[idx % hWidths.length] }}
              />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <div className="flex items-end justify-around gap-3 h-full pt-6 pb-2 px-2">
        {Array.from({ length: bars }).map((_, idx) => (
          <div key={idx} className="flex-1 max-w-[48px] flex flex-col items-center justify-end h-full gap-2">
            <div
              className="w-full rounded-t-[6px] skeleton-shimmer"
              style={{ height: `${barHeights[idx % barHeights.length]}%` }}
            />
            <div className="h-2.5 w-10 rounded skeleton-shimmer" />
          </div>
        ))}
      </div>
    );

  if (withChrome) {
    return (
      <div
        className={`rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 flex flex-col gap-4 ${className}`}
        role="status"
        aria-busy="true"
        aria-label="Loading chart card"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-44 rounded skeleton-shimmer" />
            <div className="h-3 w-64 max-w-full rounded skeleton-shimmer" />
          </div>
          <div className="h-8 w-28 rounded-[var(--radius-control)] skeleton-shimmer shrink-0" />
        </div>
        <div
          className="w-full rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/35 border border-[var(--color-line)]/50 p-3 flex flex-col justify-end"
          style={{ height }}
        >
          {body}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full rounded-[var(--radius-control)] border border-[var(--color-line)]/60 bg-[var(--color-surface-sunken)]/35 p-4 flex flex-col justify-end ${className}`}
      style={{ height }}
      role="status"
      aria-busy="true"
      aria-label="Loading chart"
    >
      {body}
    </div>
  );
}

/**
 * Full Embedded Analytics Workspace Skeleton for SAS Visual Analytics iframe loading.
 */
export function WorkspaceIframeSkeleton({ message = 'Connecting to SAS Visual Analytics...' }) {
  return (
    <div
      className="absolute inset-0 bg-[var(--color-canvas)] p-5 sm:p-6 overflow-hidden flex flex-col gap-5 z-10"
      role="status"
      aria-busy="true"
      aria-label={message}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-56 rounded skeleton-shimmer" />
          <div className="h-3 w-80 max-w-full rounded skeleton-shimmer" />
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-[var(--color-brand)] animate-pulse" />
          <span>{message}</span>
        </div>
      </div>

      <KpiGridSkeleton count={4} columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        <ChartCardSkeleton withChrome height={260} bars={8} className="lg:col-span-7" />
        <ChartCardSkeleton withChrome variant="donut" height={260} className="lg:col-span-5" />
      </div>
    </div>
  );
}

/**
 * Full-page structured Skeleton Shell for route Suspense transitions.
 */
export function PageShellSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter"
      role="status"
      aria-busy="true"
      aria-label="Loading page"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-32 rounded skeleton-shimmer" />
          <div className="h-7 w-64 rounded skeleton-shimmer" />
          <div className="h-3.5 w-96 max-w-full rounded skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-[var(--radius-control)] skeleton-shimmer" />
          <div className="h-9 w-28 rounded-[var(--radius-control)] skeleton-shimmer" />
        </div>
      </div>

      {/* Filter panel skeleton */}
      <div className="rounded-[var(--radius-surface)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-40 rounded-[var(--radius-control)] skeleton-shimmer" />
          <div className="h-9 w-24 rounded-[var(--radius-control)] skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-56 rounded-[var(--radius-control)] skeleton-shimmer" />
          <div className="h-9 w-40 rounded-[var(--radius-control)] skeleton-shimmer" />
        </div>
      </div>

      {/* Large KPI cards skeleton */}
      <KpiGridSkeleton count={4} columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />

      {/* Large Charts Row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ChartCardSkeleton withChrome height={210} bars={7} className="lg:col-span-7" />
        <ChartCardSkeleton withChrome variant="horizontal-bars" height={210} bars={5} className="lg:col-span-5" />
      </div>

      {/* Table card skeleton */}
      <TableCardSkeleton
        rows={6}
        columns={6}
        columnTypes={['index', 'code', 'text', 'badge', 'number', 'action']}
      />
    </div>
  );
}
