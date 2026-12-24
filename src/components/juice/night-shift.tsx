'use client';

import { useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { toRgb } from '@/lib/pixel-shader';

export interface NightShiftProps extends ComponentProps<'div'> {
  /** Height of the tallest buildings, as a share of the section. */
  rise?: number;
  /** Share of the windows that are lit. */
  awake?: number;
  /** How often lights go on and off. 0 leaves them as they are. */
  bustle?: number;
  /** How far your pointer switches lights on, in pixels. 0 ignores it. */
  reach?: number;
  /** Sends a train across the city now and then. */
  train?: boolean;
  /** Color of the windows. */
  light?: string;
  /** Color of the glow behind the buildings. */
  glow?: string;
  /** Another number builds another city. */
  seed?: number;
}

type Pane = { x: number; y: number; w: number; h: number; mood: number; on: number; goal: number; until: number };
type Row = { image: HTMLCanvasElement; panes: Pane[]; depth: number };

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const MARGIN = 40;

type Rgb = readonly number[];
type Paint = (light: number, air: number) => string;
/** Mixes the page color with a share of haze, then a share of the text color. */
const blend = (ink: Rgb, floor: Rgb, haze: Rgb): Paint => (light, air) =>
  `rgb(${floor.map((v, i) => Math.round((v + (haze[i] - v) * air) * (1 - light) * 255 + ink[i] * light * 255)).join(' ')})`;

/** A skyline for the bottom of a section, where people keep switching their lights on and off. */
export default function NightShift({
  rise = 0.62,
  awake = 0.3,
  bustle = 1,
  reach = 90,
  train = true,
  light = '#ffc870',
  glow = 'var(--primary, #4f6dff)',
  seed = 4,
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: NightShiftProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const city = useRef({ key: '', rows: [] as Row[], time: 0, next: 0, x: 0.5, toX: 0.5, px: -999, py: -999, ride: 0.35 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const [width, height] = [surface.clientWidth, surface.clientHeight];
    // A closed tab or accordion has no size, and an empty canvas can't be drawn.
    if (!width || !height) return false;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    const css = getComputedStyle(surface);
    const [ink, floor, lamp, haze] = [css.color, css.outlineColor, css.caretColor, css.textDecorationColor].map(toRgb);
    const c = city.current;
    const key = [width, height, dpr, rise, awake, seed, ink, floor, haze].join();
    if (c.key !== key) {
      c.key = key;
      c.rows = [0, 1, 2].map(depth => build(depth, width, height, dpr, { rise, awake, seed, paint: blend(ink, floor, haze) }));
    }
    c.time += delta;
    c.x += (c.toX - c.x) * (1 - Math.exp(-3 * delta));

    // Now and then someone comes home, and someone else goes to bed.
    if (bustle > 0 && !still && c.time > c.next) {
      c.next = c.time + 0.12 / bustle;
      for (const { panes } of c.rows) {
        const pane = panes[Math.floor(Math.random() * panes.length)];
        if (pane && c.time > pane.until) pane.goal = Math.random() < awake ? 1 : 0;
      }
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    c.rows.forEach(({ image, panes, depth }) => {
      const shift = -MARGIN + (0.5 - c.x) * [10, 26, 56][depth];
      if (depth === 2 && train) ride(context, c, width, height, delta, still, blend(ink, floor, haze), lamp);
      context.globalAlpha = 1;
      context.drawImage(image, shift, 0, width + MARGIN * 2, height);
      for (const pane of panes) {
        if (reach > 0 && c.px > -900) {
          const far = Math.hypot(pane.x + shift - c.px, pane.y - c.py);
          if (far < reach && c.time > pane.until) {
            pane.goal = 1;
            pane.until = c.time + 1.5 + pane.mood * 4;
          }
        }
        pane.on += (pane.goal - pane.on) * (still ? 1 : Math.min(1, delta * 9));
        if (pane.on < 0.02) continue;
        // A few people are watching television.
        const film = pane.mood > 0.94;
        const flicker = film && !still ? 0.62 + 0.38 * Math.sin(c.time * 7 + pane.x) * Math.sin(c.time * 3.1 + pane.y) : 1;
        const warm = 0.72 + 0.28 * ((pane.mood * 7) % 1);
        context.globalAlpha = pane.on * [0.45, 0.8, 1][depth] * flicker * (0.6 + 0.4 * ((pane.mood * 13) % 1));
        context.fillStyle = film ? '#8fc4ff' : `rgb(${lamp.map((v, i) => Math.round(v * 255 * (i ? warm + (1 - warm) * 0.35 * i : 1))).join(' ')})`;
        context.fillRect(pane.x + shift, pane.y, pane.w, pane.h);
      }
    });
    context.globalAlpha = 1;
    return bustle > 0 || train || Math.abs(c.toX - c.x) > 0.001 || c.px > -900;
  });

  return (
    <div
      {...rest}
      ref={root}
      onPointerMove={event => {
        const box = canvas.current!.getBoundingClientRect();
        Object.assign(city.current, { px: event.clientX - box.left, py: event.clientY - box.top, toX: (event.clientX - box.left) / box.width });
        wake();
        onPointerMove?.(event);
      }}
      onPointerLeave={event => {
        Object.assign(city.current, { px: -999, toX: 0.5 });
        onPointerLeave?.(event);
      }}
      style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', background: `linear-gradient(transparent ${100 - rise * 125}%, color-mix(in srgb, ${glow} 14%, transparent) ${100 - rise * 70}%, color-mix(in srgb, ${glow} 62%, transparent) ${100 - rise * 12}%), var(--background, #07080d)`, ...style }}
    >
      {/* The outline, caret and underline are never drawn. They let the browser work out the other colors. */}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color: 'var(--foreground, #fff)', outline: '0 solid var(--background, #07080d)', caretColor: light, textDecorationColor: glow }} />
      {children}
    </div>
  );
}

type Plan = { rise: number; awake: number; seed: number; paint: Paint };

/** Draws one row of buildings once. Only the lit windows are drawn again for each frame. */
function build(depth: number, width: number, height: number, dpr: number, { rise, awake, seed, paint }: Plan): Row {
  const next = random(seed * 97 + depth * 31);
  const image = document.createElement('canvas');
  const wide = width + MARGIN * 2;
  image.width = Math.round(wide * dpr);
  image.height = Math.round(height * dpr);
  const context = image.getContext('2d')!;
  context.scale(dpr, dpr);
  // Far buildings take on the color of the haze, as they do in a real city.
  const [wall, air] = [[0.05, 0.34], [0.06, 0.16], [0.055, 0.03]][depth];
  const panes: Pane[] = [];
  const scale = [0.62, 0.82, 1.1][depth] * Math.min(1, 0.62 + height / 1500);
  const tallest = height * rise * [1, 0.8, 0.5][depth];

  for (let x = -20; x < wide; ) {
    const w = (52 + next() * 86) * scale;
    // The city is highest a little off center, like most of them.
    const center = 1 - Math.min(1, Math.abs((x + w / 2) / wide - 0.56) * 1.7);
    const h = tallest * (0.34 + 0.3 * next() + 0.36 * center * next());
    const top = height - h;
    const kind = next();
    context.fillStyle = paint(wall + next() * 0.022, air);
    context.beginPath();
    if (kind < 0.18) {
      context.moveTo(x, height);
      context.lineTo(x, top + w * 0.32);
      context.lineTo(x + w, top);
      context.lineTo(x + w, height);
    } else if (kind < 0.42) {
      const inset = w * (0.14 + next() * 0.12);
      context.rect(x + inset, top - h * 0.12, w - inset * 2, h);
      context.rect(x, top, w, h + 1);
    } else context.rect(x, top, w, h + 1);
    context.fill();
    if (kind > 0.42 && kind < 0.6) {
      context.fillRect(x + w * 0.3, top - 16 * scale, 1.6, 16 * scale);
      context.fillRect(x + w * 0.3 - 4 * scale, top - 11 * scale, 8 * scale + 1.6, 1.4);
    } else if (kind > 0.84) {
      // A water tank on legs.
      const [tx, tw] = [x + w * 0.55, 15 * scale];
      context.fillRect(tx, top - 24 * scale, tw, 14 * scale);
      context.beginPath();
      context.moveTo(tx - 2, top - 24 * scale);
      context.lineTo(tx + tw / 2, top - 32 * scale);
      context.lineTo(tx + tw + 2, top - 24 * scale);
      context.fill();
      context.fillRect(tx + 1, top - 10 * scale, 1.6, 10 * scale);
      context.fillRect(tx + tw - 2.6, top - 10 * scale, 1.6, 10 * scale);
    }
    const style = next();
    const [pw, ph] = style < 0.3 ? [9 * scale, 4 * scale] : style < 0.75 ? [4 * scale, 6 * scale] : [3 * scale, 9 * scale];
    const [gx, gy] = [pw + 4.6 * scale, ph + 5.4 * scale];
    const across = Math.floor((w - 10 * scale) / gx);
    const left = x + (w - across * gx + gx - pw) / 2;
    context.fillStyle = paint(wall * 0.5, air * 0.62);
    for (let y = top + (kind < 0.18 ? w * 0.36 : 9 * scale); y < height - 4; y += gy) {
      for (let i = 0; i < across; i++) {
        context.fillRect(left + i * gx, y, pw, ph);
        const lit = next() < awake ? 1 : 0;
        panes.push({ x: left + i * gx, y, w: pw, h: ph, mood: next(), on: lit, goal: lit, until: 0 });
      }
    }
    x += w + (next() < 0.25 ? 10 * scale * next() : -1);
  }
  return { image, panes, depth };
}

/** A lit train on a viaduct between the second and the third row. */
function ride(context: CanvasRenderingContext2D, c: { ride: number }, width: number, height: number, delta: number, still: boolean, paint: Paint, lamp: readonly number[]) {
  const rail = height - Math.min(150, height * 0.27);
  const cars = 5;
  const [long, tall] = [62, 15];
  const whole = cars * (long + 3);
  // Most of the lap happens out of sight, so the train stays a surprise.
  if (!still) c.ride = (c.ride + (delta * 190) / (width * 2.4 + whole)) % 1;
  const front = c.ride * (width * 2.4 + whole);
  context.globalAlpha = 1;
  context.fillStyle = paint(0.1, 0.12);
  context.fillRect(0, rail, width, 4);
  for (let x = 30; x < width; x += 74) context.fillRect(x, rail, 4, height - rail);
  for (let i = 0; i < cars; i++) {
    const x = front - (i + 1) * (long + 3);
    if (x > width || x < -long) continue;
    context.fillStyle = paint(0.34, 0.1);
    context.beginPath();
    context.roundRect(x, rail - tall - 1, long, tall, i ? 3 : [3, 9, 3, 3]);
    context.fill();
    context.fillStyle = `rgb(${lamp.map(v => Math.round(v * 255)).join(' ')})`;
    for (let n = 0; n < 6; n++) context.fillRect(x + 5 + n * 9, rail - tall + 3, 6.5, 6);
  }
}
