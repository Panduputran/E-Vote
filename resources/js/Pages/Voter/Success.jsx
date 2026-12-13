import React, { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { CheckCircle2 } from 'lucide-react';

export default function Success({ receipt }) {
    const [secondsLeft, setSecondsLeft] = useState(5);
    const loggedOutRef = useRef(false);

    const triggerLogout = () => {
        if (loggedOutRef.current) return;
        loggedOutRef.current = true;
        router.post(route('logout'));
    };

    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    triggerLogout();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    return (
        <GuestLayout>
            <Head title="Suara Tercatat" />

            <div className="max-w-md mx-auto px-4 sm:px-6 py-16 sm:py-24">
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-8 text-center">
                    <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    </div>

                    <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                        Suara Berhasil Tercatat
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Terima kasih telah menggunakan hak suara Anda.
                    </p>

                    {receipt && (
                        <div className="mt-6 rounded-lg bg-slate-50 border border-slate-200 p-4 text-left divide-y divide-slate-200/80 text-xs">
                            <div className="flex items-center justify-between gap-2 pb-2.5">
                                <span className="text-slate-500">Pemilih</span>
                                <span className="font-semibold text-slate-900 text-right">{receipt.voter_name}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 py-2.5">
                                <span className="text-slate-500">Unit Sekolah</span>
                                <span className="font-medium text-slate-800 text-right">{receipt.school_unit_label}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 py-2.5">
                                <span className="text-slate-500">Surat Suara</span>
                                <span className="font-medium text-slate-800 text-right">
                                    {receipt.is_class_rep ? 'OSIS & MPK' : 'OSIS'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2.5">
                                <span className="text-slate-500">Waktu</span>
                                <span className="font-medium tabular-nums text-slate-800 text-right">{receipt.voted_at}</span>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 space-y-2">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                            Otomatis keluar dalam <span className="font-semibold text-slate-900">{secondsLeft}</span> detik
                        </p>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#17337A] transition-all duration-1000 ease-linear"
                                style={{ width: `${(secondsLeft / 5) * 100}%` }}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={triggerLogout}
                        className="mt-6 w-full h-10 rounded-lg text-sm font-medium text-white bg-[#17337A] hover:bg-[#112760] transition-colors"
                    >
                        Keluar Sekarang
                    </button>
                </div>
            </div>
        </GuestLayout>
    );
}
