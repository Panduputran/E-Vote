import React, { useMemo, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import CandidateCard from '@/Components/CandidateCard';
import VisionMissionModal from '@/Components/VisionMissionModal';
import ModalPortal from '@/Components/ModalPortal';
import SegmentedControl from '@/Components/Dashboard/SegmentedControl';
import { ArrowRight, Eye, EyeOff, Loader2, X } from 'lucide-react';

export default function Login({ candidates = [], classes = [], activeSchoolUnit = 'all' }) {
    const { election, flash } = usePage().props;
    const [loginType, setLoginType] = useState('siswa'); // 'siswa' | 'guru'
    const [showPassword, setShowPassword] = useState(false);
    const [showcaseOpen, setShowcaseOpen] = useState(false);
    const [activeUnit, setActiveUnit] = useState(
        activeSchoolUnit === 'amaliah_2' ? 'amaliah_2' : 'amaliah_1'
    );
    const [inspectedCandidate, setInspectedCandidate] = useState(null);

    const { data, setData, post, processing, errors, clearErrors } = useForm({
        login_type: 'siswa',
        class_name: '',
        name: '',
        password: '',
    });

    const switchLoginType = (nextType) => {
        setLoginType(nextType);
        clearErrors();
        setShowPassword(false);
        setData({
            login_type: nextType,
            class_name: '',
            name: '',
            password: '',
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('login.store'));
    };

    const isUnitLocked = activeSchoolUnit === 'amaliah_1' || activeSchoolUnit === 'amaliah_2';
    const effectiveShowcaseUnit = isUnitLocked ? activeSchoolUnit : activeUnit;

    const unitDisplayLabel =
        activeSchoolUnit === 'amaliah_1'
            ? 'SMK Amaliah 1'
            : activeSchoolUnit === 'amaliah_2'
            ? 'SMK Amaliah 2'
            : 'SMK Amaliah 1 & SMK Amaliah 2';

    const shortBrandLabel =
        activeSchoolUnit === 'amaliah_1'
            ? 'MPK SMK Amaliah 1'
            : activeSchoolUnit === 'amaliah_2'
            ? 'MPK SMK Amaliah 2'
            : 'MPK SMK Amaliah 1 & 2';

    const amaliah1Classes = useMemo(
        () => classes.filter((c) => c.school_unit === 'amaliah_1'),
        [classes]
    );

    const amaliah2Classes = useMemo(
        () => classes.filter((c) => c.school_unit === 'amaliah_2'),
        [classes]
    );

    const filteredOsis = useMemo(
        () => candidates.filter((c) => c.school_unit === effectiveShowcaseUnit && c.category === 'osis'),
        [candidates, effectiveShowcaseUnit]
    );

    const filteredMpk = useMemo(
        () => candidates.filter((c) => c.school_unit === effectiveShowcaseUnit && c.category === 'mpk'),
        [candidates, effectiveShowcaseUnit]
    );

    const isOpen = election?.is_voting_open ?? true;
    const errorMessage = errors.identifier || errors.class_name || errors.name || flash?.error;

    const subtitleByRole = {
        siswa: 'Pilih kelas, isi nama depan jika perlu, lalu masukkan NISN sebagai kata sandi.',
        guru: 'Masukkan nama depan atau nama lengkap dan No. Urut sebagai kata sandi.',
    };

    return (
        <>
            <Head title={`Masuk Bilik Suara ${unitDisplayLabel}`} />

            <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-12 bg-white text-slate-900">
                {/* PANEL KIRI: Brand & Election Context (50%) */}
                <div className="hidden lg:flex lg:col-span-6 bg-[#17337A] text-white p-10 lg:p-14 flex-col justify-between relative overflow-hidden select-none">
                    <div className="pointer-events-none absolute inset-0 enterprise-grid-pattern opacity-10" />
                    <div className="pointer-events-none absolute -bottom-32 -right-24 w-[420px] h-[420px] rounded-full bg-blue-400/20 blur-3xl" />

                    {/* Top Bar: Logo Tunggal */}
                    <div className="relative z-10 flex items-center gap-3">
                        <img
                            src="/assets/Logo.png"
                            alt="E-Vote MPK"
                            className="h-10 w-auto object-contain shrink-0"
                        />
                        <div className="h-5 w-px bg-white/20" />
                        <span className="text-sm font-medium text-blue-100/90 tracking-tight">
                            {shortBrandLabel}
                        </span>
                    </div>

                    {/* Middle Section */}
                    <div className="relative z-10 my-auto py-8">
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-xs font-medium px-3 py-1 rounded-full w-fit">
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                        isOpen ? 'bg-emerald-400' : 'bg-[#C8232C]'
                                    }`}
                                />
                                <span>{isOpen ? 'Bilik Suara Dibuka' : 'Bilik Suara Ditutup'}</span>
                            </div>

                            {isUnitLocked && (
                                <span className="inline-flex items-center bg-white/15 border border-white/20 text-xs font-medium px-3 py-1 rounded-full">
                                    Khusus {unitDisplayLabel}
                                </span>
                            )}
                        </div>

                        <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight mt-5 max-w-md [text-wrap:balance]">
                            Pemilihan Ketua &amp; Wakil Ketua OSIS dan MPK
                        </h1>

                        <p className="text-sm text-blue-100/80 mt-3 max-w-md leading-relaxed">
                            Sistem pemungutan suara resmi {unitDisplayLabel} Periode 2026/2027.
                        </p>

                        <div className="mt-7">
                            <button
                                type="button"
                                onClick={() => setShowcaseOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-sm font-medium text-white transition cursor-pointer"
                            >
                                <span>Lihat Profil Paslon</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Bottom Bar */}
                    <div className="relative z-10 text-xs text-blue-200/60">
                        {unitDisplayLabel}, Komisi Pemilihan Umum Pelajar
                    </div>
                </div>

                {/* PANEL KANAN: Clean Auth Form (50%) */}
                <div className="lg:col-span-6 bg-white flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-20 overflow-y-auto">
                    {/* Mobile Header */}
                    <div className="lg:hidden flex items-center justify-between gap-3 mb-8 pb-4 border-b border-slate-200">
                        <div className="flex items-center gap-2.5">
                            <img
                                src="/assets/Logo.png"
                                alt="E-Vote MPK"
                                className="h-9 w-auto object-contain logo-brand-navy shrink-0"
                            />
                            <span className="text-sm font-semibold text-slate-900">
                                {shortBrandLabel}
                            </span>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                    isOpen ? 'bg-emerald-500' : 'bg-[#C8232C]'
                                }`}
                            />
                            {isOpen ? 'Dibuka' : 'Ditutup'}
                        </span>
                    </div>

                    {/* Form Container (Rata Kiri) */}
                    <div className="w-full max-w-[380px] mx-auto text-left">
                        <div className="text-left">
                            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
                                Masuk ke Bilik Suara
                            </h2>
                            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                                {subtitleByRole[loginType]}
                            </p>
                        </div>

                        {/* 2 Voter Tabs Only (Siswa & Guru) */}
                        <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                            {[
                                { id: 'siswa', label: 'Siswa' },
                                { id: 'guru', label: 'Guru' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => switchLoginType(tab.id)}
                                    className={`h-8 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                        loginType === tab.id
                                            ? 'bg-[#17337A] text-white'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {flash?.success && (
                            <div className="mt-5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium px-3.5 py-2.5 rounded-lg">
                                {flash.success}
                            </div>
                        )}

                        {errorMessage && (
                            <div className="mt-5 bg-red-50 border border-red-200 text-[#C8232C] text-xs font-medium px-3.5 py-2.5 rounded-lg leading-relaxed">
                                {errorMessage}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                            {loginType === 'siswa' ? (
                                <>
                                    <div>
                                        <label
                                            htmlFor="class_name"
                                            className="block text-sm font-medium text-slate-700 mb-1.5"
                                        >
                                            Kelas
                                        </label>
                                        <select
                                            id="class_name"
                                            value={data.class_name}
                                            onChange={(e) => setData('class_name', e.target.value)}
                                            className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                            required
                                        >
                                            <option value="">Pilih kelas Anda</option>
                                            {isUnitLocked ? (
                                                classes.map((cls) => (
                                                    <option key={cls.name} value={cls.name}>
                                                        {cls.name}
                                                    </option>
                                                ))
                                            ) : (
                                                <>
                                                    {amaliah1Classes.length > 0 && (
                                                        <optgroup label="SMK Amaliah 1">
                                                            {amaliah1Classes.map((cls) => (
                                                                <option key={`a1-${cls.name}`} value={cls.name}>
                                                                    {cls.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    )}
                                                    {amaliah2Classes.length > 0 && (
                                                        <optgroup label="SMK Amaliah 2">
                                                            {amaliah2Classes.map((cls) => (
                                                                <option key={`a2-${cls.name}`} value={cls.name}>
                                                                    {cls.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    )}
                                                </>
                                            )}
                                        </select>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label
                                                htmlFor="siswa_name"
                                                className="block text-sm font-medium text-slate-700"
                                            >
                                                Nama Depan
                                            </label>
                                            <span className="text-xs text-slate-400">Opsional</span>
                                        </div>
                                        <input
                                            id="siswa_name"
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="Contoh: Budi"
                                            className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="password"
                                            className="block text-sm font-medium text-slate-700 mb-1.5"
                                        >
                                            NISN
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                placeholder="Masukkan NISN Anda"
                                                className="w-full h-11 px-3.5 pr-10 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-600 transition-colors"
                                                aria-label={showPassword ? 'Sembunyikan NISN' : 'Tampilkan NISN'}
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="mt-1.5 text-xs font-medium text-[#C8232C]">{errors.password}</p>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <label
                                            htmlFor="guru_name"
                                            className="block text-sm font-medium text-slate-700 mb-1.5"
                                        >
                                            Nama Guru
                                        </label>
                                        <input
                                            id="guru_name"
                                            type="text"
                                            autoFocus
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="Nama depan atau lengkap"
                                            className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="password"
                                            className="block text-sm font-medium text-slate-700 mb-1.5"
                                        >
                                            No. Urut Guru
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                placeholder="Masukkan No. Urut Guru"
                                                className="w-full h-11 px-3.5 pr-10 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-600 transition-colors"
                                                aria-label={showPassword ? 'Sembunyikan No. Urut' : 'Tampilkan No. Urut'}
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="mt-1.5 text-xs font-medium text-[#C8232C]">{errors.password}</p>
                                        )}
                                    </div>
                                </>
                            )}

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#17337A] hover:bg-[#11265C] text-white text-sm font-medium shadow-xs disabled:opacity-60 transition cursor-pointer"
                            >
                                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                                {processing ? 'Memverifikasi...' : 'Masuk'}
                            </button>
                        </form>

                        {/* Mobile-only link to Candidate Profiles */}
                        <div className="mt-6 lg:hidden">
                            <button
                                type="button"
                                onClick={() => setShowcaseOpen(true)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17337A] hover:text-[#11265C]"
                            >
                                <span>Lihat Profil Paslon</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Candidate Showcase Modal */}
            <ModalPortal
                isOpen={showcaseOpen}
                onClose={() => setShowcaseOpen(false)}
                maxWidth="max-w-4xl"
                zIndex="z-[100]"
            >
                <div className="px-6 py-4 border-b border-[var(--color-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">
                            Profil Pasangan Calon
                        </h3>
                        <p className="text-xs font-medium text-slate-500">
                            {effectiveShowcaseUnit === 'amaliah_1' ? 'SMK Amaliah 1' : 'SMK Amaliah 2'}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {!isUnitLocked && (
                            <SegmentedControl
                                value={activeUnit}
                                onChange={setActiveUnit}
                                options={[
                                    { value: 'amaliah_1', label: 'SMK Amaliah 1' },
                                    { value: 'amaliah_2', label: 'SMK Amaliah 2' },
                                ]}
                            />
                        )}
                        <button
                            type="button"
                            onClick={() => setShowcaseOpen(false)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            aria-label="Tutup"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="p-6 overflow-y-auto app-main-scroll space-y-8 bg-[var(--color-canvas)]">
                    <div key={effectiveShowcaseUnit} className="space-y-8 saas-tab-enter">
                        <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-slate-800">
                                OSIS {effectiveShowcaseUnit === 'amaliah_1' ? 'SMK Amaliah 1' : 'SMK Amaliah 2'}
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredOsis.map((candidate) => (
                                    <CandidateCard
                                        key={candidate.id}
                                        candidate={candidate}
                                        onInspect={setInspectedCandidate}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-slate-800">
                                MPK {effectiveShowcaseUnit === 'amaliah_1' ? 'SMK Amaliah 1' : 'SMK Amaliah 2'}
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredMpk.map((candidate) => (
                                    <CandidateCard
                                        key={candidate.id}
                                        candidate={candidate}
                                        onInspect={setInspectedCandidate}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </ModalPortal>

            <VisionMissionModal
                candidate={inspectedCandidate}
                isOpen={Boolean(inspectedCandidate)}
                onClose={() => setInspectedCandidate(null)}
                zIndex="z-[110]"
            />
        </>
    );
}
