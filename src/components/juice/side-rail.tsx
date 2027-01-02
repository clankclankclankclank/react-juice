'use client';

import { useId, useState, type CSSProperties, type ReactNode } from 'react';

export interface SideRailItem { id: string; label: string; icon: ReactNode; badge?: string | number; /** Starts a new section with this heading. */ section?: string }

export interface SideRailProps {
  items: readonly SideRailItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Mark on the left of the heading. It stays when the rail is closed. */
  logo?: ReactNode;
  name?: string;
  /** Width when open, in pixels. */
  width?: number;
  /** How long it takes to open or close, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

const ROW = 42;
const HEAD = 34;

/** An app sidebar that folds down to its icons. They never move while it does, so you can keep clicking. */
export default function SideRail({
  items, value, defaultValue, onValueChange, open, defaultOpen = true, onOpenChange, logo, name = 'Menu', width = 236, duration = 380, className, style
}: SideRailProps) {
  const [innerValue, setInnerValue] = useState(defaultValue ?? items[0]?.id);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const id = useId();
  const now = value ?? innerValue;
  const wide = open ?? innerOpen;
  const index = items.findIndex(item => item.id === now);
  const top = items.slice(0, index + 1).reduce((sum, item) => sum + (item.section ? HEAD : 0), 0) + Math.max(0, index) * ROW;

  return (
    <nav id={id} aria-label={name} className={`rj-rail ${className ?? ''}`} data-open={wide} style={{ '--wide': `${width}px`, '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div className="rj-rail-head">
        <span>{logo}</span>
        <strong>{name}</strong>
        <button type="button" aria-label={wide ? 'Close sidebar' : 'Open sidebar'} aria-expanded={wide} aria-controls={id} onClick={() => { setInnerOpen(!wide); onOpenChange?.(!wide); }}>
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><rect x="2.5" y="3.5" width="15" height="13" rx="3" /><path d="M7.5 3.5v13" /></svg>
        </button>
      </div>
      <ul>
        {index >= 0 && <li aria-hidden className="rj-rail-mark" style={{ transform: `translateY(${top}px)` }} />}
        {items.map((item, i) => [
          item.section && <li key={`${item.id}:section`} className="rj-rail-section"><span>{item.section}</span></li>,
          <li key={item.id} style={{ '--i': i } as CSSProperties}>
            <button type="button" aria-current={item.id === now ? 'page' : undefined} aria-label={wide ? undefined : item.label} onClick={() => { setInnerValue(item.id); onValueChange?.(item.id); }}>
              <span className="rj-rail-icon">{item.icon}</span>
              <span className="rj-rail-label">{item.label}</span>
              {item.badge !== undefined && <em>{item.badge}</em>}
            </button>
            <span className="rj-rail-tip" aria-hidden>{item.label}</span>
          </li>
        ])}
      </ul>
    </nav>
  );
}

const styles = `
.rj-rail { --ease: cubic-bezier(0.3, 1.02, 0.35, 1); position: relative; z-index: 2; display: flex; flex-direction: column; flex: none; width: 60px; height: 100%; padding: 9px; box-sizing: border-box; border-right: 1px solid var(--border, #8886); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); transition: width var(--time) var(--ease); }
.rj-rail[data-open='true'] { width: var(--wide); }
.rj-rail button { border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.rj-rail button:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; }
.rj-rail svg { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.rj-rail-head { position: relative; display: flex; align-items: center; height: 42px; margin-bottom: 12px; }
.rj-rail-head > span { display: grid; place-items: center; flex: none; width: 41px; height: 41px; transition: opacity 0.2s; }
.rj-rail-head strong { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; margin-left: 4px; font-weight: 600; }
.rj-rail-head button { position: absolute; right: 0; display: grid; place-items: center; width: 41px; height: 41px; border-radius: var(--radius, 10px); color: var(--muted-foreground, #777); transition: opacity 0.2s, background-color 0.2s; }
.rj-rail-head button:hover { color: inherit; background: color-mix(in srgb, currentColor 9%, transparent); }
/* Folded, the button hides under the logo until you come near. */
.rj-rail[data-open='false']:not(:hover):not(:focus-within) .rj-rail-head button { opacity: 0; }
.rj-rail[data-open='false']:is(:hover, :focus-within) .rj-rail-head > span { opacity: 0; }
@media (hover: none) { .rj-rail[data-open='false'] .rj-rail-head button { opacity: 1 !important; } .rj-rail[data-open='false'] .rj-rail-head > span { opacity: 0; } }
.rj-rail ul { position: relative; isolation: isolate; margin: 0; padding: 0; list-style: none; }
.rj-rail li { position: relative; }
.rj-rail-mark { position: absolute !important; z-index: -1; inset: 0 0 auto; height: 40px; border-radius: var(--radius, 10px); background: color-mix(in srgb, var(--primary, #1f5fe0) 20%, transparent); transition: transform 0.38s cubic-bezier(0.3, 1.25, 0.4, 1); }
.rj-rail li button { position: relative; display: flex; align-items: center; width: 100%; height: 40px; margin-bottom: 2px; padding: 0; overflow: hidden; border-radius: var(--radius, 10px); text-align: left; transition: background-color 0.2s; }
.rj-rail li button:hover:not([aria-current]) { background: color-mix(in srgb, currentColor 7%, transparent); }
.rj-rail-icon { display: grid; place-items: center; flex: none; width: 41px; height: 40px; color: var(--muted-foreground, #777); transition: color 0.2s; }
.rj-rail [aria-current] .rj-rail-icon { color: var(--primary, #1f5fe0); }
.rj-rail-label { flex: 1; white-space: nowrap; margin-left: 4px; }
.rj-rail-label, .rj-rail-head strong, .rj-rail-section span { opacity: 0; transform: translateX(-10px); transition: opacity 0.14s, transform var(--time) var(--ease); }
.rj-rail[data-open='true'] :is(.rj-rail-label, strong, .rj-rail-section span) { opacity: 1; transform: none; transition-delay: calc(var(--i, 0) * 18ms + 50ms); transition-duration: 0.25s, var(--time); }
.rj-rail em { position: absolute; top: 9px; right: 9px; min-width: 22px; padding: 2px 6px; box-sizing: border-box; text-align: center; font-size: 12px; font-style: normal; font-weight: 600; line-height: 18px; font-variant-numeric: tabular-nums; border-radius: 99px; background: color-mix(in srgb, currentColor 11%, transparent); transition: transform var(--time) var(--ease), background-color 0.2s, color 0.2s; }
.rj-rail[data-open='false'] em { transform: translate(5px, -11px) scale(0.4); background: var(--primary, #1f5fe0); color: transparent; }
.rj-rail-section { height: 34px; }
.rj-rail-section::before { content: ''; position: absolute; top: 17px; left: 11px; width: 19px; height: 1px; background: var(--border, #8886); transition: opacity 0.2s; }
.rj-rail[data-open='true'] .rj-rail-section::before { opacity: 0; }
.rj-rail-section span { display: block; padding: 11px 0 0 11px; font-size: 12.5px; white-space: nowrap; color: var(--muted-foreground, #777); }
.rj-rail-tip { position: absolute; z-index: 9; left: calc(100% + 15px); top: 5px; padding: 5px 10px; white-space: nowrap; font-size: 13px; line-height: 20px; pointer-events: none; border-radius: calc(var(--radius, 10px) * 0.7); background: var(--foreground, #111); color: var(--background, #fff); opacity: 0; transform: translateX(-8px); transition: opacity 0.15s, transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1); }
.rj-rail[data-open='false'] li:is(:hover, :has(:focus-visible)) .rj-rail-tip { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { .rj-rail, .rj-rail * { transition: none !important; } }
`;
