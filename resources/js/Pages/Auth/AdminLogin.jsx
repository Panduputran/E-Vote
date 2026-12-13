import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function AdminLogin() {
    const { flash } = usePage().props;
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        login_type: 'admin',
        identifier: '',
        password: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('login.store'));
    };

    const errorMessage = errors.identifier || flash?.error;

    return (
        <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col items-center justify-center px-4 py-12 text-[var(--color-ink)]">
            <Head title="Login Panitia" />

            <div className="w-full max-w-[380px] space-y-6 saas-page-enter">
                <div className="flex flex-col items-center text-center">
                    <img
                        src="/assets/Logo.png"
                        alt="E-Vote MPK"
                        className="h-16 w-auto object-contain logo-brand-navy mb-3"
                    />
                    <h1 className="text-xl font-semibold text-[var(--color-ink)] tracking-tight">
                        Panel Panitia Pemilu
                    </h1>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                        SMK Amaliah 1 &amp; SMK Amaliah 2
                    </p>
                </div>

                <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] p-7">
                    {errorMessage && (
                        <div className="mb-5 bg-red-50 border border-red-200 text-[#C8232C] text-xs font-medium px-3.5 py-2.5 rounded-lg leading-relaxed">
                            {errorMessage}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4 text-left">
                        <div>
                            <label
                                htmlFor="identifier"
                                className="block text-sm font-medium text-slate-700 mb-1.5"
                            >
                                Username
                            </label>
                            <input
                                id="identifier"
                                type="text"
                                autoComplete="username"
                                autoFocus
                                value={data.identifier}
                                onChange={(e) => setData('identifier', e.target.value)}
                                placeholder="Masukkan username panitia"
                                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-slate-700 mb-1.5"
                            >
                                Kata Sandi
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="Masukkan kata sandi"
                                    className="w-full h-11 px-3.5 pr-10 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#17337A] focus:ring-2 focus:ring-[#17337A]/15 transition"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-600 transition-colors"
                                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#17337A] hover:bg-[#11265C] text-white text-sm font-medium disabled:opacity-60 transition cursor-pointer"
                        >
                            {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                            {processing ? 'Memverifikasi...' : 'Masuk Panitia'}
                        </button>
                    </form>
                </div>

                <div className="text-center">
                    <Link
                        href={route('login')}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[#17337A] transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Login Pemilih
                    </Link>
                </div>
            </div>
        </div>
    );
}
