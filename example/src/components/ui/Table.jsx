import { createContext, useContext } from 'react';

const TableContext = createContext({ dense: false, stickyHeader: false, headerTone: 'brand' });
const TableSectionContext = createContext('body');

export function Table({
  children,
  stickyHeader = false,
  dense = false,
  headerTone = 'brand',
  className = '',
  containerClassName = '',
  ...rest
}) {
  return (
    <TableContext.Provider value={{ dense, stickyHeader, headerTone }}>
      <div className={`w-full overflow-x-auto table-scroll bg-[var(--color-surface)] ${containerClassName}`}>
        <table className={`w-full text-left border-collapse text-xs sm:text-[13px] text-[var(--color-ink-body)] ${className}`} {...rest}>
          {children}
        </table>
      </div>
    </TableContext.Provider>
  );
}

export function TableHeader({ children, tone, className = '', ...rest }) {
  const { stickyHeader, headerTone } = useContext(TableContext);
  const resolvedTone = tone || headerTone || 'brand';
  const toneClasses =
    resolvedTone === 'subtle'
      ? 'border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]'
      : 'bg-[var(--color-brand)] text-white';

  return (
    <TableSectionContext.Provider value="head">
      <thead
        className={`${toneClasses} ${stickyHeader ? 'sticky top-0 z-10' : ''} ${className}`}
        {...rest}
      >
        {children}
      </thead>
    </TableSectionContext.Provider>
  );
}

export function TableBody({ children, className = '', ...rest }) {
  return (
    <TableSectionContext.Provider value="body">
      <tbody className={`divide-y divide-[var(--color-line)]/70 ${className}`} {...rest}>
        {children}
      </tbody>
    </TableSectionContext.Provider>
  );
}

export function TableRow({ children, className = '', isSelected = false, ...rest }) {
  const section = useContext(TableSectionContext);
  const bodyClasses =
    section === 'body'
      ? `transition-colors duration-100 even:bg-[var(--color-surface-sunken)]/50 hover:bg-[var(--color-brand-soft)]/45 ${
          isSelected ? 'bg-[var(--color-brand-soft)]/70' : ''
        }`
      : '';

  return (
    <tr className={`${bodyClasses} ${className}`} {...rest}>
      {children}
    </tr>
  );
}

export function TableHead({
  children,
  className = '',
  numeric = false,
  align = 'left',
  tone,
  ...rest
}) {
  const { dense, headerTone } = useContext(TableContext);
  const resolvedTone = tone || headerTone || 'brand';
  const textAlign = numeric ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  const textColor = resolvedTone === 'subtle' ? 'text-[var(--color-ink-muted)]' : 'text-white';

  return (
    <th
      scope="col"
      className={`${dense ? 'px-3 py-2.5' : 'px-3.5 py-2.5'} text-[11.5px] font-semibold tracking-wide ${textColor} ${textAlign} whitespace-nowrap select-none ${className}`}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TableCell({
  children,
  className = '',
  numeric = false,
  align = 'left',
  ...rest
}) {
  const { dense } = useContext(TableContext);
  const textAlign = numeric ? 'text-right font-mono tabular-nums' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <td
      className={`${dense ? 'px-3 py-2' : 'px-3.5 py-2.5'} text-[var(--color-ink-body)] ${textAlign} ${className}`}
      {...rest}
    >
      {children}
    </td>
  );
}
