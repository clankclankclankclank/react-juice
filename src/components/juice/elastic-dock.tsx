'use client';
import { useRef, useState } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

const apps = ['Photos', 'Sketch', 'Music', 'Mail', 'Compass'];
const paths = [
  'M3 17l6-7 5 5 3-3 4 5M15 7a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3',
  'M4 16L16 4q2-2 4 0t0 4L8 20l-6 2zM14 6l4 4M4 16l4 4',
  'M9 17V6l12-3v12M9 10l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  'M4 5h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M3 7l9 7 9-7',
  'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M8 16l2-6 6-2-2 6z',
];
const enamel = ['#fd6b23', '#9150fb', '#ed305f', '#1982ff', '#10a78c'];
export default function ElasticDock({
  zoom = 1.6,
  items = apps,
  onSelect,
}: {
  zoom?: number;
  items?: string[];
  onSelect?: (index: number) => void;
}) {
  const [selected, select] = useState(0);
  const dock = useRef<HTMLDivElement>(null);
  const target = useRef(-10);
  const sizes = useRef<number[]>([]);
  const wake = useOnscreenFrame(dock, (_, dt, still) => {
    const buttons = Array.from(dock.current!.querySelectorAll('button'));
    let moving = false;
    const magnification = buttons.map((_, j) => {
      const goal = still
        ? 0
        : (Math.min(2, Math.max(1, zoom)) - 1) * Math.exp(-((j - target.current) ** 2) * 1.3);
      const current = sizes.current[j] ?? 0;
      const near = Math.abs(goal - current) < 0.001;
      if (!near) moving = true;
      return near ? goal : current + (goal - current) * (1 - Math.exp(-20 * dt));
    });
    sizes.current = magnification;
    // The hit areas never move. Shift just the artwork to make space for its neighbours.
    let shift = -magnification.reduce((a, b) => a + b, 0) / 2;
    buttons.forEach((button, j) => {
      const z = magnification[j];
      button.style.setProperty(
        '--lift',
        'translate(' + (shift + z / 2) * 100 + '%,' + -z * 64 + '%) scale(' + (1 + z) + ')',
      );
      shift += z;
    });
    return moving;
  });
  function aim(n: number) {
    target.current = n;
    wake();
  }
  return (
    <div className="rp-elastic-dock">
      <style>{styles}</style>
      <div
        ref={dock}
        role="group"
        aria-label="Dock"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          aim(((e.clientX - b.left) / b.width) * (items.length + 0.4) - 0.7);
        }}
        onPointerLeave={() => aim(-10)}
        onPointerCancel={() => aim(-10)}
      >
        {items.map((s, j) => (
          <button
            key={j}
            type="button"
            aria-label={s}
            aria-pressed={selected === j}
            onFocus={() => aim(j)}
            onBlur={() => aim(-10)}
            onClick={() => {
              select(j);
              onSelect?.(j);
            }}
          >
            <span style={{ backgroundColor: enamel[j % 5] }}>
              {items === apps ? (
                <svg
                  width="58%"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d={paths[j]} />
                </svg>
              ) : (
                s
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles = `
.rp-elastic-dock {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --curve: var(--radius, 14px);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: min(100%, 520px);
  padding-block: 36px 10px;
}
.rp-elastic-dock button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-elastic-dock :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-elastic-dock [role='group'] {
  display: flex;
  width: 76%;
  padding: 2.6cqw;
  gap: 1.8cqw;
  border-radius: calc(var(--curve) + 3cqw);
  background: linear-gradient(160deg, #8883, #8881), var(--paper);
  border: 1px solid #9994;
  box-shadow:
    inset 0 1px #fff2,
    0 10px 26px #0002;
}
.rp-elastic-dock button {
  flex: 1;
  min-width: 0;
  position: relative;
  aspect-ratio: 1;
}
.rp-elastic-dock span {
  display: grid;
  place-items: center;
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform: var(--lift);
  font-size: 5cqw;
  color: white;
  border-radius: clamp(4px, var(--curve), 30%);
  background-image: linear-gradient(#ffffff55, transparent 65%, #0002);
  box-shadow:
    inset 0 1px 1px #fffa,
    inset 0 -1px 2px #0003,
    0 4px 8px #0003;
  transition: scale 0.2s;
}
.rp-elastic-dock button:active span {
  scale: 0.88;
}
.rp-elastic-dock button[aria-pressed='true']:after {
  content: '';
  position: absolute;
  bottom: -1.9cqw;
  left: calc(50% - 0.5cqw);
  width: 1cqw;
  height: 1cqw;
  border-radius: 50%;
  background: var(--ink);
  animation: rp-dock-dot 0.4s ease-out;
}
@keyframes rp-dock-dot {
  from {
    scale: 2;
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-elastic-dock *,
  .rp-elastic-dock *::before,
  .rp-elastic-dock *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
