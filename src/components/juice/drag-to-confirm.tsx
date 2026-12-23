'use client';
import { useRef, useState, type PointerEvent } from 'react';
export default function DragToConfirm({
  threshold = 96,
  onConfirm,
}: {
  threshold?: number;
  onConfirm?: () => void;
}) {
  const [value, set] = useState(0);
  const [done, finish] = useState(false);
  const [dragging, drag] = useState(false);
  const start = useRef(0);
  const limit = Math.min(100, Math.max(1, threshold));
  function progress(e: PointerEvent<HTMLButtonElement>) {
    const travel = e.currentTarget.parentElement!.clientWidth - e.currentTarget.offsetWidth;
    return Math.max(0, Math.min(100, (100 * (e.clientX - start.current)) / Math.max(1, travel)));
  }
  function release(v: number) {
    drag(false);
    set(0);
    if (v >= limit && !done) {
      finish(true);
      onConfirm?.();
    }
  }
  return (
    <div className="rp-drag-to-confirm">
      <style>{styles}</style>
      <div className="rp-track" data-drag={dragging} data-done={done}>
        {done ? (
          <button type="button" className="rp-reset" onClick={() => finish(false)}>
            Confirmed · Reset
          </button>
        ) : (
          <>
            <span style={{ opacity: Math.max(0, 1 - value / 55) }}>Slide to confirm</span>
            <svg
              className="rp-end"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d={value >= limit ? 'M4 12l5 5L20 6' : 'M6 6l6 6-6 6m7-12 6 6-6 6'} />
            </svg>
            <button
              type="button"
              className="rp-latch"
              role="slider"
              aria-label="Slide to confirm"
              aria-valuenow={Math.round(value)}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ left: value + '%', translate: -value + '% 0' }}
              onKeyDown={(e) => {
                if (e.key === 'End') {
                  e.preventDefault();
                  release(100);
                }
                if (
                  ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'Escape'].includes(e.key)
                ) {
                  e.preventDefault();
                  const v =
                    e.key === 'Home' || e.key === 'Escape'
                      ? 0
                      : Math.max(
                          0,
                          Math.min(100, value + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 5 : -5)),
                        );
                  if (v >= limit) release(v);
                  else set(v);
                }
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                start.current = e.clientX;
                drag(true);
                set(0);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) set(progress(e));
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) release(progress(e));
              }}
              onLostPointerCapture={() => {
                drag(false);
                set(0);
              }}
            >
              <svg
                width="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={value >= limit ? 'M4 12l5 5L20 6' : 'M4 12h16m-7-7 7 7-7 7'} />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const styles = `
.rp-drag-to-confirm {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --edge: var(--border, #8884);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  box-sizing: border-box;
  width: min(90%, 360px);
  padding: 6px;
  border-radius: 40px;
  overflow: hidden;
  background: var(--paper);
  border: 1px solid var(--edge);
  box-shadow: inset 0 2px 4px #0002;
}
.rp-drag-to-confirm button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-drag-to-confirm :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-drag-to-confirm .rp-track {
  height: 52px;
  position: relative;
  display: grid;
  place-items: center;
  user-select: none;
}
.rp-drag-to-confirm span {
  font-size: clamp(12px, 5cqw, 17px);
  font-weight: 530;
  padding-left: 10px;
}
.rp-drag-to-confirm .rp-end {
  position: absolute;
  right: 5%;
  width: 21px;
  opacity: 0.54;
}
.rp-drag-to-confirm .rp-latch {
  width: 52px;
  height: 52px;
  cursor: grab;
  touch-action: none;
  position: absolute;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(#ffffff42, transparent), var(--accent);
  box-shadow:
    0 3px 8px #0003,
    inset 0 1px 1px #fff8;
  color: var(--primary-foreground, #fff);
  transition:
    left 0.46s cubic-bezier(0.22, 0.82, 0.2, 1),
    translate 0.46s cubic-bezier(0.22, 0.82, 0.2, 1);
}
.rp-drag-to-confirm .rp-latch::before {
  content: '';
  position: absolute;
  right: 50%;
  width: 100cqw;
  height: 100%;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 44%, transparent));
  z-index: -1;
}
.rp-drag-to-confirm [data-drag='true'] .rp-latch {
  transition: none;
  cursor: grabbing;
}
.rp-drag-to-confirm .rp-reset {
  width: 100%;
  height: 100%;
  border-radius: 40px;
  background: var(--accent);
  color: var(--primary-foreground, white);
  font-weight: 600;
  animation: rp-unlock 0.38s ease-out;
}
@keyframes rp-unlock {
  from {
    clip-path: inset(0 0 0 80% round 30px);
  }
  to {
    clip-path: inset(0 round 30px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-drag-to-confirm *,
  .rp-drag-to-confirm *::before,
  .rp-drag-to-confirm *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
