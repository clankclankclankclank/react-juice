'use client';

import { useState, type CSSProperties } from 'react';
import { useCount } from '@/hooks/use-count';

export interface StackBarsProps {
  label: string;
  series: readonly { key: string; label: string; color?: string }[];
  data: readonly { label: string; values: Record<string, number> }[];
  mode?: 'stacked' | 'side';
  defaultMode?: 'stacked' | 'side';
  onModeChange?: (mode: 'stacked' | 'side') => void;
  /** Names of the two views, and of the switch between them. */
  views?: { stacked: string; side: string; label: string };
  format?: (value: number) => string;
  /** Height of the plot in pixels. */
  height?: number;
  /** Width of one stacked bar in pixels. */
  thickness?: number;
  /** How long the bars take to rearrange, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** Rounds up to a number that reads well on an axis. */
function nice(value: number) {
  const size = 10 ** Math.floor(Math.log10(value));
  return ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(step => step * size >= value) ?? 10) * size;
}

const whole = (value: number) => Math.round(value).toLocaleString('en');

/** Colors that stay apart for color-blind readers, turned from the theme color. Pass `color` to choose your own. */
const COLORS = ['var(--primary, #1f5fe0)', 'oklch(from var(--primary, #1f5fe0) 0.62 0.15 calc(h + 222))', 'oklch(from var(--primary, #1f5fe0) 0.67 0.14 calc(h + 44))', 'oklch(from var(--primary, #1f5fe0) 0.58 0.13 calc(h + 125))'];

function Count({ value, format }: { value: number; format: (value: number) => string }) {
  return <span ref={useCount(value, format, 0.35)}>{format(value)}</span>;
}

/** A bar chart that unstacks. The same bars slide apart to compare, then climb back on top of each other for the total. */
export default function StackBars({
  label, series, data, mode, defaultMode = 'stacked', onModeChange, views = { stacked: 'Total', side: 'Compare', label: 'Layout' }, format = whole, height = 210, thickness = 22, duration = 620, className, style
}: StackBarsProps) {
  const [inner, setInner] = useState(defaultMode);
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const side = (mode ?? inner) === 'side';
  const shown = series.filter(one => !hidden.includes(one.key));
  const read = (row: StackBarsProps['data'][number], key: string) => Math.max(0, row.values[key] ?? 0);
  const sums = data.map(row => shown.reduce((sum, one) => sum + read(row, one.key), 0));
  const top = nice(Math.max(1e-6, ...(side ? data.flatMap(row => shown.map(one => read(row, one.key))) : sums)));
  const color = (i: number) => series[i].color ?? COLORS[i % COLORS.length];
  const rows = at !== null && data[at] ? [data[at]] : data;
  const total = (key: string) => rows.reduce((sum, row) => sum + read(row, key), 0);
  // Side by side, the bars share the room of their day and keep 3 pixels of air.
  const slim = `min(${thickness * 0.55}px, ${100 / Math.max(1, shown.length)}% - 3px)`;

  function change(next: 'stacked' | 'side') {
    setInner(next);
    onModeChange?.(next);
  }

  return (
    <figure className={`rj-bars ${className ?? ''}`} style={{ '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <figcaption>
        <div>
          <span>{label}</span>
          <strong><Count value={shown.reduce((sum, one) => sum + total(one.key), 0)} format={format} /></strong>
          <small>{rows.length === 1 || !data.length ? rows[0]?.label : `${data[0].label} – ${data[data.length - 1].label}`}</small>
        </div>
        <div role="group" aria-label={views.label} data-side={side}>
          <button type="button" aria-pressed={!side} onClick={() => change('stacked')}>{views.stacked}</button>
          <button type="button" aria-pressed={side} onClick={() => change('side')}>{views.side}</button>
        </div>
      </figcaption>
      <div className="rj-bars-plot" style={{ height }} onPointerLeave={() => setAt(null)}>
        <div className="rj-bars-axis" aria-hidden>{[1, 0.5, 0].map(part => <span key={part}>{format(top * part)}</span>)}</div>
        <ul>
          {[1, 0.5, 0].map(part => <li key={part} role="presentation" className="rj-bars-line" style={{ bottom: `${part * 100}%` }} />)}
          {!!data.length && <li role="presentation" className="rj-bars-band" style={{ width: `${100 / data.length}%`, left: `${(at ?? 0) / data.length * 100}%`, opacity: at === null ? 0 : 1 }} />}
          {data.map((row, n) => {
            let base = 0;
            let place = 0;
            return (
              <li key={row.label} tabIndex={0} aria-label={`${row.label}: ${shown.map(one => `${one.label} ${format(read(row, one.key))}`).join(', ')}`}
                className="rj-bars-day" data-dim={at !== null && at !== n} onPointerEnter={() => setAt(n)} onFocus={() => setAt(n)} onBlur={() => setAt(null)}>
                {series.map((one, i) => {
                  const on = !hidden.includes(one.key);
                  const size = on ? read(row, one.key) / top * 100 : 0;
                  const box = side
                    ? { left: `calc(50% + (${place - shown.length / 2}) * (${slim} + 3px) + 1.5px)`, width: `calc(${slim})`, bottom: '0%', height: `${size}%` }
                    : { left: `calc(50% - min(${thickness / 2}px, 40%))`, width: `min(${thickness}px, 80%)`, bottom: `${base}%`, height: `max(0px, ${size}% - 3px)` };
                  if (on) { base += size; place++; }
                  return <i key={one.key} style={{ ...box, background: color(i), opacity: on ? 1 : 0, transitionDelay: `${n * 22 + i * 30}ms` }} />;
                })}
                <span aria-hidden>{row.label}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rj-bars-keys">
        {series.map((one, i) => {
          const on = !hidden.includes(one.key);
          return (
            <button key={one.key} type="button" aria-pressed={on} disabled={on && shown.length === 1} onClick={() => setHidden(on ? [...hidden, one.key] : hidden.filter(key => key !== one.key))}>
              <b style={{ background: color(i) }} />{one.label}<strong><Count value={total(one.key)} format={format} /></strong>
            </button>
          );
        })}
      </div>
    </figure>
  );
}

const styles = `
.rj-bars { width: 100%; max-width: 560px; margin: 0; padding: 22px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 10px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); font-variant-numeric: tabular-nums; }
.rj-bars button { border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.rj-bars :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; border-radius: 8px; }
.rj-bars figcaption { display: flex; flex-wrap: wrap; align-items: start; justify-content: space-between; gap: 14px 12px; margin-bottom: 26px; }
.rj-bars figcaption > div:first-child { display: grid; grid-template-columns: auto 1fr; align-items: baseline; gap: 2px 8px; }
.rj-bars figcaption span, .rj-bars figcaption small { color: var(--muted-foreground, #777); }
.rj-bars figcaption > div > span { grid-column: 1 / -1; }
.rj-bars figcaption strong { font-size: 2.1em; line-height: 1.15; font-weight: 600; letter-spacing: -0.03em; }
.rj-bars figcaption strong span { color: inherit; }
.rj-bars figcaption small { font-size: 0.92em; white-space: nowrap; }
.rj-bars [role='group'] { position: relative; isolation: isolate; flex: none; display: grid; grid-template-columns: 1fr 1fr; padding: 3px; border-radius: 99px; background: color-mix(in srgb, currentColor 8%, transparent); }
.rj-bars [role='group']::before { content: ''; position: absolute; z-index: -1; inset: 3px 50% 3px 3px; border-radius: 99px; background: var(--foreground, CanvasText); transition: transform 0.35s cubic-bezier(0.3, 1.25, 0.4, 1); }
.rj-bars [role='group'][data-side='true']::before { transform: translateX(100%); }
.rj-bars [role='group'] button { height: 30px; padding: 0 13px; border-radius: 99px; font-size: 0.88em; font-weight: 500; color: var(--muted-foreground, #777); transition: color 0.2s; }
.rj-bars [role='group'] button[aria-pressed='true'] { color: var(--background, Canvas); }
.rj-bars-plot { display: flex; gap: 10px; margin-bottom: 38px; }
.rj-bars-axis { display: flex; flex-direction: column; justify-content: space-between; margin: -8px 0; text-align: right; font-size: 12px; line-height: 16px; color: var(--muted-foreground, #777); }
.rj-bars ul { position: relative; flex: 1; min-width: 0; display: flex; margin: 0; padding: 0; list-style: none; }
.rj-bars-line { position: absolute; inset-inline: 0; height: 1px; margin-bottom: -0.5px; background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-bars-band { position: absolute; top: -8px; bottom: -30px; border-radius: 10px; background: color-mix(in srgb, currentColor 7%, transparent); transition: left 0.3s cubic-bezier(0.3, 1.1, 0.4, 1), opacity 0.2s; }
.rj-bars-day { position: relative; flex: 1; min-width: 0; }
.rj-bars-day > span { position: absolute; top: calc(100% + 7px); inset-inline: 0; text-align: center; font-size: 12.5px; color: var(--muted-foreground, #777); transition: color 0.2s; }
.rj-bars-day[data-dim='false']:is(:hover, :focus) > span { color: inherit; }
.rj-bars i { position: absolute; border-radius: 5px; transition: left var(--time), width var(--time), bottom var(--time), height var(--time), opacity 0.25s; transition-timing-function: cubic-bezier(0.35, 1.1, 0.35, 1); }
@starting-style { .rj-bars i { height: 0 !important; bottom: 0 !important; } }
.rj-bars-keys { display: flex; flex-wrap: wrap; gap: 8px; }
.rj-bars-keys button { flex: 1 1 110px; display: grid; grid-template-columns: auto 1fr; align-items: center; justify-items: start; gap: 2px 8px; padding: 10px 12px; font-size: 0.9em; border-radius: var(--radius, 10px); background: color-mix(in srgb, currentColor 5%, transparent); transition: opacity 0.2s, background-color 0.2s; }
.rj-bars-keys button:hover:enabled { background: color-mix(in srgb, currentColor 10%, transparent); }
.rj-bars-keys b { width: 9px; height: 9px; border-radius: 3px; }
.rj-bars-keys strong { grid-column: 2; font-size: 1.15em; font-weight: 600; }
.rj-bars-keys button[aria-pressed='false'] { opacity: 0.45; }
.rj-bars-keys button:disabled { cursor: default; }
@media (prefers-reduced-motion: reduce) { .rj-bars *, .rj-bars *::before { transition: none !important; } }
`;
