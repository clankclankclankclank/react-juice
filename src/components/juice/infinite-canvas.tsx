'use client';
import { useState, useRef, useEffect } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
export interface Slide {
  src: string;
  alt: string;
}
export default function InfiniteCanvas({
  size = 120,
  images = [],
}: {
  size?: number;
  images?: Slide[];
}) {
  const [zoom, scale] = useState(1);
  const [view, resize] = useState([0, 0]);
  const [origin, set] = useState([0, 0]);
  const board = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  // Keep the camera in tile units so zoom stays centred on the same point.
  const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0, last: 0, px: 0, py: 0, held: false });
  const tile = Math.max(64, size * zoom);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => resize([e.contentRect.width, e.contentRect.height]));
    watch.observe(board.current!);
    return () => watch.disconnect();
  }, []);
  const wake = useOnscreenFrame(board, (_, dt, still) => {
    const p = pos.current;
    if (still) p.vx = p.vy = 0;
    if (!p.held) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-6 * dt);
      p.vy *= Math.exp(-6 * dt);
    }
    const x = Math.round(-p.x),
      y = Math.round(-p.y);
    if (x !== origin[0] || y !== origin[1]) set([x, y]);
    layer.current!.style.transform = 'translate3d(' + p.x * tile + 'px,' + p.y * tile + 'px,0)';
    return !p.held && Math.hypot(p.vx, p.vy) > 0.015;
  });
  const cols = Math.ceil(view[0] / tile / 2) + 1;
  const rows = Math.ceil(view[1] / tile / 2) + 1;
  return (
    <div className="rp-infinite-canvas">
      <style>{styles}</style>
      <div
        className="rp-board"
        ref={board}
        tabIndex={0}
        role="group"
        aria-label="Pan gallery with arrow keys"
        onKeyDown={(e) => {
          const p = pos.current;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            p.vx = p.vy = 0;
            p.x += e.key === 'ArrowRight' ? 0.5 : e.key === 'ArrowLeft' ? -0.5 : 0;
            p.y += e.key === 'ArrowDown' ? 0.5 : e.key === 'ArrowUp' ? -0.5 : 0;
            wake();
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          Object.assign(pos.current, {
            held: true,
            vx: 0,
            vy: 0,
            px: e.clientX,
            py: e.clientY,
            last: e.timeStamp,
          });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const p = pos.current,
            dt = Math.max(10, e.timeStamp - p.last) / 1000;
          const dx = (e.clientX - p.px) / tile,
            dy = (e.clientY - p.py) / tile;
          p.x += dx;
          p.y += dy;
          p.last = e.timeStamp;
          p.px = e.clientX;
          p.py = e.clientY;
          p.vx = Math.min(12, Math.max(-12, dx / dt));
          p.vy = Math.min(12, Math.max(-12, dy / dt));
          wake();
        }}
        onPointerCancel={() => {
          pos.current.vx = pos.current.vy = 0;
        }}
        onLostPointerCapture={(e) => {
          const p = pos.current;
          p.held = false;
          if (e.timeStamp - p.last > 90) p.vx = p.vy = 0;
          wake();
        }}
      >
        <div ref={layer} className="rp-plane">
          {images.length > 0 &&
            Array.from({ length: (2 * cols + 1) * (2 * rows + 1) }, (_, j) => {
              const x = origin[0] + (j % (cols * 2 + 1)) - cols,
                y = origin[1] + Math.floor(j / (cols * 2 + 1)) - rows;
              const index = (((x + y * 3) % images.length) + images.length) % images.length;
              const shift = (Math.abs(y) % 2) * 0.45;
              return (
                <img
                  key={x + ':' + y}
                  src={images[index].src}
                  alt={images[index].alt}
                  draggable={false}
                  style={{
                    width: tile * 0.78,
                    height: tile * 0.94,
                    left: tile * (x + shift),
                    top: tile * y,
                    rotate: Math.sin(x * 163 + y * 47) * 7 + 'deg',
                  }}
                />
              );
            })}
        </div>
      </div>
      <div className="rp-zoom">
        <button type="button" aria-label="Zoom out" onClick={() => scale(Math.max(0.8, zoom - 0.2))}>
          −
        </button>
        <input
          type="range"
          aria-label="Zoom"
          min=".8"
          max="2"
          step=".05"
          value={zoom}
          onChange={(e) => scale(+e.target.value)}
        />
        <button type="button" aria-label="Zoom in" onClick={() => scale(Math.min(2, zoom + 0.2))}>
          +
        </button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={() => {
            Object.assign(pos.current, { x: 0, y: 0, vx: 0, vy: 0 });
            scale(1);
            wake();
          }}
        >
          {Math.round(zoom * 100)}%
        </button>
      </div>
    </div>
  );
}

const styles = `
.rp-infinite-canvas {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --edge: var(--border, #8884);
  --curve: var(--radius, 14px);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(100%, 890px);
  position: relative;
}
.rp-infinite-canvas button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-infinite-canvas :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-infinite-canvas .rp-board {
  height: clamp(212px, 67cqw, 470px);
  overflow: hidden;
  position: relative;
  background:
    radial-gradient(#8885 1px, transparent 1px) center/15px 15px,
    var(--background, Canvas);
  border-radius: var(--curve);
  touch-action: none;
  cursor: grab;
  user-select: none;
}
.rp-infinite-canvas .rp-board:active {
  cursor: grabbing;
}
.rp-infinite-canvas .rp-plane {
  position: absolute;
  top: 48%;
  left: 50%;
  pointer-events: none;
}
.rp-infinite-canvas img {
  position: absolute;
  box-sizing: border-box;
  object-fit: cover;
  object-position: 50% 15%;
  translate: -50% -50%;
  border: 4px solid #fcf8ef;
  border-bottom-width: 10px;
  box-shadow:
    0 6px 13px #0004,
    0 1px 3px #0004;
  border-radius: 2px;
}
.rp-infinite-canvas .rp-zoom {
  position: absolute;
  bottom: 10px;
  left: 50%;
  translate: -50% 0;
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--paper);
  border-radius: 30px;
  padding: 4px 10px;
  border: 1px solid var(--edge);
  box-shadow: 0 4px 15px #0003;
}
.rp-infinite-canvas button {
  font-size: 22px;
  width: 31px;
  line-height: 30px;
}
.rp-infinite-canvas button:last-child {
  font: 12px monospace;
  width: 44px;
}
.rp-infinite-canvas input {
  width: min(25cqw, 105px);
  margin: 0;
  accent-color: var(--accent);
  cursor: ew-resize;
}
@media (prefers-reduced-motion: reduce) {
  .rp-infinite-canvas *,
  .rp-infinite-canvas *::before,
  .rp-infinite-canvas *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
