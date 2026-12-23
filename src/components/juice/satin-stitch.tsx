'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SatinStitchProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** Thread color. */
  color?: string;
  /** Thickness of the thread in pixels. */
  thread?: number;
  /** Direction of the stitches in degrees. */
  angle?: number;
  /** Longest stitch in pixels. Wider shapes are filled with several. */
  stitch?: number;
  /** How much the thread shines, from 0 to 1. */
  sheen?: number;
  /** Time to sew the whole text, in seconds. 0 shows it finished. */
  duration?: number;
}

/** x1, y1, x2, y2 and a random shade for each stitch, in sewing order. */
type Stitches = Float32Array;
const SHADES = 6;

function sew(root: HTMLElement, node: Text, bleed: number, thread: number, angle: number, longest: number): Stitches {
  const width = Math.ceil(root.offsetWidth + bleed * 2);
  const height = Math.ceil(root.offsetHeight + bleed * 2);
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return new Float32Array(0);
  const css = getComputedStyle(root);
  const box = root.getBoundingClientRect();
  context.scale(scale, scale);
  context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  if ('letterSpacing' in context) context.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
  const ascent = context.measureText('x').fontBoundingBoxAscent;
  const range = document.createRange();
  for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const rect = range.getClientRects()[0];
    if (rect) context.fillText(word[0], rect.left - box.left + bleed, rect.top - box.top + bleed + ascent);
  }
  const alpha = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const inside = (x: number, y: number) => {
    const px = Math.round(x * scale);
    const py = Math.round(y * scale);
    return px >= 0 && py >= 0 && px < canvas.width && py < canvas.height && alpha[(py * canvas.width + px) * 4 + 3] > 110;
  };

  const turn = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const reach = Math.hypot(width, height) / 2;
  const found: number[][] = [];
  let row = 0;
  for (let across = -reach; across < reach; across += thread * 0.82, row++) {
    let start: number | null = null;
    for (let along = -reach; along <= reach; along += 0.5) {
      const x = width / 2 + cos * along - sin * across;
      const y = height / 2 + sin * along + cos * across;
      const hit = inside(x, y);
      if (hit && start === null) start = along;
      if (start === null) continue;
      // Long fills break in a brick pattern, so the seams never line up.
      const seam = longest * (0.55 + 0.45 * ((row * 0.38) % 1));
      if (hit && along - start < seam) continue;
      if (along - start > 0.9) {
        found.push([width / 2 + cos * start - sin * across, height / 2 + sin * start + cos * across, x, y, ((row * 7919 + found.length * 104729) % 97) / 97]);
      }
      start = hit ? along : null;
    }
  }
  const line = parseFloat(css.fontSize) * 1.02;
  found.sort((a, b) => Math.floor(a[1] / line) - Math.floor(b[1] / line) || a[0] + a[2] - b[0] - b[2]);
  return new Float32Array(found.flat());
}

/** Text embroidered in satin thread. It sews itself in, then the sheen follows the pointer. */
export default function SatinStitch({
  children,
  color = 'var(--primary, #4f8dff)',
  thread = 2.4,
  angle = -58,
  stitch = 34,
  sheen = 0.7,
  duration = 2.4,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: SatinStitchProps) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ key: '', stitches: new Float32Array(0) as Stitches, sewn: 0, light: 0.3, toLight: 0.3 });
  const bleed = 12;

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    const node = element?.firstChild;
    if (!element || !surface || !context || !(node instanceof Text)) return false;
    const css = getComputedStyle(element);
    const s = state.current;
    const key = [children, element.offsetWidth, element.offsetHeight, css.fontWeight, css.fontSize, css.fontFamily, css.letterSpacing, thread, angle, stitch, document.fonts.status].join();
    if (key !== s.key) {
      s.stitches = sew(element, node, bleed, Math.max(thread, 1), angle, Math.max(stitch, 6));
      s.key = key;
    }
    const count = s.stitches.length / 5;
    s.sewn = still || duration <= 0 ? 1 : Math.min(1, s.sewn + delta / duration);
    s.light += (s.toLight - s.light) * (still ? 1 : 1 - Math.exp(-delta * 7));

    const dpr = Math.min(devicePixelRatio, 2);
    const width = element.offsetWidth + bleed * 2;
    const height = element.offsetHeight + bleed * 2;
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const ink = getComputedStyle(surface).color;
    const shown = Math.floor(count * s.sewn);
    const { stitches } = s;

    const body = Array.from({ length: SHADES }, () => new Path2D());
    const shine = Array.from({ length: SHADES }, () => new Path2D());
    for (let i = 0; i < shown; i++) {
      const [x1, y1, x2, y2, tone] = stitches.subarray(i * 5, i * 5 + 5);
      const path = body[Math.floor(tone * SHADES)];
      path.moveTo(x1, y1);
      path.lineTo(x2, y2);
      // A band of light crosses the text. Each thread catches it at its own middle.
      const away = ((x1 + x2) / 2 / width - s.light + (tone - 0.5) * 0.12) / 0.24;
      const glint = Math.exp(-away * away);
      const level = Math.min(SHADES - 1, Math.floor((0.25 + 0.75 * glint) * SHADES * (0.7 + tone * 0.3)));
      const bright = shine[level];
      bright.moveTo(x1 + (x2 - x1) * 0.3, y1 + (y2 - y1) * 0.3);
      bright.lineTo(x1 + (x2 - x1) * 0.66, y1 + (y2 - y1) * 0.66);
    }

    // Raised thread throws a small shadow on the cloth.
    context.save();
    context.translate(0.8, 1.8);
    context.globalAlpha = 0.32;
    context.strokeStyle = '#000';
    context.lineWidth = thread + 0.6;
    body.forEach(path => context.stroke(path));
    context.restore();
    body.forEach((path, tone) => {
      context.globalAlpha = 1;
      context.strokeStyle = ink;
      context.lineWidth = thread;
      context.stroke(path);
      context.globalAlpha = 0.34 * (1 - tone / SHADES);
      context.strokeStyle = '#000';
      context.stroke(path);
    });
    context.strokeStyle = '#fff';
    context.lineWidth = Math.max(0.6, thread * 0.42);
    shine.forEach((path, level) => {
      context.globalAlpha = Math.min(1, ((level + 0.4) / SHADES) ** 1.6 * sheen);
      context.stroke(path);
    });

    if (s.sewn < 1 && shown > 0) {
      const [x1, y1, x2, y2] = stitches.subarray((shown - 1) * 5, shown * 5);
      const up = shown % 2 ? [x1, y1] : [x2, y2];
      context.globalAlpha = 1;
      context.strokeStyle = ink;
      context.lineWidth = thread * 0.6;
      context.beginPath();
      context.moveTo(up[0], up[1]);
      context.quadraticCurveTo(up[0] + 12, up[1] - 26, up[0] + 30, up[1] - 14);
      context.stroke();
      context.strokeStyle = '#c9ced6';
      context.lineWidth = 2.2;
      context.beginPath();
      context.moveTo(up[0] + 30, up[1] - 14);
      context.lineTo(up[0] + 8, up[1] + 6);
      context.stroke();
    }
    // The real text stays selectable underneath and only hides once there is thread to show.
    element.style.setProperty('-webkit-text-fill-color', count ? 'transparent' : '');
    return s.sewn < 1 || Math.abs(s.toLight - s.light) > 0.001;
  });

  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && wake());
    return () => {
      live = false;
    };
  }, [wake]);

  const light = (event: PointerEvent<HTMLSpanElement>) => {
    const box = root.current!.getBoundingClientRect();
    state.current.toLight = (event.clientX - box.left) / box.width;
    wake();
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLSpanElement>) => {
    state.current.toLight = 0.3;
    wake();
    onPointerLeave?.(event);
  };

  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', ...style }} onPointerMove={light} onPointerLeave={leave}>
      {children}
      <canvas
        ref={canvas}
        aria-hidden
        style={{ position: 'absolute', inset: -bleed, width: `calc(100% + ${bleed * 2}px)`, height: `calc(100% + ${bleed * 2}px)`, maxWidth: 'none', pointerEvents: 'none', color }}
      />
    </span>
  );
}
