'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface MurmurationProps extends ComponentProps<'div'> {
  /** Number of birds, up to 3000. */
  birds?: number;
  /** Size of the nearest birds in pixels. */
  size?: number;
  /** How fast they fly. */
  speed?: number;
  /** How tightly the flock holds together, from 0 to 1. */
  cohesion?: number;
  /** Makes the pointer a hawk that the flock splits around. */
  hawk?: boolean;
  /** Color of the birds. */
  color?: string;
}

const LAYERS = 4;
const STEP = 1 / 60;

/** A flock of starlings at dusk. Each bird only watches its neighbours, and the shapes follow from that. */
export default function Murmuration({
  birds = 1100,
  size = 6,
  speed = 1,
  cohesion = 0.5,
  hawk = true,
  color = 'var(--foreground, CanvasText)',
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: MurmurationProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const threat = useRef({ x: 0, y: 0, near: 0, inside: false });
  const flock = useRef({ count: 0, clock: 0, spare: 0, at: new Float32Array(0), go: new Float32Array(0), heads: new Int32Array(0), next: new Int32Array(0) });

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);

    const s = flock.current;
    // Small sections get a smaller flock, so it never turns into a solid blob.
    const count = Math.round(Math.min(Math.max(birds, 0), 3000, (width * height) / 90));
    // The flock flies in a box as deep as it is tall, measured in pixels.
    const deep = height * 0.7;
    if (s.count !== count) {
      s.count = count;
      s.at = new Float32Array(count * 3);
      s.go = new Float32Array(count * 3);
      s.next = new Int32Array(count);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const far = Math.sqrt(Math.random()) * height * 0.3;
        s.at.set([width * 0.5 + Math.cos(angle) * far * 1.6, height * 0.45 + Math.sin(angle) * far * 0.8, (Math.random() - 0.5) * deep * 0.6], i * 3);
        s.go.set([60 + Math.random() * 40, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60], i * 3);
      }
    }

    const cell = 30;
    const cols = Math.ceil(width / cell) + 8;
    const rows = Math.ceil(height / cell) + 8;
    if (s.heads.length !== cols * rows) s.heads = new Int32Array(cols * rows);
    const slot = (x: number, y: number) =>
      Math.min(rows - 1, Math.max(0, Math.floor(y / cell) + 4)) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / cell) + 4));
    // Elbow room grows with the section, so the flock fills a wide hero as well as a small card.
    const room = Math.min(30, 1.15 * Math.sqrt((width * height) / Math.max(count, 1)));
    const pace = Math.min(150, 70 + height * 0.14);

    const advance = () => {
      s.clock += STEP * speed;
      const t = s.clock;
      const { at, go } = s;
      s.heads.fill(-1);
      for (let i = 0; i < count; i++) {
        const c = slot(at[i * 3], at[i * 3 + 1]);
        s.next[i] = s.heads[c];
        s.heads[c] = i;
      }
      // The flock strings itself between two wandering points, which stretch it, fold it and gather it up.
      const roost = [0, 1].map(n => [
        width * (0.5 + 0.33 * Math.sin(t * 0.23 + n * 2.3)),
        height * (0.47 + 0.24 * Math.sin(t * 0.34 + n * 1.9 + 0.6)),
        deep * 0.3 * Math.sin(t * 0.27 + n * 1.7)
      ]);
      const h = threat.current;
      h.near += ((h.inside && hawk ? 1 : 0) - h.near) * 0.08;
      const pull = 0.35 + cohesion * 1.3;

      for (let i = 0; i < count; i++) {
        const a = i * 3;
        const [x, y, z] = [at[a], at[a + 1], at[a + 2]];
        let ax = 0, ay = 0, az = 0;
        let vx = 0, vy = 0, vz = 0, mx = 0, my = 0, mz = 0, seen = 0;
        const cx = Math.floor(x / cell) + 4;
        const cy = Math.floor(y / cell) + 4;
        for (let row = Math.max(0, cy - 1); row <= Math.min(rows - 1, cy + 1); row++) {
          for (let col = Math.max(0, cx - 1); col <= Math.min(cols - 1, cx + 1); col++) {
            // Starlings track about seven neighbours, not the whole crowd.
            for (let j = s.heads[row * cols + col], looked = 0; j >= 0 && looked < 5; j = s.next[j], looked++) {
              if (j === i) continue;
              const b = j * 3;
              const dx = at[b] - x, dy = at[b + 1] - y, dz = at[b + 2] - z;
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 > 2600) continue;
              seen++;
              vx += go[b]; vy += go[b + 1]; vz += go[b + 2];
              mx += dx; my += dy; mz += dz;
              if (d2 < room * room) {
                const shove = (room * 3.4) / (Math.sqrt(d2) + 3);
                ax -= dx * shove; ay -= dy * shove; az -= dz * shove;
              }
            }
          }
        }
        if (seen) {
          ax += (vx / seen - go[a]) * 2.4 + (mx / seen) * 0.7 * pull;
          ay += (vy / seen - go[a + 1]) * 2.4 + (my / seen) * 0.7 * pull;
          az += (vz / seen - go[a + 2]) * 2.4 + (mz / seen) * 0.7 * pull;
        }
        const part = i / count;
        const [hx, hy, hz] = [0, 1, 2].map(n => roost[0][n] + (roost[1][n] - roost[0][n]) * part - at[a + n]);
        const away = Math.hypot(hx, hy, hz) || 1;
        const tug = Math.min(away * 1.1, 300) * pull;
        ax += (hx / away) * tug; ay += (hy / away) * tug * 1.35; az += (hz / away) * tug;
        // Nobody flies out of the picture.
        const edge = 70;
        if (x < edge) ax += (edge - x) * 9;
        if (x > width - edge) ax -= (x - width + edge) * 9;
        if (y < edge) ay += (edge - y) * 9;
        if (y > height - edge) ay -= (y - height + edge) * 9;
        if (h.near > 0.02) {
          const dx = x - h.x, dy = y - h.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 130) {
            const fear = ((1 - d / 130) ** 1.4) * 1500 * h.near;
            ax += (dx / d) * fear; ay += (dy / d) * fear; az += (z < 0 ? -1 : 1) * fear * 0.3;
          }
        }
        go[a] += ax * STEP; go[a + 1] += ay * STEP; go[a + 2] += az * STEP;
        const v = Math.hypot(go[a], go[a + 1], go[a + 2]) || 1;
        const want = Math.min(Math.max(v, pace * 0.75), pace * 1.7) / v;
        go[a] *= want; go[a + 1] *= want; go[a + 2] *= want;
        at[a] += go[a] * STEP * speed; at[a + 1] += go[a + 1] * STEP * speed; at[a + 2] += go[a + 2] * STEP * speed;
      }
    };

    if (still) {
      // One settled frame, a few seconds into the flight.
      if (s.clock < 3) for (let i = 0; i < 200; i++) advance();
    } else {
      s.spare = Math.min(s.spare + delta, STEP * 3);
      while (s.spare >= STEP) {
        advance();
        s.spare -= STEP;
      }
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = getComputedStyle(surface).color;
    const paths = Array.from({ length: LAYERS }, () => new Path2D());
    for (let i = 0; i < count; i++) {
      const a = i * 3;
      const near = Math.min(0.999, Math.max(0, 0.5 + s.at[a + 2] / deep));
      const span = size * (0.42 + 0.58 * near);
      const v = Math.hypot(s.go[a], s.go[a + 1]) || 1;
      const dx = s.go[a] / v, dy = s.go[a + 1] / v;
      // Wings beat out of step. Seen from the ground, a beat makes the bird wider and narrower.
      const wing = span * (0.3 + 0.7 * Math.abs(Math.sin(s.clock * 9 + i * 1.7)));
      const x = s.at[a], y = s.at[a + 1];
      const path = paths[Math.floor(near * LAYERS)];
      path.moveTo(x - dy * wing - dx * span * 0.45, y + dx * wing - dy * span * 0.45);
      path.lineTo(x + dx * span * 0.55, y + dy * span * 0.55);
      path.lineTo(x + dy * wing - dx * span * 0.45, y - dx * wing - dy * span * 0.45);
      path.lineTo(x - dx * span * 0.12, y - dy * span * 0.12);
      path.closePath();
    }
    paths.forEach((path, i) => {
      const near = (i + 0.5) / LAYERS;
      context.globalAlpha = 0.3 + near * 0.65;
      context.fill(path);
    });
    return speed > 0;
  });

  const chase = (event: PointerEvent<HTMLDivElement>) => {
    const box = canvas.current!.getBoundingClientRect();
    Object.assign(threat.current, { x: event.clientX - box.left, y: event.clientY - box.top, inside: true });
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    threat.current.inside = false;
    onPointerLeave?.(event);
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }} onPointerMove={chase} onPointerLeave={leave}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color }} />
      {children}
    </div>
  );
}
