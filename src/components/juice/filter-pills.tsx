'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface FilterPillsProps {
  label: string;
  filters: readonly { id: string; label: string; count?: number }[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  clearLabel?: string;
  /** Keeps everything in place instead of bringing active filters to the front. */
  still?: boolean;
  /** How long a pill takes to reach its place, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** Filters for a list or a shop. The ones you turn on move to the front, so what is active is always in view. */
export default function FilterPills({ label, filters, value, defaultValue = [], onValueChange, clearLabel = 'Clear', still = false, duration = 460, className, style }: FilterPillsProps) {
  const [inner, setInner] = useState(defaultValue);
  const root = useRef<HTMLDivElement>(null);
  useGlide(root, { duration });
  const on = (value ?? inner).filter(id => filters.some(filter => filter.id === id));
  // Active filters keep the order they were picked in.
  const order = still ? filters : [...on.map(id => filters.find(filter => filter.id === id)!), ...filters.filter(filter => !on.includes(filter.id))];

  function change(next: string[]) {
    setInner(next);
    onValueChange?.(next);
  }

  return (
    <div ref={root} role="group" aria-label={label} className={`rj-pills ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      {on.length > 0 && (
        <button type="button" className="rj-pills-clear" data-glide=":clear" onClick={() => { change([]); root.current?.querySelector('button')?.focus(); }}>
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden><path d="m2 2 8 8M10 2l-8 8" /></svg>{clearLabel}
        </button>
      )}
      {order.map(filter => {
        const active = on.includes(filter.id);
        return (
          <button key={filter.id} type="button" aria-pressed={active} data-glide={filter.id} onClick={() => change(active ? on.filter(id => id !== filter.id) : [...on, filter.id])}>
            <svg viewBox="0 0 12 12" aria-hidden><path pathLength="1" d="m2 6.5 2.7 2.6L10 3.3" /></svg>
            {filter.label}
            {filter.count !== undefined && <small>{filter.count.toLocaleString('en')}</small>}
          </button>
        );
      })}
    </div>
  );
}

const styles = `
.rj-pills { position: relative; display: flex; flex-wrap: wrap; gap: 8px; width: 100%; color: var(--foreground, CanvasText); }
.rj-pills button {
  display: inline-flex; align-items: center; height: 38px; padding: 0 15px; box-sizing: border-box; white-space: nowrap; font: inherit; color: inherit; cursor: pointer;
  border: 1px solid var(--border, #8886); border-radius: 99px; background: var(--card, Canvas); transition: background-color 0.25s, color 0.25s, border-color 0.2s, scale 0.15s;
}
.rj-pills button:hover { border-color: color-mix(in srgb, currentColor 45%, transparent); }
.rj-pills button:active { scale: 0.96; }
.rj-pills button:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-pills button[aria-pressed='true'] { z-index: 1; border-color: transparent; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); font-weight: 500; }
.rj-pills svg { flex: none; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.rj-pills [aria-pressed] svg { width: 0; height: 13px; opacity: 0; }
.rj-pills [aria-pressed='true'] svg { width: 13px; margin-right: 7px; opacity: 1; }
.rj-pills path[pathLength] { stroke-dasharray: 1; stroke-dashoffset: 1; }
.rj-pills [aria-pressed='true'] path { stroke-dashoffset: 0; transition: stroke-dashoffset 0.3s 0.15s ease-out; }
.rj-pills small { margin-left: 7px; font-size: 0.86em; font-variant-numeric: tabular-nums; opacity: 0.6; }
.rj-pills .rj-pills-clear { gap: 7px; border-color: transparent; background: none; padding: 0 8px 0 4px; color: var(--muted-foreground, #777); }
.rj-pills .rj-pills-clear:hover { color: var(--foreground, CanvasText); }
@media (prefers-reduced-motion: reduce) { .rj-pills * { transition: none !important; } }
`;
