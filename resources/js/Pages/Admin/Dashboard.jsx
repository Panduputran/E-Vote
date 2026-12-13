import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Area,
    AreaChart,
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
    Award,
    BarChart2,
    CheckCircle2,
    LineChart,
    Presentation,
    RefreshCw,
    Users,
    UserX,
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import MetricTile from '@/Components/Dashboard/MetricTile';
import Panel from '@/Components/Dashboard/Panel';
import SegmentedControl from '@/Components/Dashboard/SegmentedControl';
import ChartTooltip from '@/Components/Dashboard/ChartTooltip';

export default function Dashboard({
    participation,
    votingTimeline = [],
    sparklineSeries = [0, 0],
    setting,
}) {
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [chartMode, setChartMode] = useState('unit'); // 'unit' | 'timeline'
    const [donutUnit, setDonutUnit] = useState('overall'); // 'overall' | 'amaliah_1' | 'amaliah_2'

    const refreshData = () => {
        setIsRefreshing(true);
        router.reload({
            only: ['participation', 'votingTimeline', 'sparklineSeries', 'setting', 'lastUpdated'],
            preserveScroll: true,
            preserveState: true,
            onFinish: () => setIsRefreshing(false),
        });
    };

    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(() => {
            refreshData();
        }, 5000);
        return () => clearInterval(interval);
    }, [autoRefresh]);

    const handleToggleVoting = () => {
        const actionLabel = setting?.is_voting_open ? 'menutup' : 'membuka';
        if (!window.confirm(`Yakin ingin ${actionLabel} bilik suara?`)) return;
        router.patch(route('admin.settings.toggle-voting'), {}, { preserveScroll: true });
    };

    const handleChangeActiveUnit = (unitValue) => {
        router.patch(
            route('admin.settings.update'),
            { active_school_unit: unitValue },
            { preserveScroll: true }
        );
    };

    const overall = participation?.overall || {
        total: 0,
        voted: 0,
        not_voted: 0,
        percentage: 0,
        class_reps_total: 0,
        class_reps_voted: 0,
        class_reps_percentage: 0,
    };

    const amaliah1 = participation?.amaliah_1 || {
        label: 'SMK Amaliah 1',
        total: 0,
        voted: 0,
        not_voted: 0,
        percentage: 0,
        siswa: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
        guru: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
        class_reps: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
    };

    const amaliah2 = participation?.amaliah_2 || {
        label: 'SMK Amaliah 2',
        total: 0,
        voted: 0,
        not_voted: 0,
        percentage: 0,
        siswa: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
        guru: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
        class_reps: { total: 0, voted: 0, not_voted: 0, percentage: 0 },
    };

    const isOpen = setting?.is_voting_open ?? true;

    // BarChart comparing Voter Turnout between SMK Amaliah 1 & SMK Amaliah 2 (NO candidate counts exposed)
    const unitComparisonData = useMemo(() => {
        return [
            {
                label: 'SMK Amaliah 1',
                fullLabel: 'Partisipasi SMK Amaliah 1',
                voted: amaliah1.voted,
                notVoted: amaliah1.not_voted,
            },
            {
                label: 'SMK Amaliah 2',
                fullLabel: 'Partisipasi SMK Amaliah 2',
                voted: amaliah2.voted,
                notVoted: amaliah2.not_voted,
            },
        ];
    }, [amaliah1, amaliah2]);

    const activeParticipation = useMemo(() => {
        if (donutUnit === 'amaliah_1') return amaliah1;
        if (donutUnit === 'amaliah_2') return amaliah2;
        return overall;
    }, [donutUnit, amaliah1, amaliah2, overall]);

    const donutSegments = useMemo(() => {
        const voted = Number(activeParticipation?.voted || 0);
        const notVoted = Number(activeParticipation?.not_voted || 0);
        if (voted === 0 && notVoted === 0) return [];
        return [
            { key: 'voted', name: 'Sudah Memilih', value: voted, color: '#17337A' },
            { key: 'not_voted', name: 'Belum Memilih', value: notVoted, color: '#DBEAFE' },
        ];
    }, [activeParticipation]);

    const notVotedPct = overall.total > 0 ? (overall.not_voted / overall.total) * 100 : 0;

    return (
        <AdminLayout
            title="Dashboard"
            subtitle="Monitoring Jumlah Pemilih SMK Amaliah 1 & 2"
            headerActions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setAutoRefresh((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-body)] hover:border-[var(--color-line-strong)] transition-colors"
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${
                                autoRefresh ? 'bg-[#2563EB] animate-pulse' : 'bg-slate-300'
                            }`}
                        />
                        <span className="tabular-nums">{autoRefresh ? 'Live 5d' : 'Dijeda'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={refreshData}
                        disabled={isRefreshing}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-body)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleToggleVoting}
                        className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-line)] transition-colors ${
                            isOpen
                                ? 'text-[#C8232C] hover:bg-red-50/60 hover:border-red-200'
                                : 'text-[#17337A] hover:bg-blue-50/60 hover:border-blue-200'
                        }`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${
                                isOpen ? 'bg-[#C8232C]' : 'bg-emerald-500'
                            }`}
                        />
                        {isOpen ? 'Tutup Bilik Suara' : 'Buka Bilik Suara'}
                    </button>

                    <Link
                        href={route('admin.reveal')}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium text-white bg-[#17337A] hover:bg-[#11265C] transition-colors"
                    >
                        <Presentation className="w-3.5 h-3.5" />
                        <span>Buka Hasil</span>
                    </Link>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="space-y-5">
                {/* Active School Booth Mode Setting (Show/Hide Amaliah 1 vs Amaliah 2) */}
                <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold text-[var(--color-ink)]">
                            Tampilan Unit Bilik Suara
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                            Atur halaman login agar menampilkan semua kelas atau khusus satu sekolah saja.
                        </p>
                    </div>
                    <SegmentedControl
                        size="md"
                        value={setting?.active_school_unit || 'all'}
                        onChange={handleChangeActiveUnit}
                        options={[
                            { value: 'all', label: 'Semua Unit' },
                            { value: 'amaliah_1', label: 'SMK Amaliah 1' },
                            { value: 'amaliah_2', label: 'SMK Amaliah 2' },
                        ]}
                    />
                </div>

                {/* 4 KPI Summary Tiles (Voter Turnout Only — No Candidate Spoilers) */}
                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <MetricTile
                        variant="brand"
                        label="Total Pemilih"
                        value={overall.total}
                        hint="SMK Amaliah 1 & 2"
                        icon={Users}
                        type="sparkline"
                        series={sparklineSeries}
                    />
                    <MetricTile
                        label="Sudah Memilih"
                        value={overall.voted}
                        suffix={`(${Number(overall.percentage).toFixed(1)}%)`}
                        icon={CheckCircle2}
                        type="proportion"
                        progressLabel="Kehadiran"
                        progressValue={overall.percentage}
                        progressColor="#17337A"
                    />
                    <MetricTile
                        label="Belum Memilih"
                        value={overall.not_voted}
                        icon={UserX}
                        type="proportion"
                        progressLabel="Sisa Pemilih"
                        progressValue={notVotedPct}
                        progressColor="#3B82F6"
                    />
                    <MetricTile
                        label="Perwakilan MPK"
                        value={`${overall.class_reps_voted} / ${overall.class_reps_total}`}
                        icon={Award}
                        type="proportion"
                        progressLabel="Hadir MPK"
                        progressValue={overall.class_reps_percentage}
                        progressColor="#2563EB"
                    />
                </section>

                {/* Two Dedicated School Unit Turnout Panels (SMK Amaliah 1 & SMK Amaliah 2) */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {[amaliah1, amaliah2].map((unit) => (
                        <UnitTurnoutPanel key={unit.label} unit={unit} />
                    ))}
                </section>

                {/* Recharts Turnout Analytics Row (8/4 Split — Strictly Blue Palette) */}
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <Panel
                        className="xl:col-span-8"
                        title="Grafik Kehadiran Pemilih"
                        description={
                            chartMode === 'unit'
                                ? 'Perbandingan jumlah pemilih SMK Amaliah 1 dan SMK Amaliah 2'
                                : 'Arus kehadiran pemilih per jam'
                        }
                        actions={
                            <SegmentedControl
                                value={chartMode}
                                onChange={setChartMode}
                                options={[
                                    {
                                        value: 'unit',
                                        label: (
                                            <>
                                                <BarChart2 className="w-3.5 h-3.5" />
                                                <span>Per Unit</span>
                                            </>
                                        ),
                                    },
                                    {
                                        value: 'timeline',
                                        label: (
                                            <>
                                                <LineChart className="w-3.5 h-3.5" />
                                                <span>Tren Jam</span>
                                            </>
                                        ),
                                    },
                                ]}
                            />
                        }
                        bodyClassName="flex flex-col justify-between gap-4"
                    >
                        <div className="w-full h-[250px] saas-tab-enter" key={chartMode}>
                            {chartMode === 'unit' ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={unitComparisonData}
                                        margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                                        barGap={8}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#E5E8EE"
                                            vertical={false}
                                            opacity={0.8}
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 12, fill: '#475569' }}
                                            axisLine={{ stroke: '#E5E8EE' }}
                                            tickLine={false}
                                            dy={6}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fontSize: 11, fill: '#64748B' }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            cursor={{ fill: '#F8FAFC', opacity: 0.9 }}
                                            content={<ChartTooltip unit="pemilih" showTotal />}
                                        />
                                        <Bar
                                            dataKey="voted"
                                            name="Sudah Memilih"
                                            fill="#17337A"
                                            radius={[4, 4, 0, 0]}
                                            maxBarSize={44}
                                            animationDuration={450}
                                        />
                                        <Bar
                                            dataKey="notVoted"
                                            name="Belum Memilih"
                                            fill="#93C5FD"
                                            radius={[4, 4, 0, 0]}
                                            maxBarSize={44}
                                            animationDuration={450}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : votingTimeline.length === 0 ? (
                                <div className="h-full flex items-center justify-center rounded-[var(--radius-control)] border border-dashed border-[var(--color-line)] bg-[var(--color-surface-sunken)]">
                                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Belum ada pemilih masuk pada tren jam.
                                    </p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={votingTimeline}
                                        margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                                    >
                                        <defs>
                                            <linearGradient id="unit1Grad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#17337A" stopOpacity={0.22} />
                                                <stop offset="100%" stopColor="#17337A" stopOpacity={0.01} />
                                            </linearGradient>
                                            <linearGradient id="unit2Grad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.22} />
                                                <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.01} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#E5E8EE"
                                            vertical={false}
                                            opacity={0.8}
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 11, fill: '#64748B' }}
                                            axisLine={{ stroke: '#E5E8EE' }}
                                            tickLine={false}
                                            dy={6}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fontSize: 11, fill: '#64748B' }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            cursor={{ stroke: '#CBD2DF', strokeWidth: 1, strokeDasharray: '3 3' }}
                                            content={<ChartTooltip unit="pemilih" showTotal />}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="amaliah_1"
                                            name="SMK Amaliah 1"
                                            stroke="#17337A"
                                            fill="url(#unit1Grad)"
                                            strokeWidth={2}
                                            activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 2 }}
                                            animationDuration={450}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="amaliah_2"
                                            name="SMK Amaliah 2"
                                            stroke="#3B82F6"
                                            fill="url(#unit2Grad)"
                                            strokeWidth={2}
                                            activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 2 }}
                                            animationDuration={450}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>

                        <div className="pt-2.5 border-t border-[var(--color-line)] flex items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)]">
                            <div className="flex items-center gap-4">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-body)]">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#17337A]" />
                                    {chartMode === 'unit' ? 'Sudah Memilih' : 'SMK Amaliah 1'}
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-body)]">
                                    <span className={`w-2.5 h-2.5 rounded-full ${chartMode === 'unit' ? 'bg-[#93C5FD]' : 'bg-[#3B82F6]'}`} />
                                    {chartMode === 'unit' ? 'Belum Memilih' : 'SMK Amaliah 2'}
                                </span>
                            </div>
                            <span className="tabular-nums text-[11px]">
                                {overall.voted} dari {overall.total} pemilih
                            </span>
                        </div>
                    </Panel>

                    <Panel
                        className="xl:col-span-4"
                        title="Rasio Partisipasi"
                        actions={
                            <SegmentedControl
                                value={donutUnit}
                                onChange={setDonutUnit}
                                options={[
                                    { value: 'overall', label: 'Semua' },
                                    { value: 'amaliah_1', label: 'Unit 1' },
                                    { value: 'amaliah_2', label: 'Unit 2' },
                                ]}
                            />
                        }
                        bodyClassName="flex flex-col justify-center gap-5"
                    >
                        <div className="flex items-center gap-5">
                            <div className="relative h-[132px] w-[132px] shrink-0">
                                {donutSegments.length === 0 ? (
                                    <div className="h-full w-full rounded-full border-2 border-dashed border-[var(--color-line)] flex items-center justify-center">
                                        <span className="text-xs tabular-nums text-[var(--color-ink-muted)]">0%</span>
                                    </div>
                                ) : (
                                    <>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Tooltip content={<ChartTooltip unit="pemilih" showPercentage />} />
                                                <Pie
                                                    data={donutSegments}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius="70%"
                                                    outerRadius="95%"
                                                    paddingAngle={activeParticipation.voted > 0 && activeParticipation.not_voted > 0 ? 2 : 0}
                                                    stroke="none"
                                                    animationDuration={450}
                                                >
                                                    {donutSegments.map((s) => (
                                                        <Cell key={s.key} fill={s.color} />
                                                    ))}
                                                </Pie>
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                            <span className="text-lg font-semibold text-[var(--color-ink)] tabular-nums leading-none">
                                                {Number(activeParticipation.percentage || 0).toFixed(0)}%
                                            </span>
                                            <span className="text-[11px] font-medium text-[var(--color-ink-muted)] mt-1">
                                                Hadir
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="flex-1 min-w-0 space-y-2.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)]">
                                        <span className="w-2 h-2 rounded-full bg-[#17337A]" />
                                        Sudah Memilih
                                    </span>
                                    <span className="font-semibold tabular-nums text-[var(--color-ink)]">
                                        {activeParticipation.voted}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)]">
                                        <span className="w-2 h-2 rounded-full bg-[#DBEAFE]" />
                                        Belum Memilih
                                    </span>
                                    <span className="font-semibold tabular-nums text-[var(--color-ink)]">
                                        {activeParticipation.not_voted}
                                    </span>
                                </div>
                                <div className="pt-2 border-t border-[var(--color-line)] flex items-center justify-between gap-2">
                                    <span className="text-[var(--color-ink-muted)]">Total Pemilih</span>
                                    <span className="font-semibold tabular-nums text-[var(--color-ink)]">
                                        {activeParticipation.total}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-[var(--radius-control)] bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 flex items-center justify-between gap-3">
                            <p className="text-xs font-medium text-[#17337A]">
                                Hasil suara tersimpan aman hingga dibuka.
                            </p>
                            <Link
                                href={route('admin.reveal')}
                                className="text-xs font-semibold text-[#17337A] hover:underline shrink-0"
                            >
                                Buka Hasil
                            </Link>
                        </div>
                    </Panel>
                </section>
            </div>
        </AdminLayout>
    );
}

function UnitTurnoutPanel({ unit }) {
    const breakdown = [
        { label: 'Siswa', data: unit.siswa, bar: 'bg-[#17337A]' },
        { label: 'Guru', data: unit.guru, bar: 'bg-[#2563EB]' },
        { label: 'Perwakilan MPK', data: unit.class_reps, bar: 'bg-[#60A5FA]' },
    ];

    return (
        <Panel
            title={unit.label}
            badge={`${Number(unit.percentage || 0).toFixed(1)}% Hadir`}
            bodyClassName="space-y-4"
        >
            <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-3.5 py-3">
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">Total Pemilih</p>
                    <p className="text-xl font-semibold tabular-nums text-[var(--color-ink)] mt-0.5">
                        {unit.total}
                    </p>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[#EFF6FF] border border-[#BFDBFE]/80 px-3.5 py-3">
                    <p className="text-xs font-medium text-[#17337A]">Sudah Memilih</p>
                    <p className="text-xl font-semibold tabular-nums text-[#17337A] mt-0.5">
                        {unit.voted}
                    </p>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] px-3.5 py-3">
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">Belum Memilih</p>
                    <p className="text-xl font-semibold tabular-nums text-[var(--color-ink)] mt-0.5">
                        {unit.not_voted}
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                {breakdown.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--color-ink-body)]">{row.label}</span>
                            <span className="tabular-nums text-[var(--color-ink-muted)]">
                                <span className="font-semibold text-[var(--color-ink)]">{row.data.voted}</span> / {row.data.total} ({Number(row.data.percentage).toFixed(1)}%)
                            </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ease-[var(--ease-saas)] ${row.bar}`}
                                style={{ width: `${row.data.percentage}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </Panel>
    );
}
