'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type State = 'idle' | 'busy' | 'done' | 'failed';

export interface PromiseButtonProps {
  children: ReactNode;
  /** Your work. The button waits for it, and shows the failure if it throws. */
  action: () => Promise<unknown>;
  busy?: string;
  done?: string;
  failed?: string;
  /** Seconds before it goes back to the first label. 0 keeps the result. */
  reset?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** A button that runs your async work and tells the truth about it: waiting, done, or failed and ready to retry. */
export default function PromiseButton({ children, action, busy = 'Saving', done = 'Saved', failed = 'Failed. Try again', reset = 2.4, disabled, className, style }: PromiseButtonProps) {
  const [state, setState] = useState<State>('idle');
  const [width, setWidth] = useState<number>();
  const label = useRef<HTMLSpanElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useLayoutEffect(() => setWidth(label.current?.offsetWidth), [state, children, busy, done, failed]);
  useEffect(() => {
    if (state !== 'done' || !reset) return;
    const timer = setTimeout(() => setState('idle'), reset * 1000);
    return () => clearTimeout(timer);
  }, [state, reset]);

  async function run() {
    if (state === 'busy') return;
    setState('busy');
    try {
      await action();
      if (alive.current) setState('done');
    } catch {
      if (alive.current) setState('failed');
    }
  }
  const words = { idle: children, busy, done, failed }[state];

  return (
    <button type="button" className={`rj-promise ${className ?? ''}`} data-state={state} aria-disabled={state === 'busy' || undefined} disabled={disabled} onClick={run} style={style}>
      <style>{styles}</style>
      <svg viewBox="0 0 20 20" aria-hidden>
        <circle cx="10" cy="10" r="7.5" pathLength="1" />
        <path className="rj-promise-yes" pathLength="1" d="m5 10.6 3.4 3.3L15 6.8" />
        <path className="rj-promise-no" pathLength="1" d="M10 4.8v6.4M10 14.8v.2" />
      </svg>
      <span className="rj-promise-box" style={{ width }}>
        <span ref={label} key={state} className="rj-promise-label" role={state === 'idle' ? undefined : 'status'}>{words}</span>
      </span>
    </button>
  );
}

const styles = `
.rj-promise {
  position: relative; display: inline-flex; align-items: center; justify-content: center; height: 46px; padding: 0 22px; border: 0; overflow: hidden; cursor: pointer;
  border-radius: var(--radius, 10px); font: inherit; font-weight: 600; color: var(--primary-foreground, #fff); background: var(--primary, #1f5fe0);
  transition: background-color 0.3s, color 0.3s, scale 0.15s;
}
.rj-promise:active { scale: 0.975; }
.rj-promise:disabled { opacity: 0.5; cursor: not-allowed; }
.rj-promise:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 3px; }
.rj-promise[data-state='busy'] { cursor: progress; background: color-mix(in srgb, var(--foreground, #000) 13%, var(--card, Canvas)); color: var(--foreground, CanvasText); }
.rj-promise[data-state='done'] { background: #1a7f4b; color: #fff; }
.rj-promise[data-state='failed'] { background: #c9353a; color: #fff; animation: rj-promise-no 0.4s 0.05s; }
.rj-promise-box { display: block; transition: width 0.42s cubic-bezier(0.3, 1.3, 0.4, 1); }
.rj-promise-label { display: block; width: max-content; white-space: nowrap; animation: rj-promise-in 0.34s cubic-bezier(0.3, 1.3, 0.4, 1); }
.rj-promise svg { width: 0; height: 20px; margin-right: 0; opacity: 0; overflow: visible; transition: width 0.42s cubic-bezier(0.3, 1.3, 0.4, 1), margin 0.42s cubic-bezier(0.3, 1.3, 0.4, 1), opacity 0.2s; }
.rj-promise:not([data-state='idle']) svg { width: 20px; margin-right: 9px; opacity: 1; }
.rj-promise circle, .rj-promise path { fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
.rj-promise circle { transform-origin: 50% 50%; stroke-dasharray: 0.3 1; opacity: 0; transition: stroke-dasharray 0.35s, opacity 0.25s; }
.rj-promise[data-state='busy'] circle { opacity: 1; animation: rj-promise-turn 0.8s linear infinite; }
.rj-promise path { stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; }
.rj-promise[data-state='done'] .rj-promise-yes, .rj-promise[data-state='failed'] .rj-promise-no { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.35s 0.08s ease-out; }
@keyframes rj-promise-turn { to { rotate: 360deg; } }
@keyframes rj-promise-in { from { opacity: 0; transform: translateY(12px); } }
@keyframes rj-promise-no { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .rj-promise, .rj-promise * { transition: none !important; animation: none !important; } }
`;
