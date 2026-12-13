import React, { useState } from 'react';
import { ChartCardSkeleton } from '../ui';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon, MousePointerClick } from 'lucide-react';

const COLOR_ADA = '#0664D0';
const COLOR_MISSING = '#DC2626';
const PERIOD_COLORS = ['#0664D0', '#0556B5', '#3B82F6', '#60A5FA', '#93C5FD'];
const COB_COLORS = ['#0664D0', '#0556B5', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE'];

const formatNumber = (val) => {
  const num = Number(val || 0);
  return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
};

const ChartModeToggle = ({ mode, onChange }) => (
  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
    <button
      type="button"
      onClick={() => onChange('bar')}
      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
        mode === 'bar'
          ? 'bg-[#0664D0] text-white shadow-xs'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      <BarChart3 className="h-3.5 w-3.5" />
      Bar
    </button>
    <button
      type="button"
      onClick={() => onChange('pie')}
      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
        mode === 'pie'
          ? 'bg-[#0664D0] text-white shadow-xs'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      <PieChartIcon className="h-3.5 w-3.5" />
      Donut
    </button>
  </div>
);

const CustomChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload || {};
  const title = item.cedant_name
    ? `${item.cedant_name}${item.cedant_code ? ` (${item.cedant_code})` : ''}`
    : item.label || item.year || label;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-semibold text-slate-800">{title}</div>
      <div className="space-y-0.5 text-slate-600">
        {item.count !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span>Jumlah:</span>
            <span className="font-semibold text-slate-900">
              {formatNumber(item.count)}
              {item.pct !== undefined ? ` (${item.pct}%)` : ''}
            </span>
          </div>
        )}
        {item.missing_count !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#B42318]">Missing:</span>
            <span className="font-semibold text-[#B42318]">{formatNumber(item.missing_count)}</span>
          </div>
        )}
        {item.ada_count !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#0664D0]">Ada:</span>
            <span className="font-semibold text-[#0664D0]">{formatNumber(item.ada_count)}</span>
          </div>
        )}
        {item.total_count !== undefined && (
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-0.5">
            <span>Total SOA:</span>
            <span className="font-semibold text-slate-900">{formatNumber(item.total_count)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function SoaMissingSummaryTab({
  charts,
  loading = false,
  activeCob = '',
  activeCedantFilter = '',
  activeYears = [],
  onSelectCob,
  onSelectCedant,
  onSelectYear,
}) {
  const [statusChartMode, setStatusChartMode] = useState('pie');
  const [periodChartMode, setPeriodChartMode] = useState('pie');
  const [cobChartMode, setCobChartMode] = useState('pie');

  const statusData = [
    {
      label: 'Ada',
      count: Number(charts?.status_breakdown?.ada_count || 0),
      pct: Number(charts?.status_breakdown?.ada_pct || 0),
      color: COLOR_ADA,
    },
    {
      label: 'Missing',
      count: Number(charts?.status_breakdown?.missing_count || 0),
      pct: Number(charts?.status_breakdown?.missing_pct || 0),
      color: COLOR_MISSING,
    },
  ];

  const periodData = (charts?.by_period_type || []).map((item, idx) => {
    const isAnomali = String(item.label || '').trim().toUpperCase().includes('ANOMALI');
    return {
      ...item,
      color: isAnomali ? '#D97706' : PERIOD_COLORS[idx % PERIOD_COLORS.length],
    };
  });

  const cobData = (charts?.by_cob || []).map((item, idx) => ({
    ...item,
    color: COB_COLORS[idx % COB_COLORS.length],
  }));

  const topCedants = (charts?.top_missing_cedants || []).map((item) => ({
    ...item,
    shortName:
      (item.cedant_name || item.cedant_code || '').length > 26
        ? `${(item.cedant_name || item.cedant_code).slice(0, 24)}...`
        : item.cedant_name || item.cedant_code,
  }));

  const trendByYear = charts?.trend_by_year || [];

  const renderSkeleton = (variant = 'bar', height = 256) => (
    <ChartCardSkeleton height={height} bars={6} variant={variant} />
  );

  const renderEmpty = (message = 'Tidak ada data untuk filter ini') => (
    <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
      {message}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Row 1: Status Breakdown & Period Type */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Jumlah SOA: Ada vs Missing */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Jumlah SOA: Ada vs Missing</h3>
              <p className="text-xs text-slate-500">
                Total {formatNumber(charts?.status_breakdown?.total_count || 0)} record sesuai filter
              </p>
            </div>
            <ChartModeToggle mode={statusChartMode} onChange={setStatusChartMode} />
          </div>

          {loading ? (
            renderSkeleton(statusChartMode === 'pie' ? 'donut' : 'bar', 256)
          ) : Number(charts?.status_breakdown?.total_count || 0) === 0 ? (
            renderEmpty()
          ) : statusChartMode === 'bar' ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis tickFormatter={formatNumber} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Bar isAnimationActive={true} animationDuration={500} animationEasing="ease-out" dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={90}>
                    {statusData.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                    <LabelList
                      dataKey="count"
                      position="top"
                      formatter={formatNumber}
                      style={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-64 grid-cols-1 items-center gap-3 sm:grid-cols-5">
              <div className="h-56 sm:col-span-3">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      isAnimationActive={true}
                      animationDuration={500}
                      animationEasing="ease-out"
                      data={statusData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 sm:col-span-2">
                {statusData.map((entry) => (
                  <div
                    key={entry.label}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="font-medium text-slate-700">{entry.label}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-slate-900">{formatNumber(entry.count)}</div>
                      <div className="text-[11px] text-slate-500">{entry.pct}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chart 2: Tipe Periode */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Tipe Periode</h3>
              <p className="text-xs text-slate-500">Distribusi SOA berdasarkan jenis periode pelaporan</p>
            </div>
            <ChartModeToggle mode={periodChartMode} onChange={setPeriodChartMode} />
          </div>

          {loading ? (
            renderSkeleton(periodChartMode === 'pie' ? 'donut' : 'bar', 256)
          ) : periodData.length === 0 ? (
            renderEmpty()
          ) : periodChartMode === 'bar' ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155' }} />
                  <YAxis tickFormatter={formatNumber} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Bar isAnimationActive={true} animationDuration={500} animationEasing="ease-out" dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={72}>
                    {periodData.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                    <LabelList
                      dataKey="count"
                      position="top"
                      formatter={formatNumber}
                      style={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-64 grid-cols-1 items-center gap-3 sm:grid-cols-5">
              <div className="h-56 sm:col-span-3">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      isAnimationActive={true}
                      animationDuration={500}
                      animationEasing="ease-out"
                      data={periodData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {periodData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1 sm:col-span-2">
                {periodData.map((entry) => (
                  <div
                    key={entry.label}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="truncate font-medium text-slate-700" title={entry.label}>
                        {entry.label}
                      </span>
                    </div>
                    <div className="ml-2 shrink-0 text-right">
                      <span className="font-semibold text-slate-900">{entry.pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: COB & Top 10 Cedant (Missing SOA) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 3: COB (class_name) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                COB (class_name)
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0664D0]">
                  <MousePointerClick className="h-3 w-3" />
                  Klik untuk filter
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {activeCob ? `Filter COB aktif: ${activeCob} (klik lagi untuk hapus)` : 'Proporsi Class of Business sesuai filter'}
              </p>
            </div>
            <ChartModeToggle mode={cobChartMode} onChange={setCobChartMode} />
          </div>

          {loading ? (
            renderSkeleton(cobChartMode === 'pie' ? 'donut' : 'bar', 288)
          ) : cobData.length === 0 ? (
            renderEmpty()
          ) : cobChartMode === 'bar' ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cobData} margin={{ top: 20, right: 16, left: 10, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#334155' }}
                    interval={0}
                    angle={cobData.length > 5 ? -20 : 0}
                    textAnchor={cobData.length > 5 ? 'end' : 'middle'}
                    height={cobData.length > 5 ? 48 : 30}
                  />
                  <YAxis tickFormatter={formatNumber} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Bar
                    isAnimationActive={true}
                    animationDuration={500}
                    animationEasing="ease-out"
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={56}
                    className="cursor-pointer"
                    onClick={(entry) => {
                      if (entry?.label && onSelectCob) onSelectCob(entry.label);
                    }}
                  >
                    {cobData.map((entry) => {
                      const isSelected = activeCob && activeCob === entry.label;
                      const dimmed = activeCob && activeCob !== entry.label;
                      return (
                        <Cell
                          key={entry.label}
                          fill={isSelected ? '#154778' : entry.color}
                          fillOpacity={dimmed ? 0.35 : 1}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="count"
                      position="top"
                      formatter={formatNumber}
                      style={{ fontSize: 10, fontWeight: 600, fill: '#334155' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-72 grid-cols-1 items-center gap-3 sm:grid-cols-5">
              <div className="h-64 sm:col-span-3">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      isAnimationActive={true}
                      animationDuration={500}
                      animationEasing="ease-out"
                      data={cobData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                      className="cursor-pointer"
                      onClick={(entry) => {
                        if (entry?.label && onSelectCob) onSelectCob(entry.label);
                      }}
                    >
                      {cobData.map((entry) => {
                        const dimmed = activeCob && activeCob !== entry.label;
                        return (
                          <Cell
                            key={entry.label}
                            fill={entry.color}
                            fillOpacity={dimmed ? 0.35 : 1}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1 sm:col-span-2">
                {cobData.map((entry) => {
                  const isSelected = activeCob && activeCob === entry.label;
                  return (
                    <button
                      key={entry.label}
                      type="button"
                      onClick={() => onSelectCob && onSelectCob(entry.label)}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-[#0664D0] bg-blue-50 text-[#0664D0]'
                          : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="truncate font-medium">{entry.label}</span>
                      </div>
                      <span className="ml-2 shrink-0 font-semibold">{entry.pct}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Chart 4: Top 10 Cedant (Missing SOA) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                Top 10 Cedant (Missing SOA)
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B42318]">
                  <MousePointerClick className="h-3 w-3" />
                  Klik untuk filter
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {activeCedantFilter
                  ? `Filter Cedant aktif: ${activeCedantFilter}`
                  : 'Cedant dengan jumlah Missing SOA terbanyak'}
              </p>
            </div>
          </div>

          {loading ? (
            renderSkeleton('horizontal-bars', 288)
          ) : topCedants.length === 0 ? (
            renderEmpty('Tidak ada Missing SOA untuk kombinasi filter ini')
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topCedants}
                  layout="vertical"
                  margin={{ top: 5, right: 42, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" tickFormatter={formatNumber} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={160}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Bar
                    isAnimationActive={true}
                    animationDuration={500}
                    animationEasing="ease-out"
                    dataKey="missing_count"
                    fill={COLOR_MISSING}
                    radius={[0, 5, 5, 0]}
                    barSize={18}
                    className="cursor-pointer"
                    onClick={(entry) => {
                      const target = entry?.cedant_code || entry?.cedant_name;
                      if (target && onSelectCedant) onSelectCedant(target);
                    }}
                  >
                    {topCedants.map((entry) => {
                      const matched =
                        activeCedantFilter &&
                        (activeCedantFilter === entry.cedant_code ||
                          activeCedantFilter === entry.cedant_name);
                      const dimmed = activeCedantFilter && !matched;
                      return (
                        <Cell
                          key={entry.cedant_code || entry.cedant_name}
                          fill={matched ? '#9E1F17' : COLOR_MISSING}
                          fillOpacity={dimmed ? 0.35 : 1}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="missing_count"
                      position="right"
                      formatter={formatNumber}
                      style={{ fontSize: 10, fontWeight: 600, fill: '#991B1B' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Trend SOA Missing per Tahun */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              Trend SOA Missing per Tahun
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B42318]">
                <MousePointerClick className="h-3 w-3" />
                Klik batang tahun untuk drill-down
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              {activeYears.length > 0
                ? `Tahun dipilih: ${activeYears.join(', ')} (klik batang untuk tambah/hapus tahun)`
                : 'Klik batang tahun untuk memfilter seluruh dashboard ke tahun tertentu'}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#D9534A]" />
              SOA Missing
            </span>
          </div>
        </div>

        {loading ? (
          renderSkeleton()
        ) : trendByYear.length === 0 ? (
          renderEmpty()
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendByYear} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} />
                <YAxis tickFormatter={formatNumber} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip content={<CustomChartTooltip />} />
                <Bar
                  isAnimationActive={true}
                  animationDuration={500}
                  animationEasing="ease-out"
                  dataKey="missing_count"
                  fill={COLOR_MISSING}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.year !== undefined && onSelectYear) onSelectYear(Number(entry.year));
                  }}
                >
                  {trendByYear.map((entry) => {
                    const yr = Number(entry.year);
                    const isSelected = activeYears.includes(yr);
                    const dimmed = activeYears.length > 0 && !isSelected;
                    return (
                      <Cell
                        key={yr}
                        fill={isSelected ? '#A61B11' : COLOR_MISSING}
                        fillOpacity={dimmed ? 0.35 : 1}
                      />
                    );
                  })}
                  <LabelList
                    dataKey="missing_count"
                    position="top"
                    formatter={formatNumber}
                    style={{ fontSize: 11, fontWeight: 600, fill: '#7F1D1D' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
