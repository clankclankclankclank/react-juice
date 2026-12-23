'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SandTimerProps {
  /** Name read out by screen readers. */
  label?: string;
  /** Height in pixels. */
  size?: number;
  /** Time for the sand to run out, in seconds. */
  duration?: number;
  /** Turns over and starts again when it runs out. */
  loop?: boolean;
  /** Real progress from 0 to 1. The sand keeps up with it instead of the clock. */
  progress?: number;
  /** Called when the last grain lands. With loop on, called each time around. */
  onDone?: () => void;
  /** Sand color. */
  color?: string;
  /** Glass color. */
  glass?: string;
  className?: string;
  style?: CSSProperties;
}

const COLS = 23;
const ROWS = 37;
const NECK = 18;
const TICK = 1 / 45;
const TURN = 0.7;

const half = (row: number) => {
  const away = Math.abs(row - NECK);
  return away > NECK - 2 ? -1 : Math.min(9, Math.round(away * 0.95));
};
const open = (col: number, row: number) => Math.abs(col - 11) <= half(row);

/** A full top bulb. Sand is stored as 1 to 3, one number for each shade. */
function fill() {
  const grid = new Uint8Array(COLS * ROWS);
  for (let row = 6; row < NECK; row++) for (let col = 0; col < COLS; col++) if (open(col, row)) grid[row * COLS + col] = 1 + ((col * 7 + row * 13) % 3);
  return grid;
}
const GRAINS = fill().filter(Boolean).length;

/** An hourglass made of pixels. Every grain falls, piles up and slides on its own. */
export default function SandTimer({
  label = 'Loading',
  size = 240,
  duration = 6,
  loop = true,
  progress,
  onDone,
  color = 'var(--primary, #4f8dff)',
  glass = 'var(--muted-foreground, #888)',
  className,
  style
}: SandTimerProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sand = useRef({ grid: null as Uint8Array | null, spare: 0, clock: 0, passed: 0, turn: 0, done: false });
  const finished = useRef(onDone);
  useEffect(() => {
    finished.current = onDone;
  });

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const s = sand.current;
    s.grid ??= fill();
    const part = progress === undefined ? s.clock / Math.max(duration, 0.2) : progress;
    // Going back to the start, such as for a new upload, fills the top again.
    if (progress !== undefined && Math.floor(progress * GRAINS) < s.passed - 2) Object.assign(s, { grid: fill(), passed: 0, done: false });

    let settled = true;
    const tick = () => {
      const grid = s.grid!;
      settled = true;
      const allowed = Math.floor(Math.min(1, Math.max(0, part)) * GRAINS);
      for (let row = ROWS - 2; row >= 0; row--) {
        // Alternating direction stops the pile from leaning to one side.
        const flip = Math.random() < 0.5;
        for (let i = 0; i < COLS; i++) {
          const col = flip ? COLS - 1 - i : i;
          const at = row * COLS + col;
          if (!grid[at]) continue;
          const side = Math.random() < 0.5 ? 1 : -1;
          for (const to of [col, col + side, col - side]) {
            const below = (row + 1) * COLS + to;
            if (!open(to, row + 1) || grid[below]) continue;
            // The neck lets sand through only as fast as time passes.
            if (row + 1 === NECK) {
              if (s.passed >= allowed) break;
              s.passed++;
            }
            grid[below] = grid[at];
            grid[at] = 0;
            settled = false;
            break;
          }
        }
      }
    };

    if (still) {
      // No falling sand, just the right amount in each half.
      s.grid = fill();
      s.passed = 0;
      const shown = progress ?? 0.5;
      const target = Math.floor(shown * GRAINS);
      let left = target;
      for (let row = 6; row < NECK && left; row++) for (let col = 0; col < COLS && left; col++) if (s.grid[row * COLS + col]) (s.grid[row * COLS + col] = 0), left--;
      left = target;
      for (let row = ROWS - 1; row > NECK && left; row--) for (let col = 0; col < COLS && left; col++) if (open(col, row)) (s.grid[row * COLS + col] = 1 + ((col * 7 + row * 13) % 3)), left--;
    } else if (s.turn > 0) {
      s.turn -= delta;
      if (s.turn <= 0) {
        // Upside down is the same as reading the grid backwards.
        s.grid = s.grid.slice().reverse();
        Object.assign(s, { turn: 0, clock: 0, passed: 0, done: false });
      }
    } else {
      s.clock += delta;
      s.spare = Math.min(s.spare + delta, 0.1);
      settled = false;
      while (s.spare >= TICK) {
        s.spare -= TICK;
        tick();
      }
      if (!s.done && s.passed >= GRAINS && settled) {
        s.done = true;
        finished.current?.();
        if (loop && progress === undefined) s.turn = TURN;
      }
    }

    const dpr = Math.min(devicePixelRatio, 3);
    // Whole device pixels per cell keep every grain perfectly square.
    const cell = Math.max(1, Math.round((size * dpr) / ROWS));
    if (surface.width !== COLS * cell) surface.width = COLS * cell;
    if (surface.height !== ROWS * cell) surface.height = ROWS * cell;
    const css = getComputedStyle(surface);
    context.clearRect(0, 0, surface.width, surface.height);
    const gap = cell > 3 ? Math.max(1, Math.round(cell * 0.14)) : 0;
    const dot = (col: number, row: number) => context.fillRect(col * cell, row * cell, cell - gap, cell - gap);
    context.fillStyle = css.outlineColor;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (row === 1 || row === ROWS - 2) {
          if (Math.abs(col - 11) <= 11) dot(col, row);
        } else if (!open(col, row) && (open(col - 1, row) || open(col + 1, row) || (open(col, row - 1) && row < NECK) || (open(col, row + 1) && row > NECK))) dot(col, row);
      }
    }
    context.fillStyle = css.color;
    for (const tone of [1, 2, 3]) {
      context.globalAlpha = 0.62 + tone * 0.126;
      for (let at = 0; at < s.grid.length; at++) if (s.grid[at] === tone) dot(at % COLS, Math.floor(at / COLS));
    }
    context.globalAlpha = 1;
    const t = 1 - s.turn / TURN;
    surface.style.transform = s.turn > 0 ? `rotate(${(180 * (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)).toFixed(2)}deg)` : '';
    return s.turn > 0 || !s.done || !settled;
  });

  return (
    <div
      ref={root}
      role={progress === undefined ? 'status' : 'progressbar'}
      aria-label={label}
      {...(progress !== undefined && { 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(Math.min(1, Math.max(0, progress)) * 100) })}
      className={className}
      style={{ display: 'inline-block', height: size, aspectRatio: `${COLS} / ${ROWS}`, ...style }}
    >
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the glass color for the canvas.
        style={{ display: 'block', width: '100%', height: '100%', imageRendering: 'pixelated', color, outline: `0 solid ${glass}` }}
      />
    </div>
  );
}
