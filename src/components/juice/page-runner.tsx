'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface PageRunnerProps {
  /** Number of pages. */
  pages: number;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Page numbers on each side of the current one. */
  around?: number;
  label?: string;
  /** Size of one number in pixels. */
  size?: number;
  /** How long the strip takes to move, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** Page numbers on a strip. The strip runs along under a fixed number of places, so the buttons never move away from your pointer. */
export default function PageRunner({ pages, page, defaultPage = 1, onPageChange, around = 1, label = 'Pages', size = 42, duration = 420, className, style }: PageRunnerProps) {
  const [inner, setInner] = useState(defaultPage);
  const root = useRef<HTMLElement>(null);
  useGlide(root, { duration });
  const count = Math.max(1, Math.floor(pages));
  const now = Math.min(count, Math.max(1, Math.round(page ?? inner)));
  const side = Math.max(0, Math.round(around));
  // First, last, two gaps and the middle: always the same number of places.
  const places = Math.min(count, side * 2 + 5);
  const inside = places - 2;
  const start = Math.min(Math.max(2, now - Math.floor((inside - 1) / 2)), Math.max(2, count - inside));
  const cells = count <= places ? Array.from({ length: count }, (_, i) => i + 1) : [1, ...Array.from({ length: inside }, (_, i) => start + i), count];
  const gapBefore = cells.length > 2 && cells[1] > 2;
  const gapAfter = cells.length > 2 && cells.at(-2)! < count - 1;

  function go(next: number) {
    const to = Math.min(count, Math.max(1, next));
    if (to === now) return;
    setInner(to);
    onPageChange?.(to);
  }

  return (
    <nav ref={root} aria-label={label} className={`rj-pages ${className ?? ''}`} style={{ '--size': `${size}px`, '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <button type="button" aria-label="Previous page" disabled={now === 1} onClick={() => go(now - 1)}><svg viewBox="0 0 16 16" aria-hidden><path d="M10 3.5 5.5 8l4.5 4.5" /></svg></button>
      <div className="rj-pages-strip">
        <i aria-hidden style={{ transform: `translateX(${cells.indexOf(now) * size}px)` }} />
        {cells.map((cell, i) => {
          const gap = (gapBefore && i === 1) || (gapAfter && i === cells.length - 2);
          return gap
            ? <button key={`gap${i}`} type="button" className="rj-pages-gap" aria-label={i === 1 ? `Back to page ${Math.max(1, now - 5)}` : `On to page ${Math.min(count, now + 5)}`} onClick={() => go(now + (i === 1 ? -5 : 5))}><b /><b /><b /></button>
            : <button key={cell} type="button" data-glide={cell} aria-label={`Page ${cell}`} aria-current={cell === now ? 'page' : undefined} onClick={() => go(cell)}>{cell}</button>;
        })}
      </div>
      <button type="button" aria-label="Next page" disabled={now === count} onClick={() => go(now + 1)}><svg viewBox="0 0 16 16" aria-hidden><path d="M6 3.5 10.5 8 6 12.5" /></svg></button>
    </nav>
  );
}

const styles = `
.rj-pages { position: relative; display: inline-flex; align-items: center; gap: 4px; max-width: 100%; color: var(--foreground, CanvasText); font-variant-numeric: tabular-nums; }
.rj-pages button { display: grid; place-items: center; width: var(--size); height: var(--size); padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; border-radius: var(--radius, 10px); transition: color 0.25s, background-color 0.2s, opacity 0.2s; }
.rj-pages > button:hover:enabled { background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-pages button:disabled { opacity: 0.3; cursor: default; }
.rj-pages button:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; }
.rj-pages svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; transition: translate 0.25s; }
.rj-pages > button:first-of-type:hover:enabled svg { translate: -2px 0; }
.rj-pages > button:last-of-type:hover:enabled svg { translate: 2px 0; }
.rj-pages-strip { position: relative; isolation: isolate; display: flex; overflow: hidden; border-radius: var(--radius, 10px); }
.rj-pages-strip button { flex: none; color: var(--muted-foreground, #777); }
.rj-pages-strip button:hover { color: var(--foreground, CanvasText); }
.rj-pages-strip [aria-current] { color: var(--primary-foreground, #fff) !important; font-weight: 600; }
.rj-pages i { position: absolute; z-index: -1; width: var(--size); height: var(--size); border-radius: var(--radius, 10px); background: var(--primary, #1f5fe0); transition: transform var(--time) cubic-bezier(0.3, 1.2, 0.4, 1); }
.rj-pages .rj-pages-gap { display: flex; align-items: center; justify-content: center; gap: 3px; }
.rj-pages-gap b { width: 3.5px; height: 3.5px; border-radius: 50%; background: currentColor; transition: transform 0.3s cubic-bezier(0.3, 1.8, 0.5, 1); }
.rj-pages-gap:hover b { transform: translateY(-3px); }
.rj-pages-gap:hover b:nth-child(2) { transition-delay: 50ms; }
.rj-pages-gap:hover b:nth-child(3) { transition-delay: 100ms; }
@media (prefers-reduced-motion: reduce) { .rj-pages * { transition: none !important; } }
`;
