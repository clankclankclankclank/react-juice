'use client';

import { Children, useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FruitCrateProps extends ComponentProps<'div'> {
  /** Strength of gravity. */
  weight?: number;
  /** How much things bounce. */
  bounce?: number;
  /** How rough things are. Rough ones pile up higher. */
  grip?: number;
  /** Height of the crate in pixels. */
  height?: number;
  /** Color of the wood. */
  wood?: string;
  /** Leaves out the crate, so only the pile is left. */
  bare?: boolean;
}

interface Body {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** Half the length of the straight part, and half the height. */
  l: number;
  r: number;
  /** One divided by mass and by inertia. */
  m: number;
  i: number;
  wait: number;
}
interface Touch {
  a: Body;
  b: Body | null;
  x: number;
  y: number;
  nx: number;
  ny: number;
  deep: number;
  push: number;
  rub: number;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Tags, links or chips that tumble into a crate and pile up. Pick one up and throw it. */
export default function FruitCrate({ children, weight = 1, bounce = 0.22, grip = 0.5, height = 340, wood = '#b9753c', bare = false, style, ...rest }: FruitCrateProps) {
  const root = useRef<HTMLDivElement>(null);
  const yard = useRef<HTMLDivElement>(null);
  const bodies = useRef<Body[]>([]);
  const hand = useRef<{ body: Body; ax: number; ay: number; x: number; y: number; moved: number } | null>(null);
  const [live, setLive] = useState(false);
  const calmFor = useRef(0);
  const count = Children.count(children);

  // Until the script runs, and with reduced motion, things lie next to each other in plain rows.
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setLive(!reduced.matches);
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const field = yard.current;
    if (!field || still || !live) return false;
    const items = [...field.children] as HTMLElement[], W = field.clientWidth, H = field.clientHeight;
    if (!W) return false;
    const all = bodies.current;
    items.forEach((item, n) => {
      const w = item.offsetWidth, h = item.offsetHeight, r = h / 2, l = Math.max(0, w / 2 - r);
      const mass = (w * h) / 4000;
      if (!all[n]) all[n] = { x: clamp(W * (0.18 + (((n * 0.618) % 1) * 0.64)), w / 2, W - w / 2), y: -60 - n * 46, a: ((((n * 0.37) % 1) - 0.5) * 1.6), vx: (((n * 0.73) % 1) - 0.5) * 160, vy: 0, va: (((n * 0.29) % 1) - 0.5) * 3, l, r, m: 0, i: 0, wait: 0 };
      Object.assign(all[n], { l, r, m: 1 / mass, i: 12 / (mass * (w * w + h * h)) });
    });
    all.length = items.length;

    const steps = 3, dt = Math.min(delta, 0.034) / steps;
    let energy = 0;
    for (let step = 0; step < steps; step++) {
      const held = hand.current;
      for (const p of all) p.vy += 1900 * weight * dt;
      if (held) {
        // The hand pulls on the spot where it took hold, like a short rubber band.
        const p = held.body, c = Math.cos(p.a), s = Math.sin(p.a);
        const rx = held.ax * c - held.ay * s, ry = held.ax * s + held.ay * c;
        const vx = p.vx - p.va * ry, vy = p.vy + p.va * rx;
        const fx = (held.x - p.x - rx) * 420 - vx * 34, fy = (held.y - p.y - ry) * 420 - vy * 34;
        p.vx += fx * dt;
        p.vy += fy * dt;
        p.va += clamp((rx * fy - ry * fx) * (p.i / p.m) * dt, -3, 3);
        p.va *= 1 - 3 * dt;
      }
      const touches: Touch[] = [];
      const meet = (a: Body, b: Body | null, x: number, y: number, nx: number, ny: number, deep: number) => deep > -0.5 && touches.push({ a, b, x, y, nx, ny, deep, push: 0, rub: 0 });
      all.forEach((p, n) => {
        const c = Math.cos(p.a) * p.l, s = Math.sin(p.a) * p.l;
        for (const side of [-1, 1]) {
          const x = p.x + c * side, y = p.y + s * side;
          meet(p, null, x, H, 0, -1, y + p.r - H);
          meet(p, null, 0, y, 1, 0, p.r - x);
          meet(p, null, W, y, -1, 0, x + p.r - W);
          // Both ends of each are checked against the middle line of the other, which keeps piles steady.
          all.forEach((q, k) => {
            if (k === n || Math.abs(q.x - p.x) > p.l + p.r + q.l + q.r || Math.abs(q.y - p.y) > p.l + p.r + q.l + q.r) return;
            const qc = Math.cos(q.a), qs = Math.sin(q.a);
            const t = clamp((x - q.x) * qc + (y - q.y) * qs, -q.l, q.l);
            const dx = x - q.x - qc * t, dy = y - q.y - qs * t, far = Math.hypot(dx, dy) || 0.001;
            meet(p, q, x - (dx / far) * p.r, y - (dy / far) * p.r, dx / far, dy / far, p.r + q.r - far);
          });
        }
      });
      const speed = (t: Touch) => {
        const vx = t.a.vx - t.a.va * (t.y - t.a.y) - (t.b ? t.b.vx - t.b.va * (t.y - t.b.y) : 0);
        const vy = t.a.vy + t.a.va * (t.x - t.a.x) - (t.b ? t.b.vy + t.b.va * (t.x - t.b.x) : 0);
        return [vx, vy];
      };
      const hit = (t: Touch, x: number, y: number) => {
        t.a.vx += x * t.a.m;
        t.a.vy += y * t.a.m;
        t.a.va += ((t.x - t.a.x) * y - (t.y - t.a.y) * x) * t.a.i;
        if (!t.b) return;
        t.b.vx -= x * t.b.m;
        t.b.vy -= y * t.b.m;
        t.b.va -= ((t.x - t.b.x) * y - (t.y - t.b.y) * x) * t.b.i;
      };
      const ease = (t: Touch, nx: number, ny: number) => {
        const ra = (t.x - t.a.x) * ny - (t.y - t.a.y) * nx, rb = t.b ? (t.x - t.b.x) * ny - (t.y - t.b.y) * nx : 0;
        return t.a.m + ra * ra * t.a.i + (t.b ? t.b.m + rb * rb * t.b.i : 0);
      };
      const ready = touches.map(t => {
        const [vx, vy] = speed(t), into = vx * t.nx + vy * t.ny;
        return { t, n: ease(t, t.nx, t.ny), f: ease(t, -t.ny, t.nx), goal: (into < -90 ? -into * bounce : 0) + Math.min(260, Math.max(0, t.deep - 0.4) * 13) };
      });
      for (let pass = 0; pass < 9; pass++)
        for (const { t, n, f, goal } of ready) {
          let [vx, vy] = speed(t);
          const push = Math.max(0, t.push + (goal - vx * t.nx - vy * t.ny) / n);
          hit(t, t.nx * (push - t.push), t.ny * (push - t.push));
          t.push = push;
          [vx, vy] = speed(t);
          const rub = clamp(t.rub - (-vx * t.ny + vy * t.nx) / f, -t.push * grip, t.push * grip);
          hit(t, -t.ny * (rub - t.rub), t.nx * (rub - t.rub));
          t.rub = rub;
        }
      energy = 0;
      for (const p of all) {
        p.vx = clamp(p.vx * (1 - 0.25 * dt), -2600, 2600);
        p.vy = clamp(p.vy, -2600, 2600);
        p.va = clamp(p.va * (1 - 0.9 * dt), -16, 16);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.a += p.va * dt;
        energy = Math.max(energy, Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.va) * 24);
        // Whoever escapes gets thrown back in from above.
        if (p.y > H + 200 || p.x < -200 || p.x > W + 200) Object.assign(p, { x: W / 2, y: -80, vx: 0, vy: 0 });
      }
    }
    items.forEach((item, n) => {
      const p = all[n];
      item.style.transform = `translate(${(p.x - item.offsetWidth / 2).toFixed(2)}px,${(p.y - item.offsetHeight / 2).toFixed(2)}px) rotate(${p.a.toFixed(4)}rad)`;
    });
    calmFor.current = energy < 26 && !hand.current ? calmFor.current + delta : 0;
    return calmFor.current < 0.6;
  });
  useEffect(() => {
    calmFor.current = 0;
    wake();
  }, [live, count, weight, bounce, grip, height, wake]);

  const place = (e: PointerEvent) => {
    const box = yard.current!.getBoundingClientRect(), zoom = yard.current!.clientWidth / (box.width || 1);
    return [(e.clientX - box.left) * zoom, (e.clientY - box.top) * zoom] as const;
  };
  const drop = () => {
    hand.current = null;
    calmFor.current = 0;
    wake();
  };
  const plank = `linear-gradient(#ffffff2b, #0000 12%, #0000 86%, #0004), repeating-linear-gradient(3deg, #0000 0 7px, #00000012 7px 8px), color-mix(in oklab, ${wood}, #000 var(--dark, 0%))`;
  return (
    <div {...rest} ref={root} style={{ position: 'relative', width: '100%', height: live ? height : undefined, minHeight: live ? undefined : height, display: live ? 'block' : 'grid', alignItems: 'end', ...style }}>
      {!bare && (
        <div aria-hidden style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateRows: 'repeat(4, 1fr)', gap: 8, padding: '18px 14px 24px', overflow: 'hidden', borderRadius: 8 }}>
          {[0, 1, 2, 3].map(n => <span key={n} style={{ '--dark': `${64 + (n % 2) * 5}%`, background: plank, borderRadius: 3 } as React.CSSProperties} />)}
          {[0, 1].map(n => <span key={n} style={{ position: 'absolute', top: 0, bottom: 0, [n ? 'right' : 'left']: 0, width: 16, background: plank, borderRadius: 4, boxShadow: `${n ? -4 : 4}px 0 10px #0007` }} />)}
          <span style={{ position: 'absolute', left: -2, right: -2, bottom: 0, height: 26, background: plank, borderRadius: 4, boxShadow: '0 -3px 10px #0006' }} />
          {[0, 1].map(n => <span key={n} style={{ position: 'absolute', bottom: 9, [n ? 'right' : 'left']: 5, width: 7, height: 7, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #eee, #777 60%, #333)' }} />)}
        </div>
      )}
      <div
        ref={yard}
        onPointerDown={e => {
          const item = [...yard.current!.children].findIndex(child => child.contains(e.target as Node));
          const body = bodies.current[item];
          if (!live || !body || e.button) return;
          const [x, y] = place(e), c = Math.cos(-body.a), s = Math.sin(-body.a), dx = x - body.x, dy = y - body.y;
          hand.current = { body, ax: dx * c - dy * s, ay: dx * s + dy * c, x, y, moved: 0 };
          calmFor.current = 0;
          wake();
          // The window hears about it when a throw ends outside.
          const move = (event: globalThis.PointerEvent) => {
            const held = hand.current, box = yard.current?.getBoundingClientRect();
            if (!held || !box) return;
            const zoom = yard.current!.clientWidth / (box.width || 1), nx = (event.clientX - box.left) * zoom, ny = (event.clientY - box.top) * zoom;
            held.moved += Math.hypot(nx - held.x, ny - held.y);
            Object.assign(held, { x: nx, y: ny });
          };
          const end = () => {
            const moved = hand.current?.moved ?? 0;
            drop();
            removeEventListener('pointermove', move);
            removeEventListener('pointerup', end);
            removeEventListener('pointercancel', end);
            // A throw is not a click.
            if (moved > 8) {
              const swallow = (event: MouseEvent) => (event.preventDefault(), event.stopPropagation());
              addEventListener('click', swallow, { capture: true, once: true });
              setTimeout(() => removeEventListener('click', swallow, true), 60);
            }
          };
          addEventListener('pointermove', move);
          addEventListener('pointerup', end);
          addEventListener('pointercancel', end);
        }}
        onDragStart={e => e.preventDefault()}
        style={{ position: live ? 'absolute' : 'relative', inset: live && !bare ? '0 16px 26px' : 0, margin: live || bare ? 0 : '0 16px', padding: live ? 0 : '24px 10px 38px', display: live ? 'block' : 'flex', flexWrap: 'wrap', gap: 10, alignContent: 'end' }}
      >
        {Children.map(children, child => (
          <div style={{ position: live ? 'absolute' : 'relative', left: 0, top: 0, width: 'max-content', maxWidth: '100%', cursor: live ? 'grab' : undefined, touchAction: live ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none', transform: live ? 'translateY(-400px)' : undefined, willChange: live ? 'transform' : undefined }}>{child}</div>
        ))}
      </div>
    </div>
  );
}
