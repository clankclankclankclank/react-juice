'use client';

import { useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface JuiceBarItem {
  label: string;
  value: number;
  /** Color of the juice. Otherwise it takes the next one from colors. */
  color?: string;
}

export interface JuiceBarProps extends ComponentProps<'ul'> {
  items: readonly JuiceBarItem[];
  /** The value of a full glass. Otherwise the largest value nearly fills one. */
  max?: number;
  /** Height of the glasses in pixels. */
  height?: number;
  /** How much the juice sloshes, from 0 to 2. */
  slosh?: number;
  /** Amount of bubbles, from 0 to 1. */
  fizz?: number;
  /** Puts a slice of orange on the fullest glass. */
  garnish?: boolean;
  colors?: readonly string[];
  /** Turns a value into the text above its glass. */
  format?: (value: number) => string;
}

const JUICES = ['#ff8a1f', '#ff4d5e', '#ffc93c', '#9bd13c', '#c13c8f', '#ff6f4e'];
type Glass = { level: number; speed: number; lean: number; swing: number; ripple: number; pour: number };

/** A bar chart served in glasses. New numbers are poured in, and the juice sloshes when you brush past. */
export default function JuiceBar({ items, max, height = 240, slosh = 1, fizz = 0.5, garnish = true, colors = JUICES, format = value => value.toLocaleString('en-US'), style, onPointerMove, ...rest }: JuiceBarProps) {
  const root = useRef<HTMLUListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef({ glasses: [] as Glass[], time: 0, x: 0, seen: 0 });
  const values = items.map(item => Math.max(0, item.value));
  const most = Math.max(0, ...values);
  const full = max ?? (most / 0.9 || 1);
  const over = 46;

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const [width, tall] = [surface.clientWidth, surface.clientHeight];
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(tall * dpr)) surface.height = Math.round(tall * dpr);
    const b = bar.current;
    b.time += delta;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, tall);
    const line = getComputedStyle(surface).color;
    let busy = fizz > 0 && most > 0;

    values.forEach((value, i) => {
      const cell = root.current!.children[i] as HTMLElement;
      const goal = Math.min(1, value / full);
      const g = (b.glasses[i] ??= { level: still ? goal : 0, speed: 0, lean: 0, swing: 0, ripple: 0, pour: 0 });
      const steps = Math.max(1, Math.ceil(delta / 0.008));
      const dt = delta / steps;
      if (still) Object.assign(g, { level: goal, speed: 0, lean: 0, swing: 0, ripple: 0, pour: 0 });
      else {
        // Juice runs in at a steady rate and only slows down for the last drops.
        const gap = goal - g.level;
        const rate = Math.sign(gap) * Math.min(0.75, Math.abs(gap) * 5 + 0.01);
        g.speed += (rate - g.speed) * (1 - Math.exp(-9 * delta));
        g.level = Math.abs(gap) < 0.002 ? goal : g.level + g.speed * delta;
        const pouring = gap > 0.02 ? 1 : 0;
        g.pour += (pouring - g.pour) * (1 - Math.exp(-delta * (pouring ? 14 : 9)));
        g.ripple += ((pouring ? 1 : 0) - g.ripple) * (1 - Math.exp(-delta * (pouring ? 7 : 1.6)));
        for (let n = 0; n < steps; n++) {
          g.swing += (-g.lean * 95 - g.swing * 2.4) * dt;
          g.lean += g.swing * dt;
        }
        busy ||= g.level !== goal || g.pour > 0.01 || g.ripple > 0.01 || Math.abs(g.lean) > 0.002 || Math.abs(g.swing) > 0.02;
      }

      const wide = Math.min(96, cell.offsetWidth * 0.78);
      const middle = cell.offsetLeft + cell.offsetWidth / 2;
      const [top, foot] = [over, over + height];
      const [rim, base] = [wide / 2, wide * 0.38];
      const side = (y: number) => base + (rim - base) * ((foot - y) / height);
      const round = Math.min(16, base * 0.5);
      const outline = (inset: number) => {
        const path = new Path2D();
        path.moveTo(middle - rim + inset, top);
        path.lineTo(middle - side(foot - round) + inset, foot - round - inset);
        path.quadraticCurveTo(middle - base + inset, foot - inset, middle - base + round, foot - inset);
        path.lineTo(middle + base - round, foot - inset);
        path.quadraticCurveTo(middle + base - inset, foot - inset, middle + side(foot - round) - inset, foot - round - inset);
        path.lineTo(middle + rim - inset, top);
        return path;
      };
      const color = items[i].color ?? colors[i % colors.length];
      const surfaceY = foot - 5 - (height - 14) * g.level;

      // The glass itself is barely there: a tint, two bright edges and a heavy foot.
      context.globalAlpha = 0.07;
      context.fillStyle = line;
      context.fill(outline(0));
      if (g.level > 0.004) {
        context.save();
        context.clip(outline(4));
        const wave = (x: number) => {
          const u = (x - middle) / rim;
          return surfaceY + g.lean * u * 26 * slosh + Math.sin(u * 3.4 + b.time * 7 + i) * 2.6 * g.ripple * slosh + Math.sin(u * 5.1 - b.time * 9) * 1.6 * g.ripple * slosh;
        };
        const body = new Path2D();
        body.moveTo(middle - rim, foot);
        for (let x = -rim; x <= rim; x += 3) body.lineTo(middle + x, wave(middle + x));
        body.lineTo(middle + rim, foot);
        const shade = context.createLinearGradient(0, surfaceY, 0, foot);
        shade.addColorStop(0, `color-mix(in oklab, ${color}, #fff 16%)`);
        shade.addColorStop(0.35, color);
        shade.addColorStop(1, `color-mix(in oklab, ${color}, #3a0416 34%)`);
        context.globalAlpha = 1;
        context.fillStyle = shade;
        context.fill(body);
        context.clip(body);
        // Bubbles rise at their own pace and pop at the surface.
        const bubbles = Math.round(9 * fizz);
        for (let n = 0; n < bubbles && !still; n++) {
          const seed = Math.sin(n * 12.9 + i * 4.7) * 43758.5;
          const own = seed - Math.floor(seed);
          const t = (b.time * (0.16 + own * 0.2) + own * 7) % 1;
          const y = foot - 8 - t * (foot - 8 - surfaceY);
          context.globalAlpha = 0.5 * Math.min(1, t * 6);
          context.fillStyle = '#fff';
          context.beginPath();
          context.arc(middle + (((own * 13) % 1) - 0.5) * base * 1.5 + Math.sin(b.time * 2 + n) * 2, y, 1.1 + own * 1.7, 0, 7);
          context.fill();
        }
        context.globalAlpha = 0.75;
        context.strokeStyle = '#fff';
        context.lineWidth = 2.5;
        context.beginPath();
        for (let x = -rim; x <= rim; x += 3) context.lineTo(middle + x, wave(middle + x) + 1);
        context.stroke();
        context.restore();
        if (g.pour > 0.02) {
          const thick = 7 * g.pour;
          const stream = new Path2D();
          stream.moveTo(middle - thick * 0.75, -4);
          stream.quadraticCurveTo(middle - thick * 0.4, surfaceY * 0.4, middle - thick * 0.45, surfaceY + 3);
          stream.lineTo(middle + thick * 0.45, surfaceY + 3);
          stream.quadraticCurveTo(middle + thick * 0.4, surfaceY * 0.4, middle + thick * 0.75, -4);
          context.globalAlpha = Math.min(1, g.pour * 1.6);
          context.fillStyle = color;
          context.fill(stream);
        }
      }
      context.globalAlpha = 0.34;
      context.strokeStyle = line;
      context.lineWidth = 1.5;
      context.stroke(outline(0.75));
      const shine = new Path2D();
      shine.moveTo(middle - rim + 11, top + 16);
      shine.lineTo(middle - side(foot - 40) + 10, foot - 40);
      context.globalAlpha = 0.4;
      context.strokeStyle = '#fff';
      context.lineWidth = 4;
      context.lineCap = 'round';
      context.stroke(shine);

      if (garnish && value === most && most > 0 && values.indexOf(most) === i) {
        const size = Math.min(24, wide * 0.28) * Math.min(1, g.level / Math.max(0.01, goal));
        const [x, y] = [middle + rim - 2, top + 2];
        context.globalAlpha = 1;
        for (const [r, fill] of [[size, '#ff8a1f'], [size * 0.87, '#fff1d8'], [size * 0.79, '#ffab3d']] as const) {
          context.fillStyle = fill;
          context.beginPath();
          context.arc(x, y, r, 0, 7);
          context.fill();
        }
        context.strokeStyle = '#fff1d8';
        context.lineWidth = Math.max(1, size * 0.08);
        for (let n = 0; n < 8; n++) {
          const a = (n / 8) * Math.PI * 2 + 0.3 + g.lean * 0.6;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + Math.cos(a) * size * 0.8, y + Math.sin(a) * size * 0.8);
          context.stroke();
        }
      }
    });
    b.glasses.length = values.length;
    return busy;
  });

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', left: 0, top: 30, width: '100%', height: height + over + 6, color: 'var(--foreground, CanvasText)', pointerEvents: 'none' }} />
      <ul
        {...rest}
        ref={root}
        onPointerMove={event => {
          const b = bar.current;
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          const moved = event.timeStamp - b.seen < 120 ? x - b.x : 0;
          Object.assign(b, { x, seen: event.timeStamp });
          b.glasses.forEach((glass, i) => {
            const cell = event.currentTarget.children[i] as HTMLElement | undefined;
            if (cell && Math.abs(cell.offsetLeft + cell.offsetWidth / 2 - x) < cell.offsetWidth / 2) glass.swing = Math.max(-7, Math.min(7, glass.swing + moved * 0.09));
          });
          wake();
          onPointerMove?.(event);
        }}
        style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))`, margin: 0, padding: 0, listStyle: 'none', textAlign: 'center', ...style }}
      >
        {items.map((item, i) => (
          <li key={item.label} style={{ display: 'grid', gridTemplateRows: `30px ${height + over + 6}px auto` }}>
            <strong style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{format(values[i])}</strong>
            <span />
            <span style={{ paddingTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--muted-foreground, #777)', fontSize: 14 }}>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
