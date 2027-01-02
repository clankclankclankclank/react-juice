'use client';

import { useId, useState, type CSSProperties } from 'react';
import { useCount } from '@/hooks/use-count';

export interface MetricTileProps {
  label: string;
  /** Readings from oldest to newest. The last one is the big number. */
  points: readonly { label: string; value: number }[];
  /** What the change is compared with. Defaults to the first reading. */
  previous?: number;
  format?: (value: number) => string;
  /** Whether more is good news. Decides the color of the change. */
  good?: 'up' | 'down';
  /** Words after the change, such as “vs last month”. */
  note?: string;
  /** Height of the line in pixels. */
  height?: number;
  className?: string;
  style?: CSSProperties;
}

const plain = (value: number) => Math.round(value).toLocaleString('en');

/** One number from a dashboard with its trend. Run along the line and the number rewinds to that day. */
export default function MetricTile({ label, points, previous, format = plain, good = 'up', note, height = 64, className, style }: MetricTileProps) {
  const [at, setAt] = useState<number | null>(null);
  const id = useId();
  const last = points.length - 1;
  const index = Math.min(at ?? last, last);
  const value = points[index]?.value ?? 0;
  const base = previous ?? points[0]?.value ?? 0;
  const change = base ? (value - base) / Math.abs(base) * 100 : 0;
  const number = useCount(value, format, 0.35);

  const low = Math.min(...points.map(point => point.value));
  const spread = Math.max(...points.map(point => point.value)) - low || 1;
  const x = (i: number) => last > 0 ? i / last * 100 : 50;
  const y = (one: number) => 92 - (one - low) / spread * 84;
  // Flat handles keep the curve from overshooting the real readings.
  const line = points.map((point, i) => {
    if (!i) return `M${x(0)} ${y(point.value)}`;
    const middle = (x(i - 1) + x(i)) / 2;
    return `C${middle} ${y(points[i - 1].value)} ${middle} ${y(point.value)} ${x(i)} ${y(point.value)}`;
  }).join('');
  const mood = Math.abs(change) < 0.05 ? 'flat' : (change > 0) === (good === 'up') ? 'good' : 'bad';

  return (
    <div className={`rj-metric ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <div className="rj-metric-label"><span>{label}</span><span>{at !== null && points[index]?.label}</span></div>
      <strong ref={number}>{format(value)}</strong>
      <div className="rj-metric-change">
        <b data-mood={mood}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden style={{ rotate: `${Math.max(-1, Math.min(1, change / 12)) * -45 + 45}deg` }}><path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" /></svg>
          {change > 0 ? '+' : change < 0 ? '−' : ''}{Math.abs(change).toFixed(1)}%
        </b>
        {note && <span>{note}</span>}
      </div>
      {points.length > 1 && (
        <div className="rj-metric-chart" style={{ height }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".28" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
            <path d={`${line}V100H0Z`} fill={`url(#${id})`} className="rj-metric-fill" />
            <path d={line} pathLength="1" className="rj-metric-line" />
          </svg>
          <i aria-hidden data-on={at !== null} style={{ left: `${x(index)}%`, top: `${y(value)}%` }} />
          {/* A real slider, so the line can be read from the keyboard too. */}
          <input type="range" aria-label={`${label} over time`} aria-valuetext={`${points[index]?.label}: ${format(value)}`} min={0} max={last} value={index}
            onChange={event => setAt(Number(event.target.value))} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)}
            onPointerMove={event => {
              const box = event.currentTarget.getBoundingClientRect();
              setAt(Math.max(0, Math.min(last, Math.round((event.clientX - box.left) / box.width * last))));
            }} />
        </div>
      )}
    </div>
  );
}

const styles = `
.rj-metric { width: 100%; max-width: 300px; min-width: 0; padding: 18px 20px 0; box-sizing: border-box; overflow: hidden; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 4px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); font-variant-numeric: tabular-nums; }
.rj-metric-label { display: flex; justify-content: space-between; gap: 10px; font-size: 0.9em; color: var(--muted-foreground, #777); }
.rj-metric > strong { display: block; margin: 7px 0 9px; font-size: 2.1em; font-weight: 600; line-height: 1.1; letter-spacing: -0.03em; }
.rj-metric-change { display: flex; align-items: center; gap: 8px; font-size: 0.86em; color: var(--muted-foreground, #777); }
.rj-metric b { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px 3px 6px; border-radius: 99px; font-weight: 600; transition: color 0.25s, background-color 0.25s; color: var(--tone); background: color-mix(in srgb, var(--tone) 15%, transparent); }
.rj-metric b { --tone: var(--muted-foreground, #777); }
.rj-metric b[data-mood='good'] { --tone: light-dark(#157f49, #4cc38a); }
.rj-metric b[data-mood='bad'] { --tone: light-dark(#c9353a, #ff7b7f); }
[data-theme='dark'] .rj-metric, .dark .rj-metric { color-scheme: dark; }
[data-theme='light'] .rj-metric, .light .rj-metric { color-scheme: light; }
.rj-metric b svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; transition: rotate 0.3s ease-out; }
.rj-metric-chart { position: relative; margin: 14px -20px 0; color: var(--primary, #1f5fe0); }
.rj-metric-chart svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.rj-metric-line { fill: none; stroke: currentColor; stroke-width: 2; vector-effect: non-scaling-stroke; }
.rj-metric-chart svg { animation: rj-metric-draw 1s cubic-bezier(0.4, 0, 0.2, 1); }
.rj-metric i { position: absolute; width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 3px var(--card, Canvas); scale: 0; transition: scale 0.25s cubic-bezier(0.3, 1.7, 0.5, 1), left 0.12s ease-out, top 0.12s ease-out; }
.rj-metric i[data-on='true'] { scale: 1; }
.rj-metric input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: crosshair; touch-action: pan-y; }
.rj-metric:has(input:focus-visible) { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
@keyframes rj-metric-draw { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@media (prefers-reduced-motion: reduce) { .rj-metric * { transition: none !important; animation: none !important; } }
`;
