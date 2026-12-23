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

export default function HueFoundry({
  initialHue = 248,
  spread = 16,
  onSelect
}: {
  initialHue?: number;
  spread?: number;
  onSelect?: (css: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    needle = useRef<HTMLSpanElement>(null);
  const [hue, set] = useState(initialHue),
    [status, show] = useState('Pick a swatch');
  const angle = useRef(hue);
  function rotate(n: number) {
    set((n + 360) % 360);
    show('Pick a swatch');
  }
  function drag(x: number, y: number, b: DOMRect) {
    rotate(Math.round((Math.atan2(x - b.left - b.width / 2, b.top + b.height / 2 - y) * 180) / Math.PI));
  }
  useOnscreenFrame(root, (_, dt, still) => {
    const d = ((((hue - angle.current) % 360) + 540) % 360) - 180;
    angle.current += still ? d : d * (1 - Math.exp(-22 * dt));
    needle.current!.style.transform = 'rotate(' + angle.current + 'deg)';
    return Math.abs(d) > 0.05;
  });
  return (
    <div ref={root} style={{ ...panel, ...row }}>
      <button
        type="button"
        role="slider"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={hue}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 1;
          if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            rotate(
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? 359
                  : hue + (['ArrowRight', 'ArrowUp'].includes(e.key) ? step : -step)
            );
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            drag(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
        }}
        style={{
          background: 'conic-gradient(#ff4848,#fffa63,#52e87b,#68e3ff,#434bff,#f643ef,#ff4848)',
          borderRadius: '50%',
          position: 'relative',
          width: '42%',
          aspectRatio: '1',
          cursor: 'crosshair',
          border: 0,
          touchAction: 'none',
          padding: 0,
          color: 'inherit'
        }}
      >
        <span
          style={{
            position: 'absolute',
            inset: '15%',
            borderRadius: '50%',
            background: 'var(--card,Canvas)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 20
          }}
        >
          {hue}°
        </span>
        <span ref={needle} style={{ position: 'absolute', inset: 0 }}>
          <i
            style={{
              position: 'absolute',
              left: '42%',
              width: '16%',
              height: '16%',
              top: 0,
              border: '3px solid white',
              boxSizing: 'border-box',
              borderRadius: '50%',
              boxShadow: '0 1px 6px #0008'
            }}
          />
        </span>
      </button>
      <div style={{ width: '52%' }}>
        <b>Palette</b>
        <div style={{ display: 'flex', margin: '12px 0', height: 72, borderRadius: 12, overflow: 'hidden' }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const css = 'hsl(' + ((hue + spread * (i - 2) + 360) % 360) + ' 78% ' + (24 + i * 15) + '%)';
            return (
              <button
                type="button"
                key={i}
                aria-label={'Copy ' + css}
                title={css}
                style={{ background: css, flex: 1, minWidth: 0, border: 0, cursor: 'copy', outlineOffset: -4 }}
                onClick={async () => {
                  onSelect?.(css);
                  try {
                    await navigator.clipboard.writeText(css);
                    show('Copied ' + css);
                  } catch {
                    show(css);
                  }
                }}
              />
            );
          })}
        </div>
        <small role="status" style={{ fontSize: 12, userSelect: 'all' }}>
          {status}
        </small>
      </div>
    </div>
  );
}
