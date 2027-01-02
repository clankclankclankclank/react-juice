'use client';

import { useState, type CSSProperties } from 'react';

export interface CrumbFoldProps {
  items: readonly { label: string; href: string }[];
  /** Steps that stay visible. The first one and the last ones are kept. */
  keep?: number;
  label?: string;
  /** How long one step takes to unfold, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** A path for deep pages. The middle folds into three dots and opens out in place, one step after another. */
export default function CrumbFold({ items, keep = 3, label = 'Breadcrumb', duration = 340, className, style }: CrumbFoldProps) {
  const [open, setOpen] = useState(false);
  const spare = items.length - Math.max(2, Math.round(keep));
  // Folding away a single step would save no room.
  const folds = spare > 1;

  return (
    <nav aria-label={label} className={`rj-crumbs ${className ?? ''}`} data-open={open || !folds} style={{ '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <ol>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          const middle = folds && i >= 1 && i <= spare;
          return [
            folds && i === 1 && (
              <li key="dots" className="rj-crumbs-dots">
                <div><button type="button" aria-label={open ? 'Fold the path' : `Show ${spare} more steps`} aria-expanded={open} onClick={() => setOpen(!open)}><i /><i /><i /></button><span aria-hidden>/</span></div>
              </li>
            ),
            <li key={item.href} data-middle={middle} inert={middle && !open} style={{ '--i': open ? i - 1 : spare - i } as CSSProperties}>
              <div>{last ? <span aria-current="page">{item.label}</span> : <><a href={item.href}>{item.label}</a><span aria-hidden>/</span></>}</div>
            </li>
          ];
        })}
      </ol>
    </nav>
  );
}

const styles = `
.rj-crumbs { max-width: 100%; color: var(--foreground, CanvasText); }
.rj-crumbs ol { display: flex; flex-wrap: wrap; align-items: center; row-gap: 4px; margin: 0; padding: 0; list-style: none; }
.rj-crumbs li { display: grid; grid-template-columns: 1fr; }
.rj-crumbs li > div { display: flex; align-items: center; min-width: 0; white-space: nowrap; }
.rj-crumbs li[data-middle='true'] > div { overflow: hidden; }
.rj-crumbs li[data-middle='true'] { grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns var(--time) cubic-bezier(0.3, 1, 0.35, 1) calc(var(--i) * 45ms), opacity var(--time) calc(var(--i) * 45ms); }
.rj-crumbs[data-open='true'] li[data-middle='true'] { grid-template-columns: 1fr; opacity: 1; }
.rj-crumbs a, .rj-crumbs [aria-current] { padding: 5px 8px; border-radius: 7px; }
.rj-crumbs a { color: var(--muted-foreground, #777); text-decoration: none; transition: color 0.2s, background-color 0.2s; }
.rj-crumbs a:hover { color: var(--foreground, CanvasText); background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-crumbs [aria-current] { font-weight: 600; }
.rj-crumbs [aria-hidden] { color: var(--muted-foreground, #777); opacity: 0.5; }
.rj-crumbs :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; }
.rj-crumbs button { display: flex; align-items: center; justify-content: center; gap: 3px; width: 34px; height: 26px; margin: 0 5px; padding: 0; border: 0; border-radius: 8px; cursor: pointer; color: inherit; background: color-mix(in srgb, currentColor 10%, transparent); transition: background-color 0.2s, width 0.3s cubic-bezier(0.3, 1.5, 0.5, 1); }
.rj-crumbs button:hover { background: color-mix(in srgb, currentColor 18%, transparent); width: 40px; }
.rj-crumbs button i { width: 4px; height: 4px; border-radius: 9px; background: currentColor; transition: height 0.3s cubic-bezier(0.3, 1.5, 0.5, 1), translate 0.3s; }
/* Open, the dots squeeze together and point the way back. */
.rj-crumbs button[aria-expanded='true'] { width: 26px; }
.rj-crumbs button[aria-expanded='true'] i { translate: calc((2 - var(--n)) * 5px) 0; height: 3px; }
.rj-crumbs button[aria-expanded='true'] i:first-child { height: 4px; }
.rj-crumbs i:nth-child(1) { --n: 1; } .rj-crumbs i:nth-child(2) { --n: 2; } .rj-crumbs i:nth-child(3) { --n: 3; }
@media (prefers-reduced-motion: reduce) { .rj-crumbs * { transition: none !important; } }
`;
