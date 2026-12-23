'use client';
import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';

export interface FreshTagItem {
  label: string;
  href: string;
}
export interface FreshTagProps extends Omit<ComponentProps<'a'>, 'href' | 'children'> {
  items: FreshTagItem[];
  badge?: string;
  /** Milliseconds each item stays up. */
  interval?: number;
  /** Colors that rise behind the badge while an item waits. */
  juice?: string;
}

const css = `
.rp-fresh { display: inline-flex; align-items: center; gap: 12px; max-width: 100%; padding: 5px 14px 5px 5px; border-radius: 13px; background: var(--card, #151515); color: var(--card-foreground, #f6f6f6); font-size: 15px; line-height: 1; text-decoration: none; }
.rp-fresh:focus-visible { outline: 2px solid var(--ring, currentColor); outline-offset: 3px; }
.rp-fresh-badge { position: relative; overflow: hidden; flex: none; padding: 8px 10px; border-radius: 9px; background: var(--foreground, #f6f6f6); color: var(--background, #000); font-weight: 600; }
.rp-fresh-badge i { position: absolute; inset: 0; background: var(--rp-juice); transform: translateY(101%); }
.rp-fresh-badge i::before { content: ''; position: absolute; left: -60%; bottom: calc(100% - 1px); width: 220%; height: 5px; background: inherit; mask: radial-gradient(5px 5px at 8px 0, #0000 98%, #000) 0 0 / 16px 5px repeat-x; }
.rp-fresh-badge b { position: relative; font: inherit; }
.rp-fresh-window { position: relative; display: block; height: 1.5em; overflow: hidden; transition: width .55s cubic-bezier(.3, 1.3, .5, 1); mask: linear-gradient(#0000, #000 22% 78%, #0000); }
.rp-fresh-window > span { position: absolute; left: 0; top: 0; line-height: 1.5; white-space: nowrap; }
.rp-fresh svg { flex: none; opacity: .65; transition: translate .25s, opacity .25s; }
.rp-fresh:hover svg { translate: 3px 0; opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .rp-fresh-badge i { animation: rp-fresh-rise var(--rp-wait) linear both; }
  .rp-fresh-in { animation: rp-fresh-in .55s cubic-bezier(.2, .9, .3, 1) both; }
  .rp-fresh-out { animation: rp-fresh-out .45s cubic-bezier(.5, 0, .8, .4) both; }
  .rp-fresh:is(:hover, :focus-visible) .rp-fresh-badge i { animation-play-state: paused; }
}
@keyframes rp-fresh-rise { 0% { transform: translateY(101%); } 94% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(0); opacity: 0; } }
@keyframes rp-fresh-in { from { transform: translateY(95%) skewY(3deg); filter: blur(5px); opacity: 0; } }
@keyframes rp-fresh-out { to { transform: translateY(-95%) skewY(-3deg); filter: blur(5px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .rp-fresh-out { display: none; } .rp-fresh-window, .rp-fresh svg { transition: none; } }
`;

export default function FreshTag({
  items,
  badge = 'New',
  interval = 3200,
  juice = 'linear-gradient(100deg, #ffb03a, #ff5a4f 50%, #ff4f9a)',
  className = '',
  style,
  ...props
}: FreshTagProps) {
  const [turn, setTurn] = useState(0);
  const [width, setWidth] = useState<number>();
  const label = useRef<HTMLSpanElement>(null);
  const count = items.length;
  const now = items[turn % count];
  const last = turn > 0 && count > 1 ? items[(turn - 1) % count] : null;

  useLayoutEffect(() => {
    const measure = () => label.current && setWidth(label.current.offsetWidth);
    measure();
    // A web font that arrives late changes the width.
    document.fonts?.ready.then(measure);
  }, [turn, now?.label]);

  if (!now) return null;
  return (
    <a
      {...props}
      href={now.href}
      className={`rp-fresh ${className}`}
      style={{ ['--rp-wait' as string]: `${interval}ms`, ['--rp-juice' as string]: juice, ...style }}
    >
      <style href="rp-fresh" precedence="default">{css}</style>
      <span className="rp-fresh-badge">
        {count > 1 && (
          // The rise is the timer: hovering pauses both together.
          <i key={turn} aria-hidden onAnimationEnd={event => event.animationName === 'rp-fresh-rise' && setTurn(turn + 1)} />
        )}
        <b>{badge}</b>
      </span>
      <span className="rp-fresh-window" style={{ width }}>
        {last && <span key={turn - 1} aria-hidden className="rp-fresh-out">{last.label}</span>}
        <span key={turn} ref={label} className={turn ? 'rp-fresh-in' : ''}>{now.label}</span>
      </span>
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
      </svg>
    </a>
  );
}
