import { Download } from 'lucide-react';
import { CHART_HEIGHTS } from './chartTheme';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import { buildCsvContent, triggerBlobDownload } from '../../utils/downloadUtils';

/**
 * Utility untuk mengunduh data array sebagai CSV dengan UTF-8 BOM
 */
function downloadCsv(data, filename = 'chart-data.csv') {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) => headers.map((header) => row[header] ?? ''));
  const csvContent = buildCsvContent(headers, rows, {
    delimiter: ',',
    includeSepDirective: false,
    includeBom: true,
  });
  triggerBlobDownload(csvContent, filename, 'text/csv;charset=utf-8;');
}

export default function ChartCard({
  title,
  description,
  actions,
  height = 'md',
  loading = false,
  error = null,
  isEmpty = false,
  emptyMessage = "No data available for this chart.",
  onRetry,
  downloadData,
  downloadFilename = 'chart-data.csv',
  children,
  className = '',
  ...rest
}) {
  const chartHeight = typeof height === 'number' ? height : CHART_HEIGHTS[height] || CHART_HEIGHTS.md;

  const handleDownload = () => {
    if (downloadData && downloadData.length > 0) {
      downloadCsv(downloadData, downloadFilename);
    }
  };

  return (
    <div
      className={`bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-raised)] flex flex-col ${className}`}
      {...rest}
    >
      {/* Header ChartCard */}
      {(title || description || actions || downloadData) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--color-line)]">
          <div className="flex flex-col gap-0.5">
            {title && (
              <h3 className="text-[length:var(--text-lead)] font-semibold text-[var(--color-ink)]">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                {description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}
            {downloadData && downloadData.length > 0 && !loading && !error && (
              <IconButton
                label="Download CSV data"
                icon={Download}
                size="sm"
                onClick={handleDownload}
              />
            )}
          </div>
        </div>
      )}

      {/* Konten ChartCard */}
      <div
        className="p-5 flex flex-col justify-center relative w-full"
        style={{ minHeight: chartHeight }}
      >
        {loading ? (
          <div className="w-full flex items-center justify-center" style={{ height: chartHeight }}>
            <Skeleton variant="chart" className="w-full" style={{ height: chartHeight }} />
          </div>
        ) : error ? (
          <ErrorState
            title="Failed to Load Chart"
            message={typeof error === 'string' ? error : error?.message || 'An error occurred while loading chart data.'}
            onRetry={onRetry}
          />
        ) : isEmpty ? (
          <EmptyState
            title="No Chart Data"
            description={emptyMessage}
          />
        ) : (
          <div className="w-full" style={{ height: chartHeight }}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
