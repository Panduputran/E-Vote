import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    ArrowLeft,
    ArrowRight,
    Award,
    Check,
    FastForward,
    FileDown,
    Lock,
    Maximize2,
    Minimize2,
    RotateCcw,
    Trophy,
    Unlock,
    Volume2,
    VolumeX,
} from 'lucide-react';
import ChartTooltip from '@/Components/Dashboard/ChartTooltip';

const COUNTDOWN_SECONDS = 10;

// Synthesized Web Audio API cues (rising tension in final 3 seconds)
function playCue(type, enabled, remaining = 10) {
    if (!enabled || typeof window === 'undefined') return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        if (type === 'tick') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const baseFreq = remaining <= 3 ? 660 : 480;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.12);
            gain.gain.setValueAtTime(remaining <= 3 ? 0.13 : 0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'reveal') {
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.08);
                gain.gain.setValueAtTime(0.001, now + i * 0.08);
                gain.gain.linearRampToValueAtTime(0.1, now + i * 0.08 + 0.04);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.65);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + i * 0.08);
                osc.stop(now + i * 0.08 + 0.7);
            });
        }
    } catch {
        // Ignore audio block
    }
}

function CelebrationCanvas({ triggerKey }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!triggerKey) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let rafId = 0;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const palette = ['#17337A', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD'];
        const particles = Array.from({ length: 60 }, () => ({
            x: window.innerWidth * (0.2 + Math.random() * 0.6),
            y: window.innerHeight * 0.34 + (Math.random() - 0.5) * 50,
            vx: (Math.random() - 0.5) * 8,
            vy: -Math.random() * 7 - 2.5,
            size: Math.random() * 5 + 3,
            color: palette[Math.floor(Math.random() * palette.length)],
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.2,
            alpha: 1,
        }));

        const start = performance.now();
        const duration = 2600;

        const tick = (now) => {
            const elapsed = now - start;
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

            particles.forEach((p) => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.22;
                p.vx *= 0.99;
                p.rot += p.vRot;
                p.alpha = Math.max(0, 1 - elapsed / duration);

                ctx.save();
                ctx.globalAlpha = p.alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
                ctx.restore();
            });

            if (elapsed < duration) {
                rafId = requestAnimationFrame(tick);
            } else {
                ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            }
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [triggerKey]);

    return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-50 w-full h-full" />;
}

function getInitials(name = '') {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('');
}

export default function Reveal({ stages = [], participation, generatedAt }) {
    // 0..3 = MPK A1, MPK A2, OSIS A1, OSIS A2; 4 = Laporan Akhir
    const [activeIndex, setActiveIndex] = useState(0);
    const [revealedMap, setRevealedMap] = useState({});
    const [phase, setPhase] = useState('sealed'); // 'sealed' | 'counting' | 'revealed'
    const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
    const [animatedValues, setAnimatedValues] = useState({});
    const [confettiKey, setConfettiKey] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const timersRef = useRef([]);
    const isFinale = activeIndex >= stages.length;
    const currentStage = !isFinale ? stages[activeIndex] : null;

    const clearAllTimers = () => {
        timersRef.current.forEach((id) => {
            clearTimeout(id);
            clearInterval(id);
        });
        timersRef.current = [];
    };

    useEffect(() => () => clearAllTimers(), []);

    useEffect(() => {
        const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFsChange);
        return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, []);

    const finalizeReveal = useCallback(
        (stage) => {
            if (!stage) return;
            clearAllTimers();
            const finalMap = {};
            stage.candidates.forEach((c) => {
                finalMap[c.id] = {
                    votes: c.votes,
                    pct: Number(c.percentage),
                };
            });
            setAnimatedValues(finalMap);
            setPhase('revealed');
            setRevealedMap((prev) => ({ ...prev, [stage.key]: true }));
            setConfettiKey((k) => k + 1);
            playCue('reveal', soundEnabled);
        },
        [soundEnabled]
    );

    const selectStage = useCallback(
        (idx) => {
            clearAllTimers();
            setActiveIndex(idx);
            if (idx >= stages.length) {
                setPhase('revealed');
                return;
            }
            const stageKey = stages[idx]?.key;
            if (stageKey && revealedMap[stageKey]) {
                setPhase('revealed');
                const realMap = {};
                (stages[idx]?.candidates || []).forEach((c) => {
                    realMap[c.id] = { votes: c.votes, pct: Number(c.percentage) };
                });
                setAnimatedValues(realMap);
            } else {
                setPhase('sealed');
                setCountdown(COUNTDOWN_SECONDS);
                setAnimatedValues({});
            }
        },
        [stages, revealedMap]
    );

    const triggerReveal = useCallback(() => {
        if (!currentStage || phase === 'counting') return;
        clearAllTimers();
        setPhase('counting');
        setCountdown(COUNTDOWN_SECONDS);
        playCue('tick', soundEnabled, COUNTDOWN_SECONDS);

        const maxVotes = Math.max(10, currentStage.total_votes || 20);

        const raceInterval = setInterval(() => {
            const racing = {};
            const p1 = Math.round(28 + Math.random() * 44);
            const p2 = 100 - p1;
            currentStage.candidates.forEach((c, idx) => {
                const pct = idx === 0 ? p1 : p2;
                racing[c.id] = {
                    pct,
                    votes: Math.round((pct / 100) * maxVotes),
                };
            });
            setAnimatedValues(racing);
        }, 120);
        timersRef.current.push(raceInterval);

        let remaining = COUNTDOWN_SECONDS;
        const countInterval = setInterval(() => {
            remaining -= 1;
            if (remaining > 0) {
                setCountdown(remaining);
                playCue('tick', soundEnabled, remaining);
            } else {
                clearInterval(countInterval);
                clearInterval(raceInterval);
                finalizeReveal(currentStage);
            }
        }, 1000);
        timersRef.current.push(countInterval);
    }, [currentStage, phase, soundEnabled, finalizeReveal]);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.key === ' ' || e.key === 'Enter') {
                if (!isFinale && phase === 'sealed') {
                    e.preventDefault();
                    triggerReveal();
                }
            } else if (e.key === 'ArrowRight' && phase !== 'counting') {
                if (activeIndex < stages.length) selectStage(activeIndex + 1);
            } else if (e.key === 'ArrowLeft' && phase !== 'counting') {
                if (activeIndex > 0) selectStage(activeIndex - 1);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isFinale, phase, triggerReveal, activeIndex, stages.length, selectStage]);

    const toggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch {
            // Ignore
        }
    };

    const resetAllStages = () => {
        clearAllTimers();
        setRevealedMap({});
        setActiveIndex(0);
        setPhase('sealed');
        setCountdown(COUNTDOWN_SECONDS);
        setAnimatedValues({});
    };

    const stageChartData = useMemo(() => {
        if (!currentStage) return [];
        return currentStage.candidates.map((c, idx) => {
            const liveVal = animatedValues[c.id];
            const votes = phase === 'sealed' ? 0 : liveVal?.votes ?? c.votes;
            const pct = phase === 'sealed' ? 0 : liveVal?.pct ?? Number(c.percentage);
            return {
                name: `Paslon ${c.formatted_number}`,
                votes,
                pct,
                fill:
                    phase === 'revealed' && c.is_leading
                        ? '#17337A'
                        : idx === 0
                        ? '#2563EB'
                        : '#93C5FD',
            };
        });
    }, [currentStage, animatedValues, phase]);

    const finaleChartData = useMemo(() => {
        return stages.map((st) => {
            const p1 = st.candidates.find((c) => Number(c.candidate_number) === 1);
            const p2 = st.candidates.find((c) => Number(c.candidate_number) === 2);
            const shortUnit = st.school_unit === 'amaliah_1' ? 'A1' : 'A2';
            return {
                label: `${st.category_label} ${shortUnit}`,
                fullLabel: `${st.category_label} ${st.school_unit_label}`,
                paslon1: p1?.votes ?? 0,
                paslon2: p2?.votes ?? 0,
            };
        });
    }, [stages]);

    const overall = participation?.overall || {
        total: 0,
        voted: 0,
        not_voted: 0,
        percentage: 0,
    };

    const nextStageLabel = useMemo(() => {
        if (activeIndex + 1 < stages.length) {
            const next = stages[activeIndex + 1];
            return `Lanjut ke ${next.category_label} ${next.school_unit_label}`;
        }
        return 'Lihat Laporan Akhir';
    }, [activeIndex, stages]);

    const ringProgress = ((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100;

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--color-canvas)] text-[var(--color-ink)] flex flex-col">
            <Head title="Buka Hasil Pemilu" />
            <CelebrationCanvas triggerKey={confettiKey} />

            {/* CLEAN FLAT WHITE TOP BAR (56px) */}
            <header className="h-14 border-b border-[var(--color-line)] bg-[var(--color-surface)] shrink-0">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 shrink-0">
                        <img
                            src="/assets/Logo.png"
                            alt="E-Vote MPK"
                            className="h-9 w-auto object-contain logo-brand-navy"
                        />
                        <span className="hidden sm:inline text-sm font-semibold text-[var(--color-ink)] tracking-tight">
                            Buka Hasil Pemilu
                        </span>
                    </div>

                    {/* Flat Segmented 5-Stage Bar */}
                    <nav className="hidden lg:flex items-center gap-0.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] p-0.5">
                        {stages.map((st, idx) => {
                            const active = activeIndex === idx;
                            const done = Boolean(revealedMap[st.key]);
                            const shortUnit = st.school_unit === 'amaliah_1' ? 'A1' : 'A2';
                            return (
                                <button
                                    key={st.key}
                                    type="button"
                                    disabled={phase === 'counting'}
                                    onClick={() => selectStage(idx)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                        active
                                            ? 'bg-[#17337A] text-white'
                                            : done
                                            ? 'text-[#17337A] hover:bg-white'
                                            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-white'
                                    }`}
                                >
                                    {done && !active && <Check className="w-3 h-3" />}
                                    <span>
                                        {idx + 1}. {st.category_label} {shortUnit}
                                    </span>
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            disabled={phase === 'counting'}
                            onClick={() => selectStage(stages.length)}
                            className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                isFinale
                                    ? 'bg-[#17337A] text-white'
                                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-white'
                            }`}
                        >
                            <Trophy className="w-3 h-3" />
                            <span>Laporan Akhir</span>
                        </button>
                    </nav>

                    {/* Presenter Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setSoundEnabled((prev) => !prev)}
                            className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)] transition-colors cursor-pointer"
                            title={soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
                        >
                            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[var(--color-ink-faint)]" />}
                        </button>

                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors cursor-pointer"
                        >
                            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                            <span className="hidden sm:inline">{isFullscreen ? 'Keluar' : 'Layar Penuh'}</span>
                        </button>

                        <Link
                            href={route('admin.dashboard')}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Dashboard</span>
                        </Link>
                    </div>
                </div>
            </header>

            {/* MAIN 1-SCREEN FLAT WHITE WORKSPACE */}
            <main className="flex-1 min-h-0 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 lg:py-5 flex flex-col justify-between gap-4">
                {!isFinale && currentStage ? (
                    <div key={currentStage.key} className="flex-1 min-h-0 flex flex-col justify-between gap-4 saas-page-enter">
                        {/* 1. Stage Header */}
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 shrink-0">
                            <div>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#17337A] text-xs font-medium mb-1">
                                    Tahap {activeIndex + 1} dari {stages.length}
                                </span>
                                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-ink)] leading-tight">
                                    {currentStage.category_label} {currentStage.school_unit_label}
                                </h1>
                            </div>
                            <p className="text-xs sm:text-sm font-medium text-[var(--color-ink-muted)] tabular-nums">
                                Total {currentStage.total_votes} Suara Sah
                            </p>
                        </div>

                        {/* 2. Candidate Cards Row (Crisp Solid White) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
                            {currentStage.candidates.map((c, idx) => {
                                const live = animatedValues[c.id];
                                const isWinner = phase === 'revealed' && c.is_leading;
                                const displayPct =
                                    phase === 'sealed' ? null : live?.pct ?? Number(c.percentage);
                                const displayVotes =
                                    phase === 'sealed' ? null : live?.votes ?? c.votes;

                                return (
                                    <div
                                        key={c.id}
                                        className={`rounded-[var(--radius-surface)] p-4 sm:p-5 bg-[var(--color-surface)] transition-colors duration-200 ${
                                            isWinner
                                                ? 'border-2 border-[#17337A]'
                                                : 'border border-[var(--color-line)]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3 mb-3.5">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {c.photo_url ? (
                                                    <img
                                                        src={c.photo_url}
                                                        alt={`Paslon ${c.formatted_number}`}
                                                        className="w-12 h-12 rounded-lg object-cover object-top border border-[var(--color-line)] shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-lg bg-[#EFF6FF] text-[#17337A] flex items-center justify-center text-xs font-semibold shrink-0">
                                                        {getInitials(c.chairman_name)}/{getInitials(c.vice_chairman_name)}
                                                    </div>
                                                )}

                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#17337A] text-[11px] font-semibold tabular-nums">
                                                            Paslon {c.formatted_number}
                                                        </span>
                                                        {isWinner && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#17337A] text-white text-[11px] font-medium">
                                                                <Trophy className="w-3 h-3" />
                                                                Suara Terbanyak
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h2 className="text-sm sm:text-base font-semibold text-[var(--color-ink)] mt-1 leading-snug line-clamp-1">
                                                        {c.chairman_name} &amp; {c.vice_chairman_name}
                                                    </h2>
                                                    {(c.chairman_class || c.vice_chairman_class) && (
                                                        <p className="text-xs text-[var(--color-ink-muted)]">
                                                            {[c.chairman_class, c.vice_chairman_class].filter(Boolean).join(' / ')}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="text-right shrink-0 pl-2">
                                                {phase === 'sealed' ? (
                                                    <div className="inline-flex items-center gap-1.5 text-[var(--color-ink-faint)]">
                                                        <Lock className="w-3.5 h-3.5" />
                                                        <span className="text-xs font-medium">Terkunci</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <p className="text-2xl font-semibold tabular-nums text-[var(--color-ink)] leading-none">
                                                            {Number(displayPct).toFixed(1)}%
                                                        </p>
                                                        <p className="text-xs tabular-nums text-[var(--color-ink-muted)] mt-1">
                                                            {displayVotes} suara
                                                        </p>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ease-[var(--ease-saas)] ${
                                                        isWinner
                                                            ? 'bg-[#17337A]'
                                                            : idx === 0
                                                            ? 'bg-[#2563EB]'
                                                            : 'bg-[#60A5FA]'
                                                    }`}
                                                    style={{
                                                        width:
                                                            phase === 'sealed'
                                                                ? '0%'
                                                                : `${displayVotes > 0 ? Math.max(displayPct, 3) : 0}%`,
                                                    }}
                                                />
                                            </div>
                                            {phase === 'revealed' && currentStage.category === 'osis' && (
                                                <p className="text-[11px] tabular-nums text-[var(--color-ink-muted)] text-right">
                                                    Siswa {c.siswa_votes}, Guru {c.guru_votes}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* 3. Center Visual Area (Flat White Cards) */}
                        <div className="flex-1 min-h-[210px] lg:max-h-[285px] flex flex-col">
                            {phase === 'sealed' && (
                                <div className="flex-1 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col items-center justify-center p-6 text-center gap-4">
                                    <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#17337A] flex items-center justify-center">
                                        <Lock className="w-5 h-5" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-base font-semibold text-[var(--color-ink)]">
                                            Kotak Suara {currentStage.category_label} {currentStage.school_unit_label} Terkunci
                                        </p>
                                        <p className="text-xs text-[var(--color-ink-muted)]">
                                            Klik tombol di bawah atau tekan Spasi untuk memulai hitung mundur 10 detik.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={triggerReveal}
                                        className="inline-flex items-center gap-2 h-11 px-7 rounded-[var(--radius-control)] bg-[#17337A] hover:bg-[#11265C] text-white text-sm font-medium transition-colors cursor-pointer"
                                    >
                                        <Unlock className="w-4 h-4" />
                                        Buka Hasil Suara
                                    </button>
                                </div>
                            )}

                            {phase === 'counting' && (
                                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 saas-tab-enter">
                                    <div className="lg:col-span-4 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-5 flex flex-col items-center justify-center gap-3">
                                        <div className="relative w-28 h-28 flex items-center justify-center">
                                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                                <circle
                                                    cx="50"
                                                    cy="50"
                                                    r="44"
                                                    fill="none"
                                                    stroke="#E5E8EE"
                                                    strokeWidth="6"
                                                />
                                                <circle
                                                    cx="50"
                                                    cy="50"
                                                    r="44"
                                                    fill="none"
                                                    stroke="#17337A"
                                                    strokeWidth="6"
                                                    strokeLinecap="round"
                                                    strokeDasharray={276.46}
                                                    strokeDashoffset={276.46 * (1 - ringProgress / 100)}
                                                    className="transition-all duration-1000 linear"
                                                />
                                            </svg>
                                            <span
                                                key={countdown}
                                                className="absolute text-4xl font-semibold tabular-nums text-[#17337A] reveal-count-pop"
                                            >
                                                {countdown}
                                            </span>
                                        </div>
                                        <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                                            Membuka hasil dalam {countdown} detik
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => finalizeReveal(currentStage)}
                                            className="inline-flex items-center gap-1 text-xs font-medium text-[#17337A] hover:underline cursor-pointer"
                                        >
                                            <FastForward className="w-3.5 h-3.5" />
                                            Lewati
                                        </button>
                                    </div>

                                    <div className="lg:col-span-8 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-5 flex flex-col">
                                        <p className="text-xs font-medium text-[var(--color-ink-muted)] mb-3">
                                            Memproses Perolehan Suara {currentStage.category_label} {currentStage.school_unit_label}
                                        </p>
                                        <div className="flex-1 min-h-[160px] w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart
                                                    data={stageChartData}
                                                    layout="vertical"
                                                    margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                                                >
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E8EE" horizontal={false} />
                                                    <XAxis type="number" hide />
                                                    <YAxis
                                                        type="category"
                                                        dataKey="name"
                                                        tick={{ fontSize: 12, fill: '#334155' }}
                                                        axisLine={false}
                                                        tickLine={false}
                                                        width={82}
                                                    />
                                                    <Bar dataKey="votes" radius={[0, 6, 6, 0]} barSize={30} animationDuration={120}>
                                                        {stageChartData.map((entry, idx) => (
                                                            <Cell key={idx} fill={idx === 0 ? '#17337A' : '#3B82F6'} />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {phase === 'revealed' && (
                                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 saas-tab-enter">
                                    <div className="lg:col-span-8 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-4 sm:p-5 flex flex-col">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                                                Grafik Perolehan {currentStage.category_label} {currentStage.school_unit_label}
                                            </h3>
                                            <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                                                {currentStage.total_votes} Suara Sah
                                            </span>
                                        </div>
                                        <div className="flex-1 min-h-[165px] w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart
                                                    data={stageChartData}
                                                    layout="vertical"
                                                    margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                                                >
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E8EE" horizontal={false} />
                                                    <XAxis
                                                        type="number"
                                                        allowDecimals={false}
                                                        tick={{ fontSize: 11, fill: '#64748B' }}
                                                        axisLine={{ stroke: '#E5E8EE' }}
                                                        tickLine={false}
                                                    />
                                                    <YAxis
                                                        type="category"
                                                        dataKey="name"
                                                        tick={{ fontSize: 12, fill: '#0F172A' }}
                                                        axisLine={false}
                                                        tickLine={false}
                                                        width={82}
                                                    />
                                                    <Tooltip cursor={{ fill: '#F8FAFC' }} content={<ChartTooltip unit="suara" />} />
                                                    <Bar dataKey="votes" name="Perolehan" radius={[0, 6, 6, 0]} barSize={28} animationDuration={650}>
                                                        {stageChartData.map((entry, idx) => (
                                                            <Cell key={idx} fill={entry.fill} />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-4 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-4 sm:p-5 flex flex-col justify-between">
                                        <h3 className="text-sm font-semibold text-[var(--color-ink)]">Komposisi Suara</h3>
                                        <div className="relative flex-1 min-h-[140px] w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Tooltip content={<ChartTooltip unit="suara" showPercentage />} />
                                                    <Pie
                                                        data={stageChartData}
                                                        dataKey="votes"
                                                        nameKey="name"
                                                        innerRadius="62%"
                                                        outerRadius="90%"
                                                        paddingAngle={3}
                                                        stroke="none"
                                                        animationDuration={650}
                                                    >
                                                        {stageChartData.map((entry, idx) => (
                                                            <Cell key={idx} fill={entry.fill} />
                                                        ))}
                                                    </Pie>
                                                </PieChart>
                                            </ResponsiveContainer>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                                <span className="text-lg font-semibold tabular-nums text-[var(--color-ink)] leading-none">
                                                    {currentStage.total_votes}
                                                </span>
                                                <span className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">Suara</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-center gap-4 text-xs text-[var(--color-ink-body)]">
                                            {stageChartData.map((entry, idx) => (
                                                <span key={idx} className="inline-flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.fill }} />
                                                    {entry.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 4. Bottom Action Bar */}
                        <div className="flex items-center justify-between gap-3 shrink-0 pt-1">
                            <div>
                                {activeIndex > 0 && phase !== 'counting' && (
                                    <button
                                        type="button"
                                        onClick={() => selectStage(activeIndex - 1)}
                                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors cursor-pointer"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5" />
                                        Sebelumnya
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2.5">
                                {phase === 'revealed' && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={triggerReveal}
                                            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            Ulangi
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => selectStage(activeIndex + 1)}
                                            className="inline-flex items-center gap-2 h-10 px-5 rounded-[var(--radius-control)] bg-[#17337A] hover:bg-[#11265C] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                                        >
                                            <span>{nextStageLabel}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    /* STAGE 5: CLEAN FLAT WHITE 1-SCREEN GRAND FINALE REPORT */
                    <div className="flex-1 min-h-0 flex flex-col justify-between gap-4 saas-page-enter">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 shrink-0">
                            <div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#17337A] text-xs font-medium mb-1">
                                    <Award className="w-3 h-3" />
                                    Laporan Akhir Perolehan Suara
                                </span>
                                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-ink)] leading-tight">
                                    Hasil Resmi Pemilu OSIS dan MPK
                                </h1>
                            </div>
                            <p className="text-xs text-[var(--color-ink-muted)]">{generatedAt}</p>
                        </div>

                        {/* 4 Winner Cards Row (MPK A1, MPK A2, OSIS A1, OSIS A2) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
                            {stages.map((st) => {
                                const sorted = [...st.candidates].sort((a, b) => b.votes - a.votes);
                                const top = sorted[0];
                                const second = sorted[1];
                                const isTie = top && second && top.votes === second.votes;

                                return (
                                    <div
                                        key={st.key}
                                        className="rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-4 flex flex-col justify-between gap-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#17337A]">
                                                {st.category_label} {st.school_unit === 'amaliah_1' ? 'Amaliah 1' : 'Amaliah 2'}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#17337A] text-[11px] font-semibold tabular-nums">
                                                No. {top?.formatted_number || '01'}
                                            </span>
                                        </div>

                                        {top && (
                                            <div>
                                                <p className="text-[11px] font-medium text-[#2563EB]">
                                                    {st.total_votes === 0
                                                        ? 'Belum Ada Suara'
                                                        : isTie
                                                        ? 'Suara Imbang'
                                                        : 'Suara Terbanyak'}
                                                </p>
                                                <p className="text-sm font-semibold text-[var(--color-ink)] leading-snug mt-0.5 line-clamp-2">
                                                    {top.chairman_name} &amp; {top.vice_chairman_name}
                                                </p>
                                            </div>
                                        )}

                                        {top && (
                                            <div className="pt-2 border-t border-[var(--color-line)] flex items-baseline justify-between">
                                                <span className="text-lg font-semibold tabular-nums text-[#17337A]">
                                                    {Number(top.percentage).toFixed(1)}%
                                                </span>
                                                <span className="text-xs tabular-nums text-[var(--color-ink-muted)]">
                                                    {top.votes} / {st.total_votes} suara
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Finale Blue Recharts BarChart + Turnout Summary */}
                        <div className="flex-1 min-h-[200px] lg:max-h-[275px] grid grid-cols-1 lg:grid-cols-12 gap-4">
                            <div className="lg:col-span-8 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-4 sm:p-5 flex flex-col">
                                <div className="flex items-center justify-between mb-2">
                                    <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                                        Perbandingan Suara Seluruh Kategori
                                    </h2>
                                    <div className="flex items-center gap-3 text-xs text-[var(--color-ink-body)]">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-[#17337A]" />
                                            Paslon 01
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]" />
                                            Paslon 02
                                        </span>
                                    </div>
                                </div>
                                <div className="flex-1 min-h-[155px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={finaleChartData} margin={{ top: 6, right: 12, left: -12, bottom: 2 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E8EE" vertical={false} />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fontSize: 12, fill: '#334155' }}
                                                axisLine={{ stroke: '#E5E8EE' }}
                                                tickLine={false}
                                                dy={4}
                                            />
                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 11, fill: '#64748B' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip cursor={{ fill: '#F8FAFC' }} content={<ChartTooltip unit="suara" showTotal />} />
                                            <Bar dataKey="paslon1" name="Paslon 01" fill="#17337A" radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={700} />
                                            <Bar dataKey="paslon2" name="Paslon 02" fill="#60A5FA" radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={700} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="lg:col-span-4 rounded-[var(--radius-surface)] bg-[var(--color-surface)] border border-[var(--color-line)] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
                                <h2 className="text-sm font-semibold text-[var(--color-ink)]">Partisipasi Pemilih</h2>
                                <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-3.5 py-2.5 flex items-center justify-between">
                                        <span className="text-xs text-[var(--color-ink-muted)]">Total Pemilih</span>
                                        <span className="text-base font-semibold tabular-nums text-[var(--color-ink)]">{overall.total}</span>
                                    </div>
                                    <div className="rounded-[var(--radius-control)] bg-[#EFF6FF] border border-[#BFDBFE]/80 px-3.5 py-2.5 flex items-center justify-between">
                                        <span className="text-xs text-[#17337A]">Sudah Memilih</span>
                                        <span className="text-base font-semibold tabular-nums text-[#17337A]">{overall.voted}</span>
                                    </div>
                                    <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-3.5 py-2.5 flex items-center justify-between">
                                        <span className="text-xs text-[var(--color-ink-muted)]">Kehadiran</span>
                                        <span className="text-base font-semibold tabular-nums text-[#2563EB]">
                                            {Number(overall.percentage).toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Finale Bottom Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 shrink-0 pt-1">
                            <button
                                type="button"
                                onClick={resetAllStages}
                                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Ulangi Buka Hasil
                            </button>

                            <div className="flex items-center gap-2.5">
                                <a
                                    href={route('admin.recapitulation.export-pdf')}
                                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-[var(--radius-control)] bg-[#17337A] hover:bg-[#11265C] text-white text-xs sm:text-sm font-medium transition-colors"
                                >
                                    <FileDown className="w-4 h-4" />
                                    Unduh Berita Acara PDF
                                </a>

                                <Link
                                    href={route('admin.dashboard')}
                                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-sunken)] text-xs font-medium text-[var(--color-ink-body)] transition-colors"
                                >
                                    Dashboard
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
