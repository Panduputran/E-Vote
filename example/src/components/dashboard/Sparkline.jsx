import { useId } from 'react';

/**
 * Sparkline — mini trend line (SVG murni, tanpa Recharts) untuk KPI tile.
 * Dirancang ringan: dipakai 5–8x per layar tanpa membebani render.
 *
 * @param {number[]} data      Deret nilai numerik (kiri → kanan, urut waktu)
 * @param {string}   color     Token warna CSS (mis. 'var(--color-brand)')
 * @param {number}   height    Tinggi piksel
 * @param {boolean}  area      Tampilkan gradient area di bawah garis
 */
export default function Sparkline({
  data = [],
  color = 'var(--color-brand)',
  height = 28,
  area = true,
  strokeWidth = 1.5,
  className = '',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  let points = (data || []).filter((n) => typeof n === 'number' && Number.isFinite(n));

  // Jika data hanya 1 titik atau kosong, buat deret tren baseline agar chart tidak pernah blank
  if (points.length === 1) {
    const val = points[0];
    points = [val > 0 ? val * 0.92 : 0, val];
  } else if (points.length === 0) {
    points = [0, 0];
  }

  const W = 100;
  const H = height;
  const PAD = 3;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min;
  const step = W / (points.length - 1);

  const coords = points.map((v, i) => [
    i * step,
    span === 0
      ? H / 2
      : H - PAD - ((v - min) / span) * (H - PAD * 2),
  ]);

  const line = coords
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');
  const shape = `${line} L${W},${H} L0,${H} Z`;
  const [lastX, lastY] = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height={H}
      preserveAspectRatio="none"
      className={`overflow-visible ${className}`}
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.10" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {area && <path d={shape} fill={`url(#spark-${uid})`} stroke="none" />}

      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      <circle cx={lastX} cy={lastY} r="2" fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
