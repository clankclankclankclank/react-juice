'use client';

import { useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { toRgb } from '@/lib/pixel-shader';

export interface PinwheelsProps extends ComponentProps<'div'> {
  /** Space for one pinwheel in pixels. */
  size?: number;
  /** Strength of the gusts that cross the field. 0 is a still day. */
  breeze?: number;
  /** How far your pointer's wind reaches, in pixels. 0 ignores the pointer. */
  reach?: number;
  /** How long the wheels keep turning, from 0 to 1. */
  glide?: number;
  /** Color of the paper at rest. */
  paper?: string;
  /** Color of the folded side at rest. */
  fold?: string;
  /** Color of the wheels while they spin. */
  accent?: string;
}

type Wheel = { x: number; y: number; angle: number; spin: number; heat: number };
const SHADES = 14;

/** A field of paper pinwheels. Gusts run across it, and every wheel you pass picks up speed and color. */
export default function Pinwheels({
  size = 58,
  breeze = 0.5,
  reach = 130,
  glide = 0.55,
  paper = 'color-mix(in srgb, var(--foreground, #111) 13%, var(--background, #fff))',
  fold = 'color-mix(in srgb, var(--foreground, #111) 7%, var(--background, #fff))',
  accent = 'var(--primary, #ff5a3d)',
  children,
  style,
  onPointerMove,
  ...rest
}: PinwheelsProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef({ key: '', wheels: [] as Wheel[], time: 0, px: 0, py: 0, seen: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const [width, height] = [surface.clientWidth, surface.clientHeight];
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);

    const f = field.current;
    const key = `${width} ${height} ${size}`;
    if (f.key !== key) {
      const columns = Math.ceil(width / size) + 1;
      const rows = Math.ceil(height / size) + 1;
      const left = (width - (columns - 1) * size) / 2;
      const top = (height - (rows - 1) * size) / 2;
      f.key = key;
      f.wheels = Array.from({ length: columns * rows }, (_, i) => {
        const [column, row] = [i % columns, Math.floor(i / columns)];
        return { x: left + column * size, y: top + row * size, angle: (column + row) % 2 ? 0.2 : 0.98, spin: 0, heat: 0 };
      });
    }
    f.time += delta;
    const slow = Math.exp(-delta * (2.6 - glide * 2.3));
    let busy = breeze > 0;
    const fronts = Array.from({ length: SHADES + 1 }, () => new Path2D());
    const folds = Array.from({ length: SHADES + 1 }, () => new Path2D());
    const pins = new Path2D();
    const r = size * 0.5;
    for (const wheel of f.wheels) {
      if (!still) {
        // A gust is a narrow band that travels over the field at a slant.
        const band = Math.sin(wheel.x * 0.0052 + wheel.y * 0.0031 - f.time * 0.85 + Math.sin(wheel.y * 0.008 + f.time * 0.21) * 1.3);
        wheel.spin = (wheel.spin + breeze * 34 * Math.max(0, band - 0.72) ** 1.5 * 7 * delta) * slow;
        wheel.angle += wheel.spin * delta;
        wheel.heat += (Math.min(1, Math.abs(wheel.spin) / 9) - wheel.heat) * (1 - Math.exp(-7 * delta));
        busy ||= Math.abs(wheel.spin) > 0.03 || wheel.heat > 0.01;
      }
      const shade = Math.round(wheel.heat * SHADES);
      const at = (turn: number, far: number) => [wheel.x + Math.cos(wheel.angle + turn) * r * far, wheel.y + Math.sin(wheel.angle + turn) * r * far] as const;
      for (let blade = 0; blade < 4; blade++) {
        const turn = (blade * Math.PI) / 2;
        const [tip, bend, shoulder, tuck] = [at(turn, 0.95), at(turn + 0.42, 0.98), at(turn + 0.86, 0.66), at(turn + 1.18, 0.3)];
        fronts[shade].moveTo(wheel.x, wheel.y);
        fronts[shade].lineTo(...tip);
        fronts[shade].quadraticCurveTo(...bend, ...shoulder);
        fronts[shade].closePath();
        // The corner that is folded in to the pin shows the other side of the paper.
        folds[shade].moveTo(wheel.x, wheel.y);
        folds[shade].lineTo(...shoulder);
        folds[shade].lineTo(...tuck);
        folds[shade].closePath();
      }
      pins.moveTo(wheel.x + r * 0.1, wheel.y);
      pins.arc(wheel.x, wheel.y, r * 0.1, 0, 7);
    }

    const css = getComputedStyle(surface);
    const [rest, back, hot, floor] = [css.color, css.outlineColor, css.caretColor, css.backgroundColor].map(toRgb);
    const mix = (from: readonly number[], to: readonly number[], share: number) => `rgb(${from.map((c, i) => Math.round((c + (to[i] - c) * share) * 255)).join(' ')})`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    for (let i = 0; i <= SHADES; i++) {
      const share = i / SHADES;
      context.fillStyle = mix(rest, hot, share);
      context.fill(fronts[i]);
      context.fillStyle = mix(back, hot.map((c, n) => c * 0.62 + back[n] * 0.1), share);
      context.fill(folds[i]);
    }
    context.fillStyle = mix(floor, floor, 0);
    context.fill(pins);
    return busy;
  });

  return (
    <div
      {...rest}
      ref={root}
      onPointerMove={event => {
        const f = field.current;
        const box = canvas.current!.getBoundingClientRect();
        const [x, y] = [event.clientX - box.left, event.clientY - box.top];
        const fresh = event.timeStamp - f.seen < 120;
        const [dx, dy] = fresh ? [x - f.px, y - f.py] : [0, 0];
        Object.assign(f, { px: x, py: y, seen: event.timeStamp });
        if (reach > 0 && (dx || dy)) {
          for (const wheel of f.wheels) {
            const [ox, oy] = [wheel.x - x, wheel.y - y];
            const near = Math.exp(-(ox * ox + oy * oy) / (reach * reach * 0.36));
            if (near < 0.02) continue;
            // Wind that passes over a wheel turns it one way, and under it the other.
            const side = Math.tanh((dx * oy - dy * ox) / (Math.hypot(dx, dy) * size * 0.35));
            wheel.spin = Math.max(-26, Math.min(26, wheel.spin - side * near * Math.min(60, Math.hypot(dx, dy)) * 0.55));
          }
          wake();
        }
        onPointerMove?.(event);
      }}
      style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}
    >
      {/* The outline and caret are never drawn. They let the browser work out the other two colors. */}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color: paper, outline: `0 solid ${fold}`, caretColor: accent, backgroundColor: 'var(--background, #fff)' }} />
      {children}
    </div>
  );
}
