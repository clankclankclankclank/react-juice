'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FirstSnowProps extends ComponentProps<'div'> {
  /** How hard it snows, from 0 to 1. */
  amount?: number;
  /** Size of the nearest flakes in pixels. */
  size?: number;
  /** How fast the flakes fall. */
  speed?: number;
  /** Wind from the left, or from the right when negative. */
  wind?: number;
  /** Deepest the snow gets, in pixels. */
  depth?: number;
  /** Which elements inside catch snow on top. The bottom edge always does. */
  settleOn?: string;
  /** Lets the pointer sweep the snow away. */
  sweep?: boolean;
  /** Color of the snow. */
  color?: string;
}

const COLUMN = 4;
interface Ledge { x: number; y: number; w: number; key: Element | null; snow: Float32Array }
interface Flake { x: number; y: number; near: number; sway: number; vx: number; vy: number; loose: boolean }

/** Snow that settles on top of your buttons and cards, and can be swept off again. */
export default function FirstSnow({
  amount = 0.6,
  size = 6,
  speed = 1,
  wind = 0.2,
  depth = 16,
  settleOn = 'button, a, img, [data-snow]',
  sweep = true,
  color = 'light-dark(#b4c7de, #fff)',
  children,
  style,
  onPointerMove,
  ...rest
}: FirstSnowProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef({ time: 0, flakes: [] as Flake[], ledges: [] as Ledge[], x: 0, seen: 0, brush: null as null | { x: number; y: number; dx: number } });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    const s = sky.current;
    const box = surface.getBoundingClientRect();

    // The page may move or change under the snow, so the ledges are looked up again every frame.
    const found = [...root.current!.querySelectorAll(settleOn)].slice(0, 24).flatMap(element => {
      const at = element.getBoundingClientRect();
      if (at.width < 16 || at.height < 4) return [];
      const round = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, at.height / 2, at.width / 2);
      return [{ key: element as Element | null, x: at.left - box.left + round * 0.55, y: at.top - box.top + 1, w: at.width - round * 1.1 }];
    });
    s.ledges = [...found, { key: null, x: 0, y: height + 1, w: width }].map(place => {
      const columns = Math.max(2, Math.ceil(place.w / COLUMN) + 1);
      const old = s.ledges.find(l => l.key === place.key);
      return { ...place, snow: old?.snow.length === columns ? old.snow : new Float32Array(columns) };
    });
    const deep = (ledge: Ledge, i: number) => {
      const edge = Math.min(i, ledge.snow.length - 1 - i) * COLUMN;
      // Snow can't stand up straight at the ends, except where the screen holds it.
      return depth * (ledge.key ? Math.min(1, Math.sqrt(edge / (depth * 1.4))) : 1);
    };

    const flake = (y: number): Flake => {
      const near = Math.random() ** 1.25;
      return { x: Math.random() * (width + 200) - 100, y, near, sway: Math.random() * 7, vx: 0, vy: 0, loose: false };
    };
    const wanted = Math.round(Math.min(900, (width * height) / 1000) * amount);
    while (s.flakes.length < wanted) s.flakes.push(flake(s.time < 0.5 ? Math.random() * height : -Math.random() * 80));

    if (still) {
      // One quiet frame, as if it had been snowing for a while.
      s.ledges.forEach(ledge => ledge.snow.forEach((_n, i) => { ledge.snow[i] = deep(ledge, i) * (0.55 + 0.18 * Math.sin(i * 0.31) + 0.1 * Math.sin(i * 0.83)); }));
    } else {
      s.time += delta;
      const blow = wind * 46 + Math.sin(s.time * 0.4) * 9;
      s.flakes = s.flakes.filter(f => {
        if (f.loose) {
          f.vy += 160 * delta;
          f.vx *= Math.exp(-delta * 1.6);
        } else {
          f.vy = (26 + 58 * f.near) * speed;
          f.vx = blow * (0.4 + 0.8 * f.near) + Math.sin(s.time * (0.8 + f.near) + f.sway) * 14;
        }
        const before = f.y;
        f.x += f.vx * delta;
        f.y += f.vy * delta;
        // Only flakes near the glass land. Far ones pass behind.
        if (f.near > 0.22 || f.loose) {
          for (const ledge of s.ledges) {
            const i = Math.round((f.x - ledge.x) / COLUMN);
            if (i < 0 || i >= ledge.snow.length) continue;
            const top = ledge.y - ledge.snow[i];
            if (before > top + 1 || f.y < top) continue;
            const bit = (0.5 + f.near) * size * 0.6;
            for (let n = -2; n <= 2; n++) {
              const at = i + n;
              if (at >= 0 && at < ledge.snow.length) ledge.snow[at] += bit * [0.4, 0.8, 1, 0.8, 0.4][n + 2] * Math.max(0, 1 - ledge.snow[at] / Math.max(0.1, deep(ledge, at)));
            }
            if (f.loose) return false;
            Object.assign(f, flake(-10));
            return true;
          }
        }
        if (f.y > height + 10 || f.x < -130 || f.x > width + 130) {
          if (f.loose || s.flakes.length > wanted) return false;
          Object.assign(f, flake(-10));
        }
        return true;
      });
      if (s.flakes.length > wanted + 260) s.flakes.length = wanted + 260;
      if (s.brush) {
        const { x, y, dx } = s.brush;
        for (const ledge of s.ledges) {
          ledge.snow.forEach((tall, i) => {
            const at = ledge.x + i * COLUMN;
            if (tall < 0.6 || Math.abs(at - x) > 26 || Math.abs(ledge.y - tall / 2 - y) > 24) return;
            const off = tall * 0.7;
            ledge.snow[i] -= off;
            if (Math.random() < off * 0.16) s.flakes.push({ x: at, y: ledge.y - tall, near: 0.35 + Math.random() * 0.5, sway: 0, vx: dx * 5 + (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 90, loose: true });
          });
        }
        s.brush = null;
      }
      // Steep bits slump, which rounds every heap off.
      for (const { snow } of s.ledges) {
        for (let i = 1; i < snow.length; i++) {
          const step = snow[i] - snow[i - 1];
          const slump = Math.abs(step) > 1.6 ? step * 0.12 : step * 0.01;
          snow[i] -= slump;
          snow[i - 1] += slump;
        }
        snow[0] = snow[snow.length - 1] = 0;
      }
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = getComputedStyle(surface).color;
    for (let layer = 0; layer < 3; layer++) {
      context.globalAlpha = [0.35, 0.6, 0.95][layer];
      context.beginPath();
      for (const f of s.flakes) {
        if (Math.min(2, Math.floor(f.near * 3)) !== layer) continue;
        const r = size * (0.16 + 0.34 * f.near);
        context.moveTo(f.x + r, f.y);
        context.arc(f.x, f.y, r, 0, 7);
      }
      context.fill();
    }
    context.globalAlpha = 1;
    for (const { x, y, snow } of s.ledges) {
      context.beginPath();
      context.moveTo(x, y + 2);
      for (let i = 0; i < snow.length; i++) context.lineTo(x + i * COLUMN, y - snow[i]);
      context.lineTo(x + (snow.length - 1) * COLUMN, y + 2);
      context.fill();
    }
    return amount > 0 || s.flakes.length > 0;
  });

  const brush = (event: PointerEvent<HTMLDivElement>) => {
    const s = sky.current;
    if (sweep) {
      const box = canvas.current!.getBoundingClientRect();
      const x = event.clientX - box.left;
      s.brush = { x, y: event.clientY - box.top, dx: event.timeStamp - s.seen < 150 ? x - s.x : 0 };
      Object.assign(s, { x, seen: event.timeStamp });
      wake();
    }
    onPointerMove?.(event);
  };

  return (
    <div {...rest} ref={root} onPointerMove={brush} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color }} />
      {children}
    </div>
  );
}
