import React from 'react';
import { Loader2, X } from 'lucide-react';
import ModalPortal from '@/Components/ModalPortal';

export default function ConfirmVoteModal({
    isOpen,
    onClose,
    onConfirm,
    processing = false,
    osisCandidate = null,
    mpkCandidate = null,
    isClassRep = false,
}) {
    if (!isOpen || !osisCandidate) return null;

    const renderRow = (candidate, label) => (
        <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-slate-50 border border-[var(--color-line)]">
            {candidate.photo_url ? (
                <img
                    src={candidate.photo_url}
                    alt={`Paslon ${candidate.formatted_number}`}
                    className="w-12 h-12 rounded-lg object-cover object-top border border-[var(--color-line)] shrink-0"
                />
            ) : (
                <div className="w-12 h-12 rounded-lg bg-blue-50 text-[#17337A] text-sm font-semibold tabular-nums flex items-center justify-center shrink-0">
                    {candidate.formatted_number}
                </div>
            )}

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">{label}</span>
                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#17337A] text-[11px] font-semibold tabular-nums">
                        No. {candidate.formatted_number}
                    </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                    {candidate.chairman_name} &amp; {candidate.vice_chairman_name}
                </p>
            </div>
        </div>
    );

    return (
        <ModalPortal isOpen={isOpen} onClose={onClose} closeable={!processing} maxWidth="max-w-md">
            <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-center justify-between gap-3 shrink-0">
                <h3 className="text-base font-semibold text-slate-900">
                    Konfirmasi Pilihan
                </h3>
                {!processing && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Tutup"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="p-6 space-y-3">
                {renderRow(osisCandidate, 'OSIS')}
                {isClassRep && mpkCandidate && renderRow(mpkCandidate, 'MPK')}

                <p className="text-xs text-slate-500 pt-1">
                    Suara yang dikirim bersifat anonim dan tidak dapat diubah kembali.
                </p>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-[var(--color-line)] flex items-center justify-end gap-2 shrink-0">
                <button
                    type="button"
                    disabled={processing}
                    onClick={onClose}
                    className="h-9 px-4 rounded-lg text-xs font-medium text-slate-700 bg-white border border-[var(--color-line)] hover:bg-slate-100 disabled:opacity-50 transition-colors"
                >
                    Kembali
                </button>
                <button
                    type="button"
                    disabled={processing}
                    onClick={onConfirm}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-60 transition-colors"
                >
                    {processing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {processing ? 'Menyimpan...' : 'Kirim Suara'}
                </button>
            </div>
        </ModalPortal>
    );
}
