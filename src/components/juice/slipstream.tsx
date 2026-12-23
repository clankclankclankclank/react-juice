'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SlipstreamProps extends ComponentProps<'div'> {
  /** Direction of the current in degrees. 0 flows right, 90 flows down. */
  angle?: number;
  /** Speed of the current in pixels per second. */
  speed?: number;
  /** How many streaks to draw. 1 is the default amount. */
  density?: number;
  /** How much the current wanders on its own, from 0 to 1. */
  turbulence?: number;
  /** Length of each streak, from 0 to 1. */
  trail?: number;
  /** Space the current leaves around each obstacle, in pixels. */
  clearance?: number;
  /** Lets the pointer part the current too. */
  pointer?: boolean;
  /** Main streak color. */
  color?: string;
  /** Color of streaks squeezed past an obstacle. */
  accent?: string;
}

interface Obstacle { x: number; y: number; halfW: number; halfH: number; radius: number }

const CELL = 14;
const POINTS = 64;
const BANDS = 8;
const STEP = 1 / 60;

const distance = (o: Obstacle, x: number, y: number) => {
  const dx = Math.abs(x - o.x) - o.halfW + o.radius;
  const dy = Math.abs(y - o.y) - o.halfH + o.radius;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - o.radius;
};

/**
 * A current that bends around the page. Mark any descendant with `data-obstacle` and the streaks
 * flow past it, even while it moves.
 */
export default function Slipstream({
  angle = 0,
  speed = 90,
  density = 1,
  turbulence = 0.5,
  trail = 0.7,
  clearance = 60,
  pointer = true,
  color = 'var(--muted-foreground, #8a8a8a)',
  accent = 'var(--primary, #4f8dff)',
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: SlipstreamProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef({ x: 0, y: 0, size: 0, inside: false });
  const flow = useRef({
    count: 0, clock: 0, spare: 0, field: new Float32Array(0),
    heads: new Float32Array(0), history: new Float32Array(0), age: new Float32Array(0), quick: new Float32Array(0)
  });

  useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!element || !surface || !context) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr) || surface.height !== Math.round(height * dpr)) {
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
    }

    const box = surface.getBoundingClientRect();
    const obstacles: Obstacle[] = Array.from(element.querySelectorAll<HTMLElement>('[data-obstacle]'), item => {
      const rect = item.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0;
      return {
        x: rect.left - box.left + rect.width / 2,
        y: rect.top - box.top + rect.height / 2,
        halfW: rect.width / 2,
        halfH: rect.height / 2,
        radius: Math.min(radius, rect.width / 2, rect.height / 2)
      };
    });
    const hand = cursor.current;
    hand.size += ((hand.inside && pointer ? 34 : 0) - hand.size) * (still ? 1 : 1 - Math.exp(-delta * 7));
    if (hand.size > 1) obstacles.push({ x: hand.x, y: hand.y, halfW: hand.size, halfH: hand.size, radius: hand.size });

    const state = flow.current;
    const heading = (angle * Math.PI) / 180;
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    // Height of the stream function. Its slope is the velocity, so the flow never piles up or thins out.
    const calm = (x: number, y: number) => {
      const t = state.clock;
      const along = x * cos + y * sin;
      const across = y * cos - x * sin;
      const wander = Math.sin(along * 0.0061 + t * 0.31) * 46 + Math.sin(along * 0.0113 - across * 0.0082 - t * 0.23) * 26 + Math.sin(across * 0.017 + along * 0.004 + t * 0.4) * 12;
      return across + wander * turbulence;
    };
    const cols = Math.ceil(width / CELL) + 2;
    const rows = Math.ceil(height / CELL) + 2;
    if (state.field.length !== cols * rows) state.field = new Float32Array(cols * rows);
    const field = state.field;

    const chart = () => {
      const centers = obstacles.map(o => calm(o.x, o.y));
      const reaches = obstacles.map(o => Math.max(clearance, (Math.abs(o.halfH * cos) + Math.abs(o.halfW * sin)) * 0.9));
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * CELL;
          const y = row * CELL;
          let level = calm(x, y);
          for (let i = 0; i < obstacles.length; i++) {
            const near = distance(obstacles[i], x, y) / reaches[i];
            if (near >= 1) continue;
            const r = Math.max(near, 0);
            // Levelling the field at an obstacle's edge leaves nothing flowing through it.
            level = centers[i] + (level - centers[i]) * r * (1.875 - r * r * (1.25 - 0.375 * r * r));
          }
          field[row * cols + col] = level;
        }
      }
    };

    const count = Math.min(2200, Math.round((width * height * density) / 620));
    const spawn = (i: number) => {
      // Streaks that leave come back in on the far side, which keeps the upstream edge full.
      const left = state.heads[i * 2] < 0 || state.heads[i * 2] > width;
      const over = state.heads[i * 2 + 1] < 0 || state.heads[i * 2 + 1] > height;
      const x = left ? (state.heads[i * 2] < 0 ? width - 1 : 1) : Math.random() * width;
      const y = over ? (state.heads[i * 2 + 1] < 0 ? height - 1 : 1) : Math.random() * height;
      state.heads[i * 2] = x;
      state.heads[i * 2 + 1] = y;
      state.age[i] = 1.5 + Math.random() * 4;
      for (let p = 0; p < POINTS; p++) {
        state.history[(i * POINTS + p) * 2] = x;
        state.history[(i * POINTS + p) * 2 + 1] = y;
      }
    };
    if (state.count !== count) {
      state.count = count;
      state.heads = new Float32Array(count * 2);
      state.history = new Float32Array(count * POINTS * 2);
      state.age = new Float32Array(count);
      state.quick = new Float32Array(count);
      for (let i = 0; i < count; i++) spawn(i);
    }

    const advance = () => {
      for (let i = 0; i < count; i++) {
        let x = state.heads[i * 2];
        let y = state.heads[i * 2 + 1];
        state.age[i] -= STEP;
        if (state.age[i] > 0) {
          const gx = Math.min(Math.max(x / CELL, 0), cols - 2.001);
          const gy = Math.min(Math.max(y / CELL, 0), rows - 2.001);
          const at = Math.floor(gy) * cols + Math.floor(gx);
          const fx = gx % 1;
          const fy = gy % 1;
          const a = field[at], b = field[at + 1], c = field[at + cols], d = field[at + cols + 1];
          const vx = ((c - a) * (1 - fx) + (d - b) * fx) / CELL;
          const vy = -((b - a) * (1 - fy) + (d - c) * fy) / CELL;
          const pace = Math.hypot(vx, vy);
          state.quick[i] += (pace - state.quick[i]) * 0.08;
          // Squeezed streaks speed up, but not so much that they turn into jets.
          const limit = pace > 1.9 ? 1.9 / pace : 1;
          x += vx * limit * speed * STEP;
          y += vy * limit * speed * STEP;
          state.heads[i * 2] = x;
          state.heads[i * 2 + 1] = y;
          if (pace < 0.06 || x < 0 || y < 0 || x > width || y > height) state.age[i] = 0;
        } else if (state.age[i] < -POINTS * STEP) {
          // The tail has caught up with the head, so the streak is gone and can start again.
          spawn(i);
          continue;
        }
        const start = i * POINTS * 2;
        state.history.copyWithin(start + 2, start, start + POINTS * 2 - 2);
        state.history[start] = x;
        state.history[start + 1] = y;
      }
    };

    state.clock += still ? 0 : delta;
    chart();
    state.spare = still ? STEP * POINTS * 2 : state.spare + delta;
    while (state.spare >= STEP) {
      advance();
      state.spare -= STEP;
    }

    const css = getComputedStyle(surface);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const length = Math.max(BANDS, Math.round(POINTS * Math.min(Math.max(trail, 0.1), 1)));
    for (const fast of [false, true]) {
      context.strokeStyle = fast ? css.outlineColor : css.color;
      for (let band = 0; band < BANDS; band++) {
        const from = Math.floor((band * (length - 1)) / BANDS);
        const to = Math.floor(((band + 1) * (length - 1)) / BANDS);
        const strength = 1 - band / BANDS;
        context.globalAlpha = strength * (fast ? 1 : 0.6);
        context.lineWidth = 0.6 + strength * (fast ? 1.4 : 0.8);
        context.beginPath();
        for (let i = 0; i < count; i++) {
          if (state.quick[i] > 1.22 !== fast) continue;
          const start = (i * POINTS + from) * 2;
          context.moveTo(state.history[start], state.history[start + 1]);
          for (let p = from + 1; p <= to; p++) context.lineTo(state.history[(i * POINTS + p) * 2], state.history[(i * POINTS + p) * 2 + 1]);
        }
        context.stroke();
      }
    }
    return true;
  });

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = canvas.current!.getBoundingClientRect();
    Object.assign(cursor.current, { x: event.clientX - box.left, y: event.clientY - box.top, inside: true });
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    cursor.current.inside = false;
    onPointerLeave?.(event);
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', ...style }} onPointerMove={move} onPointerLeave={leave}>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the accent color for the canvas.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: `0 solid ${accent}` }}
      />
      {children}
    </div>
  );
}
