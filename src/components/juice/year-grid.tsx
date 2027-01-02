'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

export interface YearGridProps {
  /** One entry per day as 'YYYY-MM-DD'. Missing days count as zero. */
  days: readonly { date: string; value: number }[];
  /** Last day shown, as 'YYYY-MM-DD'. Defaults to the latest day you pass. */
  end?: string;
  weeks?: number;
  /** What one thing is called, such as ['workout', 'workouts']. */
  unit?: [string, string];
  label?: string;
  /** Size of one day in pixels. */
  cell?: number;
  locale?: string;
  onPick?: (date: string, value: number) => void;
  className?: string;
  style?: CSSProperties;
}

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** A year of activity, one square per day. The days fill in like a wave, and a label follows the one you point at. */
export default function YearGrid({ days, end, weeks = 53, unit = ['event', 'events'], label = 'Activity', cell = 13, locale = 'en', onPick, className, style }: YearGridProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const columns = Math.max(1, Math.round(weeks));

  const { first, count, values, limits, total, months } = useMemo(() => {
    const byDate = new Map(days.map(day => [day.date, day.value]));
    const last = Date.parse(`${end ?? [...byDate.keys()].sort().at(-1) ?? iso(Date.now())}T00:00:00Z`);
    // Weeks start on Sunday, and the last column ends on the last day.
    const first = last - new Date(last).getUTCDay() * DAY - (columns - 1) * 7 * DAY;
    const count = Math.round((last - first) / DAY) + 1;
    const values = Array.from({ length: count }, (_, i) => byDate.get(iso(first + i * DAY)) ?? 0);
    const busy = values.filter(value => value > 0).sort((a, b) => a - b);
    const limits = [0.25, 0.5, 0.75].map(part => busy[Math.floor(busy.length * part)] ?? 0);
    const months: { column: number; name: string }[] = [];
    for (let column = 0; column < columns; column++) {
      const month = new Date(first + column * 7 * DAY);
      if (month.getUTCDate() <= 7 && column < columns - 1) months.push({ column, name: month.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }) });
    }
    return { first, count, values, limits, total: values.reduce((a, b) => a + b, 0), months };
  }, [days, end, columns, locale]);

  useEffect(() => { scroller.current!.scrollLeft = scroller.current!.scrollWidth; }, [columns, cell]);

  const gap = Math.max(2, Math.round(cell * 0.24));
  const pitch = cell + gap;
  const level = (value: number) => value <= 0 ? 0 : 1 + limits.filter(limit => value > limit).length;
  const name = (i: number) => new Date(first + i * DAY).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const words = (i: number) => `${values[i].toLocaleString(locale)} ${unit[values[i] === 1 ? 0 : 1]}`;

  function keys(event: KeyboardEvent) {
    const move = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
    const now = at ?? count - 1;
    if (move) {
      event.preventDefault();
      const next = Math.min(count - 1, Math.max(0, now + move));
      setAt(next);
      const left = Math.floor(next / 7) * pitch;
      const box = scroller.current!;
      if (left < box.scrollLeft || left > box.scrollLeft + box.clientWidth - pitch) box.scrollLeft = left - box.clientWidth / 2;
    } else if (event.key === 'Enter' && onPick) onPick(iso(first + now * DAY), values[now]);
  }

  return (
    <div className={`rj-year ${className ?? ''}`} style={{ '--cell': `${cell}px`, '--gap': `${gap}px`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div ref={scroller} className="rj-year-scroll">
        <div className="rj-year-in" style={{ width: columns * pitch - gap }}>
          <div className="rj-year-months" aria-hidden>{months.map(month => <span key={month.column} style={{ left: month.column * pitch }}>{month.name}</span>)}</div>
          <div className="rj-year-days" role="application" tabIndex={0} aria-label={`${label}: ${total.toLocaleString(locale)} ${unit[1]}. Use the arrow keys to read each day.`}
            onKeyDown={keys} onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setAt(count - 1); }} onBlur={() => setAt(null)}
            onPointerLeave={() => setAt(null)}
            onPointerMove={event => { const day = (event.target as HTMLElement).dataset.day; if (day) setAt(Number(day)); }}
            onClick={() => { if (at !== null) onPick?.(iso(first + at * DAY), values[at]); }}>
            {values.map((value, i) => <i key={i} data-day={i} data-level={level(value)} data-at={i === at} style={{ animationDelay: `${Math.floor(i / 7) * 11 + i % 7 * 26}ms` }} />)}
          </div>
          {at !== null && (
            <div className="rj-year-tip" style={{ transform: `translate(${Math.floor(at / 7) * pitch + cell / 2}px, ${at % 7 * pitch}px)` }}>
              {/* Keeps the label inside the grid at both ends. */}
              <div style={{ translate: `${-Math.floor(at / 7) / (columns - 1 || 1) * 100}% 0` }}><strong>{words(at)}</strong> {name(at)}</div>
            </div>
          )}
        </div>
      </div>
      <div className="rj-year-foot">
        <span>{total.toLocaleString(locale)} {unit[total === 1 ? 0 : 1]}</span>
        <span aria-hidden>Less {[0, 1, 2, 3, 4].map(n => <i key={n} data-level={n} />)} More</span>
      </div>
      <p aria-live="polite">{at !== null ? `${words(at)}, ${name(at)}` : ''}</p>
    </div>
  );
}

const styles = `
.rj-year { --on: var(--primary, #1f5fe0); position: relative; max-width: 100%; width: max-content; color: var(--foreground, CanvasText); font-size: 13px; }
.rj-year-scroll { overflow: auto hidden; padding: 40px 4px 6px; margin: -40px -4px 0; scrollbar-width: none; }
.rj-year-in { position: relative; }
.rj-year-months { position: relative; height: 22px; color: var(--muted-foreground, #777); }
.rj-year-months span { position: absolute; }
.rj-year-days { position: relative; display: grid; grid-template-rows: repeat(7, var(--cell)); grid-auto-flow: column; grid-auto-columns: var(--cell); gap: var(--gap); outline: none; }
.rj-year i { display: block; width: var(--cell); height: var(--cell); border-radius: 22%; background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-year-days i { position: relative; animation: rj-year-in 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) backwards; transition: scale 0.25s cubic-bezier(0.3, 1.8, 0.5, 1); }
/* Fills the gaps, so the pointer never falls between two days. */
.rj-year-days i::after { content: ''; position: absolute; inset: calc(var(--gap) / -2); }
.rj-year i[data-level='1'] { background: color-mix(in srgb, var(--on) 30%, var(--card, Canvas)); }
.rj-year i[data-level='2'] { background: color-mix(in srgb, var(--on) 53%, var(--card, Canvas)); }
.rj-year i[data-level='3'] { background: color-mix(in srgb, var(--on) 76%, var(--card, Canvas)); }
.rj-year i[data-level='4'] { background: var(--on); }
.rj-year-days i[data-at='true'] { scale: 1.3; z-index: 1; outline: 2px solid var(--foreground, CanvasText); }
.rj-year-tip { position: absolute; z-index: 3; top: 22px; left: 0; pointer-events: none; transition: transform 0.16s ease-out; }
.rj-year-tip div { position: absolute; bottom: 9px; padding: 6px 10px; white-space: nowrap; border-radius: calc(var(--radius, 10px) * 0.7); background: var(--foreground, #111); color: var(--background, #fff); animation: rj-year-tip 0.15s; }
.rj-year-foot { display: flex; justify-content: space-between; gap: 20px; margin-top: 12px; color: var(--muted-foreground, #777); }
.rj-year-foot span { display: flex; align-items: center; gap: 4px; }
.rj-year-foot i { width: 11px; height: 11px; }
.rj-year p { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@keyframes rj-year-in { from { opacity: 0; transform: scale(0.2); } }
@keyframes rj-year-tip { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .rj-year * { transition: none !important; animation: none !important; } }
`;
