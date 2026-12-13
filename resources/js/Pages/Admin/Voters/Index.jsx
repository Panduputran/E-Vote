import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ModalPortal from '@/Components/ModalPortal';
import {
    Award,
    Download,
    Edit2,
    Loader2,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    Upload,
    X,
} from 'lucide-react';

const EMPTY_VOTER = {
    identifier: '',
    name: '',
    role: 'siswa',
    school_unit: 'amaliah_1',
    class_name: '',
    is_class_rep: false,
};

export default function Index({ voters, summary, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [unitFilter, setUnitFilter] = useState(filters?.school_unit || '');
    const [roleFilter, setRoleFilter] = useState(filters?.role || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || '');

    const [voterModalOpen, setVoterModalOpen] = useState(false);
    const [editingVoter, setEditingVoter] = useState(null);
    const [importModalOpen, setImportModalOpen] = useState(false);

    const voterForm = useForm(EMPTY_VOTER);
    const importForm = useForm({
        voter_role: 'siswa',
        file: null,
    });

    const applyFilters = (overrides = {}) => {
        const params = {
            search: overrides.search !== undefined ? overrides.search : search,
            school_unit: overrides.school_unit !== undefined ? overrides.school_unit : unitFilter,
            role: overrides.role !== undefined ? overrides.role : roleFilter,
            status: overrides.status !== undefined ? overrides.status : statusFilter,
        };

        const cleaned = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== ''));

        router.get(route('admin.voters.index'), cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters();
    };

    const resetFilters = () => {
        setSearch('');
        setUnitFilter('');
        setRoleFilter('');
        setStatusFilter('');
        router.get(route('admin.voters.index'), {}, { preserveState: true, replace: true });
    };

    const openCreateModal = () => {
        voterForm.clearErrors();
        setEditingVoter(null);
        voterForm.setData(EMPTY_VOTER);
        setVoterModalOpen(true);
    };

    const openEditModal = (voter) => {
        voterForm.clearErrors();
        setEditingVoter(voter);
        voterForm.setData({
            identifier: voter.identifier,
            name: voter.name,
            role: voter.role,
            school_unit: voter.school_unit,
            class_name: voter.class_name || '',
            is_class_rep: Boolean(voter.is_class_rep),
        });
        setVoterModalOpen(true);
    };

    const handleSaveVoter = (e) => {
        e.preventDefault();
        if (editingVoter) {
            voterForm.put(route('admin.voters.update', editingVoter.id), {
                preserveScroll: true,
                onSuccess: () => setVoterModalOpen(false),
            });
        } else {
            voterForm.post(route('admin.voters.store'), {
                preserveScroll: true,
                onSuccess: () => {
                    setVoterModalOpen(false);
                    voterForm.reset();
                },
            });
        }
    };

    const handleToggleClassRep = (voter) => {
        router.patch(route('admin.voters.toggle-class-rep', voter.id), {}, { preserveScroll: true });
    };

    const handleResetVote = (voter) => {
        if (!window.confirm(`Reset status memilih untuk ${voter.name}?`)) return;
        router.post(route('admin.voters.reset-vote', voter.id), {}, { preserveScroll: true });
    };

    const handleDeleteVoter = (voter) => {
        if (!window.confirm(`Hapus ${voter.name} dari daftar pemilih?`)) return;
        router.delete(route('admin.voters.destroy', voter.id), { preserveScroll: true });
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        importForm.post(route('admin.voters.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setImportModalOpen(false);
                importForm.reset();
            },
        });
    };

    return (
        <AdminLayout
            title="Data Pemilih"
            subtitle="Daftar Pemilih"
            headerActions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            importForm.clearErrors();
                            setImportModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        Import
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#112760] transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Pemilih
                    </button>
                </div>
            }
        >
            <Head title="Data Pemilih" />

            <div className="space-y-5">
                {/* Compact 4-Column Summary */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
                        <p className="text-xs font-medium text-slate-500">Total Pemilih</p>
                        <p className="text-xl font-semibold text-slate-900 tabular-nums mt-1">{summary?.total ?? 0}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
                        <p className="text-xs font-medium text-slate-500">Sudah Memilih</p>
                        <p className="text-xl font-semibold text-slate-900 tabular-nums mt-1">{summary?.voted ?? 0}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
                        <p className="text-xs font-medium text-slate-500">Perwakilan MPK</p>
                        <p className="text-xl font-semibold text-slate-900 tabular-nums mt-1">{summary?.class_reps ?? 0}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
                        <p className="text-xs font-medium text-slate-500">Guru</p>
                        <p className="text-xl font-semibold text-slate-900 tabular-nums mt-1">{summary?.guru ?? 0}</p>
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
                    <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-4 relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, NISN, No. Urut, kelas"
                                className="w-full h-9 pl-9 pr-3 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <select
                                value={unitFilter}
                                onChange={(e) => {
                                    setUnitFilter(e.target.value);
                                    applyFilters({ school_unit: e.target.value });
                                }}
                                className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                            >
                                <option value="">Semua Unit</option>
                                <option value="amaliah_1">SMK Amaliah 1</option>
                                <option value="amaliah_2">SMK Amaliah 2</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <select
                                value={roleFilter}
                                onChange={(e) => {
                                    setRoleFilter(e.target.value);
                                    applyFilters({ role: e.target.value });
                                }}
                                className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                            >
                                <option value="">Semua Peran</option>
                                <option value="siswa">Siswa</option>
                                <option value="class_rep">Perwakilan Kelas</option>
                                <option value="guru">Guru</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                            >
                                <option value="">Semua Status</option>
                                <option value="voted">Sudah Memilih</option>
                                <option value="not_voted">Belum Memilih</option>
                            </select>
                        </div>

                        <div className="md:col-span-2 flex items-center gap-2">
                            <button
                                type="submit"
                                className="flex-1 h-9 px-3 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#112760]"
                            >
                                Filter
                            </button>
                            {(search || unitFilter || roleFilter || statusFilter) && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                                    title="Reset"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Data Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                                    <th className="py-3 px-4">NISN / No. Urut</th>
                                    <th className="py-3 px-4">Nama</th>
                                    <th className="py-3 px-4">Unit</th>
                                    <th className="py-3 px-4">Peran &amp; Kelas</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {voters?.data?.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="py-10 text-center text-sm text-slate-500">
                                            Tidak ada data pemilih.
                                        </td>
                                    </tr>
                                ) : (
                                    voters?.data?.map((v) => (
                                        <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-3 px-4 font-medium tabular-nums text-slate-700 text-xs">
                                                {v.identifier}
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-medium text-slate-900 leading-snug">{v.name}</p>
                                                {v.voted_at && (
                                                    <p className="text-xs text-slate-500 tabular-nums">{v.voted_at}</p>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                                                    {v.school_unit_label}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${
                                                            v.is_class_rep
                                                                ? 'bg-blue-50 text-[#17337A]'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {v.is_class_rep && <Award className="w-3 h-3" />}
                                                        {v.role_label}
                                                    </span>
                                                    {v.class_name && (
                                                        <span className="text-xs text-slate-500">{v.class_name}</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4">
                                                {v.has_completed ? (
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        Sudah Memilih
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                                        Belum Memilih
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    {v.role === 'siswa' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleClassRep(v)}
                                                            className={`p-1.5 rounded-lg transition-colors ${
                                                                v.is_class_rep
                                                                    ? 'bg-blue-50 text-[#17337A]'
                                                                    : 'text-slate-400 hover:text-[#17337A] hover:bg-blue-50'
                                                            }`}
                                                            title="Perwakilan Kelas"
                                                        >
                                                            <Award className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {v.has_voted_osis && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleResetVote(v)}
                                                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                                                            title="Reset status memilih"
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(v)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#17337A] hover:bg-blue-50 transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteVoter(v)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#C8232C] hover:bg-red-50 transition-colors"
                                                        title="Hapus"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {voters?.links?.length > 3 && (
                        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <p className="text-xs font-medium text-slate-500 tabular-nums">
                                {voters.from || 0}&ndash;{voters.to || 0} dari {voters.total || 0} pemilih
                            </p>
                            <div className="flex items-center gap-1 flex-wrap">
                                {voters.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveScroll
                                        preserveState
                                        className={`px-2.5 py-1 rounded-md text-xs font-medium tabular-nums transition-colors ${
                                            link.active
                                                ? 'bg-[#17337A] text-white'
                                                : link.url
                                                ? 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                                                : 'text-slate-300 pointer-events-none'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* CREATE / EDIT VOTER MODAL (Portal — Full Viewport) */}
            <ModalPortal
                isOpen={voterModalOpen}
                onClose={() => setVoterModalOpen(false)}
                closeable={!voterForm.processing}
                maxWidth="max-w-md"
            >
                <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-center justify-between shrink-0">
                    <h3 className="text-base font-semibold text-slate-900">
                        {editingVoter ? 'Edit Pemilih' : 'Tambah Pemilih'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setVoterModalOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSaveVoter} className="p-6 overflow-y-auto app-main-scroll space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Peran</label>
                                    <select
                                        value={voterForm.data.role}
                                        onChange={(e) => {
                                            const newRole = e.target.value;
                                            voterForm.setData((prev) => ({
                                                ...prev,
                                                role: newRole,
                                                is_class_rep: newRole === 'siswa' ? prev.is_class_rep : false,
                                                class_name: newRole === 'siswa' ? prev.class_name : '',
                                            }));
                                        }}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    >
                                        <option value="siswa">Siswa</option>
                                        <option value="guru">Guru</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Unit Sekolah</label>
                                    <select
                                        value={voterForm.data.school_unit}
                                        onChange={(e) => voterForm.setData('school_unit', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    >
                                        <option value="amaliah_1">SMK Amaliah 1</option>
                                        <option value="amaliah_2">SMK Amaliah 2</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                    {voterForm.data.role === 'guru' ? 'No. Urut' : 'NISN'}
                                </label>
                                <input
                                    type="text"
                                    value={voterForm.data.identifier}
                                    onChange={(e) => voterForm.setData('identifier', e.target.value)}
                                    placeholder={voterForm.data.role === 'guru' ? 'G105' : '0012345678'}
                                    className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    required
                                />
                                {voterForm.errors.identifier && (
                                    <p className="text-xs text-[#C8232C] mt-1">{voterForm.errors.identifier}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap</label>
                                <input
                                    type="text"
                                    value={voterForm.data.name}
                                    onChange={(e) => voterForm.setData('name', e.target.value)}
                                    className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    required
                                />
                            </div>

                            {voterForm.data.role === 'siswa' && (
                                <>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                                        <input
                                            type="text"
                                            value={voterForm.data.class_name}
                                            onChange={(e) => voterForm.setData('class_name', e.target.value)}
                                            placeholder="XI PPLG 1"
                                            className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                            required
                                        />
                                        {voterForm.errors.class_name && (
                                            <p className="text-xs text-[#C8232C] mt-1">{voterForm.errors.class_name}</p>
                                        )}
                                    </div>

                                    <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={voterForm.data.is_class_rep}
                                            onChange={(e) => voterForm.setData('is_class_rep', e.target.checked)}
                                            className="rounded border-slate-300 text-[#17337A] focus:ring-[#17337A]"
                                        />
                                        <span className="text-xs font-medium text-slate-700">
                                            Tandai sebagai Perwakilan Kelas
                                        </span>
                                    </label>
                                </>
                            )}

                            <div className="pt-3 border-t border-[var(--color-line)] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setVoterModalOpen(false)}
                                    className="h-9 px-4 rounded-lg text-xs font-medium text-slate-700 bg-white border border-[var(--color-line)] hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={voterForm.processing}
                                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-60"
                                >
                                    {voterForm.processing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    Simpan
                                </button>
                            </div>
                        </form>
            </ModalPortal>

            {/* IMPORT EXCEL / CSV MODAL (Portal — Full Viewport) */}
            <ModalPortal
                isOpen={importModalOpen}
                onClose={() => setImportModalOpen(false)}
                closeable={!importForm.processing}
                maxWidth="max-w-md"
            >
                <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-center justify-between shrink-0">
                    <h3 className="text-base font-semibold text-slate-900">Import Data Pemilih</h3>
                    <button
                        type="button"
                        onClick={() => setImportModalOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleImportSubmit} className="p-6 overflow-y-auto app-main-scroll space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">Kategori Pemilih</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { id: 'siswa', label: 'Siswa' },
                                        { id: 'guru', label: 'Guru' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => importForm.setData('voter_role', opt.id)}
                                            className={`h-9 rounded-lg text-xs font-medium border transition-colors ${
                                                importForm.data.voter_role === opt.id
                                                    ? 'bg-blue-50 border-[#17337A] text-[#17337A]'
                                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                                <p className="text-xs font-medium text-slate-700">Unduh Template</p>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={route('admin.voters.template', { type: 'siswa' })}
                                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                                    >
                                        <Download className="w-3.5 h-3.5 text-[#17337A]" />
                                        Template Siswa
                                    </a>
                                    <a
                                        href={route('admin.voters.template', { type: 'guru' })}
                                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                                    >
                                        <Download className="w-3.5 h-3.5 text-[#17337A]" />
                                        Template Guru
                                    </a>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                    File Excel atau CSV
                                </label>
                                <input
                                    type="file"
                                    accept=".csv,.xlsx"
                                    onChange={(e) => importForm.setData('file', e.target.files?.[0] || null)}
                                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                                    required
                                />
                                {importForm.data.voter_role === 'siswa' && (
                                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                                        Mendukung file absensi per sheet kelas dengan kolom NISN (sheet non-kelas otomatis dilewati) atau template datar.
                                    </p>
                                )}
                                {importForm.errors.file && (
                                    <p className="text-xs text-[#C8232C] mt-1">{importForm.errors.file}</p>
                                )}
                            </div>

                            <div className="pt-3 border-t border-[var(--color-line)] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setImportModalOpen(false)}
                                    className="h-9 px-4 rounded-lg text-xs font-medium text-slate-700 bg-white border border-[var(--color-line)] hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={importForm.processing}
                                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-60"
                                >
                                    {importForm.processing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    Import
                                </button>
                            </div>
                        </form>
            </ModalPortal>
        </AdminLayout>
    );
}
