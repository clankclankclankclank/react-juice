'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LogoRelayProps {
  logos: readonly { name: string; logo: ReactNode; href?: string }[];
  /** Logos on screen at once. */
  places?: number;
  /** Seconds between two changes. */
  every?: number;
  /** Narrowest a place gets before the row wraps, in pixels. */
  width?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A customer wall for more logos than you have room for. One place changes at a time, so every logo holds still long enough to read. */
export default function LogoRelay({ logos, places = 6, every = 1.6, width = 140, label = 'Customers', className, style }: LogoRelayProps) {
  const count = Math.max(1, Math.min(logos.length, Math.round(places)));
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef({ passed: 0, held: false });
  const [turns, setTurns] = useState(0);

  useOnscreenFrame(root, (_, delta, still) => {
    const c = clock.current;
    if (still || logos.length <= count) return false;
    if (!c.held) c.passed += delta;
    if (c.passed >= Math.max(0.5, every)) {
      c.passed = 0;
      setTurns(n => n + 1);
    }
    return true;
  });
  if (!logos.length) return null;

  // Steps that share no factor with the number of places visit each one once per round, never two neighbors in a row.
  const common = (a: number, b: number): number => b ? common(b, a % b) : a;
  let step = Math.max(1, Math.floor(count / 2) + 1);
  while (common(step, count) !== 1) step++;
  const shown = Array.from({ length: count }, (_, i) => ({ now: i, before: -1 }));
  // Only the last rounds matter, but each logo depends on the one that left, so replay one full cycle.
  const cycle = count * logos.length;
  for (let turn = 0; turn < turns % cycle + (turns >= cycle ? cycle : 0); turn++) {
    const place = turn * step % count;
    shown[place] = { now: (count + turn) % logos.length, before: shown[place].now };
  }

  return (
    <div ref={root} role="group" aria-label={label} className={`rj-logos ${className ?? ''}`} style={{ '--width': `${width}px`, ...style } as CSSProperties}
      onPointerEnter={() => { clock.current.held = true; }} onPointerLeave={() => { clock.current.held = false; }} onFocus={() => { clock.current.held = true; }} onBlur={() => { clock.current.held = false; }}>
      <style>{styles}</style>
      <p>{logos.map(one => one.name).join(', ')}</p>
      {shown.map(({ now, before }, i) => (
        <div key={i}>
          {before >= 0 && <span key={`out${before}:${now}`} className="rj-logos-out" aria-hidden inert>{logos[before].logo}</span>}
          {logos[now].href
            ? <a key={`in${now}`} href={logos[now].href} aria-label={logos[now].name} data-new={before >= 0}>{logos[now].logo}</a>
            : <span key={`in${now}`} aria-hidden data-new={before >= 0}>{logos[now].logo}</span>}
        </div>
      ))}
    </div>
  );
}

const styles = `
.rj-logos { position: relative; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(var(--width), 100%), 1fr)); width: 100%; color: var(--foreground, CanvasText); }
.rj-logos > div { display: grid; place-items: center; height: 92px; overflow: hidden; }
.rj-logos > div > * { grid-area: 1 / 1; display: grid; place-items: center; color: inherit; text-decoration: none; opacity: 0.72; transition: opacity 0.25s; }
.rj-logos > div:hover > :not(.rj-logos-out) { opacity: 1; }
.rj-logos a:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 6px; border-radius: 4px; }
.rj-logos [data-new='true'] { animation: rj-logos-in 0.75s 0.12s cubic-bezier(0.25, 1, 0.35, 1) backwards; }
.rj-logos .rj-logos-out { animation: rj-logos-out 0.5s cubic-bezier(0.5, 0, 0.8, 0.5) forwards; }
.rj-logos p { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); }
@keyframes rj-logos-in { from { opacity: 0; transform: translateY(34px); filter: blur(5px); } }
@keyframes rj-logos-out { to { opacity: 0; transform: translateY(-34px); filter: blur(5px); } }
@media (prefers-reduced-motion: reduce) { .rj-logos *, .rj-logos-out { animation: none !important; transition: none !important; } .rj-logos-out { display: none !important; } }
`;
