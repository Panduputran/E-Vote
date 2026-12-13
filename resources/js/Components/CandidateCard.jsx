import React from 'react';
import { Check, Eye } from 'lucide-react';

export default function CandidateCard({
    candidate,
    selected = false,
    selectable = false,
    onSelect = null,
    onInspect = null,
}) {
    const numberText = candidate.formatted_number || String(candidate.candidate_number).padStart(2, '0');
    const isFirst = Number(candidate.candidate_number) === 1;

    return (
        <div
            className={`flex flex-col bg-white rounded-xl transition-all duration-150 overflow-hidden ${
                selected
                    ? 'border-2 border-[#17337A] ring-2 ring-[#17337A]/10 shadow-sm'
                    : 'border border-slate-200 hover:border-slate-300 shadow-xs'
            }`}
        >
            {/* Photo container with clean top-left number badge */}
            <div className="p-4 pb-0">
                <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80">
                    {candidate.photo_url ? (
                        <img
                            src={candidate.photo_url}
                            alt={`Paslon ${numberText}`}
                            className="w-full h-full object-cover object-top"
                        />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50/70 p-4">
                            <div className="flex items-center -space-x-3">
                                <div className="w-14 h-14 rounded-full bg-[#17337A] text-white text-sm font-semibold flex items-center justify-center ring-4 ring-white">
                                    {getInitials(candidate.chairman_name)}
                                </div>
                                <div className="w-14 h-14 rounded-full bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center ring-4 ring-white">
                                    {getInitials(candidate.vice_chairman_name)}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Clean top-left number badge */}
                    <span
                        className={`absolute top-3 left-3 inline-flex items-center justify-center min-w-[34px] h-8 px-2.5 rounded-lg text-xs font-semibold tabular-nums shadow-xs ${
                            selected
                                ? 'bg-[#17337A] text-white'
                                : isFirst
                                ? 'bg-blue-50 text-[#17337A] border border-blue-100'
                                : 'bg-white/95 text-slate-700 border border-slate-200'
                        }`}
                    >
                        {numberText}
                    </span>

                    {/* Selected indicator */}
                    {selected && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#17337A] text-white text-xs font-medium">
                            <Check className="w-3.5 h-3.5" />
                            Dipilih
                        </span>
                    )}
                </div>
            </div>

            {/* Candidate Identity */}
            <div className="p-4 flex-1 flex flex-col">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">Calon Ketua</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                            {candidate.chairman_name}
                        </p>
                        {candidate.chairman_class && (
                            <p className="text-xs font-normal text-slate-500 mt-0.5">
                                {candidate.chairman_class}
                            </p>
                        )}
                    </div>

                    <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">Calon Wakil Ketua</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                            {candidate.vice_chairman_name}
                        </p>
                        {candidate.vice_chairman_class && (
                            <p className="text-xs font-normal text-slate-500 mt-0.5">
                                {candidate.vice_chairman_class}
                            </p>
                        )}
                    </div>
                </div>

                {/* Proportional Actions */}
                <div className={`mt-auto pt-3 border-t border-slate-100 flex items-center gap-2 ${selectable ? 'grid grid-cols-2' : ''}`}>
                    {onInspect && (
                        <button
                            type="button"
                            onClick={() => onInspect(candidate)}
                            className={`${selectable ? '' : 'w-full'} inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors`}
                        >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            Visi &amp; Misi
                        </button>
                    )}

                    {selectable && (
                        <button
                            type="button"
                            onClick={() => onSelect && onSelect(candidate)}
                            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium transition-colors ${
                                selected
                                    ? 'bg-[#17337A] text-white'
                                    : 'bg-[#17337A] hover:bg-[#112760] text-white'
                            }`}
                        >
                            {selected && <Check className="w-3.5 h-3.5" />}
                            {selected ? 'Terpilih' : 'Pilih Paslon'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function getInitials(name = '') {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('');
}
