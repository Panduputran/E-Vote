import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import VisionMissionModal from '@/Components/VisionMissionModal';
import ModalPortal from '@/Components/ModalPortal';
import SegmentedControl from '@/Components/Dashboard/SegmentedControl';
import {
    Edit2,
    Eye,
    Image as ImageIcon,
    Loader2,
    Plus,
    Trash2,
    X,
} from 'lucide-react';

const EMPTY_FORM = {
    school_unit: 'amaliah_1',
    category: 'osis',
    candidate_number: 1,
    chairman_name: '',
    chairman_class: '',
    vice_chairman_name: '',
    vice_chairman_class: '',
    photo: null,
    remove_photo: false,
    vision: '',
    mission: '',
    work_programs: '',
};

export default function Index({ candidates = [] }) {
    const [unitFilter, setUnitFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCandidate, setEditingCandidate] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [inspectedCandidate, setInspectedCandidate] = useState(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm(EMPTY_FORM);

    const filteredCandidates = useMemo(() => {
        return candidates.filter((c) => {
            if (unitFilter !== 'all' && c.school_unit !== unitFilter) return false;
            if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
            return true;
        });
    }, [candidates, unitFilter, categoryFilter]);

    const openCreateModal = () => {
        clearErrors();
        setEditingCandidate(null);
        setPhotoPreview(null);
        reset();
        setData(EMPTY_FORM);
        setModalOpen(true);
    };

    const openEditModal = (candidate) => {
        clearErrors();
        setEditingCandidate(candidate);
        setPhotoPreview(candidate.photo_url || null);
        setData({
            school_unit: candidate.school_unit,
            category: candidate.category,
            candidate_number: candidate.candidate_number,
            chairman_name: candidate.chairman_name,
            chairman_class: candidate.chairman_class,
            vice_chairman_name: candidate.vice_chairman_name,
            vice_chairman_class: candidate.vice_chairman_class,
            photo: null,
            remove_photo: false,
            vision: candidate.vision || '',
            mission: candidate.mission || '',
            work_programs: candidate.work_programs || '',
        });
        setModalOpen(true);
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setData((prev) => ({ ...prev, photo: file, remove_photo: false }));
        setPhotoPreview(URL.createObjectURL(file));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = editingCandidate
            ? route('admin.candidates.update', editingCandidate.id)
            : route('admin.candidates.store');

        post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                reset();
                setPhotoPreview(null);
            },
        });
    };

    const handleDelete = (candidate) => {
        if (!window.confirm(`Hapus Paslon ${candidate.formatted_number} (${candidate.chairman_name} & ${candidate.vice_chairman_name})?`)) {
            return;
        }
        router.delete(route('admin.candidates.destroy', candidate.id), { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Data Paslon"
            subtitle="SMK Amaliah 1 & 2"
            headerActions={
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#112760] transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    Tambah Paslon
                </button>
            }
        >
            <Head title="Data Paslon" />

            <div className="space-y-5">
                {/* Filter Bar */}
                <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <SegmentedControl
                        value={unitFilter}
                        onChange={setUnitFilter}
                        options={[
                            { value: 'all', label: 'Semua Unit' },
                            { value: 'amaliah_1', label: 'SMK Amaliah 1' },
                            { value: 'amaliah_2', label: 'SMK Amaliah 2' },
                        ]}
                    />

                    <SegmentedControl
                        variant="pill"
                        value={categoryFilter}
                        onChange={setCategoryFilter}
                        options={[
                            { value: 'all', label: 'Semua' },
                            { value: 'osis', label: 'OSIS' },
                            { value: 'mpk', label: 'MPK' },
                        ]}
                    />
                </div>

                {/* Candidate Grid */}
                {filteredCandidates.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                        <p className="text-sm font-medium text-slate-600">Belum ada data paslon.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredCandidates.map((c) => {
                            const isFirst = Number(c.candidate_number) === 1;
                            return (
                                <div
                                    key={c.id}
                                    className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col"
                                >
                                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-[#17337A]">
                                                {c.school_unit_label}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                                                {c.category_label}
                                            </span>
                                        </div>
                                        <span
                                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center text-xs font-semibold tabular-nums ${
                                                isFirst
                                                    ? 'bg-blue-50 text-[#17337A]'
                                                    : 'bg-slate-100 text-slate-700'
                                            }`}
                                        >
                                            {c.formatted_number}
                                        </span>
                                    </div>

                                    <div className="p-4 pb-0">
                                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80 flex items-center justify-center">
                                            {c.photo_url ? (
                                                <img
                                                    src={c.photo_url}
                                                    alt={c.chairman_name}
                                                    className="w-full h-full object-cover object-top"
                                                />
                                            ) : (
                                                <div className="text-slate-400 text-center">
                                                    <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-60" />
                                                    <span className="text-xs font-medium">Tanpa foto</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="p-4 flex-1 flex flex-col">
                                        <div className="space-y-2 mb-4 flex-1">
                                            <div>
                                                <p className="text-xs font-medium text-slate-500">Calon Ketua</p>
                                                <p className="text-sm font-semibold text-slate-900 leading-snug">
                                                    {c.chairman_name}
                                                </p>
                                                {c.chairman_class && (
                                                    <p className="text-xs text-slate-500">{c.chairman_class}</p>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-xs font-medium text-slate-500">Calon Wakil Ketua</p>
                                                <p className="text-sm font-semibold text-slate-900 leading-snug">
                                                    {c.vice_chairman_name}
                                                </p>
                                                {c.vice_chairman_class && (
                                                    <p className="text-xs text-slate-500">{c.vice_chairman_class}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                                            <span className="text-xs font-medium tabular-nums text-slate-500">
                                                {c.votes_count ?? 0} suara
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setInspectedCandidate(c)}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                                    title="Visi & Misi"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(c)}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-[#17337A] hover:bg-blue-50 transition-colors"
                                                    title="Edit"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(c)}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-[#C8232C] hover:bg-red-50 transition-colors"
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Candidate Modal (Portal — Full Viewport) */}
            <ModalPortal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                closeable={!processing}
                maxWidth="max-w-xl"
            >
                <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-center justify-between shrink-0">
                    <h3 className="text-base font-semibold text-slate-900">
                        {editingCandidate ? `Edit Paslon ${editingCandidate.formatted_number}` : 'Tambah Paslon'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto app-main-scroll space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Unit Sekolah</label>
                                    <select
                                        value={data.school_unit}
                                        onChange={(e) => setData('school_unit', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    >
                                        <option value="amaliah_1">SMK Amaliah 1</option>
                                        <option value="amaliah_2">SMK Amaliah 2</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                                    <select
                                        value={data.category}
                                        onChange={(e) => setData('category', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    >
                                        <option value="osis">OSIS</option>
                                        <option value="mpk">MPK</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">No. Urut</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="10"
                                        value={data.candidate_number}
                                        onChange={(e) => setData('candidate_number', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm tabular-nums focus:border-[#17337A] focus:ring-[#17337A]/15"
                                        required
                                    />
                                    {errors.candidate_number && (
                                        <p className="text-xs text-[#C8232C] mt-1">{errors.candidate_number}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Calon Ketua</label>
                                    <input
                                        type="text"
                                        value={data.chairman_name}
                                        onChange={(e) => setData('chairman_name', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Kelas Ketua</label>
                                    <input
                                        type="text"
                                        placeholder="Opsional"
                                        value={data.chairman_class}
                                        onChange={(e) => setData('chairman_class', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Calon Wakil Ketua</label>
                                    <input
                                        type="text"
                                        value={data.vice_chairman_name}
                                        onChange={(e) => setData('vice_chairman_name', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Kelas Wakil</label>
                                    <input
                                        type="text"
                                        placeholder="Opsional"
                                        value={data.vice_chairman_class}
                                        onChange={(e) => setData('vice_chairman_class', e.target.value)}
                                        className="w-full h-9 rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Foto Paslon</label>
                                <div className="flex items-center gap-3">
                                    {photoPreview && (
                                        <img
                                            src={photoPreview}
                                            alt="Preview"
                                            className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                                        />
                                    )}
                                    <div className="flex-1 space-y-1.5">
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handlePhotoChange}
                                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                                        />
                                        {editingCandidate?.photo_url && (
                                            <label className="inline-flex items-center gap-1.5 text-xs text-[#C8232C] cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={data.remove_photo}
                                                    onChange={(e) => {
                                                        setData('remove_photo', e.target.checked);
                                                        if (e.target.checked) setPhotoPreview(null);
                                                    }}
                                                    className="rounded border-slate-300 text-[#17337A] focus:ring-[#17337A]"
                                                />
                                                Hapus foto
                                            </label>
                                        )}
                                    </div>
                                </div>
                                {errors.photo && <p className="text-xs text-[#C8232C] mt-1">{errors.photo}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Visi</label>
                                <textarea
                                    rows="2"
                                    value={data.vision}
                                    onChange={(e) => setData('vision', e.target.value)}
                                    className="w-full rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Misi</label>
                                <textarea
                                    rows="3"
                                    value={data.mission}
                                    onChange={(e) => setData('mission', e.target.value)}
                                    placeholder="Satu poin per baris"
                                    className="w-full rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Program Kerja</label>
                                <textarea
                                    rows="3"
                                    value={data.work_programs}
                                    onChange={(e) => setData('work_programs', e.target.value)}
                                    placeholder="Satu poin per baris"
                                    className="w-full rounded-lg border-slate-200 text-sm focus:border-[#17337A] focus:ring-[#17337A]/15"
                                />
                            </div>

                            <div className="pt-3 border-t border-[var(--color-line)] flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="h-9 px-4 rounded-lg text-xs font-medium text-slate-700 bg-white border border-[var(--color-line)] hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-60"
                                >
                                    {processing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    Simpan
                                </button>
                            </div>
                        </form>
            </ModalPortal>

            <VisionMissionModal
                candidate={inspectedCandidate}
                isOpen={Boolean(inspectedCandidate)}
                onClose={() => setInspectedCandidate(null)}
            />
        </AdminLayout>
    );
}
