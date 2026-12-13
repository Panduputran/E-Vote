import React, { useEffect, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import CandidateCard from '@/Components/CandidateCard';
import VisionMissionModal from '@/Components/VisionMissionModal';
import ConfirmVoteModal from '@/Components/ConfirmVoteModal';
import { ArrowLeft, ArrowRight, Check, LogOut, UserCheck } from 'lucide-react';

const VERIFY_COUNTDOWN_SECONDS = 5;

export default function Booth({ osisCandidates = [], mpkCandidates = [], isClassRep = false }) {
    const { auth } = usePage().props;
    const user = auth?.user;

    // Post-login voter identity confirmation gate with countdown
    const [identityConfirmed, setIdentityConfirmed] = useState(false);
    const [verifySeconds, setVerifySeconds] = useState(VERIFY_COUNTDOWN_SECONDS);

    const [step, setStep] = useState(1);
    const [selectedOsis, setSelectedOsis] = useState(null);
    const [selectedMpk, setSelectedMpk] = useState(null);
    const [inspectedCandidate, setInspectedCandidate] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const { post, processing, errors, transform } = useForm({
        osis_candidate_id: null,
        mpk_candidate_id: null,
    });

    // Countdown on identity verification screen -> auto-enters voting booth when 0
    useEffect(() => {
        if (identityConfirmed) return;

        const timer = setInterval(() => {
            setVerifySeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setIdentityConfirmed(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [identityConfirmed]);

    const handleSelectOsis = (candidate) => {
        setSelectedOsis(candidate);
        if (!isClassRep) {
            setConfirmOpen(true);
        }
    };

    const handleSelectMpk = (candidate) => {
        setSelectedMpk(candidate);
    };

    const handleSubmitVote = () => {
        if (!selectedOsis) return;
        if (isClassRep && !selectedMpk) return;

        transform(() => ({
            osis_candidate_id: selectedOsis.id,
            ...(isClassRep ? { mpk_candidate_id: selectedMpk.id } : {}),
        }));

        post(route('voter.vote'), {
            preserveScroll: true,
            onError: () => setConfirmOpen(false),
        });
    };

    const handleLogout = () => {
        router.post(route('logout'));
    };

    const voterMeta = [user?.class_name, user?.school_unit_label].filter(Boolean).join(', ');

    return (
        <GuestLayout
            headerRight={
                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="text-right hidden sm:block leading-tight">
                        <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                        <p className="text-[11px] font-medium text-slate-500">{voterMeta}</p>
                    </div>
                    <div className="h-5 w-px bg-slate-200 hidden sm:block" />
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-[#C8232C] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        Keluar
                    </button>
                </div>
            }
        >
            <Head title={identityConfirmed ? 'Bilik Suara' : 'Konfirmasi Data Pemilih'} />

            {/* POST-LOGIN IDENTITY CONFIRMATION SCREEN WITH COUNTDOWN */}
            {!identityConfirmed ? (
                <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20 saas-page-enter">
                    <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] p-7 sm:p-8">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#17337A] flex items-center justify-center shrink-0">
                                <UserCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <h1 className="text-lg font-semibold text-[var(--color-ink)] tracking-tight leading-tight">
                                    Konfirmasi Data Pemilih
                                </h1>
                                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                                    Pastikan identitas di bawah benar milik Anda
                                </p>
                            </div>
                        </div>

                        {/* Voter Identity Summary */}
                        <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] p-4 divide-y divide-[var(--color-line)] text-sm">
                            <div className="flex items-center justify-between gap-3 pb-3">
                                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Nama</span>
                                <span className="font-semibold text-[var(--color-ink)] text-right">
                                    {user?.name}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 py-3">
                                <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                                    {user?.role === 'guru' ? 'Jabatan' : 'Kelas'}
                                </span>
                                <span className="font-semibold text-[var(--color-ink)] text-right">
                                    {user?.role === 'guru' ? 'Guru' : (user?.class_name || '-')}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 py-3">
                                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Unit Sekolah</span>
                                <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#17337A] text-xs font-semibold">
                                    {user?.school_unit_label}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-3">
                                <span className="text-xs font-medium text-[var(--color-ink-muted)]">Hak Suara</span>
                                <span className="text-xs font-medium text-[var(--color-ink-body)]">
                                    {isClassRep ? 'OSIS dan MPK' : 'OSIS'}
                                </span>
                            </div>
                        </div>

                        {/* Countdown Indicator */}
                        <div className="mt-5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-[var(--color-ink-muted)]">Masuk bilik suara otomatis</span>
                                <span className="font-semibold tabular-nums text-[#17337A]">
                                    {verifySeconds} detik
                                </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                    className="h-full bg-[#17337A] transition-all duration-1000 ease-linear"
                                    style={{ width: `${(verifySeconds / VERIFY_COUNTDOWN_SECONDS) * 100}%` }}
                                />
                            </div>
                        </div>

                        {/* Confirm / Reject Actions */}
                        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="h-10 px-4 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-red-50/60 hover:border-red-200 text-xs font-medium text-[#C8232C] transition-colors cursor-pointer"
                            >
                                Bukan Saya, Keluar
                            </button>
                            <button
                                type="button"
                                onClick={() => setIdentityConfirmed(true)}
                                className="h-10 px-4 rounded-[var(--radius-control)] bg-[#17337A] hover:bg-[#11265C] text-xs font-medium text-white transition-colors cursor-pointer"
                            >
                                Benar, Lanjut Memilih
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 saas-page-enter">
                    {/* Mobile Voter Identity Strip */}
                    <div className="sm:hidden bg-white rounded-xl border border-slate-200 px-4 py-3">
                        <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                        <p className="text-xs font-medium text-slate-500">{voterMeta}</p>
                    </div>

                    {/* Validation Errors */}
                    {(errors.vote || errors.osis_candidate_id || errors.mpk_candidate_id) && (
                        <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm font-medium text-[#C8232C]">
                            {errors.vote || errors.osis_candidate_id || errors.mpk_candidate_id}
                        </div>
                    )}

                    {/* Minimal Horizontal Stepper for Class Rep */}
                    {isClassRep && (
                        <div className="bg-white rounded-xl border border-slate-200 p-2 grid grid-cols-3 gap-2">
                            {[
                                { num: 1, label: 'OSIS', done: Boolean(selectedOsis) && step > 1 },
                                { num: 2, label: 'MPK', done: Boolean(selectedMpk) && step > 2 },
                                { num: 3, label: 'Konfirmasi', done: false },
                            ].map((item) => {
                                const active = step === item.num;
                                const disabled =
                                    (item.num === 2 && !selectedOsis) ||
                                    (item.num === 3 && (!selectedOsis || !selectedMpk));
                                return (
                                    <button
                                        key={item.num}
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => setStep(item.num)}
                                        className={`flex items-center justify-center gap-2 h-9 px-3 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                                            active
                                                ? 'bg-[#17337A] text-white'
                                                : item.done
                                                ? 'bg-blue-50 text-[#17337A]'
                                                : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="tabular-nums font-semibold">
                                            {item.done ? <Check className="w-3.5 h-3.5" /> : `${item.num}.`}
                                        </span>
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* STEP 1: OSIS BALLOT */}
                    {(!isClassRep || step === 1) && (
                        <section key="step-1" className="space-y-6 saas-tab-enter">
                            <div>
                                <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                                    Pemilihan OSIS {user?.school_unit_label}
                                </h1>
                                <p className="text-sm text-slate-500 mt-1">
                                    Pilih satu pasangan calon Ketua &amp; Wakil Ketua OSIS.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {osisCandidates.map((candidate) => (
                                    <CandidateCard
                                        key={candidate.id}
                                        candidate={candidate}
                                        selectable
                                        selected={selectedOsis?.id === candidate.id}
                                        onSelect={handleSelectOsis}
                                        onInspect={setInspectedCandidate}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center justify-end pt-2">
                                {isClassRep ? (
                                    <button
                                        type="button"
                                        disabled={!selectedOsis}
                                        onClick={() => setStep(2)}
                                        className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        Lanjut ke MPK
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={!selectedOsis}
                                        onClick={() => setConfirmOpen(true)}
                                        className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        Konfirmasi Pilihan
                                    </button>
                                )}
                            </div>
                        </section>
                    )}

                    {/* STEP 2: MPK BALLOT */}
                    {isClassRep && step === 2 && (
                        <section key="step-2" className="space-y-6 saas-tab-enter">
                            <div>
                                <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                                    Pemilihan MPK {user?.school_unit_label}
                                </h1>
                                <p className="text-sm text-slate-500 mt-1">
                                    Pilih satu pasangan calon Ketua &amp; Wakil Ketua MPK.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {mpkCandidates.map((candidate) => (
                                    <CandidateCard
                                        key={candidate.id}
                                        candidate={candidate}
                                        selectable
                                        selected={selectedMpk?.id === candidate.id}
                                        onSelect={handleSelectMpk}
                                        onInspect={setInspectedCandidate}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center justify-between pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Kembali
                                </button>

                                <button
                                    type="button"
                                    disabled={!selectedMpk}
                                    onClick={() => setStep(3)}
                                    className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-medium text-white bg-[#17337A] hover:bg-[#11265C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                >
                                    Lanjut ke Konfirmasi
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </section>
                    )}

                    {/* STEP 3: REVIEW BOTH BALLOTS */}
                    {isClassRep && step === 3 && (
                        <section key="step-3" className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 saas-tab-enter">
                            <div>
                                <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                                    Ringkasan Pilihan
                                </h1>
                                <p className="text-sm text-slate-500 mt-1">
                                    Periksa pilihan OSIS dan MPK sebelum mengirim suara.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {selectedOsis && (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-medium text-slate-500">OSIS</span>
                                                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#17337A] text-xs font-semibold tabular-nums">
                                                    No. {selectedOsis.formatted_number}
                                                </span>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-900 leading-snug">
                                                {selectedOsis.chairman_name} &amp; {selectedOsis.vice_chairman_name}
                                            </p>
                                            {(selectedOsis.chairman_class || selectedOsis.vice_chairman_class) && (
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {[selectedOsis.chairman_class, selectedOsis.vice_chairman_class].filter(Boolean).join(' / ')}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="self-start text-xs font-medium text-[#17337A] hover:underline cursor-pointer"
                                        >
                                            Ubah pilihan
                                        </button>
                                    </div>
                                )}

                                {selectedMpk && (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-medium text-slate-500">MPK</span>
                                                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#17337A] text-xs font-semibold tabular-nums">
                                                    No. {selectedMpk.formatted_number}
                                                </span>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-900 leading-snug">
                                                {selectedMpk.chairman_name} &amp; {selectedMpk.vice_chairman_name}
                                            </p>
                                            {(selectedMpk.chairman_class || selectedMpk.vice_chairman_class) && (
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {[selectedMpk.chairman_class, selectedMpk.vice_chairman_class].filter(Boolean).join(' / ')}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setStep(2)}
                                            className="self-start text-xs font-medium text-[#17337A] hover:underline cursor-pointer"
                                        >
                                            Ubah pilihan
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Kembali
                                </button>

                                <button
                                    type="button"
                                    disabled={!selectedOsis || !selectedMpk}
                                    onClick={() => setConfirmOpen(true)}
                                    className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-medium text-white bg-[#17337A] hover:bg-[#11265C] transition-colors cursor-pointer"
                                >
                                    Kirim Kedua Suara
                                </button>
                            </div>
                        </section>
                    )}
                </div>
            )}

            <VisionMissionModal
                candidate={inspectedCandidate}
                isOpen={Boolean(inspectedCandidate)}
                onClose={() => setInspectedCandidate(null)}
                onSelect={(cand) => {
                    if (cand.category === 'osis') {
                        handleSelectOsis(cand);
                    } else if (isClassRep && cand.category === 'mpk') {
                        handleSelectMpk(cand);
                    }
                }}
                isSelected={
                    inspectedCandidate?.id === selectedOsis?.id ||
                    inspectedCandidate?.id === selectedMpk?.id
                }
            />

            <ConfirmVoteModal
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handleSubmitVote}
                processing={processing}
                osisCandidate={selectedOsis}
                mpkCandidate={selectedMpk}
                isClassRep={isClassRep}
            />
        </GuestLayout>
    );
}
