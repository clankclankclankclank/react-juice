'use client';

import { useCallback, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FruitStickerProps extends Omit<ComponentProps<'span'>, 'color'> {
  children: ReactNode;
  /** Called when the sticker is off. */
  onPeel?: () => void;
  /** Whether it is stuck on, when you control it. */
  stuck?: boolean;
  /** Name of the button that keyboards and screen readers use. */
  label?: string;
  color?: string;
  /** Color of the sticky side. */
  back?: string;
  /** Rounds the corners. '50%' makes an oval. */
  radius?: number | string;
  /** How far the edge lifts when someone points at it, in pixels. */
  lift?: number;
  /** Share that has to be peeled before it lets go. */
  grip?: number;
}

type Point = readonly [number, number];

/** Cuts a box along a line and keeps the side the normal points to. */
function side(w: number, h: number, mid: Point, nx: number, ny: number) {
  const box: Point[] = [[-60, -60], [w + 60, -60], [w + 60, h + 60], [-60, h + 60]];
  const far = (p: Point) => (p[0] - mid[0]) * nx + (p[1] - mid[1]) * ny;
  const kept: string[] = [];
  box.forEach((p, i) => {
    const q = box[(i + 1) % 4], a = far(p), b = far(q);
    if (a >= 0) kept.push(`${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`);
    if (a * b < 0) kept.push(`${(p[0] + ((q[0] - p[0]) * a) / (a - b)).toFixed(1)}px ${(p[1] + ((q[1] - p[1]) * a) / (a - b)).toFixed(1)}px`);
  });
  return kept.length > 2 ? `polygon(${kept.join()})` : 'polygon(0 0,0 0,0 0)';
}

/** A sticker like the ones on fruit. Take it by the edge and peel it off. */
export default function FruitSticker({ children, onPeel, stuck, label = 'Peel off the sticker', color = 'var(--primary, #ff5a3d)', back = '#efe9dc', radius = '50%', lift = 16, grip = 0.5, style, ...rest }: FruitStickerProps) {
  const root = useRef<HTMLSpanElement>(null);
  const front = useRef<HTMLSpanElement>(null);
  const flap = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);
  // `edge` is where the sticker was taken, `now` is where that point has been pulled to.
  const s = useRef({ edge: [0, 0] as Point, now: [0, 0] as Point, v: [0, 0] as Point, goal: null as Point | null, held: false, off: false, hot: false, moved: 0, start: [0, 0] as Point });
  const shown = stuck ?? !gone;
  const [was, setWas] = useState(shown);
  if (was !== shown) setWas(shown);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const v = s.current, a = front.current, b = flap.current;
    if (!a || !b) return false;
    const w = a.offsetWidth, h = a.offsetHeight;
    const goal = v.goal ?? v.edge;
    if (v.held || still) v.now = goal;
    else {
      const stiff = v.off ? 90 : 260, damp = v.off ? 15 : 21;
      const step = [0, 1].map(i => v.v[i] + ((goal[i] - v.now[i]) * stiff - v.v[i] * damp) * delta) as unknown as Point;
      v.v = step;
      v.now = [v.now[0] + step[0] * delta, v.now[1] + step[1] * delta];
    }
    const dx = v.now[0] - v.edge[0], dy = v.now[1] - v.edge[1], far = Math.hypot(dx, dy);
    const inward = dx * (w / 2 - v.edge[0]) + dy * (h / 2 - v.edge[1]) > 0;
    if (far < 0.6 || (!inward && !v.off)) {
      a.style.clipPath = 'none';
      b.style.visibility = 'hidden';
    } else {
      // Paper folds along the line halfway between the two points, and the flap is its mirror image.
      const nx = dx / far, ny = dy / far, mid: Point = [v.edge[0] + dx / 2, v.edge[1] + dy / 2];
      const along = 2 * (mid[0] * nx + mid[1] * ny);
      a.style.clipPath = side(w, h, mid, nx, ny);
      b.style.visibility = 'visible';
      b.style.clipPath = side(w, h, mid, -nx, -ny);
      b.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${along * nx},${along * ny})`;
      const angle = Math.atan2(-nx, ny), long = Math.abs(w * nx) + Math.abs(h * ny);
      const fold = (mid[0] - w / 2) * -nx + (mid[1] - h / 2) * -ny + long / 2;
      b.style.backgroundImage = `linear-gradient(${angle}rad,#0000 ${fold - 1}px,#0007 ${fold}px,#0002 ${fold + 7}px,#fffc ${fold + 15}px,#fff3 ${fold + 26}px,#0001 ${fold + 48}px,#0003 ${fold + 90}px)`;
    }
    const settled = Math.hypot(goal[0] - v.now[0], goal[1] - v.now[1]) + Math.hypot(...v.v) * 0.04 < 0.4;
    return !v.held && !settled;
  });

  const box = () => root.current!.getBoundingClientRect();
  /** The nearest point on the rim, so it can be taken anywhere around the edge. */
  const rim = (x: number, y: number): Point => {
    const w = front.current!.offsetWidth, h = front.current!.offsetHeight;
    const a = Math.atan2((y - h / 2) / h, (x - w / 2) / w);
    const round = getComputedStyle(front.current!).borderTopLeftRadius.endsWith('%') ? 1 : 1.24;
    return [Math.min(w, Math.max(0, w / 2 + (Math.cos(a) * w * round) / 2)), Math.min(h, Math.max(0, h / 2 + (Math.sin(a) * h * round) / 2))];
  };
  const inward = (edge: Point, far: number): Point => {
    const x = front.current!.offsetWidth / 2 - edge[0], y = front.current!.offsetHeight / 2 - edge[1], long = Math.hypot(x, y) || 1;
    return [edge[0] + (x / long) * far, edge[1] + (y / long) * far];
  };
  const local = (e: PointerEvent): Point => {
    const b = box(), zoom = root.current!.offsetWidth / (b.width || 1);
    return [(e.clientX - b.left) * zoom, (e.clientY - b.top) * zoom];
  };

  const off = useCallback(() => {
    const v = s.current, host = front.current?.parentElement;
    if (v.off || !host) return;
    v.off = true;
    v.held = false;
    const finish = () => {
      setGone(true);
      onPeel?.();
      Object.assign(v, { off: false, goal: null, now: v.edge, v: [0, 0], hot: false });
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    const w = front.current!.offsetWidth, h = front.current!.offsetHeight;
    const dx = v.now[0] - v.edge[0], dy = v.now[1] - v.edge[1], far = Math.hypot(dx, dy) || 1;
    // Pull on in the same direction until nothing is left on the fruit, then let it flutter down.
    const reach = 2.15 * Math.hypot(w, h);
    v.goal = [v.edge[0] + (dx / far) * reach, v.edge[1] + (dy / far) * reach];
    wake();
    const fall = host.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${(dx / far) * 14}px,${(dy / far) * 14 - 8}px) rotate(${dx > 0 ? 7 : -7}deg)`, opacity: 1, offset: 0.36 },
        { transform: `translate(${(dx / far) * 60}px,${120 + h * 0.4}px) rotate(${dx > 0 ? 46 : -46}deg)`, opacity: 0 }
      ],
      { duration: 900, easing: 'cubic-bezier(.4,.1,.7,.7)' }
    );
    fall.onfinish = finish;
  }, [onPeel, wake]);

  const rest_ = () => {
    const v = s.current;
    if (v.off) return;
    Object.assign(v, { held: false, goal: null });
    wake();
  };

  const shape: CSSProperties = { borderRadius: radius };
  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', visibility: shown ? 'visible' : 'hidden', userSelect: 'none', WebkitUserSelect: 'none', ...style }}>
      <style>{'[data-fruit-sticker]:has(button:focus-visible){outline:3px solid var(--ring, #fff);outline-offset:4px}'}</style>
      <span
        data-fruit-sticker
        onPointerMove={e => {
          const v = s.current, p = local(e);
          if (v.off) return;
          if (v.held) {
            v.goal = [v.edge[0] + p[0] - v.start[0], v.edge[1] + p[1] - v.start[1]];
            v.moved = Math.max(v.moved, Math.hypot(p[0] - v.start[0], p[1] - v.start[1]));
          } else if (e.pointerType !== 'touch') {
            // A new edge is chosen only while the sticker lies flat.
            if (!v.goal && Math.hypot(v.now[0] - v.edge[0], v.now[1] - v.edge[1]) < 2) {
              v.edge = v.now = rim(...p);
              v.v = [0, 0];
            }
            v.goal = inward(v.edge, lift);
          }
          wake();
        }}
        onPointerLeave={() => !s.current.held && rest_()}
        onPointerDown={e => {
          const v = s.current, p = local(e);
          if (v.off) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const edge = rim(...p);
          if (!v.goal) Object.assign(v, { edge, now: edge });
          // Start from the lifted edge, so nothing jumps.
          Object.assign(v, { held: true, moved: 0, start: [p[0] - (v.now[0] - v.edge[0]), p[1] - (v.now[1] - v.edge[1])], goal: v.now, v: [0, 0] });
        }}
        onPointerUp={() => {
          const v = s.current;
          if (!v.held) return;
          const long = Math.hypot(front.current!.offsetWidth, front.current!.offsetHeight);
          if (Math.hypot(v.now[0] - v.edge[0], v.now[1] - v.edge[1]) > long * grip) off();
          else rest_();
        }}
        onPointerCancel={rest_}
        style={{ ...shape, position: 'relative', display: 'block', cursor: 'grab', touchAction: 'none' }}
      >
        <span ref={front} style={{ ...shape, position: 'relative', display: 'grid', placeItems: 'center', background: `radial-gradient(ellipse at 34% 18%, #ffffff70, #fff0 46%), ${color}`, color: '#fff', boxShadow: 'inset 0 0 0 2px #ffffffd0, inset 0 0 0 4px #0000001f' }}>{children}</span>
        <span aria-hidden style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 5px 6px #0007)', pointerEvents: 'none' }}>
          <span ref={flap} style={{ ...shape, position: 'absolute', inset: 0, visibility: 'hidden', background: back, transformOrigin: '0 0' }} />
        </span>
        <button
          type="button"
          aria-label={label}
          onClick={e => {
            // Only keys get here. Pointers have to do the peeling.
            if (e.detail) return;
            const v = s.current;
            const w = front.current!.offsetWidth;
            v.edge = rim(w, 0);
            v.now = inward(v.edge, lift);
            off();
          }}
          style={{ position: 'absolute', inset: 0, padding: 0, border: 0, borderRadius: 'inherit', background: 'none', opacity: 0, pointerEvents: 'none' }}
        />
      </span>
    </span>
  );
}
