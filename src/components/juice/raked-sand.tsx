'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface RakedSandStone {
  /** Center of the stone, as a share of the width and height. */
  x: number;
  y: number;
  /** Radius in pixels. */
  size: number;
}

export interface RakedSandProps extends ComponentProps<'div'> {
  /** Color of the sand. */
  sand?: string;
  /** Color of the stones. */
  stone?: string;
  /** Space between two lines in pixels. */
  gap?: number;
  /** How deep the grooves look, from 0 to 1. */
  depth?: number;
  /** Where the stones lie. */
  stones?: readonly RakedSandStone[];
  /** Size of the space the pointer parts in the lines, in pixels. 0 ignores the pointer. */
  reach?: number;
  /** Lets an unseen hand wander over the sand while there is no pointer. */
  wander?: boolean;
}

const LYING: readonly RakedSandStone[] = [{ x: 0.86, y: 0.28, size: 40 }, { x: 0.78, y: 0.42, size: 22 }, { x: 0.12, y: 0.78, size: 30 }];
const STEP = 9;

/** A raked sand garden. The lines flow around the stones the way water would, and around your pointer too. */
export default function RakedSand({
  sand = 'var(--card, #ece7dc)',
  stone = 'var(--muted, #8b8780)',
  gap = 13,
  depth = 0.65,
  stones = LYING,
  reach = 46,
  wander = true,
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: RakedSandProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef({ x: 0, y: 0, toX: 0, toY: 0, size: 0, inside: false, time: 0, placed: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    const css = getComputedStyle(surface);

    const h = hand.current;
    h.time += delta;
    const roam = wander && !still && reach > 0;
    if (!h.inside && roam) {
      h.toX = width * (0.5 + 0.36 * Math.sin(h.time * 0.31));
      h.toY = height * (0.5 + 0.3 * Math.sin(h.time * 0.47 + 1));
    }
    if (!h.placed) Object.assign(h, { x: h.toX, y: h.toY, placed: true });
    const ease = still ? 1 : 1 - Math.exp(-delta * (h.inside ? 9 : 1.6));
    h.x += (h.toX - h.x) * ease;
    h.y += (h.toY - h.y) * ease;
    const size = reach > 0 && (h.inside || roam) ? reach : 0;
    h.size += (size - h.size) * (still ? 1 : 1 - Math.exp(-delta * 4));

    const shrink = Math.min(1, width / 700);
    const lying = stones.map(s => ({ x: s.x * width, y: s.y * height, r: s.size * (0.6 + 0.4 * shrink) }));
    // Each stone leaves a little bare sand around it.
    const blocks = [...lying.map(s => ({ ...s, r: s.r + gap * 0.7 })), ...(h.size > 1 ? [{ x: h.x, y: h.y, r: h.size }] : [])];
    const space = Math.max(5, gap);
    const lines: Path2D[] = [new Path2D(), new Path2D()];
    const lift = Math.max(0.7, space * 0.12);
    for (let from = -space * 8; from < height + space * 8; from += space) {
      const points: number[] = [];
      for (let x = -STEP; x <= width + STEP; x += STEP) {
        let y = from;
        for (const block of blocks) {
          const across = x - block.x;
          const start = from - block.y;
          if (Math.abs(across) > block.r * 9 || Math.abs(start) > block.r * 9) continue;
          // Smooth flow around a circle: solve for the height at which this line passes the stone.
          const side = start < 0 ? -1 : 1;
          let off = side * Math.max(Math.abs(start), block.r);
          for (let n = 0; n < 5; n++) off = start + (off * block.r * block.r) / Math.max(across * across + off * off, block.r * block.r);
          // Far from a stone the bend fades out, or the lines would show a step.
          const far = Math.max(Math.abs(across), Math.abs(start)) / (block.r * 9);
          y += (off - start) * (1 - far * far) ** 2;
        }
        points.push(x, y);
      }
      [-lift, lift].forEach((shift, n) => {
        lines[n].moveTo(points[0], points[1] + shift);
        for (let i = 2; i < points.length - 2; i += 2) {
          lines[n].quadraticCurveTo(points[i], points[i + 1] + shift, (points[i] + points[i + 2]) / 2, (points[i + 1] + points[i + 3]) / 2 + shift);
        }
      });
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = css.color;
    context.fillRect(0, 0, width, height);
    context.lineWidth = lift * 2;
    // The near side of a groove is in shade and the far side catches the light.
    context.strokeStyle = '#000';
    context.globalAlpha = 0.34 * depth;
    context.stroke(lines[0]);
    context.strokeStyle = '#fff';
    context.globalAlpha = 0.2 * depth;
    context.stroke(lines[1]);

    lying.forEach((s, i) => {
      const lump = (grow: number) => {
        context.beginPath();
        for (let n = 0; n <= 40; n++) {
          const a = (n / 40) * Math.PI * 2;
          const r = s.r * (1 + 0.07 * Math.sin(a * 2 + i * 2) + 0.045 * Math.sin(a * 3 + i * 5)) + grow;
          context.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.86);
        }
        context.closePath();
      };
      context.save();
      context.globalAlpha = 1;
      context.shadowColor = 'rgb(0 0 0 / 0.45)';
      context.shadowBlur = s.r * 0.5 * dpr;
      context.shadowOffsetX = s.r * 0.16 * dpr;
      context.shadowOffsetY = s.r * 0.26 * dpr;
      context.fillStyle = css.outlineColor;
      lump(0);
      context.fill();
      context.restore();
      const round = context.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.45, s.r * 0.1, s.x, s.y, s.r * 1.15);
      round.addColorStop(0, 'rgb(255 255 255 / 0.3)');
      round.addColorStop(0.5, 'rgb(255 255 255 / 0)');
      round.addColorStop(1, 'rgb(0 0 0 / 0.42)');
      context.globalAlpha = 1;
      context.fillStyle = round;
      lump(0);
      context.fill();
    });
    return roam || Math.hypot(h.toX - h.x, h.toY - h.y) > 0.3 || Math.abs(size - h.size) > 0.2;
  });

  const rake = (event: PointerEvent<HTMLDivElement>) => {
    const box = canvas.current!.getBoundingClientRect();
    Object.assign(hand.current, { toX: event.clientX - box.left, toY: event.clientY - box.top, inside: true });
    wake();
    onPointerMove?.(event);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    hand.current.inside = false;
    wake();
    onPointerLeave?.(event);
  };

  return (
    <div {...rest} ref={root} onPointerMove={rake} onPointerLeave={leave} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      {/* The outline is never drawn. It lets the browser resolve the color of the stones. */}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color: sand, background: sand, outline: `0 solid ${stone}` }} />
      {children}
    </div>
  );
}
