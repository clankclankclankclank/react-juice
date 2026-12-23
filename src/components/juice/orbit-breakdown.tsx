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

export interface Slice {
  label: string;
  value: number;
  color?: string;
}
export default function OrbitBreakdown({
  items,
  offset = 9,
  onChange
}: {
  items: readonly Slice[];
  offset?: number;
  onChange?: (item: Slice) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    share = useRef(0),
    levels = useRef<number[]>([]);
  const [saved, set] = useState(0),
    [hover, show] = useState(-1);
  const active = Math.min(items.length - 1, hover < 0 ? saved : hover);
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  let start = 0;
  const slices = items.map((item, i) => {
    const fraction = Math.max(0, item.value) / (total || 1),
      mid = (start + fraction / 2) * Math.PI * 2;
    const slice = { ...item, fraction, mid, start, color: item.color ?? 'hsl(' + (219 + i * 62) + ' 80% 63%)' };
    start += fraction;
    return slice;
  });
  const target = (slices[active]?.fraction ?? 0) * 100;
  useOnscreenFrame(root, (_, dt, still) => {
    const k = still ? 1 : 1 - Math.exp(-17 * dt);
    share.current += (target - share.current) * k;
    const readout = root.current!.querySelector('text');
    if (readout) readout.textContent = Math.round(share.current) + '%';
    let more = Math.abs(target - share.current) > 0.05;
    root.current!.querySelectorAll('circle[data-sector]').forEach((el, i) => {
      const goal = +(active === i),
        v = levels.current[i] ?? 0;
      const n = (levels.current[i] = v + (goal - v) * k);
      const a = slices[i].mid;
      el.setAttribute(
        'transform',
        'translate(' + Math.sin(a) * offset * n + ' ' + -Math.cos(a) * offset * n + ') rotate(-90 90 90)'
      );
      el.setAttribute('stroke-width', String(22 + 6 * n));
      el.setAttribute('opacity', String(0.6 + 0.4 * n));
      if (Math.abs(n - goal) > 0.002) more = true;
    });
    return more;
  });
  function pick(i: number) {
    set(i);
    onChange?.(items[i]);
  }
  return (
    <div ref={root} style={{ ...panel, ...row, padding: 12 }}>
      {!total ? (
        <span>No data</span>
      ) : (
        <>
          <svg
            viewBox="0 0 180 180"
            aria-hidden
            style={{ width: '49%', overflow: 'visible' }}
            onPointerLeave={() => show(-1)}
          >
            {slices.map(({ start, fraction, color }, i) => (
              <circle
                key={i}
                data-sector=""
                cx="90"
                cy="90"
                r="60"
                pathLength="1"
                fill="none"
                stroke={color}
                strokeDasharray={Math.max(0, fraction - Math.min(0.009, fraction * 0.12)) + ' 1'}
                strokeDashoffset={-start}
                style={{ cursor: 'pointer' }}
                onPointerEnter={() => show(i)}
                onClick={() => pick(i)}
              />
            ))}
            <text x="90" y="100" textAnchor="middle" fontSize="30" fontWeight="600" fill="currentColor" />
          </svg>
          <div
            style={{ width: '49%', maxHeight: 190, overflow: 'auto' }}
            onPointerLeave={() => show(-1)}
            onBlur={() => show(-1)}
          >
            {slices.map((item, i) => (
              <button
                type="button"
                aria-pressed={i === saved}
                onPointerEnter={() => show(i)}
                onFocus={() => show(i)}
                onClick={() => pick(i)}
                key={i}
                style={{
                  ...row,
                  width: '100%',
                  padding: '9px 6px',
                  border: 0,
                  borderRadius: 9,
                  background: i === active ? 'var(--raised,#8883)' : 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: 14
                }}
              >
                <i style={{ width: 9, height: 9, borderRadius: 9, background: item.color, flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: 'hidden', textAlign: 'left', textOverflow: 'ellipsis' }}>
                  {item.label}
                </span>
                <b>{item.value}</b>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
