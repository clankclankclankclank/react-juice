'use client';

import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface KiteTipProps {
  /** What the tooltip says. Keep it short. */
  tip: ReactNode;
  /** One element that can take focus, such as a button or a link. */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  /** Length of the string in pixels. */
  string?: number;
  /** How much the wind plays with it, from 0 to 2. */
  wind?: number;
  /** How far it follows the pointer sideways, from 0 to 1. */
  follow?: number;
  /** Milliseconds to wait before it goes up. */
  delay?: number;
  /** Holds it up or down, when you control it. */
  open?: boolean;
  /** Stays inside its parent. Otherwise it flies above the whole page and is never cut off. */
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A tooltip that goes up like a kite. It hangs on a string, leans into your pointer and sways in the wind. */
export default function KiteTip({ tip, children, string = 46, wind = 1, follow = 0.5, delay = 90, open, inline = false, className, style }: KiteTipProps) {
  const [inner, setInner] = useState(false);
  const up = open ?? inner;
  // Stays mounted while the string is reeled in.
  const [shown, setShown] = useState(up);
  if (up && !shown) setShown(true);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const kite = useRef<HTMLSpanElement>(null);
  const line = useRef<SVGPathElement>(null);
  const timer = useRef(0);
  const state = useRef({ x: 0, y: 0, vx: 0, vy: 0, lean: 0, aim: 0, out: 0, below: false });

  const raise = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setInner(next), next ? delay : 60);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!inner) return;
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setInner(false);
    addEventListener('keydown', escape);
    return () => removeEventListener('keydown', escape);
  }, [inner]);
  useBeforePaint(() => {
    if (shown && !inline) layer.current?.showPopover?.();
  }, [shown, inline]);

  useOnscreenFrame(root, (time, delta, still) => {
    const tag = kite.current;
    if (!tag) return false;
    const s = state.current;
    const box = root.current!.getBoundingClientRect();
    const [w, h] = [tag.offsetWidth, tag.offsetHeight];
    if (up && s.out < 0.02) {
      s.below = box.top < string + h + 12 && innerHeight - box.bottom > string + h + 12;
      if (s.out === 0) Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, lean: 0 });
    }
    const way = s.below ? 1 : -1;
    s.out += ((up ? 1 : 0) - s.out) * (still ? 1 : 1 - Math.exp(-delta * (up ? 14 : 18)));
    const gust = still ? 0 : wind * (Math.sin(time * 1.7) * 5 + Math.sin(time * 2.9 + 1) * 3);
    // Keeps the whole tag inside the window.
    const middle = box.left + box.width / 2;
    const room = Math.max(8, innerWidth - w / 2 - 8);
    const goalX = up ? Math.min(room, Math.max(w / 2 + 8, middle + s.aim * follow + gust)) - middle : 0;
    const goalY = up ? way * (string + (still ? 0 : wind * Math.sin(time * 2.3) * 1.6)) : 0;
    if (still) Object.assign(s, { x: goalX, y: goalY, vx: 0, vy: 0, lean: 0 });
    else {
      const steps = Math.max(1, Math.ceil(delta / 0.008));
      const dt = delta / steps;
      for (let i = 0; i < steps; i++) {
        s.vx += ((goalX - s.x) * 130 - s.vx * 13) * dt;
        s.vy += ((goalY - s.y) * 210 - s.vy * 17) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      s.lean += (Math.max(-22, Math.min(22, s.vx * 0.055 + (s.x / string) * 9)) - s.lean) * (1 - Math.exp(-12 * delta));
    }
    const { style: css } = layer.current!;
    css.left = `${inline ? box.width / 2 : middle}px`;
    css.top = `${inline ? (s.below ? box.height : 0) : s.below ? box.bottom : box.top}px`;
    tag.style.transform = `translate(${s.x - w / 2}px, ${s.y - (s.below ? 0 : h)}px) rotate(${s.lean * -way}deg) scale(${0.5 + 0.5 * s.out})`;
    tag.style.transformOrigin = s.below ? '50% 0' : '50% 100%';
    tag.style.opacity = String(Math.min(1, s.out * 1.5));
    // The slack in the string hangs to the side the kite is coming from.
    const slack = Math.max(0, string - Math.hypot(s.x, s.y)) * 0.6;
    line.current!.setAttribute('d', `M0 0Q${s.x * 0.2 - s.vx * 0.03 + slack} ${s.y * 0.5} ${s.x} ${s.y}`);
    line.current!.style.opacity = tag.style.opacity;
    if (!up && s.out < 0.02) {
      s.out = 0;
      setShown(false);
      return false;
    }
    return true;
  });

  return (
    <span
      ref={root}
      onPointerEnter={event => event.pointerType !== 'touch' && raise(true)}
      onPointerLeave={() => {
        state.current.aim = 0;
        raise(false);
      }}
      onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect();
        state.current.aim = event.clientX - box.left - box.width / 2;
      }}
      onFocus={event => (event.target as HTMLElement).matches(':focus-visible') && raise(true)}
      onBlur={() => raise(false)}
      style={{ position: 'relative', display: 'inline-block' }}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      {/* The words stay in the page, so screen readers find them whether or not the kite is up. */}
      <span id={id} hidden>{tip}</span>
      {shown && (
        <span ref={layer} aria-hidden popover={inline ? undefined : 'manual'} style={{ position: inline ? 'absolute' : 'fixed', inset: 'auto', zIndex: 50, width: 0, height: 0, margin: 0, padding: 0, border: 0, overflow: 'visible', background: 'none', pointerEvents: 'none' }}>
          <svg width="1" height="1" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <path ref={line} fill="none" stroke="var(--foreground, #111)" strokeWidth="1.5" />
          </svg>
          <span
            ref={kite}
            className={className}
            style={{ position: 'absolute', left: 0, top: 0, width: 'max-content', maxWidth: 260, padding: '8px 13px', borderRadius: 'min(var(--radius, 10px), 14px)', background: 'var(--foreground, #111)', color: 'var(--background, #fff)', boxShadow: '0 8px 22px -8px #0007', fontSize: 14, fontWeight: 500, lineHeight: 1.35, textAlign: 'center', opacity: 0, ...style }}
          >
            {tip}
          </span>
        </span>
      )}
    </span>
  );
}
