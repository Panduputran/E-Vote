import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import SegmentedControl from '@/Components/Dashboard/SegmentedControl';
import { FileDown, FileSpreadsheet } from 'lucide-react';

export default function Index({
    liveCountBlocks = [],
    participation,
    classReps = [],
    generatedAt,
}) {
    const [repUnitFilter, setRepUnitFilter] = useState('all');

    const filteredClassReps = useMemo(() => {
        if (repUnitFilter === 'all') return classReps;
        return classReps.filter((r) => r.school_unit === repUnitFilter);
    }, [classReps, repUnitFilter]);

    return (
        <AdminLayout
            title="Rekapitulasi"
            subtitle={`Diperbarui ${generatedAt}`}
            headerActions={
                <div className="flex items-center gap-2">
                    <a
                        href={route('admin.recapitulation.export-excel')}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                        Export Excel
                    </a>
                    <a
                        href={route('admin.recapitulation.export-pdf')}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#112760] transition-colors"
                    >
                        <FileDown className="w-3.5 h-3.5" />
                        Export PDF
                    </a>
                </div>
            }
        >
            <Head title="Rekapitulasi" />

            <div className="space-y-6">
                {/* Section 1: Valid Votes per Category & Unit */}
                <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Perolehan Suara Sah
                    </h2>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                        {liveCountBlocks.map((block) => (
                            <div
                                key={block.key}
                                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
                            >
                                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-slate-800">
                                        {block.category_label} {block.school_unit_label}
                                    </h3>
                                    <span className="text-xs font-medium tabular-nums text-slate-500">
                                        {block.total_votes} Suara
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                                                <th className="py-2.5 px-4 w-12">No</th>
                                                <th className="py-2.5 px-4">Pasangan Calon</th>
                                                {block.category === 'osis' && (
                                                    <>
                                                        <th className="py-2.5 px-3 text-right">Siswa</th>
                                                        <th className="py-2.5 px-3 text-right">Guru</th>
                                                    </>
                                                )}
                                                <th className="py-2.5 px-4 text-right">Total</th>
                                                <th className="py-2.5 px-4 text-right">%</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {block.candidates.map((c) => (
                                                <tr key={c.id} className="hover:bg-slate-50/60">
                                                    <td className="py-3 px-4 font-semibold tabular-nums text-[#17337A] text-xs">
                                                        {c.formatted_number}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-medium text-slate-900 leading-snug">
                                                                {c.chairman_name} &amp; {c.vice_chairman_name}
                                                            </span>
                                                            {c.is_leading && (
                                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 text-[#17337A]">
                                                                    Unggul
                                                                </span>
                                                            )}
                                                        </div>
                                                        {(c.chairman_class || c.vice_chairman_class) && (
                                                            <p className="text-xs text-slate-500 mt-0.5">
                                                                {[c.chairman_class, c.vice_chairman_class].filter(Boolean).join(' / ')}
                                                            </p>
                                                        )}
                                                    </td>
                                                    {block.category === 'osis' && (
                                                        <>
                                                            <td className="py-3 px-3 text-right tabular-nums text-slate-600 text-xs">
                                                                {c.siswa_votes}
                                                            </td>
                                                            <td className="py-3 px-3 text-right tabular-nums text-slate-600 text-xs">
                                                                {c.guru_votes}
                                                            </td>
                                                        </>
                                                    )}
                                                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                                                        {c.votes}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-700">
                                                        {Number(c.percentage).toFixed(1)}%
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Section 2: Participation Breakdown */}
                <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Partisipasi Pemilih
                    </h2>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                                        <th className="py-3 px-5">Unit Sekolah</th>
                                        <th className="py-3 px-4 text-right">Total Pemilih</th>
                                        <th className="py-3 px-4 text-right">Sudah Memilih</th>
                                        <th className="py-3 px-4 text-right">Belum Memilih</th>
                                        <th className="py-3 px-4 text-right">Kehadiran</th>
                                        <th className="py-3 px-4 text-right">Siswa</th>
                                        <th className="py-3 px-4 text-right">Guru</th>
                                        <th className="py-3 px-5 text-right">Perwakilan MPK</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {[participation?.amaliah_1, participation?.amaliah_2]
                                        .filter(Boolean)
                                        .map((u) => (
                                            <tr key={u.school_unit}>
                                                <td className="py-3.5 px-5 font-medium text-slate-900">{u.label}</td>
                                                <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">{u.total}</td>
                                                <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-slate-900">{u.voted}</td>
                                                <td className="py-3.5 px-4 text-right tabular-nums text-slate-600">{u.not_voted}</td>
                                                <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#17337A]">
                                                    {Number(u.percentage).toFixed(1)}%
                                                </td>
                                                <td className="py-3.5 px-4 text-right tabular-nums text-xs text-slate-600">
                                                    {u.siswa.voted} / {u.siswa.total}
                                                </td>
                                                <td className="py-3.5 px-4 text-right tabular-nums text-xs text-slate-600">
                                                    {u.guru.voted} / {u.guru.total}
                                                </td>
                                                <td className="py-3.5 px-5 text-right tabular-nums text-xs font-medium text-slate-800">
                                                    {u.class_reps.voted} / {u.class_reps.total}
                                                </td>
                                            </tr>
                                        ))}
                                    {participation?.overall && (
                                        <tr className="bg-slate-50 font-semibold">
                                            <td className="py-3.5 px-5 text-slate-900">Total Gabungan</td>
                                            <td className="py-3.5 px-4 text-right tabular-nums text-slate-900">{participation.overall.total}</td>
                                            <td className="py-3.5 px-4 text-right tabular-nums text-slate-900">{participation.overall.voted}</td>
                                            <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">{participation.overall.not_voted}</td>
                                            <td className="py-3.5 px-4 text-right tabular-nums text-[#17337A]">
                                                {Number(participation.overall.percentage).toFixed(1)}%
                                            </td>
                                            <td className="py-3.5 px-4 text-right text-slate-400" colSpan="2">
                                                -
                                            </td>
                                            <td className="py-3.5 px-5 text-right tabular-nums text-slate-900">
                                                {participation.overall.class_reps_voted} / {participation.overall.class_reps_total}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Section 3: Class Representatives Status */}
                <section className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold text-slate-800">
                            Status Perwakilan Kelas
                        </h2>

                        <SegmentedControl
                            value={repUnitFilter}
                            onChange={setRepUnitFilter}
                            options={[
                                { value: 'all', label: 'Semua' },
                                { value: 'amaliah_1', label: 'SMK Amaliah 1' },
                                { value: 'amaliah_2', label: 'SMK Amaliah 2' },
                            ]}
                        />
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                                        <th className="py-3 px-5">Kelas</th>
                                        <th className="py-3 px-4">Unit</th>
                                        <th className="py-3 px-4">Perwakilan</th>
                                        <th className="py-3 px-4">NISN</th>
                                        <th className="py-3 px-4">Status MPK</th>
                                        <th className="py-3 px-5 text-right">Waktu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredClassReps.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="py-10 text-center text-sm text-slate-500">
                                                Belum ada perwakilan kelas.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredClassReps.map((rep) => (
                                            <tr key={rep.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-5 font-medium text-slate-900">{rep.class_name}</td>
                                                <td className="py-3 px-4 text-xs text-slate-600">{rep.school_unit_label}</td>
                                                <td className="py-3 px-4 text-slate-800">{rep.name}</td>
                                                <td className="py-3 px-4 text-xs tabular-nums text-slate-600">{rep.identifier}</td>
                                                <td className="py-3 px-4">
                                                    {rep.has_voted_mpk ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17337A]">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                                                            Sudah Memilih
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                                            Belum Memilih
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-5 text-right text-xs tabular-nums text-slate-500">
                                                    {rep.voted_at || '-'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
