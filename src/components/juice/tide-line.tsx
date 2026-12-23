'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface TideLineProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** How full the letters are, from 0 to 1. */
  level?: number;
  /** Height of the waves that run by themselves, from 0 to 1. 0 leaves the water flat until something moves it. */
  waves?: number;
  /** How much the water splashes when the pointer stirs it, from 0 to 1. */
  splash?: number;
  /** Color of the water. */
  color?: string;
  /** Color of the empty part of the letters. */
  empty?: string;
}

const COLUMN = 4;
/** Room above and below for tails and accents that stick out of a tight line, as a share of the font size. */
const ROOM = 0.3;

/** Letters filled with water. It finds its level, and sloshes when you stir it. */
export default function TideLine({
  children,
  level = 0.55,
  waves = 0.4,
  splash = 0.6,
  color = 'var(--primary, #4f8dff)',
  empty = 'color-mix(in srgb, currentColor 24%, transparent)',
  style,
  onPointerMove,
  ...rest
}: TideLineProps) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const water = useRef({ key: '', mask: null as HTMLCanvasElement | null, y: new Float32Array(0), v: new Float32Array(0), at: 0, speed: 0, time: 0, px: 0, py: 0, seen: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    const node = element?.firstChild;
    if (!element || !surface || !context || !(node instanceof Text) || !element.offsetWidth) return false;
    const css = getComputedStyle(element);
    const w = water.current;
    const width = element.offsetWidth;
    const size = parseFloat(css.fontSize);
    const room = size * ROOM;
    const height = element.offsetHeight + room * 2;
    const dpr = Math.min(devicePixelRatio, 2);
    const key = [children, width, height, dpr, css.fontWeight, css.fontSize, css.fontFamily, css.letterSpacing, document.fonts.status].join();
    if (key !== w.key) {
      w.key = key;
      w.mask = paint(element, node, width, height, room, dpr);
      const columns = Math.ceil(width / COLUMN) + 1;
      if (w.y.length !== columns) {
        w.y = new Float32Array(columns);
        w.v = new Float32Array(columns);
      }
    }
    const { y, v } = w;
    const goal = Math.min(1, Math.max(0, level));
    w.time += delta;
    if (still) {
      Object.assign(w, { at: goal, speed: 0 });
      y.fill(0);
      v.fill(0);
    }
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    for (let s = 0; s < parts; s++) {
      const before = w.speed;
      w.speed += ((goal - w.at) * 26 - w.speed * 5.4) * dt;
      w.at += w.speed * dt;
      // Water pushed up or down leans to one side as it goes.
      const push = (w.speed - before) * height * 0.9;
      for (let i = 0; i < y.length; i++) {
        const left = y[Math.max(0, i - 1)];
        const right = y[Math.min(y.length - 1, i + 1)];
        v[i] += ((left + right - 2 * y[i]) * 900 - y[i] * 9 - v[i] * 1.5) * dt + push * (i / y.length - 0.5);
      }
      for (let i = 0; i < y.length; i++) y[i] += v[i] * dt;
    }

    let rough = 0;
    for (let i = 0; i < y.length; i++) rough = Math.max(rough, Math.abs(y[i]), Math.abs(v[i]) * 0.05);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.clearRect(0, 0, width, height);
    // The level is measured on the letters, not on the empty line height above and below them.
    const top = Math.max(0, height / 2 - size * 0.46);
    const bottom = Math.min(height, height / 2 + size * 0.6);
    const line = bottom + 4 - (bottom - top + 8) * w.at;
    const tall = size * 0.05 * waves * (w.at > 0.01 && w.at < 0.99 ? 1 : 0);
    context.fillStyle = getComputedStyle(surface).color;
    for (const back of [true, false]) {
      context.globalAlpha = back ? 0.45 : 1;
      context.beginPath();
      context.moveTo(0, height);
      for (let i = 0; i < y.length; i++) {
        const x = i * COLUMN;
        const roll = Math.sin(x * (3.4 / size) + w.time * (back ? -1.5 : 1.9)) + 0.5 * Math.sin(x * (6.1 / size) - w.time * 2.3 + (back ? 2 : 0));
        context.lineTo(x, line - (back ? size * 0.05 : 0) + roll * tall + y[i] * (back ? 0.6 : 1));
      }
      context.lineTo(width, height);
      context.fill();
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-in';
    if (w.mask) context.drawImage(w.mask, 0, 0, width, height);
    return waves > 0 || rough > 0.08 || Math.abs(goal - w.at) > 0.001 || Math.abs(w.speed) > 0.002;
  });

  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && wake());
    return () => { live = false; };
  }, [wake]);

  const stir = (event: PointerEvent<HTMLSpanElement>) => {
    const w = water.current;
    const box = root.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (event.timeStamp - w.seen < 120) {
      const at = x / COLUMN;
      const reach = 7;
      // A finger pushes water ahead of it and leaves a dip behind.
      const push = Math.max(-26, Math.min(26, x - w.px)) * 9 * splash;
      const dip = Math.max(-26, Math.min(26, y - w.py)) * 9 * splash;
      for (let i = Math.max(0, Math.floor(at - reach * 2)); i < Math.min(w.v.length, at + reach * 2); i++) {
        const far = (i - at) / reach;
        w.v[i] += Math.exp(-far * far) * (dip - push * far);
      }
      wake();
    }
    Object.assign(w, { px: x, py: y, seen: event.timeStamp });
    onPointerMove?.(event);
  };

  return (
    <span {...rest} ref={root} onPointerMove={stir} style={{ position: 'relative', display: 'inline-block', WebkitTextFillColor: empty, ...style }}>
      {children}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: `-${ROOM}em 0`, width: '100%', height: `calc(100% + ${ROOM * 2}em)`, maxWidth: 'none', pointerEvents: 'none', color }} />
    </span>
  );
}

/** Paints the text exactly where the browser laid it out, to cut the water to the shape of the letters. */
function paint(root: HTMLElement, text: Text, width: number, height: number, room: number, dpr: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const css = getComputedStyle(root);
  const box = root.getBoundingClientRect();
  // The element may be scaled by a parent. The canvas inside it is not.
  const zoom = box.width / width || 1;
  context.scale(dpr, dpr);
  context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  if ('letterSpacing' in context) context.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
  const ascent = context.measureText('x').fontBoundingBoxAscent;
  const range = document.createRange();
  for (const word of text.data.matchAll(/\S+/g)) {
    range.setStart(text, word.index);
    range.setEnd(text, word.index + word[0].length);
    const rect = range.getClientRects()[0];
    if (rect) context.fillText(word[0], (rect.left - box.left) / zoom, (rect.top - box.top) / zoom + room + ascent);
  }
  return canvas;
}
