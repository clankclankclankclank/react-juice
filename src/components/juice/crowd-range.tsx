'use client';

import { useMemo, useState, type CSSProperties } from 'react';

export interface CrowdRangeProps {
  label: string;
  /** Every price, size or age you have. The bars are counted from these. */
  values: readonly number[];
  min?: number;
  max?: number;
  step?: number;
  /** Number of bars. */
  bars?: number;
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (range: [number, number], matches: number) => void;
  format?: (value: number) => string;
  /** Height of the tallest bar in pixels. */
  height?: number;
  /** What one result is called, such as ['stay', 'stays']. */
  unit?: [string, string];
  className?: string;
  style?: CSSProperties;
}

/** A range slider that shows how many results sit at each value, and lets go of the ones you leave out. */
export default function CrowdRange({
  label, values, min, max, step = 1, bars = 36, value, defaultValue, onValueChange, format = String, height = 84, unit = ['result', 'results'], className, style
}: CrowdRangeProps) {
  const low = min ?? (values.length ? Math.floor(Math.min(...values) / step) * step : 0);
  const high = Math.max(low + step, max ?? (values.length ? Math.ceil(Math.max(...values) / step) * step : 100));
  const [inner, setInner] = useState<[number, number]>(defaultValue ?? [low, high]);
  const [from, to] = value ?? inner;
  const count = Math.max(1, Math.round(bars));
  const counts = useMemo(() => {
    const tally = Array<number>(count).fill(0);
    for (const one of values) if (one >= low && one <= high) tally[Math.min(count - 1, Math.floor((one - low) / (high - low) * count))]++;
    return tally;
  }, [values, low, high, count]);
  const tallest = Math.max(1, ...counts);
  const inside = (a: number, b: number) => values.reduce((n, one) => n + Number(one >= a && one <= b), 0);
  const matches = inside(from, to);
  const place = (one: number) => (one - low) / (high - low) * 100;

  function change(next: [number, number]) {
    setInner(next);
    onValueChange?.(next, inside(...next));
  }

  return (
    <div role="group" aria-label={label} className={`rj-crowd ${className ?? ''}`} style={{ '--from': `${place(from)}%`, '--to': `${place(to)}%`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div className="rj-crowd-top">
        <span>{label}</span>
        <output>{matches.toLocaleString('en')} {unit[matches === 1 ? 0 : 1]}</output>
      </div>
      <div className="rj-crowd-bars" aria-hidden style={{ height }}>
        {counts.map((n, i) => {
          const middle = low + (i + 0.5) / count * (high - low);
          // Bars near a handle react first, so the change runs outward.
          const wait = Math.min(Math.abs(middle - from), Math.abs(middle - to)) / (high - low) * 260;
          return <i key={i} data-in={middle >= from && middle <= to} style={{ height: `${n ? Math.max(5, n / tallest * 100) : 0}%`, transitionDelay: `${wait}ms` }} />;
        })}
      </div>
      <div className="rj-crowd-track">
        <input type="range" aria-label={`${label}, lowest`} aria-valuetext={format(from)} min={low} max={high} step={step} value={from}
          style={{ zIndex: from > (low + high) / 2 ? 2 : 1 }} onChange={event => change([Math.min(Number(event.target.value), to), to])} />
        <input type="range" aria-label={`${label}, highest`} aria-valuetext={format(to)} min={low} max={high} step={step} value={to}
          onChange={event => change([from, Math.max(Number(event.target.value), from)])} />
      </div>
      <div className="rj-crowd-ends"><span>{format(from)}</span><span>{format(to)}{to === high && max !== undefined ? '+' : ''}</span></div>
    </div>
  );
}

const styles = `
.rj-crowd { --thumb: 24px; width: min(100%, 420px); color: var(--foreground, CanvasText); font-variant-numeric: tabular-nums; }
.rj-crowd-top, .rj-crowd-ends { display: flex; justify-content: space-between; gap: 12px; }
.rj-crowd-top { margin-bottom: 18px; font-weight: 500; }
.rj-crowd output { color: var(--muted-foreground, #777); font-weight: 400; }
.rj-crowd-bars { display: flex; align-items: flex-end; gap: 2px; margin: 0 calc(var(--thumb) / 2); }
.rj-crowd-bars i {
  flex: 1; min-width: 0; border-radius: 3px 3px 0 0; transform-origin: bottom; transform: scaleY(0.62);
  background: color-mix(in srgb, var(--foreground, #000) 20%, transparent);
  transition: transform 0.4s cubic-bezier(0.3, 1.7, 0.5, 1), background-color 0.2s, height 0.4s;
}
.rj-crowd-bars i[data-in='true'] { transform: none; background: var(--primary, #1f5fe0); }
.rj-crowd-track { position: relative; height: var(--thumb); margin-top: calc(var(--thumb) / -2 + 1px); }
.rj-crowd-track::before, .rj-crowd-track::after { content: ''; position: absolute; top: calc(50% - 1px); height: 2px; inset-inline: calc(var(--thumb) / 2); background: var(--border, #8886); }
.rj-crowd-track::after { background: var(--primary, #1f5fe0); clip-path: inset(0 calc(100% - var(--to)) 0 var(--from)); }
.rj-crowd input { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; margin: 0; appearance: none; background: none; pointer-events: none; outline: none; }
.rj-crowd input::-webkit-slider-thumb {
  appearance: none; pointer-events: auto; width: var(--thumb); height: var(--thumb); border-radius: 50%; cursor: grab; box-sizing: border-box;
  border: 1px solid var(--border, #8886); background: var(--foreground, #111); box-shadow: 0 0 0 4px var(--background, Canvas); transition: scale 0.2s;
}
.rj-crowd input::-moz-range-thumb {
  pointer-events: auto; width: var(--thumb); height: var(--thumb); border-radius: 50%; cursor: grab; box-sizing: border-box;
  border: 1px solid var(--border, #8886); background: var(--foreground, #111); box-shadow: 0 0 0 4px var(--background, Canvas);
}
.rj-crowd input::-webkit-slider-thumb:hover { scale: 1.1; }
.rj-crowd input:active::-webkit-slider-thumb { scale: 1.18; cursor: grabbing; }
.rj-crowd input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-crowd input:focus-visible::-moz-range-thumb { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-crowd-ends { margin-top: 10px; font-weight: 500; }
@media (prefers-reduced-motion: reduce) { .rj-crowd * { transition: none !important; } }
`;
