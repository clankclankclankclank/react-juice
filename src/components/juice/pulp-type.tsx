'use client';
import { useEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface PulpTypeProps extends ComponentProps<'div'> {
  text: string;
  /** Size of one drop in pixels. */
  cell?: number;
  /** Colors of the juice from the top of the letters to the bottom. */
  colors?: string[];
  /** How far the letters are filled, from 0 to 1. */
  fill?: number;
  /** Reach of the pointer in pixels. */
  reach?: number;
  speed?: number;
  /** Crops the feet of the letters, from 0 to 1 of their height. */
  crop?: number;
}

interface Field { key: string; cols: number; rows: number; ink: Float32Array; size: number }
const DEFAULT_COLORS = ['#ffd257', '#ff7a38', '#ff3f5e', '#f0389c'];
const SHADES = 24;

/** Draws the text once, very small, and stores how much of every cell it covers. */
function sample(text: string, font: string, width: number, height: number, cell: number, crop: number): Omit<Field, 'key'> | null {
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const page = document.createElement('canvas');
  page.width = cols * 4;
  page.height = rows * 4;
  const ink = page.getContext('2d', { willReadFrequently: true });
  if (!ink || !cols || !rows) return null;
  ink.font = `700 100px ${font}`;
  const box = ink.measureText(text);
  const wide = box.actualBoundingBoxLeft + box.actualBoundingBoxRight || 1;
  const tall = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent || 1;
  const scale = Math.min((page.width * 0.965) / wide, (page.height * 0.84) / (tall * (1 - crop)));
  ink.font = `700 ${100 * scale}px ${font}`;
  ink.fillText(
    text,
    (page.width - wide * scale) / 2 + box.actualBoundingBoxLeft * scale,
    page.height - (box.actualBoundingBoxDescent - tall * crop) * scale - (crop ? 0 : page.height * 0.06)
  );
  const data = ink.getImageData(0, 0, page.width, page.height).data;
  const cover = new Float32Array(cols * rows);
  for (let i = 0; i < cover.length; i++) {
    const x = (i % cols) * 4;
    const y = Math.floor(i / cols) * 4;
    let sum = 0;
    for (let k = 0; k < 16; k++) sum += data[((y + (k >> 2)) * page.width + x + (k & 3)) * 4 + 3];
    cover[i] = sum / 4080;
  }
  return { cols, rows, ink: cover, size: (tall * scale * (1 - crop)) / 4 };
}

export default function PulpType({
  text,
  cell = 11,
  colors = DEFAULT_COLORS,
  fill = 0.72,
  reach = 130,
  speed = 1,
  crop = 0,
  style,
  onPointerMove,
  onPointerLeave,
  ...props
}: PulpTypeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<Field | null>(null);
  const ramp = useRef<{ key: string; shades: string[] }>({ key: '', shades: [] });
  const heat = useRef(new Float32Array(0));
  const state = useRef({ time: 3, x: -999, y: -999, over: false });

  const wake = useOnscreenFrame(canvas, (_, dt, still) => {
    const element = canvas.current!;
    const pen = element.getContext('2d');
    if (!pen) return false;
    const width = element.clientWidth;
    const height = element.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) {
      element.width = Math.round(width * dpr);
      element.height = Math.round(height * dpr);
    }
    const css = getComputedStyle(element);
    const step = Math.max(3, cell);
    const key = [text, css.fontFamily, width, height, step, crop, document.fonts?.status].join('|');
    if (field.current?.key !== key) {
      const next = sample(text, css.fontFamily, width, height, step, crop);
      if (!next) return false;
      field.current = { ...next, key };
      heat.current = new Float32Array(next.cols * next.rows);
    }
    if (ramp.current.key !== colors.join()) {
      const strip = Object.assign(document.createElement('canvas'), { width: SHADES, height: 1 });
      const paint = strip.getContext('2d', { willReadFrequently: true })!;
      const blend = paint.createLinearGradient(0, 0, SHADES, 0);
      colors.forEach((color, i) => blend.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, color));
      paint.fillStyle = blend;
      paint.fillRect(0, 0, SHADES, 1);
      const data = paint.getImageData(0, 0, SHADES, 1).data;
      ramp.current = { key: colors.join(), shades: Array.from({ length: SHADES }, (_, i) => `rgb(${data.slice(i * 4, i * 4 + 3).join()})`) };
    }

    const s = state.current;
    if (!still) s.time += dt * speed;
    const { cols, rows, ink, size } = field.current;
    const t = s.time;
    // One path per shade keeps this to a few dozen fills, however many drops there are.
    const juice = Array.from({ length: SHADES }, () => new Path2D());
    const dry = new Path2D();
    const mist = new Path2D();
    const top = rows - size;
    const warm = 1 - Math.exp(-9 * dt);
    const cool = 1 - Math.exp(-1.5 * dt);
    let busy = false;

    for (let i = 0; i < ink.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = (col + 0.5) * step;
      const y = (row + 0.5) * step;
      const near = s.over && !still ? Math.max(0, 1 - Math.hypot(x - s.x, y - s.y) / reach) : 0;
      const h = heat.current;
      h[i] += (near - h[i]) * (near > h[i] ? warm : cool);
      if (h[i] > 0.01) busy = true;
      const glow = h[i] * h[i] * (3 - 2 * h[i]);
      const drift = Math.sin(col * 0.19 + t * 0.7) + Math.sin(row * 0.31 - t * 0.5 + col * 0.07);
      const cover = ink[i];
      if (cover > 0.12) {
        const surface = top + size * (1 - fill) + Math.sin(col * 0.11 + t * 1.3) * 0.8 + Math.sin(col * 0.047 - t * 0.8) * 1.3 - glow * 5;
        const wet = Math.max(0, Math.min(1, row - surface + 0.5));
        const r = step * Math.min(0.5, (0.3 + 0.075 * drift + 0.2 * glow) * (0.45 + 0.55 * cover) + 0.05 * wet);
        if (wet > 0.5) {
          const at = ((row - top) / size) * 0.86 + 0.07 * drift - glow * 0.32;
          drop(juice[Math.max(0, Math.min(SHADES - 1, Math.round(at * (SHADES - 1))))], x, y, r, drift, glow);
        } else drop(dry, x, y, r * 0.82, drift, glow);
      } else {
        const fade = row / rows;
        const r = step * (0.05 + 0.075 * fade * (1 + 0.4 * drift) + 0.13 * glow);
        if (fade > 0.06) {
          mist.moveTo(x + r, y);
          mist.arc(x, y, r, 0, Math.PI * 2);
        }
      }
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = css.color;
    pen.globalAlpha = 0.24;
    pen.fill(mist);
    pen.globalAlpha = 0.42;
    pen.fill(dry);
    pen.globalAlpha = 1;
    juice.forEach((path, i) => {
      pen.fillStyle = ramp.current.shades[i];
      pen.fill(path);
    });
    return !still && (speed > 0 || busy);
  });

  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && wake());
    return () => {
      live = false;
    };
  }, [wake]);

  return (
    <div
      {...props}
      role="img"
      aria-label={text}
      style={{ height: 260, ...style }}
      onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect();
        Object.assign(state.current, { x: event.clientX - box.left, y: event.clientY - box.top, over: true });
        wake();
        onPointerMove?.(event);
      }}
      onPointerLeave={event => {
        state.current.over = false;
        wake();
        onPointerLeave?.(event);
      }}
    >
      <canvas ref={canvas} aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
}

/** A round drop that grows a point and leans with the current. */
function drop(path: Path2D, x: number, y: number, r: number, drift: number, glow: number) {
  const turn = drift * 0.9 + glow * 2.4;
  const pull = Math.max(0, Math.min(1, drift * 0.6 + glow));
  if (pull < 0.12) {
    path.moveTo(x + r, y);
    path.arc(x, y, r, 0, Math.PI * 2);
    return;
  }
  const open = 0.95 - pull * 0.4;
  path.moveTo(x + Math.sin(turn) * r * (1 + pull * 0.75), y - Math.cos(turn) * r * (1 + pull * 0.75));
  path.arc(x, y, r, turn - Math.PI / 2 + open, turn - Math.PI / 2 - open + Math.PI * 2);
  path.closePath();
}
