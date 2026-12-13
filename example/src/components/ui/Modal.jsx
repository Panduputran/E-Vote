import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import IconButton from './IconButton';

export default function Modal({
  open,
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  maxWidth,
  footer,
  actions,
  children,
  className = '',
}) {
  const isVisible = open !== undefined ? open : isOpen;
  const resolvedFooter = footer !== undefined ? footer : actions;
  const modalRef = useRef(null);
  const previousActiveElement = useRef(null);

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (isVisible) {
      previousActiveElement.current = document.activeElement;
      if (modalRef.current) {
        modalRef.current.focus();
      }

      const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
          onCloseRef.current?.();
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';

      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = '';
        if (previousActiveElement.current && typeof previousActiveElement.current.focus === 'function') {
          previousActiveElement.current.focus();
        }
      };
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Crisp Solid-Translucent Scrim (Zero Blur) */}
      <div
        className="fixed inset-0 bg-slate-950/50 dark:bg-black/65 transition-opacity animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-dialog-title' : undefined}
        aria-describedby={description ? 'modal-dialog-description' : undefined}
        className={`relative w-full ${maxWidth || sizes[size] || sizes.md} bg-[var(--color-surface)] rounded-xl shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08)] border border-[var(--color-line)] flex flex-col max-h-[90vh] z-10 saas-popover-enter focus:outline-none ${className}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--color-line)] shrink-0">
          <div className="flex flex-col gap-0.5 min-w-0">
            {title && (
              <h3 id="modal-dialog-title" className="text-[15px] font-semibold text-[var(--color-ink)] tracking-tight leading-snug">
                {title}
              </h3>
            )}
            {description && (
              <p id="modal-dialog-description" className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <IconButton
            label="Close dialog"
            icon={X}
            size="sm"
            onClick={onClose}
          />
        </div>

        {/* Scrollable Content Body */}
        <div className="px-6 py-5 overflow-y-auto modal-scroll flex-1 text-[length:var(--text-body)] text-[var(--color-ink-body)]">
          {children}
        </div>

        {/* Footer */}
        {resolvedFooter && (
          <div className="px-6 py-3.5 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)] rounded-b-xl flex items-center justify-end gap-2.5 shrink-0">
            {resolvedFooter}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
