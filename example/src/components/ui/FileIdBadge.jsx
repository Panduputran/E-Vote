import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Copy, Check, X } from 'lucide-react';

export default function FileIdBadge({ 
  fileId, 
  variant = 'default',
  align = 'left',
  title = 'File ID'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePos = () => {
      const bounds = triggerRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const popoverWidth = 280;
      const popoverHeight = 135;

      let left = align === 'right' ? bounds.right - popoverWidth : bounds.left;
      left = Math.max(12, Math.min(viewportWidth - popoverWidth - 12, left));

      const spaceBelow = viewportHeight - bounds.bottom;
      const shouldFlipAbove = spaceBelow < popoverHeight + 16 && bounds.top > popoverHeight + 16;
      let top = shouldFlipAbove ? bounds.top - popoverHeight - 6 : bounds.bottom + 6;

      // Viewport safety clamp: ensure it never overflows top or bottom of viewport
      top = Math.max(12, Math.min(viewportHeight - popoverHeight - 12, top));

      setPosition({
        position: 'fixed',
        top,
        left,
        width: popoverWidth,
        zIndex: 9999,
      });
    };

    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);

    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [isOpen, align]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target) &&
        popoverRef.current && !popoverRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!fileId) return null;

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(String(fileId));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleOpen = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsOpen((prev) => !prev);
  };

  // Button styles based on variant
  const getButtonStyles = () => {
    if (variant === 'invert') {
      return isOpen
        ? 'bg-white text-[var(--color-brand)] ring-2 ring-white/50'
        : 'bg-white/20 hover:bg-white/30 text-white border border-white/25';
    }
    return isOpen
      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)] ring-2 ring-[var(--color-brand)]/20 shadow-2xs'
      : 'bg-[var(--color-surface-sunken)] hover:bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] border border-[var(--color-line)] hover:border-[var(--color-brand-line)]';
  };

  return (
    <>
      {/* Circular Exclamation Icon Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        title={`File ID: ${fileId} (Click to view)`}
        aria-label={`View File ID ${fileId}`}
        aria-expanded={isOpen}
        className={`w-4.5 h-4.5 rounded-full inline-flex items-center justify-center transition-all cursor-pointer ${getButtonStyles()}`}
      >
        <AlertCircle className="w-3 h-3 stroke-[2.2]" />
      </button>

      {/* Floating Popover Card Rendered via Portal into document.body */}
      {isOpen && position && createPortal(
        <div
          ref={popoverRef}
          style={position}
          onClick={(e) => e.stopPropagation()}
          className="p-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] shadow-[var(--shadow-overlay)] text-left animate-in fade-in zoom-in-95 duration-150 select-text"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[var(--color-line)]/60">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-brand)]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                {title}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
              }}
              title="Close"
              aria-label="Close"
              className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* File ID Display */}
          <div className="py-1 px-2 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)]/80 font-mono text-[11px] font-semibold text-[var(--color-ink)] break-all select-all">
            {fileId}
          </div>

          {/* Footer Action */}
          <div className="mt-2 flex items-center justify-end">
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold font-sans transition-all cursor-pointer ${
                copied
                  ? 'bg-[var(--color-valid)]/10 text-[var(--color-valid)] border border-[var(--color-valid)]/25'
                  : 'bg-[var(--color-surface-sunken)] hover:bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] border border-[var(--color-line)]'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-2.5 h-2.5 text-[var(--color-valid)]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-2.5 h-2.5" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

