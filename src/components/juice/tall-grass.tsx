'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { toRgb } from '@/lib/pixel-shader';

export interface TallGrassProps extends ComponentProps<'div'> {
  /** Color of the grass. */
  color?: string;
  /** Height of the grass in pixels. */
  height?: number;
  /** Amount of grass. 1 is the default. */
  density?: number;
  /** Strength of the wind. 0 is a still day. */
  wind?: number;
  /** Lets the pointer part the grass. */
  pointer?: boolean;
  /** Fireflies between the blades. They only show on dark pages. */
  fireflies?: boolean;
}

interface Blade { x: number; tall: number; wide: number; row: number; tone: number; lean: number; stiff: number; bend: number; spin: number }

const ROWS = 4;
const TONES = 3;

/** The same meadow on every visit, so it doesn't jump when the page re-renders. */
const pick = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** A meadow along the bottom of a section. Gusts roll through it and it parts around the pointer. */
export default function TallGrass({
  color = 'var(--primary, #2fd47a)',
  height = 230,
  density = 1,
  wind = 1,
  pointer = true,
  fireflies = true,
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: TallGrassProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef({ key: '', blades: [] as Blade[], clock: 10 });
  const hand = useRef({ x: 0, y: 0, vx: 0, inside: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const width = surface.clientWidth;
    const tall = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(tall * dpr)) surface.height = Math.round(tall * dpr);

    const state = field.current;
    const count = Math.min(3200, Math.round(width * 1.25 * density));
    const key = `${width}|${count}`;
    if (key !== state.key) {
      state.key = key;
      state.blades = Array.from({ length: count }, (_, i) => ({
        x: pick(i + 0.3) * (width + 60) - 30,
        tall: 0.5 + 0.5 * pick(i + 0.7),
        wide: 2.2 + 2.6 * pick(i + 1.1),
        row: i % ROWS,
        tone: Math.floor(pick(i + 1.9) * TONES),
        lean: (pick(i + 2.3) - 0.5) * 0.5,
        stiff: 26 + 34 * pick(i + 3.1),
        bend: 0,
        spin: 0
      }));
    }

    state.clock += delta;
    const t = state.clock;
    const h = hand.current;
    h.vx *= Math.exp(-delta * 5);
    const css = getComputedStyle(surface);
    const ink = toRgb(css.color);
    const page = toRgb(css.outlineColor);
    const dark = page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.5;
    const mix = (part: number, light = 0) =>
      `rgb(${ink.map((v, i) => Math.round(255 * Math.min(1, (page[i] + (v - page[i]) * part) * (1 - light) + light))).join(' ')})`;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, tall);
    const paths = Array.from({ length: ROWS * TONES }, () => new Path2D());
    let moving = false;
    for (const b of state.blades) {
      const near = b.row / (ROWS - 1);
      const length = height * b.tall * (1.06 - near * 0.42);
      const ground = tall + 6;
      // Gusts are long waves that travel across the meadow and swell now and then.
      const gust = 0.5 + 0.5 * Math.sin(b.x * 0.0042 - t * 0.95 + near * 0.5) * Math.sin(t * 0.23 + b.x * 0.0011);
      const flutter = Math.sin(t * 2.6 + b.x * 0.045 + b.lean * 9) * 0.05 + Math.sin(t * 1.3 + b.x * 0.013) * 0.06;
      let goal = still ? b.lean + 0.14 * wind : b.lean + wind * (0.62 * gust * gust + flutter);
      if (h.inside && pointer) {
        const dx = b.x - h.x;
        const reach = 95;
        const over = ground - length * 1.05 - h.y;
        if (Math.abs(dx) < reach && over < 40) {
          const push = (1 - Math.abs(dx) / reach) ** 1.5;
          goal += (dx < 0 ? -1 : 1) * push * 1.15 + Math.max(-0.7, Math.min(0.7, h.vx * 0.0012)) * push;
        }
      }
      if (still) b.bend = goal;
      else {
        b.spin += ((goal - b.bend) * b.stiff - b.spin * 5.2) * delta;
        b.bend += b.spin * delta;
      }
      moving ||= Math.abs(b.spin) > 0.004;
      const bend = Math.max(-1.5, Math.min(1.5, b.bend));
      const tipX = b.x + Math.sin(bend) * length;
      const tipY = ground - Math.cos(bend * 0.85) * length;
      const midX = b.x + Math.sin(bend * 0.3) * length * 0.55;
      const midY = ground - length * 0.58;
      const half = (b.wide * (0.6 + near * 0.55)) / 2;
      const path = paths[b.row * TONES + b.tone];
      path.moveTo(b.x - half, ground);
      path.quadraticCurveTo(midX - half * 0.9, midY, tipX, tipY);
      path.quadraticCurveTo(midX + half * 0.9, midY, b.x + half, ground);
      path.closePath();
    }
    paths.forEach((path, i) => {
      const row = Math.floor(i / TONES);
      const near = row / (ROWS - 1);
      const tone = (i % TONES) / (TONES - 1);
      const strength = 0.24 + near * 0.6 + tone * 0.12;
      const fill = context.createLinearGradient(0, tall - height * (1.05 - near * 0.42), 0, tall);
      fill.addColorStop(0, mix(strength, tone * near * 0.16));
      fill.addColorStop(1, mix(strength * (dark ? 0.22 : 0.7)));
      context.fillStyle = fill;
      context.fill(path);
    });

    if (fireflies && dark) {
      const flies = Math.min(26, Math.round(width / 46));
      for (let i = 0; i < flies; i++) {
        const x = pick(i + 50) * width + Math.sin(t * (0.23 + pick(i + 60) * 0.3) + i) * 60;
        const y = tall - height * (0.25 + 0.95 * pick(i + 70)) + Math.sin(t * (0.4 + pick(i + 80) * 0.4) + i * 2) * 24;
        const pulse = still ? 0.7 : Math.max(0, Math.sin(t * (0.7 + pick(i + 90)) + i * 1.7)) ** 2;
        if (pulse < 0.02) continue;
        const glow = context.createRadialGradient(x, y, 0, x, y, 15);
        glow.addColorStop(0, `rgb(255 244 190 / ${0.95 * pulse})`);
        glow.addColorStop(0.12, `rgb(255 232 140 / ${0.6 * pulse})`);
        glow.addColorStop(1, 'rgb(255 220 110 / 0)');
        context.fillStyle = glow;
        context.fillRect(x - 15, y - 15, 30, 30);
      }
    }
    return wind > 0 || moving || (fireflies && dark);
  });

  const part = (event: PointerEvent<HTMLDivElement>) => {
    const box = canvas.current!.getBoundingClientRect();
    const h = hand.current;
    const x = event.clientX - box.left;
    if (h.inside) h.vx = h.vx * 0.6 + (x - h.x) * 24;
    Object.assign(h, { x, y: event.clientY - box.top, inside: true });
    wake();
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    hand.current.inside = false;
    wake();
    onPointerLeave?.(event);
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', ...style }} onPointerMove={part} onPointerLeave={leave}>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the page color for the canvas.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: '0 solid var(--background, Canvas)' }}
      />
      {children}
    </div>
  );
}
