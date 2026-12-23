'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { toRgb } from '@/lib/pixel-shader';

export interface SundialProps extends ComponentProps<'span'> {
  /** Longest shadow, as a share of the font size. */
  length?: number;
  /** Lets the pointer be the sun. Otherwise it crosses the sky by itself. */
  follow?: boolean;
  /** How fast the sun crosses the sky by itself. 0 holds it still. */
  speed?: number;
  /** Color of the shadow where it leaves the letters. */
  color?: string;
  /** Color behind the text, which the shadow fades into. */
  ground?: string;
}

const STEPS = 44;

/** Letters that stand up and cast a long shadow, with your pointer as the sun. */
export default function Sundial({
  length = 0.9,
  follow = true,
  speed = 1,
  color = 'var(--primary, #4f8dff)',
  ground = 'var(--background, Canvas)',
  children,
  style,
  ...rest
}: SundialProps) {
  const root = useRef<HTMLSpanElement>(null);
  const sun = useRef({ x: -0.6, y: -0.8, time: 0, px: 0, py: 0, seen: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current!;
    const css = getComputedStyle(element);
    const s = sun.current;
    s.time += delta * speed;
    const box = element.getBoundingClientRect();
    const size = parseFloat(css.fontSize);
    // The sun rises on the left, passes over the top and sets on the right, then starts again.
    const hour = still ? 0.8 : 1.57 - Math.cos(s.time * 0.32) * 1.15;
    let toX = -Math.cos(hour);
    let toY = -0.35 - Math.sin(hour) * 0.4;
    if (follow && s.seen) {
      const reach = Math.max(260, box.width * 0.5);
      const [dx, dy] = [s.px - box.left - box.width / 2, s.py - box.top - box.height / 2];
      const far = Math.max(1, Math.hypot(dx, dy) / reach);
      [toX, toY] = [dx / reach / far, dy / reach / far];
    }
    const ease = still ? 1 : 1 - Math.exp(-delta * 7);
    s.x += (toX - s.x) * ease;
    s.y += (toY - s.y) * ease;

    const dark = toRgb(css.columnRuleColor);
    const page = toRgb(css.outlineColor);
    const reach = Math.hypot(s.x, s.y) * size * length;
    const steps = Math.max(1, Math.min(STEPS, Math.ceil(reach / 1.4)));
    const shadows = Array.from({ length: steps }, (_step, i) => {
      const part = (i + 1) / steps;
      // Solid colors rather than see-through ones, or the overlaps would build up into stripes.
      const fade = part ** 0.8;
      const mix = dark.map((c, n) => Math.round((c + (page[n] - c) * fade) * 255));
      return `${(-s.x * size * length * part).toFixed(1)}px ${(-s.y * size * length * part).toFixed(1)}px 0 rgb(${mix.join(' ')})`;
    });
    element.style.textShadow = shadows.join(',');
    return Math.hypot(toX - s.x, toY - s.y) > 0.002 || (speed > 0 && !(follow && s.seen));
  });

  useEffect(() => {
    if (!follow) return;
    const seen = sun.current;
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      Object.assign(seen, { px: event.clientX, py: event.clientY, seen: true });
      wake();
    };
    const leave = () => {
      seen.seen = false;
      wake();
    };
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      seen.seen = false;
      removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [follow, wake]);

  return (
    // The outline and rule are never drawn. They let the browser resolve both colors.
    <span {...rest} ref={root} style={{ display: 'inline-block', outline: `0 solid ${ground}`, columnRuleColor: color, ...style }}>
      {children}
    </span>
  );
}
