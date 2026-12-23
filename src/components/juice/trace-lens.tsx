'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState, useId } from 'react';
const panel = {
  boxSizing: 'border-box',
  width: 'min(94%,390px)',
  padding: 18,
  color: 'var(--foreground,CanvasText)',
  background: 'var(--card,Canvas)',
  borderRadius: 'var(--outer,22px)',
  boxShadow: 'inset 0 0 0 1px var(--border,#8884),0 12px 40px #0002'
} as const;

export default function TraceLens({
  values,
  label = 'Visitors',
  unit = '',
  smooth = true,
  onInspect
}: {
  values: readonly number[];
  label?: string;
  unit?: string;
  smooth?: boolean;
  onInspect?: (index: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    id = useId();
  const [at, set] = useState(0),
    [pin, lock] = useState<number | null>(null);
  const last = values.length - 1,
    target = Math.min(at, last);
  const low = Math.min(...values),
    high = Math.max(...values),
    width = 340 / Math.max(1, last);
  const y = (v: number) => 128 - (110 * (v - low)) / (high - low || 1);
  const path = values
    .map((v, i) =>
      !i
        ? 'M0 ' + y(v)
        : smooth
          ? 'C' + [(i - 0.5) * width, y(values[i - 1]), (i - 0.5) * width, y(v), i * width, y(v)].join(' ')
          : 'L' + i * width + ' ' + y(v)
    )
    .join(' ');
  const position = useRef({ x: 0, v: 0 });
  useOnscreenFrame(root, (_, dt, still) => {
    const s = position.current;
    for (let i = 0; i < 4; i++) {
      s.v += (((target - s.x) * 240 - s.v * 24) * dt) / 4;
      s.x += (s.v * dt) / 4;
    }
    const done = still || (Math.abs(s.x - target) < 0.0005 && Math.abs(s.v) < 0.005);
    if (done) {
      s.x = target;
      s.v = 0;
    }
    const x = s.x;

    if (last < 0) return false;
    const g = root.current!.querySelector('g[data-lens]');
    const u = Math.min(last, Math.max(0, x)),
      i = Math.floor(u);
    let f = u - i;
    // Invert the cubic's horizontal position before sampling its height.
    if (smooth) {
      let l = 0,
        r = 1;
      for (let n = 0; n < 12; n++) {
        const b = (l + r) / 2;
        if (b * (1.5 + b * (-1.5 + b)) < f) l = b;
        else r = b;
      }
      f = l * l * (3 - 2 * l);
    }
    const v = values[i] * (1 - f) + values[Math.min(last, i + 1)] * f;
    g?.setAttribute('transform', 'translate(' + u * width + ' ' + y(v) + ')');

    return !done;
  });

  if (last < 0) return <div hidden ref={root} />;
  function inspect(i: number) {
    set(i);
    onInspect?.(i);
  }
  const diff = pin === null || pin > last ? null : values[target] - values[pin];
  return (
    <div ref={root} style={panel}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span>{label}</span>
        <strong style={{ fontSize: 24, fontVariantNumeric: 'tabular-nums' }}>
          {values[target]}
          {unit}
        </strong>
      </div>
      <button
        type="button"
        onPointerDown={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          if (b.width)
            inspect(Math.max(0, Math.min(last, Math.round((((e.clientX - b.left) / b.width) * 360 - 10) / width))));
        }}
        aria-label={
          'Point ' +
          (target + 1) +
          ' of ' +
          values.length +
          ', ' +
          values[target] +
          unit +
          '. Use arrow keys to inspect. Press to pin.'
        }
        aria-pressed={pin !== null}
        style={{
          display: 'block',
          width: '100%',
          border: 0,
          padding: 0,
          color: 'var(--primary,#527cff)',
          background: 'none',
          cursor: 'crosshair',
          touchAction: 'pan-y'
        }}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          inspect(Math.max(0, Math.min(last, Math.round((((e.clientX - b.left) / b.width) * 360 - 10) / width))));
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            inspect(Math.min(last, Math.max(0, target + (e.key === 'ArrowLeft' ? -1 : 1))));
          }
          if (e.key === 'Escape') lock(null);
        }}
        onClick={() => lock(pin === null ? target : null)}
      >
        <svg aria-hidden viewBox="-10 0 360 150" style={{ width: '100%', display: 'block' }}>
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".5" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[20, 55, 90, 125].map((n) => (
            <path key={n} d={'M0 ' + n + 'h340'} stroke="currentColor" strokeOpacity=".26" strokeDasharray="3 5" />
          ))}
          <path d={path + 'V148H0Z'} fill={'url(#' + id + ')'} />
          <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" />
          {pin !== null && <path d={'M' + pin * width + ' 8v130'} stroke="currentColor" strokeDasharray="4 4" />}
          <g data-lens="">
            <path d="M0 -140V140" stroke="currentColor" opacity=".6" />
            <circle r="10" fill="currentColor" opacity=".23" />
            <circle r="5" fill="currentColor" stroke="var(--background,Canvas)" strokeWidth="2" />
          </g>
        </svg>
      </button>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
        <span>
          {target + 1} / {values.length}
        </span>
        <span>
          {diff === null ? 'Click to compare' : (diff >= 0 ? '+' : '') + diff + unit + ' from point ' + (pin! + 1)}
        </span>
      </div>
    </div>
  );
}
