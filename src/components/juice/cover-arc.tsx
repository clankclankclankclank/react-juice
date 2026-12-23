'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export interface Cover {
  title: string;
  src: string;
  subtitle?: string;
}
export default function CoverArc({
  items,
  bend = 32,
  onIndexChange,
  index
}: {
  items: readonly Cover[];
  bend?: number;
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; time: number; last: number; velocity: number } | null>(null);
  const [internal, set] = useState(0),
    [shift, move] = useState(0);
  const clamp = (i: number) => Math.max(0, Math.min(items.length - 1, i));
  const active = clamp(index ?? internal),
    target = active + shift;
  function select(i: number) {
    const n = clamp(i);
    set(n);
    if (n !== active) onIndexChange?.(n);
  }
  const position = useRef({ x: active, v: 0 });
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

    root.current!.querySelectorAll<HTMLElement>('button[data-cover]').forEach((el, i) => {
      const d = i - x,
        a = Math.abs(d),
        side = Math.tanh(d * 1.35);
      el.style.transform =
        'translateX(' +
        (side * 61 + d * 22) +
        '%) translateY(' +
        Math.min(24, a * 6) +
        '%) rotateY(' +
        -side * bend +
        'deg) rotateZ(' +
        side * 4 +
        'deg) scale(' +
        (1 - 0.24 * Math.abs(side)) +
        ')';
      el.style.zIndex = String(1000 - Math.round(a * 100));
      el.style.filter = 'brightness(' + (1 - 0.47 * Math.abs(side)) + ')';
      el.style.opacity = String(Math.max(0, Math.min(1, 4 - a)));
    });

    return !done;
  });

  if (!items.length) return <div hidden ref={root} />;
  return (
    <div
      ref={root}
      role="region"
      aria-label="Cover browser"
      style={{ width: '100%', maxWidth: 720, textAlign: 'center' }}
      onKeyDown={(e) => {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
          select(
            e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : active + (e.key === 'ArrowRight' ? 1 : -1)
          );
        }
      }}
    >
      <div
        style={{
          height: 'clamp(138px,42cqi,min(300px,76cqb))',
          position: 'relative',
          perspective: 900,
          touchAction: 'pan-y',
          userSelect: 'none',
          overflow: 'clip'
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = { x: e.clientX, last: e.clientX, time: e.timeStamp, velocity: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (Math.abs(d.x - e.clientX) > 5) e.currentTarget.setPointerCapture(e.pointerId);
          d.velocity = (d.last - e.clientX) / Math.max(8, e.timeStamp - d.time);
          d.time = e.timeStamp;
          d.last = e.clientX;
          move(clamp(active + (d.x - e.clientX) / (e.currentTarget.clientWidth * 0.32)) - active);
        }}
        onPointerCancel={() => {
          drag.current = null;
          move(0);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d && e.currentTarget.hasPointerCapture(e.pointerId))
            select(
              Math.round(active + shift + (e.timeStamp - d.time < 90 ? Math.max(-1, Math.min(1, d.velocity * 0.6)) : 0))
            );
          drag.current = null;
          move(0);
        }}
      >
        {items.map((item, i) => (
          <button
            type="button"
            key={i}
            data-cover=""
            aria-label={item.title}
            aria-pressed={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => select(i)}
            style={{
              position: 'absolute',
              inset: '5% auto auto 50%',
              translate: '-50% 0',
              height: '82%',
              width: 'auto',
              aspectRatio: '4 / 5',
              margin: 'auto',
              padding: 0,
              cursor: 'grab',
              borderRadius: 'var(--radius,14px)',
              border: '1px solid #ffffff44',
              background: '#181818',
              overflow: 'hidden',
              boxShadow: '0 10px 22px #0005'
            }}
          >
            <img
              draggable={false}
              alt=""
              src={item.src}
              style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
            />
            <span
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(115deg,#fff4,transparent 45%,#0003)'
              }}
            />
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'center' }}>
        {[-1, 0, 1].map((d) =>
          d === 0 ? (
            <div key={d} aria-live="polite" style={{ minWidth: '42%' }}>
              <strong>{items[active].title}</strong>
              <div style={{ fontSize: 13, opacity: 0.7 }}>
                {items[active].subtitle ?? active + 1 + ' / ' + items.length}
              </div>
            </div>
          ) : (
            <button
              key={d}
              type="button"
              aria-label={d === 1 ? 'Next' : 'Previous'}
              disabled={active + d !== clamp(active + d)}
              onClick={() => select(active + d)}
              style={{
                border: '1px solid var(--border,#8885)',
                borderRadius: '50%',
                background: 'var(--card,Canvas)',
                color: 'inherit',
                width: 38,
                height: 38,
                cursor: 'pointer'
              }}
            >
              {d === 1 ? '→' : '←'}
            </button>
          )
        )}
      </div>
    </div>
  );
}
