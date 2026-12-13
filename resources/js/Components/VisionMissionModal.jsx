import React from 'react';
import { X } from 'lucide-react';
import ModalPortal from '@/Components/ModalPortal';

export default function VisionMissionModal({
    candidate,
    isOpen,
    onClose,
    onSelect = null,
    isSelected = false,
    zIndex = 'z-[100]',
}) {
    if (!isOpen || !candidate) return null;

    const missionLines = (candidate.mission || '')
        .split('\n')
        .map((line) => line.replace(/^[\-\*\d\.\)\s]+/, '').trim())
        .filter(Boolean);

    const programLines = (candidate.work_programs || '')
        .split('\n')
        .map((line) => line.replace(/^[\-\*\d\.\)\s]+/, '').trim())
        .filter(Boolean);

    return (
        <ModalPortal isOpen={isOpen} onClose={onClose} maxWidth="max-w-xl" zIndex={zIndex}>
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-start justify-between gap-4 shrink-0">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums bg-blue-50 text-[#17337A]">
                            Paslon {candidate.formatted_number}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                            {candidate.category_label} {candidate.school_unit_label}
                        </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {candidate.chairman_name} &amp; {candidate.vice_chairman_name}
                    </h3>
                    {(candidate.chairman_class || candidate.vice_chairman_class) && (
                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                            {[candidate.chairman_class, candidate.vice_chairman_class].filter(Boolean).join(' / ')}
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    aria-label="Tutup"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto app-main-scroll space-y-5">
                <section>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Visi
                    </h4>
                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-[var(--color-line)] rounded-lg p-3.5">
                        {candidate.vision}
                    </p>
                </section>

                <section>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                        Misi
                    </h4>
                    <ol className="space-y-2">
                        {missionLines.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
                                <span className="w-5 h-5 rounded-md bg-blue-50 text-[#17337A] text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                                    {idx + 1}
                                </span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ol>
                </section>

                {programLines.length > 0 && (
                    <section>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                            Program Kerja
                        </h4>
                        <ul className="space-y-1.5">
                            {programLines.map((prog, idx) => (
                                <li
                                    key={idx}
                                    className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed"
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-2 shrink-0" />
                                    <span>{prog}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-[var(--color-line)] flex items-center justify-end gap-2 shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-4 rounded-lg text-xs font-medium text-slate-700 bg-white border border-[var(--color-line)] hover:bg-slate-100 transition-colors"
                >
                    Tutup
                </button>
                {onSelect && (
                    <button
                        type="button"
                        onClick={() => {
                            onSelect(candidate);
                            onClose();
                        }}
                        className="h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] transition-colors"
                    >
                        {isSelected ? 'Terpilih' : 'Pilih Paslon'}
                    </button>
                )}
            </div>
        </ModalPortal>
    );
}
