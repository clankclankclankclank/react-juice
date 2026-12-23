'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FlipGuardProps extends Omit<ComponentProps<'button'>, 'children' | 'onClick' | 'type'> {
  /** What the button does, such as 'Delete project'. */
  children: string;
  /** Text once the cover is up. */
  ready?: string;
  /** Called on the second press, never the first. */
  onConfirm: () => void;
  /** Seconds the cover stays up before it falls shut. */
  open?: number;
  /** Color of the button under the cover. */
  color?: string;
  /** Color of the text on the button. */
  ink?: string;
  /** How bouncy the hinge is, from 0 to 1. */
  bounce?: number;
}

/** A button for things you can't take back. The first press lifts a safety cover and the second one counts. */
export default function FlipGuard({
  children,
  ready = 'Press again to confirm',
  onConfirm,
  open = 4,
  color = '#d92d35',
  ink = '#fff',
  bounce = 0.5,
  style,
  disabled,
  onBlur,
  onKeyDown,
  ...rest
}: FlipGuardProps) {
  const [up, setUp] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const cover = useRef<HTMLSpanElement>(null);
  const lamp = useRef<HTMLSpanElement>(null);
  const hinge = useRef({ angle: 0, speed: 0, since: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const h = hinge.current;
    const goal = up ? 1 : 0;
    if (still) Object.assign(h, { angle: goal, speed: 0 });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    for (let i = 0; i < parts; i++) {
      h.speed += ((goal - h.angle) * 190 - h.speed * (26 - bounce * 17)) * (delta / parts);
      h.angle += h.speed * (delta / parts);
      // The cover can't pass through the button, so it knocks and hops.
      if (h.angle < 0) {
        h.angle = 0;
        h.speed = Math.abs(h.speed) * bounce * 0.45;
      }
    }
    cover.current!.style.transform = `perspective(600px) rotateX(${h.angle * 112}deg)`;
    // Past upright, only the thin far side of the cover would show.
    cover.current!.style.opacity = String(1 - Math.max(0, Math.min(1, (h.angle - 0.62) / 0.3)) * 0.75);
    // Seen from behind, the cover has no writing on it.
    for (const part of cover.current!.children) (part as HTMLElement).style.visibility = h.angle * 112 > 88 ? 'hidden' : 'visible';
    const left = up && open > 0 ? Math.max(0, 1 - (performance.now() - h.since) / (open * 1000)) : 0;
    lamp.current!.style.transform = `scaleX(${still && up ? 1 : left})`;
    return up || h.angle > 0.002 || Math.abs(h.speed) > 0.02;
  });

  useEffect(() => {
    if (!up || !(open > 0)) return;
    const timer = setTimeout(() => setUp(false), open * 1000);
    return () => clearTimeout(timer);
  }, [up, open]);

  const press = () => {
    if (!up) {
      hinge.current.since = performance.now();
      setUp(true);
      wake();
      return;
    }
    // A double click is one careless press, not two decisions.
    if (performance.now() - hinge.current.since < 450) return;
    setUp(false);
    onConfirm();
  };

  const round = 'var(--radius, 10px)';
  const label = { gridArea: '1 / 1', transition: 'opacity 0.15s' } as const;
  return (
    <span ref={root} style={{ position: 'relative', display: 'inline-block', opacity: disabled ? 0.5 : 1, ...style }}>
      <button
        {...rest}
        type="button"
        disabled={disabled}
        onClick={press}
        onBlur={event => {
          setUp(false);
          onBlur?.(event);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && up) {
            event.stopPropagation();
            setUp(false);
          }
          // Holding Enter repeats the click, which would run straight through the cover.
          if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
          onKeyDown?.(event);
        }}
        style={{ position: 'relative', display: 'grid', placeItems: 'center', width: '100%', minHeight: 48, padding: '0 24px', border: 0, borderRadius: round, overflow: 'hidden', background: color, color: ink, font: 'inherit', fontWeight: 600, cursor: disabled ? 'default' : 'pointer', touchAction: 'manipulation' }}
      >
        <span aria-hidden={up} style={{ ...label, opacity: up ? 0 : 1 }}>{children}</span>
        <span aria-hidden={!up} style={{ ...label, opacity: up ? 1 : 0 }}>{ready}</span>
        <span ref={lamp} aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, background: ink, opacity: 0.75, transform: 'scaleX(0)', transformOrigin: '0 50%' }} />
      </button>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{up ? ready : ''}</span>
      <span
        ref={cover}
        aria-hidden
        style={{ position: 'absolute', inset: -5, display: 'grid', placeItems: 'center', borderRadius: `calc(${round} + 5px)`, overflow: 'hidden', transformOrigin: '50% 0', pointerEvents: 'none', color: '#1c1300', fontWeight: 600, background: 'repeating-linear-gradient(-45deg, #1c1c1c 0 12px, #f5b820 12px 24px)', boxShadow: '0 5px 12px rgb(0 0 0 / 0.28)' }}
      >
        <span style={{ position: 'absolute', inset: 6, borderRadius: round, background: 'linear-gradient(#ffd566, #f5b820 45%, #e5a50f)' }} />
        {/* The lip you would lift it by. */}
        <span style={{ position: 'absolute', bottom: 0, width: 44, height: 7, borderRadius: '6px 6px 0 0', background: '#1c1c1c' }} />
        <span style={{ position: 'relative', whiteSpace: 'nowrap' }}>{children}</span>
      </span>
    </span>
  );
}
