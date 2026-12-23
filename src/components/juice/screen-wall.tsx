'use client';
import { useMemo, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ScreenWallProps extends ComponentProps<'div'> {
  /** Pictures shown on the screens. They repeat when there are fewer than the wall needs. */
  images: string[];
  rows?: number;
  /** Degrees the wall turns each second. Alternate rows turn the other way. */
  speed?: number;
  /** Leans the wall back, in degrees. */
  tilt?: number;
  /** Darkness of the screens the light isn't on, from 0 to 1. */
  dim?: number;
  /** Radius of the light that follows the pointer, in pixels. */
  light?: number;
  paused?: boolean;
}

const PER_ROW = 18;
const RADIUS = 1150;
const WIDTH = 2 * RADIUS * Math.tan(Math.PI / PER_ROW) - 26;
const HEIGHT = WIDTH * 0.625;

export default function ScreenWall({
  images,
  rows = 3,
  speed = 1.6,
  tilt = -5,
  dim = 0.72,
  light = 300,
  paused = false,
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: ScreenWallProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const s = useRef({ turn: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, glow: 0, over: false });

  useOnscreenFrame(root, (_, dt, still) => {
    const v = s.current;
    const ease = 1 - Math.exp(-4 * dt);
    if (!still && !paused) v.turn += dt * speed;
    if (!still) {
      v.x += (v.tx - v.x) * ease;
      v.y += (v.ty - v.y) * ease;
      v.glow += ((v.over ? 1 : 0) - v.glow) * ease;
    }
    if (stage.current) {
      stage.current.style.transform = `translateZ(${RADIUS * 0.78}px) rotateX(${tilt - (v.y - 0.5) * 5}deg) rotateY(${(v.x - 0.5) * 9}deg)`;
      Array.from(stage.current.children).forEach((row, i) => {
        (row as HTMLElement).style.transform = `translateY(${(i - (rows - 1) / 2) * (HEIGHT + 26)}px) rotateY(${(i % 2 ? -1 : 1) * v.turn + i * 7}deg)`;
      });
    }
    if (shade.current) {
      shade.current.style.setProperty('--x', `${v.x * 100}%`);
      shade.current.style.setProperty('--y', `${v.y * 100}%`);
      shade.current.style.setProperty('--glow', String(v.glow));
    }
    return !still;
  });

  const wall = useMemo(
    () =>
      images.length
        ? Array.from({ length: rows }, (_, row) => Array.from({ length: PER_ROW }, (_, i) => images[(i + row * 7) % images.length]))
        : [],
    [images, rows]
  );

  return (
    <div
      {...props}
      ref={root}
      style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', background: 'var(--background, #000)', ...style }}
      onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect();
        Object.assign(s.current, { tx: (event.clientX - box.left) / box.width, ty: (event.clientY - box.top) / box.height, over: event.pointerType === 'mouse' });
        onPointerMove?.(event);
      }}
      onPointerLeave={event => {
        Object.assign(s.current, { tx: 0.5, ty: 0.5, over: false });
        onPointerLeave?.(event);
      }}
    >
      <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: -2, display: 'grid', placeItems: 'center', perspective: 900, pointerEvents: 'none' }}>
        {/* The camera stands inside a ring of screens, so the ones at the edges lean toward you. */}
        <div ref={stage} style={{ position: 'relative', width: 0, height: 0, transformStyle: 'preserve-3d' }}>
          {wall.map((row, r) => (
            <div key={r} style={{ position: 'absolute', transformStyle: 'preserve-3d', willChange: 'transform' }}>
              {row.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt=""
                  draggable={false}
                  style={{
                    position: 'absolute', left: -WIDTH / 2, top: -HEIGHT / 2, width: WIDTH, height: HEIGHT, maxWidth: 'none',
                    objectFit: 'cover', borderRadius: 16, backfaceVisibility: 'hidden',
                    transform: `rotateY(${(i * 360) / PER_ROW}deg) translateZ(${-RADIUS}px)`
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div
        aria-hidden
        ref={shade}
        style={{
          position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none', background: 'var(--background, #000)', opacity: dim,
          mask: `radial-gradient(circle ${light}px at var(--x, 50%) var(--y, 50%), rgb(0 0 0 / calc(1 - .85 * var(--glow, 0))), #000)`
        }}
      />
      {children}
    </div>
  );
}
