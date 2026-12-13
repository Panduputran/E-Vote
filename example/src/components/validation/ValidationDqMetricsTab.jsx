import {
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../ui';

export default function ValidationDqMetricsTab({ dqMetrics = [] }) {
  return (
    <div className="space-y-4">
      <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-surface)] border border-[var(--color-line)] shadow-[var(--shadow-raised)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-ink)]">
              Data Quality &amp; Completeness Breakdown
            </h3>
          </div>

          <Badge tone="premi">
            {dqMetrics.length} Audited Attributes
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Attribute / Column Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead align="center">Period</TableHead>
              <TableHead numeric>Completeness (%)</TableHead>
              <TableHead numeric>Populated Rows</TableHead>
              <TableHead numeric>Missing Rows</TableHead>
              <TableHead numeric>Total Rows</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dqMetrics.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" className="py-12 text-[var(--color-ink-muted)] italic text-xs">
                  No data quality metrics available.
                </TableCell>
              </TableRow>
            ) : (
              dqMetrics.map((m, idx) => {
                const isPerfect = m.percentage >= 100;
                return (
                  <TableRow key={idx}>
                    <TableCell className="font-mono text-xs font-semibold text-[var(--color-brand)]">
                      {m.column}
                    </TableCell>
                    <TableCell className="text-xs text-[var(--color-ink)]">
                      {m.definition || '-'}
                    </TableCell>
                    <TableCell align="center" className="font-mono text-xs text-[var(--color-ink-muted)]">
                      {m.period}
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-bold">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isPerfect ? 'bg-[var(--color-valid)]' : 'bg-[var(--color-warning)]'}`}
                            style={{ width: `${Math.min(100, m.percentage)}%` }}
                          />
                        </div>
                        <span className={isPerfect ? 'text-[var(--color-valid)]' : 'text-[var(--color-warning)]'}>
                          {m.percentage}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs text-[var(--color-valid)]">
                      {Number(m.available_rows || 0).toLocaleString('en-US')}
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs text-[var(--color-danger)]">
                      {Number(m.missing_rows || 0).toLocaleString('en-US')}
                    </TableCell>
                    <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                      {Number(m.total_rows || 0).toLocaleString('en-US')}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

