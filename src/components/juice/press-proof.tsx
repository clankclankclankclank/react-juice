'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { toRgb } from '@/lib/pixel-shader';

export interface PressProofProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** How far apart the plates start, as a share of the font size. */
  spread?: number;
  /** How quickly the plates slide into line. */
  speed?: number;
  /** How hard the pointer knocks them out of line again. 0 leaves them alone. */
  knock?: number;
  /** Three ink colors. Leave it out for cyan, pink and yellow on light pages, and red, green and blue on dark ones. */
  inks?: readonly [string, string, string];
}

const LIGHT = ['#00aeef', '#ff2f8b', '#ffd500'] as const;
const DARK = ['#ff3b3b', '#1fe06a', '#3f74ff'] as const;

/** A headline printed from three ink plates that slide into register. Brush it and they slip out again. */
export default function PressProof({ children, spread = 0.22, speed = 1, knock = 1, inks, style, onPointerMove, ...rest }: PressProofProps) {
  const root = useRef<HTMLSpanElement>(null);
  const plates = useRef<(HTMLSpanElement | null)[]>([]);
  const press = useRef({ text: '', time: 0, bodies: [0, 1, 2].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, turn: 0 })), px: 0, py: 0, at: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current!;
    const css = getComputedStyle(element);
    const size = parseFloat(css.fontSize);
    const [r, g, b] = toRgb(css.outlineColor);
    const dark = r * 0.3 + g * 0.59 + b * 0.11 < 0.5;
    const p = press.current;
    if (p.text !== children) {
      p.text = children;
      p.time = 0;
      p.bodies.forEach((body, i) => {
        const angle = (-100 + i * 125) * (Math.PI / 180);
        Object.assign(body, { x: Math.cos(angle) * spread * size, y: Math.sin(angle) * spread * size * 0.7, vx: 0, vy: 0, turn: (i - 1) * 1.6 * Math.min(1, spread * 4) });
      });
    }
    p.time += delta * speed;
    let far = 0;
    p.bodies.forEach((body, i) => {
      if (still) Object.assign(body, { x: 0, y: 0, vx: 0, vy: 0, turn: 0 });
      // The plates are lined up one at a time.
      if (p.time > 0.35 + i * 0.22) {
        const parts = Math.max(1, Math.ceil((delta * speed) / 0.008));
        const dt = (delta * speed) / parts;
        for (let s = 0; s < parts; s++) {
          body.vx += (-body.x * 120 - body.vx * 15) * dt;
          body.vy += (-body.y * 120 - body.vy * 15) * dt;
          body.x += body.vx * dt;
          body.y += body.vy * dt;
        }
        body.turn *= Math.exp(-delta * speed * 8);
      }
      far = Math.max(far, Math.hypot(body.x, body.y), Math.abs(body.turn) * size * 0.04, Math.hypot(body.vx, body.vy) * 0.02);
      const plate = plates.current[i];
      if (!plate) return;
      plate.style.transform = `translate(${body.x}px, ${body.y}px) rotate(${body.turn}deg)`;
      plate.style.color = (inks ?? (dark ? DARK : LIGHT))[i];
      plate.style.mixBlendMode = dark ? 'screen' : 'multiply';
    });
    // Once the plates meet, the real text takes over in its own color.
    const apart = Math.min(1, far / Math.max(0.7, size * 0.012));
    plates.current.forEach(plate => { if (plate) plate.style.opacity = String(apart); });
    element.style.setProperty('-webkit-text-fill-color', apart > 0.98 ? 'transparent' : apart < 0.02 ? '' : `color-mix(in srgb, currentColor ${Math.round((1 - apart) * 100)}%, transparent)`);
    return p.time < 1 || far > 0.05;
  });

  const brush = (event: PointerEvent<HTMLSpanElement>) => {
    const p = press.current;
    const quick = event.timeStamp - p.at < 120;
    const [dx, dy] = quick ? [event.clientX - p.px, event.clientY - p.py] : [0, 0];
    Object.assign(p, { px: event.clientX, py: event.clientY, at: event.timeStamp });
    if (knock > 0 && p.time > 1 && (dx || dy)) {
      p.bodies.forEach((body, i) => {
        // Each plate is a little looser than the last, so they part as they move.
        const loose = [1, -0.55, 0.45][i] * knock * 5;
        body.vx = Math.max(-420, Math.min(420, body.vx + dx * loose));
        body.vy = Math.max(-420, Math.min(420, body.vy + dy * loose));
      });
      wake();
    }
    onPointerMove?.(event);
  };

  return (
    <span
      {...rest}
      ref={root}
      onPointerMove={brush}
      // The outline is never drawn. It lets the browser resolve the page color.
      style={{ position: 'relative', display: 'inline-block', isolation: 'isolate', outline: '0 solid var(--background, Canvas)', ...style }}
    >
      {children}
      {[0, 1, 2].map(i => (
        <span key={i} ref={element => { plates.current[i] = element; }} aria-hidden style={{ position: 'absolute', inset: 0, opacity: 0, pointerEvents: 'none', userSelect: 'none', WebkitTextFillColor: 'currentColor' }}>{children}</span>
      ))}
    </span>
  );
}
