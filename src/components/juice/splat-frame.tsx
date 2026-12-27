'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SplatFrameProps extends ComponentProps<'div'> {
  /** Color of the juice. */
  color?: string;
  /** How many arms the splash has. */
  arms?: number;
  /** How uneven it is, from 0 to 1. */
  mess?: number;
  /** Width of the juice around the picture, in pixels. */
  rim?: number;
  /** How much it wobbles. */
  wobble?: number;
  /** How far drips run down, in pixels. */
  drip?: number;
  /** Another number makes another splash. */
  seed?: number;
}

const TAU = Math.PI * 2;
const random = (n: number) => (((Math.sin(n * 91.7 + 47.3) * 43758.5453) % 1) + 1) % 1;

interface Spot {
  a: number;
  /** Distance of the splash from the middle, and of the picture's edge. */
  far: number;
  near: number;
  x: number;
  v: number;
  /** How far juice runs down from here. */
  run: number;
  tip: boolean;
}
interface Drop {
  a: number;
  far: number;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

/** Closes a smooth line through the points. */
function smooth(points: readonly (readonly [number, number])[]) {
  const n = points.length, at = (i: number) => points[(i + n) % n];
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d + 'Z';
}

/** Puts a picture inside a splash of juice. It lands with a splat, wobbles when brushed and drips while you look. */
export default function SplatFrame({ color = 'var(--primary, #ff5a3d)', arms = 11, mess = 0.5, rim = 13, wobble = 1, drip = 46, seed = 3, children, style, onPointerMove, onPointerDown, onPointerEnter, onPointerLeave, ...rest }: SplatFrameProps) {
  const root = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const s = useRef({ spots: [] as Spot[], drops: [] as Drop[], key: '', near: false, x: 0, y: 0, landed: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const v = s.current, host = root.current!, svg = art.current;
    if (!svg) return false;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return false;
    const key = [arms, mess, seed].join();
    if (key !== v.key) {
      v.key = key;
      const reach = Array.from({ length: arms }, (_, i) => 0.84 + 0.16 * random(i + seed * 13) ** (1.4 - mess * 0.9));
      const axis = Array.from({ length: arms }, (_, i) => ((i + (random(i + seed * 5) - 0.5) * 0.8 * mess) / arms) * TAU);
      v.spots = reach.flatMap((far, i) => {
        const next = axis[(i + 1) % arms] + (i === arms - 1 ? TAU : 0);
        // Long arms get a narrow neck and a round end, short ones stay bumps.
        const long = (far - 0.84) / 0.16, bulb = Math.min((TAU / arms) * 0.3, 0.05 + 0.055 * random(i + seed * 19)), neck = bulb * (1.7 - 1.15 * long);
        const spot = (a: number, far: number, tip = false): Spot => ({ a: a - TAU / 4, far, near: 0.71 + 0.03 * Math.sin(a * 5 + seed) * mess + (random(i + seed * 11) - 0.5) * 0.03 * mess, x: v.landed || still ? 1 : 0.1, v: v.landed ? 0 : 3 + random(i * 7 + a + seed) * 10, run: 0, tip });
        const base = 0.785 + 0.02 * long;
        return [spot(axis[i] - neck, base), spot(axis[i] - bulb, far - bulb * 0.8), spot(axis[i], far, true), spot(axis[i] + bulb, far - bulb * 0.8), spot(axis[i] + neck, base), spot((axis[i] + next) / 2, 0.755 + 0.02 * random(i + seed))];
      });
      // Loose drops have left the longest arms.
      v.drops = reach.flatMap((far, i) => (random(i + seed * 3) < 0.35 + mess * 0.4 ? [{ a: axis[i] - TAU / 4 + (random(i + 9) - 0.5) * 0.16, far: far + 0.05 + random(i + seed * 17) * 0.05, r: 0.012 + random(i + seed * 23) * 0.02, x: 0, y: 0, vx: 0, vy: 0, age: -1 }] : [])).slice(0, arms);
      v.landed = true;
    }
    const n = v.spots.length, spots = v.spots;
    let moving = false;
    const steps = still ? 0 : Math.max(1, Math.ceil(delta / 0.008));
    for (let k = 0; k < steps; k++) {
      const dt = delta / steps;
      spots.forEach((p, i) => {
        const beside = (spots[(i + 1) % n].x + spots[(i + n - 1) % n].x) / 2;
        p.v += ((1 - p.x) * 190 + (beside - p.x) * 420 - p.v * (6.5 / Math.max(0.2, wobble))) * dt;
      });
      for (const p of spots) p.x = Math.max(0.05, p.x + p.v * dt);
    }
    if (still) for (const p of spots) Object.assign(p, { x: 1, v: 0 });
    const rx = w / 2 - 4, ry = h / 2 - 4;
    spots.forEach((p, i) => {
      if (Math.abs(p.x - 1) > 0.0015 || Math.abs(p.v) > 0.01) moving = true;
      // Juice runs from the arms at the bottom, a little further on some than on others.
      const goal = v.near && p.tip && Math.sin(p.a) > 0.4 && !still ? drip * (0.4 + random(i + seed * 5) * 0.6) : 0;
      p.run += (goal - p.run) * (1 - Math.exp(-delta * (goal ? 1.5 : 5)));
      if (Math.abs(goal - p.run) > 0.3) moving = true;
      else p.run = goal;
    });
    const at = (p: Spot, r: number, grow = 0, run = 0) => [w / 2 + Math.cos(p.a) * (r * p.x * rx + grow), h / 2 + Math.sin(p.a) * (r * p.x * ry + grow) + run] as const;
    // Neighbors of a running tip come along, or the drip would be a spike.
    const run = (i: number) => (spots[i].tip ? spots[i].run : Math.max(spots[(i + 1) % n].tip ? spots[(i + 1) % n].run : 0, spots[(i + n - 1) % n].tip ? spots[(i + n - 1) % n].run : 0) * 0.86);
    // The picture keeps to the calm part between the arms.
    const calm = spots.filter((_, i) => [0, 4, 5].includes(i % 6));
    const inner = smooth(calm.map(p => at(p, p.near + 0.05 - rim / Math.min(rx, ry))));
    inside.current!.style.clipPath = `path('${inner}')`;
    const [body, shine, edge] = svg.querySelectorAll('path');
    body.setAttribute('d', smooth(spots.map((p, i) => at(p, p.far, 0, run(i)))));
    edge.setAttribute('d', inner);
    // The light comes from the upper left. It runs along the rim there and sits on every round end.
    const lit = calm.filter(p => Math.cos(p.a) + Math.sin(p.a) * 1.25 < -0.5).map(p => ({ p, turn: (p.a + TAU * 2 - 2.2) % TAU })).sort((a, b) => a.turn - b.turn);
    const band = lit.map(({ p }) => at(p, 0.748, -rim * 0.32));
    shine.setAttribute('d', (band.length > 2 ? 'M' + band.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') : '') + spots.filter(p => p.tip).map((p, i) => {
      const [x, y] = at(p, p.far - 0.04, 0, run(spots.indexOf(p)) * 0.9), r = Math.min(w, h) * (0.008 + random(i + seed) * 0.006);
      return `M${(x - r * 2.2).toFixed(1)} ${(y - r * 0.4).toFixed(1)}q${(r * 0.5).toFixed(1)} ${(-r * 1.6).toFixed(1)} ${(r * 2.2).toFixed(1)} ${(-r * 1.9).toFixed(1)}`;
    }).join(''));
    shine.style.strokeWidth = String(Math.max(2, Math.min(w, h) * 0.013));
    const circles = svg.querySelectorAll('circle');
    circles.forEach((circle, i) => (circle.style.display = v.drops[i] ? '' : 'none'));
    v.drops.forEach((d, i) => {
      if (d.age >= 0) {
        d.age += delta;
        d.vy += 900 * delta;
        d.x += d.vx * delta;
        d.y += d.vy * delta;
        moving = true;
        if (d.age > 0.9) Object.assign(d, { age: -1, x: 0, y: 0 });
      }
      const pull = Math.min(1.3, spots[(Math.round(((d.a + TAU / 4) / TAU) * arms + arms) % arms) * 6 + 2].x);
      const grow = d.age >= 0 ? Math.max(0, 1 - d.age / 0.9) : pull;
      circles[i].setAttribute('cx', (w / 2 + Math.cos(d.a) * rx * d.far * pull + d.x).toFixed(1));
      circles[i].setAttribute('cy', (h / 2 + Math.sin(d.a) * ry * d.far * pull + d.y).toFixed(1));
      circles[i].setAttribute('r', (d.r * Math.min(w, h) * grow).toFixed(1));
    });
    return moving;
  });

  /** Pushes the part of the rim closest to a point. */
  const push = (x: number, y: number, force: number, wide: number) => {
    const host = root.current!, spots = s.current.spots;
    const a = Math.atan2((y - host.clientHeight / 2) / host.clientHeight, (x - host.clientWidth / 2) / host.clientWidth) + TAU / 4;
    spots.forEach((p, i) => {
      const off = Math.abs(((((a / TAU) * spots.length - i) % spots.length) + spots.length * 1.5) % spots.length - spots.length / 2);
      p.v += force * Math.exp(-((off / wide) ** 2));
    });
    wake();
  };
  const place = (e: PointerEvent) => {
    const box = root.current!.getBoundingClientRect(), zoom = root.current!.clientWidth / (box.width || 1);
    return [(e.clientX - box.left) * zoom, (e.clientY - box.top) * zoom] as const;
  };
  useEffect(() => wake(), [wake, arms, mess, rim, seed, drip]);

  return (
    <div
      {...rest}
      ref={root}
      onPointerEnter={e => {
        s.current.near = true;
        const [x, y] = place(e);
        Object.assign(s.current, { x, y });
        push(x, y, -1.6 * wobble, 6);
        onPointerEnter?.(e);
      }}
      onPointerLeave={e => {
        s.current.near = false;
        wake();
        onPointerLeave?.(e);
      }}
      onPointerMove={e => {
        const v = s.current, [x, y] = place(e);
        const fast = Math.hypot(x - v.x, y - v.y);
        const box = root.current!;
        const out = Math.hypot((x / box.clientWidth - 0.5) * 2, (y / box.clientHeight - 0.5) * 2);
        // Moving outward drags the rim along. Moving inward dents it.
        const way = (x - v.x) * (x - box.clientWidth / 2) + (y - v.y) * (y - box.clientHeight / 2) > 0 ? 1 : -1;
        if (out > 0.55) push(x, y, way * Math.min(1.1, fast * 0.045) * wobble, 4);
        Object.assign(v, { x, y });
        onPointerMove?.(e);
      }}
      onPointerDown={e => {
        const v = s.current;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          v.spots.forEach((p, i) => (p.v += (2 + (p.tip ? 6 * random(i + performance.now()) : 0)) * wobble));
          for (const d of v.drops) if (d.age < 0) Object.assign(d, { age: 0, vx: Math.cos(d.a) * (120 + Math.random() * 200), vy: Math.sin(d.a) * (120 + Math.random() * 180) - 190 });
          wake();
        }
        onPointerDown?.(e);
      }}
      style={{ position: 'relative', width: '100%', color, ...style }}
    >
      <svg ref={art} aria-hidden width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
        <path fill="currentColor" />
        {Array.from({ length: arms }, (_, i) => <circle key={i} fill="currentColor" />)}
        <path fill="none" stroke="#fff" strokeOpacity="0.7" strokeLinecap="round" strokeLinejoin="round" />
        <path fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="4" />
      </svg>
      <div ref={inside} style={{ width: '100%', height: '100%', clipPath: 'ellipse(42% 42%)' }}>{children}</div>
    </div>
  );
}
