'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

/** Dates are plain text such as '2026-03-09', so time zones can't shift them. */
export interface DateRibbonRange {
  start: string;
  end: string;
}

export interface DateRibbonProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'children'> {
  /** The chosen dates, when you control them. */
  value?: DateRibbonRange | null;
  /** Starting dates, when you don't. */
  defaultValue?: DateRibbonRange | null;
  onValueChange?: (range: DateRibbonRange | null) => void;
  /** First and last dates that can be chosen. */
  min?: string;
  max?: string;
  /** Return true for dates that are taken. A range can't cross them. */
  isUnavailable?: (date: string) => boolean;
  /** Month shown first, such as '2026-03'. Without it, the month of the chosen dates or of today. */
  defaultMonth?: string;
  /** First day of the week, from 0 for Sunday. */
  weekStart?: number;
  /** Language for the names of days and months, such as 'de'. */
  locale?: string;
  /** Height of the ribbon as part of each day, from 0 to 1. */
  thickness?: number;
  /** How springy the ribbon is, from 0 to 1. */
  spring?: number;
  labels?: { previous: string; next: string; empty: string; from: string; to: string; days: (count: number) => string };
}

const DAY = 864e5;
/** Dates as a count of days, which makes ranges simple sums. */
const dayOf = (text: string) => Date.parse(`${text.length === 7 ? `${text}-01` : text}T00:00:00Z`) / DAY;
const textOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const monthStart = (day: number, step = 0) => {
  const date = new Date(day * DAY);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + step, 1) / DAY;
};

/** A date range picker where you pull a ribbon across the days. */
export default function DateRibbon({
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isUnavailable,
  defaultMonth,
  weekStart = 1,
  locale = 'en',
  thickness = 0.72,
  spring = 0.4,
  labels = { previous: 'Previous month', next: 'Next month', empty: 'Choose a first and last day', from: 'first day', to: 'last day', days: count => `${count} ${count === 1 ? 'day' : 'days'}` },
  style,
  ...rest
}: DateRibbonProps) {
  const [inner, setInner] = useState(defaultValue);
  const range = value === undefined ? inner : value;
  // The end being pulled, from the first press until the second.
  const [draft, setDraft] = useState<{ from: number; to: number } | null>(null);
  const [today, setToday] = useState<number | null>(null);
  const known = defaultMonth ?? range?.start;
  const [chosenMonth, setMonth] = useState<number | null>(known ? monthStart(dayOf(known)) : null);
  const [focus, setFocus] = useState<number | null>(null);
  // The server can't know the visitor's date, so today arrives after the first render.
  useEffect(() => {
    const now = new Date();
    setToday(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
  }, []);
  const month = chosenMonth ?? (today === null ? null : monthStart(today));

  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const band = useRef<SVGPathElement>(null);
  const seams = useRef<SVGPathElement>(null);
  const folds = useRef<SVGPathElement>(null);
  const tape = useRef({ from: 0, to: 0, fromSpeed: 0, toSpeed: 0, first: null as number | null, slide: 0, shown: false });
  const fresh = useRef(false);
  const pressing = useRef(false);
  const moveFocus = useRef(false);

  const first = month === null ? null : month - ((new Date(month * DAY).getUTCDay() - weekStart + 7) % 7);
  const ends = draft ? [Math.min(draft.from, draft.to), Math.max(draft.from, draft.to)] : range ? [dayOf(range.start), dayOf(range.end)] : null;

  useOnscreenFrame(root, (_, delta, still) => {
    const t = tape.current;
    if (first === null || !band.current) return false;
    const cell = grid.current!.offsetWidth / 7;
    const tall = grid.current!.offsetHeight / 6;
    if (t.first !== null && t.first !== first) {
      // A new month is the same roll of days wound on, so the ribbon stays on its dates.
      t.slide += ((first - t.first) / 7) * tall;
      t.from -= first - t.first;
      t.to -= first - t.first;
    }
    t.first = first;
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    let busy = false;
    if (ends) {
      const from = ends[0] - first;
      const to = ends[1] - first + 1;
      if (!t.shown) Object.assign(t, { from: draft && draft.from > draft.to ? to - 1 : from, to: draft && draft.from > draft.to ? to : from + 1, fromSpeed: 0, toSpeed: 0, shown: true });
      if (still) Object.assign(t, { from, to, fromSpeed: 0, toSpeed: 0 });
      // One gentle pull whatever the distance: long ranges move faster, not longer.
      for (let i = 0; i < parts; i++) {
        t.fromSpeed += ((from - t.from) * 210 - t.fromSpeed * 29 * (1 - spring * 0.5)) * dt;
        t.toSpeed += ((to - t.to) * 210 - t.toSpeed * 29 * (1 - spring * 0.5)) * dt;
        t.from += t.fromSpeed * dt;
        t.to += t.toSpeed * dt;
      }
      busy = Math.abs(from - t.from) + Math.abs(to - t.to) > 0.004 || Math.abs(t.fromSpeed) + Math.abs(t.toSpeed) > 0.05;
    } else t.shown = false;

    const start = Math.max(-0.4, t.from);
    const stop = Math.min(42.4, Math.max(t.from + 0.5, t.to));
    const half = (tall * thickness) / 2;
    let shape = '';
    let lines = '';
    let creases = '';
    for (let row = 0; ends && row < 6; row++) {
      const a = Math.max(start, row * 7);
      const b = Math.min(stop, row * 7 + 7);
      if (b - a < 0.06) continue;
      const y = (row + 0.5) * tall;
      const x1 = (a - row * 7) * cell + (a > row * 7 ? 3 : 0);
      const x2 = (b - row * 7) * cell - (b < row * 7 + 7 ? 3 : 0);
      const cut = Math.min(9, (x2 - x1) / 3);
      // Cut like the end of a real ribbon where it stops, straight where it carries on to the next week.
      const opens = a === start && start >= 0;
      const closes = b === stop && stop <= 42;
      shape += `M${x1} ${y - half}H${x2}${closes ? `L${x2 - cut} ${y}L${x2} ${y + half}` : `V${y + half}`}H${x1}${opens ? `L${x1 + cut} ${y}Z` : 'Z'}`;
      for (const edge of [y - half + 4, y + half - 4]) lines += `M${x1 + 2} ${edge}H${x2 - 2}`;
      if (!closes) creases += `M${x2} ${y - half}V${y + half}L${x2 - 8} ${y + half}Z`;
      if (!opens) creases += `M${x1} ${y + half}V${y - half}L${x1 + 8} ${y - half}Z`;
    }
    band.current.setAttribute('d', shape);
    seams.current!.setAttribute('d', lines);
    folds.current!.setAttribute('d', creases);

    t.slide = still || Math.abs(t.slide) < 0.4 ? 0 : t.slide * Math.exp(-delta * 13);
    roll.current!.style.transform = t.slide ? `translateY(${t.slide}px)` : '';
    return busy || t.slide !== 0;
  });

  const free = (day: number) => (!min || day >= dayOf(min)) && (!max || day <= dayOf(max)) && !isUnavailable?.(textOf(day));
  /** Goes from one day towards another, and stops before the first day that is taken. */
  const reach = (from: number, to: number) => {
    let day = from;
    while (day !== to && free(day + Math.sign(to - from))) day += Math.sign(to - from);
    return day;
  };
  const commit = (from: number, to: number) => {
    const end = reach(from, to);
    const next = { start: textOf(Math.min(from, end)), end: textOf(Math.max(from, end)) };
    setDraft(null);
    setInner(next);
    onValueChange?.(next);
  };
  const click = (day: number) => {
    // The press that started the ribbon ends in a click too, which must not finish it.
    if (fresh.current) fresh.current = false;
    else if (draft) commit(draft.from, day);
    else if (free(day)) setDraft({ from: day, to: day });
  };

  useEffect(() => {
    if (!moveFocus.current || focus === null) return;
    moveFocus.current = false;
    document.getElementById(`${id}${focus}`)?.focus({ preventScroll: true });
  }, [focus, month, id]);

  if (month === null || first === null) return <div {...rest} ref={root} aria-busy style={{ width: '100%', aspectRatio: '1 / 1.1', ...style }} />;

  const days = Array.from({ length: 42 }, (_, i) => first + i);
  const format = (day: number, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(day * DAY);
  // Servers and browsers disagree on the width of the spaces around the dash, which React reports as an error.
  const span = ends && new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', weekday: 'short' }).formatRange(ends[0] * DAY, ends[1] * DAY).replace(/\s/g, ' ');
  const inMonth = (day: number) => monthStart(day) === month;
  const tab = focus !== null && days.includes(focus) ? focus : ends && inMonth(ends[0]) ? ends[0] : today !== null && inMonth(today) ? today : month;
  const last = monthStart(month, 1) - 1;
  const canGoBack = !min || dayOf(min) < month;
  const canGoOn = !max || dayOf(max) > last;

  const press = (event: KeyboardEvent, day: number) => {
    if (event.key === 'Escape' && draft) {
      event.stopPropagation();
      setDraft(null);
      return;
    }
    const weekday = (day - first) % 7;
    const date = new Date(day * DAY).getUTCDate();
    const turn = (step: number) => Math.min(monthStart(day, step) + date - 1, monthStart(day, step + 1) - 1);
    const next = { ArrowLeft: day - 1, ArrowRight: day + 1, ArrowUp: day - 7, ArrowDown: day + 7, Home: day - weekday, End: day + 6 - weekday, PageUp: turn(-1), PageDown: turn(1) }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if ((min && next < dayOf(min)) || (max && next > dayOf(max))) return;
    moveFocus.current = true;
    setFocus(next);
    if (!inMonth(next)) setMonth(monthStart(next));
    if (draft) setDraft({ from: draft.from, to: reach(draft.from, next) });
  };

  const arrow = (step: -1 | 1, allowed: boolean, name: string) => (
    <button type="button" aria-label={name} title={name} disabled={!allowed} onClick={() => setMonth(monthStart(month, step))} style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, padding: 0, border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.8)', background: 'var(--muted, #8883)', color: 'inherit', cursor: allowed ? 'pointer' : 'default', opacity: allowed ? 1 : 0.35 }}>
      <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={step < 0 ? 'M9 2.5L4.5 7 9 11.5' : 'M5 2.5L9.5 7 5 11.5'} /></svg>
    </button>
  );

  return (
    <div
      {...rest}
      ref={root}
      style={{ boxSizing: 'border-box', width: '100%', padding: 18, borderRadius: 'calc(var(--radius, 10px) * 1.4)', background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', textAlign: 'left', ...style }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
        <h3 id={`${id}title`} aria-live="polite" style={{ flex: 1, margin: '0 0 0 6px', font: 'inherit', fontSize: 17, fontWeight: 600 }}>{format(month, { month: 'long', year: 'numeric' })}</h3>
        {arrow(-1, canGoBack, labels.previous)}
        {arrow(1, canGoOn, labels.next)}
      </div>
      <div role="grid" aria-labelledby={`${id}title`} aria-multiselectable>
        <div role="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {days.slice(0, 7).map(day => <span key={day % 7} role="columnheader" aria-label={format(day, { weekday: 'long' })} style={{ padding: '4px 0 8px', textAlign: 'center', fontSize: 13, color: 'var(--muted-foreground, #888)' }}>{format(day, { weekday: 'short' })}</span>)}
        </div>
        <div style={{ overflow: 'hidden' }}>
          <div ref={roll}>
            <div ref={grid} style={{ position: 'relative' }}>
              <svg aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
                <path ref={band} fill="color-mix(in srgb, var(--primary, #4f8dff) 38%, transparent)" />
                <path ref={folds} fill="color-mix(in srgb, var(--primary, #4f8dff) 60%, #0006)" />
                <path ref={seams} fill="none" stroke="var(--primary, #4f8dff)" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.75" />
              </svg>
              {[0, 1, 2, 3, 4, 5].map(week => (
                <div key={week} role="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                  {days.slice(week * 7, week * 7 + 7).map(day => {
                    const open = free(day);
                    const isStart = ends?.[0] === day;
                    const isEnd = ends?.[1] === day;
                    const inside = !!ends && day >= ends[0] && day <= ends[1];
                    return (
                      <div key={day} role="gridcell" aria-selected={inside}>
                        <button
                          type="button"
                          id={`${id}${day}`}
                          tabIndex={day === tab ? 0 : -1}
                          aria-disabled={!open}
                          aria-current={day === today ? 'date' : undefined}
                          aria-label={format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (isStart ? `, ${labels.from}` : '') + (isEnd ? `, ${labels.to}` : '')}
                          onKeyDown={event => press(event, day)}
                          onFocus={() => setFocus(day)}
                          onPointerDown={event => {
                            // A finger scrolls the page, so on touch it is one tap for each end.
                            if (event.pointerType === 'touch' || event.button) return;
                            fresh.current = pressing.current = false;
                            if (draft || !open) return;
                            fresh.current = pressing.current = true;
                            setDraft({ from: day, to: day });
                          }}
                          onPointerEnter={event => draft && event.pointerType !== 'touch' && setDraft({ from: draft.from, to: reach(draft.from, day) })}
                          onPointerUp={() => {
                            if (pressing.current && draft && draft.from !== draft.to) {
                              fresh.current = false;
                              commit(draft.from, day);
                            }
                            pressing.current = false;
                          }}
                          onClick={() => open && click(day)}
                          style={{ position: 'relative', display: 'block', width: '100%', height: 44, padding: 0, border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.8)', outlineOffset: -2, background: 'none', color: 'inherit', font: 'inherit', fontSize: 15, fontVariantNumeric: 'tabular-nums', fontWeight: isStart || isEnd ? 700 : 400, textDecoration: open ? 'none' : 'line-through', opacity: open ? (inMonth(day) ? 1 : 0.4) : 0.3, cursor: open ? 'pointer' : 'default', userSelect: 'none' }}
                        >
                          {new Date(day * DAY).getUTCDate()}
                          {day === today && <span aria-hidden style={{ position: 'absolute', left: '50%', bottom: 4, width: 4, height: 4, marginLeft: -2, borderRadius: 4, background: 'var(--primary, #4f8dff)' }} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p role="status" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, minHeight: 22, margin: '12px 6px 0', fontSize: 15, lineHeight: '22px', color: ends ? 'inherit' : 'var(--muted-foreground, #888)' }}>
        <span>{span ?? labels.empty}</span>{' '}
        {ends && <span style={{ color: 'var(--muted-foreground, #888)' }}>{labels.days(ends[1] - ends[0] + 1)}</span>}
      </p>
    </div>
  );
}
