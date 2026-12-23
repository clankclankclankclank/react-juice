'use client';
import { useRef } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
export default function VariablePulse({
  reach = 4,
  text = 'Magnetic',
  drift = true,
}: {
  reach?: number;
  text?: string;
  drift?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const wave = useRef({ t: 0, x: 0.5, target: null as number | null });
  const wake = useOnscreenFrame(ref, (_, dt, still) => {
    const p = wave.current;
    p.t += dt;
    const goal = still ? 0.5 : (p.target ?? 0.5 + (drift ? 0.46 * Math.sin(p.t * 1.55) : 0));
    p.x = still ? goal : p.x + (goal - p.x) * (1 - Math.exp(-16 * dt));
    const glyphs = ref.current!.querySelectorAll<HTMLElement>('[data-glyph]');
    glyphs.forEach((el, j) => {
      const d = (j + 0.5 - p.x * glyphs.length) / Math.max(0.1, reach);
      const power = Math.exp(-3 * d * d);
      el.style.fontWeight = String(300 + 500 * power);
      el.style.color = 'color-mix(in srgb,var(--accent) ' + power * 100 + '%,var(--ink))';
      el.style.transform = 'translateY(' + -power * 9 + '%) scaleY(' + (1 + power * 0.32) + ')';
      el.style.webkitTextStrokeWidth = 0.009 * power + 'em';
    });
    return !still && ((drift && p.target === null) || Math.abs(goal - p.x) > 0.001);
  });
  const letters = Array.from(text);
  return (
    <div className="rp-variable-pulse" ref={ref}>
      <style>{styles}</style>
      <div
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          wave.current.target = (e.clientX - b.left) / b.width;
          wake();
        }}
        onPointerLeave={() => {
          wave.current.target = null;
          wake();
        }}
        style={{ fontSize: Math.min(26, 152 / Math.max(1, letters.length)) + 'cqw' }}
      >
        <span className="rp-pulse-label">{text}</span>
        {letters.map((s, j) => (
          <span key={j} aria-hidden="true" data-glyph={s}>
            <b>{s}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

const styles = `
.rp-variable-pulse {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(90%, 760px);
}

.rp-variable-pulse > div {
  font-family: 'Funnel Display Variable', system-ui, sans-serif;
  line-height: 1.4;
  letter-spacing: -0.018em;
  display: flex;
  justify-content: center;
  touch-action: pan-y;
}
.rp-variable-pulse [data-glyph] {
  display: grid;
  white-space: pre;
  text-align: center;
}
.rp-variable-pulse b {
  grid-area: 1/1;
  font-weight: inherit;
}
.rp-variable-pulse [data-glyph]::before {
  content: attr(data-glyph);
  grid-area: 1/1;
  visibility: hidden;
  font-weight: 800;
  -webkit-text-stroke-width: 0;
}
.rp-variable-pulse .rp-pulse-label {
  position: absolute;
  clip-path: inset(50%);
  width: 1px;
  height: 1px;
  overflow: hidden;
}
@media (prefers-reduced-motion: reduce) {
  .rp-variable-pulse *,
  .rp-variable-pulse *::before,
  .rp-variable-pulse *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
