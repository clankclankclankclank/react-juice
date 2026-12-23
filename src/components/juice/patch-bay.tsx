'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface PatchBayProps extends ComponentProps<'div'> {
  /** Which jacks to connect, as pairs of `data-jack` names. */
  links: readonly (readonly [from: string, to: string])[];
  /** How far each cable hangs. 0 pulls it nearly straight. */
  slack?: number;
  /** Thickness of the cables in pixels. */
  thickness?: number;
  /** Sends pulses along the cables. */
  pulse?: boolean;
  /** Speed of the pulses in pixels per second. */
  speed?: number;
  /** Lets the pointer push the cables around. */
  pluck?: boolean;
  /** Color of the cables. */
  color?: string;
  /** Color of the plugs and pulses. */
  accent?: string;
}

interface Cable { points: Float32Array; before: Float32Array; length: number; travel: number }
interface Plug { x: number; y: number; nx: number; ny: number }

const POINTS = 20;
const STEP = 1 / 120;

/** Hangs real cables between anything marked with `data-jack`. They swing when the pieces move. */
export default function PatchBay({
  links,
  slack = 0.5,
  thickness = 5,
  pulse = true,
  speed = 190,
  pluck = true,
  color = 'var(--muted-foreground, #8a8a8a)',
  accent = 'var(--primary, #4f8dff)',
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: PatchBayProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cables = useRef(new Map<string, Cable>());
  const spare = useRef(0);
  const hand = useRef({ x: 0, y: 0, inside: false });

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context || !root.current) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);

    const origin = surface.getBoundingClientRect();
    const jacks = new Map<string, DOMRect>();
    for (const item of root.current.querySelectorAll<HTMLElement>('[data-jack]')) jacks.set(item.dataset.jack!, item.getBoundingClientRect());

    // Every cable leaves from the side that faces its partner. Cables that share a side spread out along it.
    const ends = links.flatMap(([from, to], i) => {
      const a = jacks.get(from);
      const b = jacks.get(to);
      if (!a || !b) return [];
      const end = (jack: string, self: DOMRect, other: DOMRect, key: string) => {
        const dx = other.left + other.width / 2 - self.left - self.width / 2;
        const dy = other.top + other.height / 2 - self.top - self.height / 2;
        const flat = Math.abs(dx) - (self.width + other.width) / 2 > Math.abs(dy) - (self.height + other.height) / 2;
        const side = flat ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'top' : 'bottom';
        return { key, jack, self, side, order: flat ? dy : dx };
      };
      return [end(from, a, b, `${i}a`), end(to, b, a, `${i}b`)];
    });
    const plugs = new Map<string, Plug>();
    for (const end of ends) {
      const shared = ends.filter(e => e.jack === end.jack && e.side === end.side).sort((a, b) => a.order - b.order);
      const at = (shared.indexOf(end) + 1) / (shared.length + 1);
      const { self, side } = end;
      const x = self.left - origin.left;
      const y = self.top - origin.top;
      plugs.set(end.key, {
        x: side === 'left' ? x : side === 'right' ? x + self.width : x + self.width * at,
        y: side === 'top' ? y : side === 'bottom' ? y + self.height : y + self.height * at,
        nx: side === 'left' ? -1 : side === 'right' ? 1 : 0,
        ny: side === 'top' ? -1 : side === 'bottom' ? 1 : 0
      });
    }

    const css = getComputedStyle(surface);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    spare.current = still ? 0 : Math.min(spare.current + delta, 0.05);
    const steps = still ? 0 : Math.floor(spare.current / STEP);
    spare.current -= steps * STEP;
    const live = new Set<string>();

    links.forEach(([from, to], i) => {
      const a = plugs.get(`${i}a`);
      const b = plugs.get(`${i}b`);
      if (!a || !b) return;
      const key = `${from}>${to}#${i}`;
      live.add(key);
      // Cables start a little outside the jack, so the plug has room to stick out.
      const stub = thickness * 2.4;
      const [ax, ay, bx, by] = [a.x + a.nx * stub, a.y + a.ny * stub, b.x + b.nx * stub, b.y + b.ny * stub];
      const reach = Math.hypot(bx - ax, by - ay);
      const wanted = reach * (1 + slack * 0.32) + slack * 26;
      let cable = cables.current.get(key);
      const fresh = !cable;
      if (!cable) {
        cable = { points: new Float32Array(POINTS * 2), before: new Float32Array(POINTS * 2), length: wanted, travel: i * 137 };
        cables.current.set(key, cable);
      }
      const { points, before } = cable;
      if (fresh || still) {
        const sag = Math.sqrt(Math.max(0, wanted * wanted - reach * reach)) * 0.55;
        for (let p = 0; p < POINTS; p++) {
          const t = p / (POINTS - 1);
          points[p * 2] = ax + (bx - ax) * t;
          points[p * 2 + 1] = ay + (by - ay) * t + sag * 4 * t * (1 - t) * 0.62;
        }
        before.set(points);
        cable.length = wanted;
      }
      // Pulling two pieces apart draws the cable tight first, then lets out more.
      cable.length += (wanted - cable.length) * (1 - Math.exp(-delta * 1.6));
      cable.length = Math.max(cable.length, reach * 1.004);
      const link = cable.length / (POINTS - 1);

      for (let s = 0; s < steps; s++) {
        for (let p = 1; p < POINTS - 1; p++) {
          for (const axis of [0, 1]) {
            const at = p * 2 + axis;
            const now = points[at];
            points[at] = now + (now - before[at]) * 0.992 + (axis ? 1500 * STEP * STEP : 0);
            before[at] = now;
          }
          if (pluck && hand.current.inside) {
            const dx = points[p * 2] - hand.current.x;
            const dy = points[p * 2 + 1] - hand.current.y;
            const d = Math.hypot(dx, dy);
            if (d < 26 && d > 0.01) {
              points[p * 2] += (dx / d) * (26 - d) * 0.35;
              points[p * 2 + 1] += (dy / d) * (26 - d) * 0.35;
            }
          }
        }
        for (let round = 0; round < 14; round++) {
          points[0] = ax; points[1] = ay;
          points[POINTS * 2 - 2] = bx; points[POINTS * 2 - 1] = by;
          for (let p = 0; p < POINTS - 1; p++) {
            const q = p * 2;
            const dx = points[q + 2] - points[q];
            const dy = points[q + 3] - points[q + 1];
            const d = Math.hypot(dx, dy) || 1e-4;
            const fix = (d - link) / d / 2;
            points[q] += dx * fix; points[q + 1] += dy * fix;
            points[q + 2] -= dx * fix; points[q + 3] -= dy * fix;
          }
        }
        points[0] = ax; points[1] = ay;
        points[POINTS * 2 - 2] = bx; points[POINTS * 2 - 1] = by;
      }

      const path = new Path2D();
      path.moveTo(a.x, a.y);
      path.lineTo(points[0], points[1]);
      for (let p = 1; p < POINTS - 1; p++) {
        const q = p * 2;
        path.quadraticCurveTo(points[q], points[q + 1], (points[q] + points[q + 2]) / 2, (points[q + 1] + points[q + 3]) / 2);
      }
      path.lineTo(bx, by);
      path.lineTo(b.x, b.y);

      context.save();
      context.translate(0, thickness * 1.1);
      context.globalAlpha = 0.16;
      context.strokeStyle = '#000';
      context.lineWidth = thickness * 1.2;
      context.stroke(path);
      context.restore();
      context.strokeStyle = css.color;
      context.lineWidth = thickness;
      context.stroke(path);
      context.globalAlpha = 0.45;
      context.strokeStyle = '#000';
      context.stroke(path);
      // A thin sheen along the top makes the cable look round.
      context.globalAlpha = 0.5;
      context.strokeStyle = css.color;
      context.lineWidth = thickness * 0.34;
      context.save();
      context.translate(-thickness * 0.12, -thickness * 0.2);
      context.stroke(path);
      context.restore();
      context.globalAlpha = 1;

      if (pulse) {
        const total = cable.length + stub * 2;
        const gap = Math.max(170, total * 0.75);
        cable.travel = still ? total * 0.4 : (cable.travel + delta * speed) % gap;
        context.strokeStyle = css.outlineColor;
        for (const [size, alpha] of [[thickness * 2.6, 0.16], [thickness * 0.72, 1]]) {
          context.lineWidth = size;
          context.globalAlpha = alpha;
          context.setLineDash([22, gap - 22]);
          context.lineDashOffset = 22 - cable.travel;
          context.stroke(path);
        }
        context.setLineDash([]);
        context.globalAlpha = 1;
      }

      for (const plug of [a, b]) {
        context.strokeStyle = css.outlineColor;
        context.lineCap = 'butt';
        context.lineWidth = thickness * 2.3;
        context.beginPath();
        context.moveTo(plug.x, plug.y);
        context.lineTo(plug.x + plug.nx * stub * 0.72, plug.y + plug.ny * stub * 0.72);
        context.stroke();
        context.lineWidth = thickness * 1.6;
        context.beginPath();
        context.moveTo(plug.x + plug.nx * stub * 0.7, plug.y + plug.ny * stub * 0.7);
        context.lineTo(plug.x + plug.nx * stub * 1.15, plug.y + plug.ny * stub * 1.15);
        context.stroke();
        context.lineCap = 'round';
      }
    });
    for (const key of cables.current.keys()) if (!live.has(key)) cables.current.delete(key);
    return links.length > 0;
  });

  const touch = (event: PointerEvent<HTMLDivElement>) => {
    const box = canvas.current!.getBoundingClientRect();
    Object.assign(hand.current, { x: event.clientX - box.left, y: event.clientY - box.top, inside: true });
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    hand.current.inside = false;
    onPointerLeave?.(event);
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', ...style }} onPointerMove={touch} onPointerLeave={leave}>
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
