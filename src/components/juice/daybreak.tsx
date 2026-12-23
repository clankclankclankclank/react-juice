'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
const panel = {
  width: 'min(94%,400px)',
  boxSizing: 'border-box',
  borderRadius: 'var(--outer,20px)',
  border: '1px solid var(--border,#8884)',
  boxShadow: 'inset 0 1px #fff1,0 12px 32px #0002',
  background: 'var(--card,Canvas)',
  color: 'var(--foreground,CanvasText)',
  padding: 18
} as const;
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } as const;

const format = (n: number) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
export default function Daybreak({
  step = 15,
  initial = [540, 1020],
  onChange
}: {
  step?: number;
  initial?: [number, number];
  onChange?: (v: [number, number]) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    track = useRef<HTMLDivElement>(null);
  const snap = Math.min(60, Math.max(1, Math.round(step)));
  const [range, set] = useState<[number, number]>(initial);
  const current = useRef<number[]>([...initial]);
  function change(i: number, v: number) {
    const next: [number, number] = [...range];
    const rounded = Math.round(v / snap) * snap;
    next[i] = i ? Math.min(1440, Math.max(range[0] + snap, rounded)) : Math.max(0, Math.min(range[1] - snap, rounded));
    if (next[i] !== range[i]) {
      set(next);
      onChange?.(next);
    }
  }
  useOnscreenFrame(root, (_, dt, still) => {
    let moving = false;
    current.current.forEach((v, i) => {
      const near = still || Math.abs(range[i] - v) < 0.1;
      current.current[i] = near ? range[i] : v + (range[i] - v) * (1 - Math.exp(-24 * dt));
      if (!near) moving = true;
      track.current!.style.setProperty(i ? '--end' : '--start', current.current[i] / 14.4 + '%');
    });
    return moving;
  });
  const duration = range[1] - range[0];
  return (
    <div ref={root} style={panel}>
      <div style={{ ...row, fontVariantNumeric: 'tabular-nums' }}>
        <strong>
          {format(range[0])} – {format(range[1])}
        </strong>
        <small>
          {Math.floor(duration / 60)}h {duration % 60}m
        </small>
      </div>
      <div ref={track} style={{ position: 'relative', height: 94, margin: '22px 12px 8px' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 12,
            background:
              'linear-gradient(100deg,#17204a,#ae7795 24%,#ffc87b 36%,#fff6cc,#ff9962 72%,#493962 85%,#141536)'
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden>
            <path d="M0 80C65 80 80 14 160 14S254 80 320 80" stroke="#fff" fill="none" strokeDasharray="2 4" />
            <circle cx="160" cy="14" r="8" fill="white" />
            {Array.from({ length: 49 }, (_, i) => (
              <path key={i} d={'M' + (i * 320) / 48 + ' 90v-' + (i % 4 ? 6 : 14)} stroke="white" opacity=".74" />
            ))}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#07081f99',
              clipPath:
                'polygon(0 0,var(--start) 0,var(--start) 100%,var(--end) 100%,var(--end) 0,100% 0,100% 100%,0 100%)'
            }}
          />
        </div>
        {range.map((v, i) => (
          <button
            key={i}
            type="button"
            role="slider"
            aria-label={i ? 'End time' : 'Start time'}
            aria-valuenow={v}
            aria-valuetext={format(v)}
            aria-valuemin={i ? range[0] + snap : 0}
            aria-valuemax={i ? 1440 : range[1] - snap}
            onKeyDown={(e) => {
              const keys: Record<string, number> = {
                ArrowLeft: v - snap,
                ArrowRight: v + snap,
                ArrowUp: v + snap,
                ArrowDown: v - snap,
                Home: 0,
                End: 1440
              };
              if (e.key in keys) {
                e.preventDefault();
                change(i, keys[e.key]);
              }
            }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                const b = track.current!.getBoundingClientRect();
                change(i, (1440 * (e.clientX - b.left)) / b.width);
              }
            }}
            style={{
              position: 'absolute',
              left: i ? 'var(--end)' : 'var(--start)',
              transform: i ? 'translateX(-12%)' : 'translateX(-88%)',
              top: -4,
              bottom: -4,
              border: 0,
              borderRadius: 9,
              color: '#303344',
              background: 'white',
              width: 20,
              padding: 0,
              cursor: 'ew-resize',
              touchAction: 'none',
              boxShadow: '0 2px 8px #0005'
            }}
          >
            Ⅱ
          </button>
        ))}
      </div>
      <div style={{ ...row, font: '11px monospace', opacity: 0.75 }}>
        {['00', '06', '12', '18', '24'].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}
