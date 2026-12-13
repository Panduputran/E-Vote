import React from 'react';
import Panel from '@/Components/Dashboard/Panel';

export default function LiveCountChart({ block }) {
    const heading = `${block.category_label} ${block.school_unit_label}`;

    return (
        <Panel
            title={heading}
            badge={`${block.total_votes} Suara`}
            bodyClassName="space-y-4"
        >
            {block.candidates.length === 0 ? (
                <p className="text-sm text-[var(--color-ink-muted)] py-4 text-center">
                    Belum ada data paslon.
                </p>
            ) : (
                block.candidates.map((c, idx) => {
                    const isFirst = idx === 0;
                    const badgeClass = isFirst
                        ? 'bg-blue-50 text-[#17337A]'
                        : 'bg-slate-100 text-slate-700';
                    const barClass = isFirst ? 'bg-[#17337A]' : 'bg-[#3B82F6]';

                    return (
                        <div key={c.id} className="space-y-2">
                            <div className="flex items-start gap-3">
                                <div
                                    className={`w-8 h-8 rounded-[var(--radius-control)] flex items-center justify-center font-semibold text-xs tabular-nums shrink-0 mt-0.5 ${badgeClass}`}
                                >
                                    {c.formatted_number}
                                </div>

                                <div className="flex-1 min-w-0 pr-4">
                                    <p className="text-sm font-medium text-[var(--color-ink)] leading-snug line-clamp-2">
                                        {c.chairman_name} &amp; {c.vice_chairman_name}
                                    </p>
                                    {block.category === 'osis' && (
                                        <p className="text-xs text-[var(--color-ink-muted)] tabular-nums mt-0.5">
                                            Siswa {c.siswa_votes}, Guru {c.guru_votes}
                                        </p>
                                    )}
                                </div>

                                <div className="text-right shrink-0">
                                    <p className="text-sm font-semibold tabular-nums text-[var(--color-ink)] leading-tight">
                                        {Number(c.percentage).toFixed(1)}%
                                    </p>
                                    <p className="text-xs tabular-nums text-[var(--color-ink-muted)] mt-0.5">
                                        {c.votes} suara
                                    </p>
                                </div>
                            </div>

                            <div className="w-full h-2 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ease-[var(--ease-saas)] ${barClass}`}
                                    style={{ width: `${c.votes > 0 ? Math.max(c.percentage, 2) : 0}%` }}
                                />
                            </div>
                        </div>
                    );
                })
            )}
        </Panel>
    );
}
