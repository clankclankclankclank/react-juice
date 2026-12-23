'use client';

import { useCallback, useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FollowSpotStep {
  /** A CSS selector for something inside the wrapper, such as '#search'. */
  target: string;
  title: string;
  body?: ReactNode;
}

export interface FollowSpotProps extends ComponentProps<'div'> {
  steps: readonly FollowSpotStep[];
  /** Whether the tour is running, when you control it. */
  open?: boolean;
  /** Starting state, when you don't. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Current step from 0, when you control it. */
  step?: number;
  onStepChange?: (step: number) => void;
  /** Space around the target, in pixels. */
  padding?: number;
  /** How dark everything else gets, from 0 to 1. */
  dim?: number;
  /** How much the spot stretches as it travels, from 0 to 1. */
  stretch?: number;
  /** Button names, for other languages. */
  labels?: { next: string; back: string; done: string; close: string };
}

const button: CSSProperties = { height: 34, padding: '0 13px', border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.75)', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' };

/** A product tour with a stage light that swings from one part of your app to the next. */
export default function FollowSpot({
  steps,
  open,
  defaultOpen = false,
  onOpenChange,
  step,
  onStepChange,
  padding = 10,
  dim = 0.72,
  stretch = 0.6,
  labels = { next: 'Next', back: 'Back', done: 'Done', close: 'End tour' },
  children,
  style,
  ...rest
}: FollowSpotProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const [innerStep, setInnerStep] = useState(0);
  const running = (open ?? innerOpen) && steps.length > 0;
  const at = Math.min(Math.max(step ?? innerStep, 0), steps.length - 1);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const came = useRef<Element | null>(null);
  const byHand = useRef(false);
  const wasRunning = useRef(running);
  const light = useRef({ edges: [0, 0, 0, 0], speeds: [0, 0, 0, 0], x: 0, y: 0, vx: 0, vy: 0, round: 0, placed: false, goal: [0, 0, 0, 0], at: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const l = light.current;
    if (!running || !stage.current || !spot.current || !card.current) {
      l.placed = false;
      return false;
    }
    const target = root.current!.querySelector<HTMLElement>(steps[at].target);
    const box = stage.current.getBoundingClientRect();
    const rect = target?.getBoundingClientRect() ?? new DOMRect(box.left + box.width / 2, box.top + box.height / 2, 0, 0);
    const pad = target ? padding : 0;
    const goal = [rect.left - box.left - pad, rect.top - box.top - pad, rect.right - box.left + pad, rect.bottom - box.top + pad];
    const round = Math.min((target ? parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0 : 0) + pad, (goal[3] - goal[1]) / 2, (goal[2] - goal[0]) / 2);

    // The card goes below the target, or above it, or beside it, wherever there is room on the screen.
    const top = Math.max(0, -box.top);
    const bottom = Math.max(Math.min(box.height, innerHeight - box.top), top);
    const { offsetWidth: cw, offsetHeight: ch } = card.current;
    const inside = (v: number, limit: number) => Math.max(12, Math.min(v, limit - 12));
    let x = inside((goal[0] + goal[2]) / 2 - cw / 2, box.width - cw);
    let y = goal[3] + 14;
    if (y + ch > bottom - 8) y = goal[1] - ch - 14;
    if (y < top + 8 || y + ch > bottom - 8) {
      y = Math.max(top + 12, Math.min((goal[1] + goal[3]) / 2 - ch / 2, bottom - ch - 12));
      x = goal[2] + 14 + cw < box.width - 8 ? goal[2] + 14 : goal[0] - cw - 14 > 8 ? goal[0] - cw - 14 : x;
    }

    if (!l.placed || still) {
      // The first spot opens from a point in the middle of its target.
      const cx = (goal[0] + goal[2]) / 2;
      const cy = (goal[1] + goal[3]) / 2;
      l.edges = still ? goal : [cx, cy, cx, cy];
      l.speeds = [0, 0, 0, 0];
      Object.assign(l, { x, y, vx: 0, vy: 0, round, placed: true });
    } else if (l.at === at) {
      // The target moved under the light, as a sticky header does on scroll, so both move with it.
      l.edges = l.edges.map((edge, i) => edge + goal[i] - l.goal[i]);
      l.x += goal[0] - l.goal[0];
      l.y += goal[1] - l.goal[1];
    }
    l.goal = goal;
    l.at = at;
    let busy = false;
    const steps2 = Math.max(1, Math.ceil(delta / 0.008));
    for (let s = 0; s < steps2; s++) {
      const dt = delta / steps2;
      for (let i = 0; i < 4; i++) {
        const gap = goal[i] - l.edges[i];
        // The edge that leads the way moves first and the one behind catches up, which stretches the light.
        const leads = i < 2 ? gap < 0 : gap > 0;
        const stiff = 210 * (leads ? 1 + stretch : 1 - stretch * 0.55);
        l.speeds[i] += (gap * stiff - l.speeds[i] * 2 * Math.sqrt(stiff) * 0.86) * dt;
        l.edges[i] += l.speeds[i] * dt;
      }
      l.vx += ((x - l.x) * 190 - l.vx * 24) * dt;
      l.vy += ((y - l.y) * 190 - l.vy * 24) * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.round += (round - l.round) * (1 - Math.exp(-dt * 12));
    }
    busy = goal.some((g, i) => Math.abs(g - l.edges[i]) > 0.1 || Math.abs(l.speeds[i]) > 1) || Math.hypot(x - l.x, y - l.y) > 0.1;
    const [x1, y1, x2, y2] = l.edges;
    Object.assign(spot.current.style, {
      transform: `translate(${x1}px, ${y1}px)`,
      width: `${Math.max(0, x2 - x1)}px`,
      height: `${Math.max(0, y2 - y1)}px`,
      borderRadius: `${Math.max(0, l.round)}px`
    });
    card.current.style.transform = `translate(${l.x}px, ${l.y}px)`;
    return busy;
  });

  useEffect(() => {
    // Opening the tour later counts as something a person did. Being open from the start doesn't.
    if (running && !wasRunning.current) byHand.current = true;
    wasRunning.current = running;
    if (!running) return;
    came.current = document.activeElement;
    addEventListener('scroll', wake, { capture: true, passive: true });
    return () => {
      removeEventListener('scroll', wake, { capture: true });
      if (byHand.current && came.current instanceof HTMLElement) came.current.focus({ preventScroll: true });
      byHand.current = false;
    };
  }, [running, wake]);

  useEffect(() => {
    // A tour that runs by itself never takes the focus or scrolls the page. One moved by hand does both.
    if (!running || !byHand.current) return;
    const target = root.current?.querySelector(steps[at].target);
    const rect = target?.getBoundingClientRect();
    // Leaves the page alone when the target is already in view.
    if (rect && (rect.top < 0 || rect.bottom > innerHeight)) target!.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    card.current?.focus({ preventScroll: true });
  }, [at, running, steps]);

  const go = useCallback((next: number) => {
    byHand.current = true;
    if (next < 0) return;
    const ends = next >= steps.length;
    setInnerStep(ends ? 0 : next);
    if (ends) {
      setInnerOpen(false);
      onOpenChange?.(false);
    }
    onStepChange?.(ends ? 0 : next);
  }, [steps.length, onOpenChange, onStepChange]);

  const press = (event: KeyboardEvent) => {
    const next = { Escape: steps.length, ArrowRight: at + 1, ArrowLeft: at - 1 }[event.key];
    if (next === undefined || (event.key === 'ArrowRight' && at === steps.length - 1)) return;
    event.preventDefault();
    go(next);
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', ...style }}>
      <div inert={running} style={{ height: '100%' }}>{children}</div>
      {running && (
        <div ref={stage} style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 10, borderRadius: 'inherit' }}>
          <div
            ref={spot}
            aria-hidden
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              boxShadow: `0 0 0 1.5px color-mix(in srgb, var(--primary, #4f8dff) 90%, transparent), 0 0 44px 6px color-mix(in srgb, var(--primary, #4f8dff) 45%, transparent), 0 0 0 200vmax rgb(0 0 0 / ${dim})`
            }}
          />
          <div
            ref={card}
            role="dialog"
            aria-labelledby={`${id}t`}
            aria-describedby={`${id}b`}
            tabIndex={-1}
            onKeyDown={press}
            style={{ position: 'absolute', left: 0, top: 0, boxSizing: 'border-box', width: 'min(290px, calc(100% - 24px))', padding: 16, borderRadius: 'var(--radius, 10px)', background: 'var(--card, #fff)', color: 'var(--card-foreground, inherit)', boxShadow: '0 18px 44px rgb(0 0 0 / 0.35)', outline: 'none', textAlign: 'left' }}
          >
            <button type="button" aria-label={labels.close} title={labels.close} onClick={() => go(steps.length)} style={{ ...button, position: 'absolute', right: 8, top: 8, width: 30, height: 30, padding: 0, background: 'none', color: 'var(--muted-foreground, #888)' }}>
              <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ display: 'block', margin: 'auto' }}><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
            </button>
            <div aria-live="polite">
              <p id={`${id}t`} style={{ margin: 0, paddingRight: 26, fontWeight: 600, fontSize: 16, lineHeight: 1.3 }}>{steps[at].title}</p>
              <div id={`${id}b`} style={{ marginTop: 5, fontSize: 14, lineHeight: 1.5, color: 'var(--muted-foreground, #888)' }}>{steps[at].body}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14 }}>
              <span aria-label={`Step ${at + 1} of ${steps.length}`} role="img" style={{ display: 'flex', gap: 5, marginRight: 'auto' }}>
                {steps.map((_, i) => (
                  <span key={i} style={{ width: i === at ? 18 : 6, height: 6, borderRadius: 6, background: i === at ? 'var(--primary, #4f8dff)' : 'var(--muted, #8884)', transition: 'width 0.3s cubic-bezier(0.3, 1.4, 0.4, 1)' }} />
                ))}
              </span>
              {at > 0 && <button type="button" onClick={() => go(at - 1)} style={{ ...button, background: 'none', color: 'inherit' }}>{labels.back}</button>}
              <button type="button" onClick={() => go(at + 1)} style={{ ...button, background: 'var(--primary, #4f8dff)', color: 'var(--primary-foreground, #fff)' }}>
                {at === steps.length - 1 ? labels.done : labels.next}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
