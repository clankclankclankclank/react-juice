'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FizzTypeProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** How many bubbles cling to a headline of 110 pixels. Larger text gets more, smaller text fewer. */
  amount?: number;
  /** Radius of the largest bubble in pixels, on a headline of 110 pixels. */
  size?: number;
  /** How fast bubbles grow and rise. */
  speed?: number;
  /** How far the pointer stirs, in pixels. */
  reach?: number;
  /** Color of the bubbles. */
  bubble?: string;
}

/** A spot on the edge of a letter, and the way out from there. */
type Site = readonly [x: number, y: number, nx: number, ny: number];
interface Bubble {
  site: Site;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  max: number;
  free: boolean;
  /** Where it bursts. Counts up once it has. */
  top: number;
  gone: number;
  phase: number;
}

const PAD = 90;

/** Draws the text once and collects spots along the edges of the letters. */
function trace(text: HTMLElement, css: CSSStyleDeclaration): Site[] {
  const box = text.getBoundingClientRect(), node = text.firstChild;
  const page = document.createElement('canvas');
  const zoom = text.offsetWidth / (box.width || 1), k = Math.min(1, 1100 / (text.offsetWidth || 1));
  page.width = Math.ceil((text.offsetWidth + 20) * k);
  page.height = Math.ceil((text.offsetHeight + 20) * k);
  const c = page.getContext('2d', { willReadFrequently: true });
  if (!c || !node?.textContent) return [];
  c.scale(k, k);
  c.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  c.textBaseline = 'alphabetic';
  const about = c.measureText('Hg'), range = document.createRange();
  const drop = (about.fontBoundingBoxAscent - about.fontBoundingBoxDescent) / 2;
  // The browser has already broken the lines, so each letter is copied from where it stands.
  for (let i = 0; i < node.textContent.length; ) {
    const char = String.fromCodePoint(node.textContent.codePointAt(i)!);
    range.setStart(node, i);
    range.setEnd(node, (i += char.length));
    const at = range.getBoundingClientRect();
    if (at.width) c.fillText(char, (at.left - box.left) * zoom + 10, (at.top - box.top + at.height / 2) * zoom + drop + 10);
  }
  const { data } = c.getImageData(0, 0, page.width, page.height), W = page.width, sites: Site[] = [];
  const ink = (x: number, y: number) => data[(y * W + x) * 4 + 3] / 255;
  // Straight edges can fall right between two pixels, so a spot is any pixel outside a letter that touches the inside.
  for (let y = 3; y < page.height - 3; y++)
    for (let x = 3; x < W - 3; x++) {
      if (ink(x, y) > 0.5 || Math.max(ink(x - 1, y), ink(x + 1, y), ink(x, y - 1), ink(x, y + 1)) <= 0.5) continue;
      const gx = ink(x - 2, y) - ink(x + 2, y), gy = ink(x, y - 2) - ink(x, y + 2), long = Math.hypot(gx, gy);
      if (long > 0.3) sites.push([x / k - 10, y / k - 10, gx / long, gy / long]);
    }
  return sites;
}

/** A headline in sparkling water. Bubbles gather on the letters, let go and race each other up. */
export default function FizzType({ children, amount = 210, size = 8, speed = 1, reach = 70, bubble = 'currentColor', style, ...rest }: FizzTypeProps) {
  const root = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  const s = useRef({ key: '', sites: [] as Site[], all: [] as Bubble[], time: 0, x: -999, y: -999, px: 0, py: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const v = s.current, canvas = sheet.current, letters = text.current, c = canvas?.getContext('2d');
    if (!canvas || !letters || !c) return false;
    const w = letters.offsetWidth, h = letters.offsetHeight;
    if (!w || !h) return false;
    const css = getComputedStyle(letters), ratio = Math.min(2, devicePixelRatio || 1);
    const key = [children, w, h, css.font, document.fonts?.status].join('|');
    if (key !== v.key) {
      Object.assign(v, { key, sites: trace(letters, css), all: [] });
      canvas.width = Math.ceil((w + PAD * 2) * ratio);
      canvas.height = Math.ceil((h + PAD * 2) * ratio);
    }
    if (!v.sites.length) return false;
    v.time += delta;
    const dt = delta * speed;
    // Bubbles grow with the text, and larger text gets more of them.
    const k = Math.min(1.8, parseFloat(css.fontSize) / 110), most = Math.round(amount * (0.3 + 0.7 * k));
    const born = (old?: Bubble): Bubble => {
      const site = v.sites[Math.floor(Math.random() * v.sites.length)];
      // Bubbles under a ledge can stay and grow. On top they soon let go.
      const max = Math.max(0.8, size * k * (0.22 + Math.random() ** 2.4 * 0.78) * (site[3] > 0.4 ? 1 : 0.62));
      return Object.assign(old ?? ({} as Bubble), { site, x: site[0], y: site[1], vx: 0, vy: 0, r: 0.2, max, free: false, top: -PAD * Math.min(1, k) * (0.25 + Math.random() * 0.62), gone: 0, phase: Math.random() * 7 });
    };
    while (v.all.length < most) {
      const b = born();
      b.r = Math.random() * b.max;
      v.all.push(b);
    }
    v.all.length = Math.min(v.all.length, most);

    c.setTransform(ratio, 0, 0, ratio, PAD * ratio, PAD * ratio);
    c.clearRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    c.strokeStyle = c.fillStyle = getComputedStyle(canvas).color;
    const rings = new Path2D(), shine = new Path2D(), bursts = new Path2D();
    const stir = Math.hypot(v.px, v.py);
    for (const b of v.all) {
      if (b.gone) {
        // It bursts into a ring that opens and is gone.
        b.gone += dt * 5;
        if (b.gone > 2) born(b);
        else {
          const r = b.r * (0.8 + b.gone * 0.7);
          for (let i = 0; i < 5; i++) {
            const a = b.phase + i * 1.256;
            bursts.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
            bursts.lineTo(b.x + Math.cos(a) * r * 1.35, b.y + Math.sin(a) * r * 1.35);
          }
        }
        continue;
      }
      if (!b.free) {
        if (!still) b.r += dt * b.max * 0.34 * (0.5 + Math.random());
        b.x = b.site[0] + b.site[2] * b.r * 0.9;
        b.y = b.site[1] + b.site[3] * b.r * 0.9;
        const near = Math.hypot(b.x - v.x, b.y - v.y) < reach && stir > 1.4;
        if (b.r >= b.max || (near && Math.random() < 0.3)) {
          b.free = true;
          b.vx = near ? v.px * (0.6 + Math.random()) * 9 : 0;
          b.vy = near ? v.py * 5 : 0;
        }
      } else {
        // Larger ones are faster, and all of them zigzag.
        const goal = -(26 + b.r * 17);
        b.vy += (goal - b.vy) * (1 - Math.exp(-dt * 3.4));
        b.vx *= Math.exp(-dt * 2.6);
        b.r += dt * 0.35;
        b.x += (b.vx + Math.sin(v.time * (5 + b.phase * 0.4) + b.phase) * (5 + b.r * 1.6)) * dt;
        b.y += b.vy * dt;
        if (b.y < b.top) b.gone = 0.01;
      }
      rings.moveTo(b.x + b.r, b.y);
      rings.arc(b.x, b.y, b.r, 0, 7);
      if (b.r > 1.7) {
        shine.moveTo(b.x - b.r * 0.62, b.y - b.r * 0.1);
        shine.arc(b.x, b.y, b.r * 0.62, Math.PI + 0.15, Math.PI * 1.5);
      }
    }
    v.px *= Math.exp(-delta * 9);
    v.py *= Math.exp(-delta * 9);
    c.globalAlpha = 0.2;
    c.fill(rings);
    c.globalAlpha = 0.85;
    c.lineWidth = 1;
    c.stroke(rings);
    c.lineCap = 'round';
    c.lineWidth = 1.3;
    c.globalAlpha = 0.9;
    c.stroke(shine);
    c.stroke(bursts);
    return true;
  });
  useEffect(() => {
    // Letters can change shape when the web font arrives.
    document.fonts?.addEventListener('loadingdone', wake);
    return () => document.fonts?.removeEventListener('loadingdone', wake);
  }, [wake]);

  return (
    <span
      {...rest}
      ref={root}
      onPointerMove={e => {
        const v = s.current, box = text.current!.getBoundingClientRect(), zoom = text.current!.offsetWidth / (box.width || 1);
        const x = (e.clientX - box.left) * zoom, y = (e.clientY - box.top) * zoom;
        if (v.x > -900) Object.assign(v, { px: v.px * 0.6 + (x - v.x) * 0.4, py: v.py * 0.6 + (y - v.y) * 0.4 });
        Object.assign(v, { x, y });
        rest.onPointerMove?.(e);
      }}
      onPointerLeave={e => {
        s.current.x = -999;
        rest.onPointerLeave?.(e);
      }}
      onPointerDown={e => {
        // A knock on the glass sends everything up at once.
        for (const b of s.current.all) if (!b.free && !b.gone && b.r > 0.8) Object.assign(b, { free: true, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60 });
        rest.onPointerDown?.(e);
      }}
      style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', ...style }}
    >
      <span ref={text} style={{ display: 'block', overflowWrap: 'anywhere' }}>{children}</span>
      <canvas ref={sheet} aria-hidden style={{ position: 'absolute', left: -PAD, top: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)`, maxWidth: 'none', color: bubble, pointerEvents: 'none' }} />
    </span>
  );
}
