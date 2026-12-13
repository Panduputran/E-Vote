import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * ModalPortal — Renders overlay dialogs directly into document.body via React Portal
 * so backdrops ALWAYS cover 100% of the viewport (including sidebars & sticky headers),
 * never trapped by ancestor CSS transforms or overflow containers.
 */
export default function ModalPortal({
    isOpen,
    onClose,
    closeable = true,
    maxWidth = 'max-w-md',
    zIndex = 'z-[100]',
    children,
}) {
    useEffect(() => {
        if (!isOpen) return;

        const onKeyDown = (e) => {
            if (e.key === 'Escape' && closeable && onClose) {
                onClose();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, closeable, onClose]);

    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className={`fixed inset-0 ${zIndex} flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]`}
            onClick={() => {
                if (closeable && onClose) onClose();
            }}
        >
            <div
                className={`relative w-full ${maxWidth} bg-[var(--color-surface)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] border border-[var(--color-line)] overflow-hidden flex flex-col max-h-[90vh] saas-popover-enter`}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </div>,
        document.body
    );
}
