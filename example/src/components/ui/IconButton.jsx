import { Loader2 } from 'lucide-react';

export default function IconButton({
  label,
  icon: Icon,
  variant = 'ghost',
  size = 'md',
  loading = false,
  spinIcon = false,
  active = false,
  disabled = false,
  className = '',
  type = 'button',
  ...rest
}) {
  const baseStyles =
    'inline-flex items-center justify-center rounded-[var(--radius-control)] transition-colors duration-150 cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[var(--color-brand)] focus-visible:outline-offset-2';

  const variants = {
    primary: 'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)]',
    secondary: active
      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white'
      : 'bg-[var(--color-surface)] text-[var(--color-ink-body)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/50 disabled:bg-[var(--color-surface-sunken)] disabled:text-[var(--color-ink-faint)]',
    ghost: active
      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white'
      : 'bg-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/50 disabled:text-[var(--color-ink-faint)]',
    danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white border border-[var(--color-danger)]/25 disabled:bg-[var(--color-line)] disabled:text-[var(--color-ink-faint)]',
  };

  const sizes = {
    sm: 'p-1.5',
    md: 'p-2',
    toolbar: 'h-9 w-9 p-0',
  };

  const isActuallyDisabled = disabled || loading;
  const iconDim = size === 'sm' ? 'w-4 h-4' : size === 'toolbar' ? 'w-4 h-4' : 'w-4.5 h-4.5';

  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={active || undefined}
      title={label}
      disabled={isActuallyDisabled}
      aria-busy={loading || spinIcon}
      className={`${baseStyles} ${variants[variant] || variants.ghost} ${sizes[size] || sizes.md} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className={`${iconDim} animate-spin shrink-0`} />
      ) : Icon ? (
        <Icon className={`${iconDim} ${spinIcon ? 'animate-spin' : ''} shrink-0`} />
      ) : null}
    </button>
  );
}
