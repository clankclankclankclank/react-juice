'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

export interface OpenSlotsProps {
  /** Free start times as ISO dates, such as '2027-03-02T09:30:00Z'. */
  slots: readonly string[];
  /** Books a time. Return a promise to show that it is being saved; throw to let people choose again. */
  onBook: (slot: string) => unknown;
  /** Time zone for the times shown, such as 'Europe/Paris'. Pass the visitor's. */
  timeZone?: string;
  locale?: string;
  /** First day of the week, from 0 for Sunday to 6. */
  weekStart?: number;
  title?: string;
  choose?: string;
  confirm?: string;
  booked?: string;
  none?: string;
  error?: string;
  change?: string;
  /** Says how many times are free on a day. */
  free?: (count: number) => string;
  /** Names of the week buttons and the row of days, for screen readers. */
  names?: { earlier: string; later: string; day: string };
  className?: string;
  style?: CSSProperties;
}

const DAY = 86_400_000;
const part = (value: number) => Math.min(1, Math.max(0, value));

/** A booking calendar under a small sky. The sun moves to the hour you point at, so you see what time of day you are choosing. */
export default function OpenSlots({
  slots, onBook, timeZone = 'UTC', locale = 'en', weekStart = 1, title = 'Pick a time', choose = 'Choose a time', confirm = 'Book', booked = 'You’re booked', none = 'No free times right now', error = 'That time was just taken. Pick another.', change = 'Change the time',
  free: left = count => `${count} ${count === 1 ? 'time' : 'times'} free`, names = { earlier: 'Earlier week', later: 'Later week', day: 'Day' }, className, style
}: OpenSlotsProps) {
  const days = useMemo(() => {
    const key = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    const groups = new Map<number, string[]>();
    for (const slot of [...slots].filter(one => !Number.isNaN(Date.parse(one))).sort((a, b) => Date.parse(a) - Date.parse(b))) {
      const day = Date.parse(key.format(new Date(slot)));
      groups.set(day, [...groups.get(day) ?? [], slot]);
    }
    return groups;
  }, [slots, timeZone]);
  const [picked, setPicked] = useState<number | null>(null);
  const [way, setWay] = useState(1);
  const [slot, setSlot] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [state, setState] = useState<'choose' | 'busy' | 'done' | 'failed'>('choose');
  const strip = useRef<HTMLDivElement>(null);
  const again = useRef<HTMLButtonElement>(null);
  const follow = useRef(false);

  const free = [...days.keys()];
  const day = picked !== null && days.has(picked) ? picked : free[0];
  const times = days.get(day) ?? [];
  const monday = (date: number) => date - (new Date(date).getUTCDay() - weekStart + 7) % 7 * DAY;
  const weeks = [...new Set(free.map(monday))];
  const week = monday(day);
  const at = weeks.indexOf(week);
  const rows = Math.ceil(Math.max(1, ...[...days.values()].map(one => one.length)) / 3);

  const date = (value: number, options: Intl.DateTimeFormatOptions) => new Date(value).toLocaleDateString(locale, { timeZone: 'UTC', ...options });
  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale, { timeZone, hour: 'numeric', minute: '2-digit' });
  const hourOf = (iso: string) => {
    const [hour, minute] = new Date(iso).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).split(':').map(Number);
    return hour + minute / 60;
  };
  /** Where an hour stands on the arc: 6:00 on the left, 21:00 on the right. */
  const angle = (iso: string) => part((hourOf(iso) - 6) / 15) * 104 - 52;

  const done = state === 'done';
  const shown = done ? slot : near ?? slot;
  const sun = shown ?? times[0];
  const hour = sun ? hourOf(sun) : 12;

  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    strip.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }, [day, done]);
  useEffect(() => { if (done) again.current?.focus({ preventScroll: true }); }, [done]);

  function open(next: number | undefined) {
    if (next === undefined || next === day) return;
    setWay(next > day ? 1 : -1);
    setPicked(next);
    setSlot(null);
    setNear(null);
    setState('choose');
  }
  async function book() {
    if (!slot || state === 'busy') return;
    setState('busy');
    try {
      await onBook(slot);
      setNear(null);
      setState('done');
    } catch {
      setSlot(null);
      setState('failed');
    }
  }

  return (
    <section aria-label={title} className={`rj-slots ${className ?? ''}`} data-state={state} style={{ '--way': way, '--rows': rows, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div className="rj-slots-sky" data-night={hour >= 19} style={{ '--sun': `${sun ? angle(sun) : 0}deg` } as CSSProperties}>
        <i className="rj-slots-dawn" style={{ opacity: part((11.5 - hour) / 3.5) }} />
        <i className="rj-slots-dusk" style={{ opacity: part((hour - 13.5) / 3.5) }} />
        <i className="rj-slots-night" style={{ opacity: part((hour - 18.5) * 2) }} />
        <svg aria-hidden viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 34Q70 2 150 26T300 22T400 30V60H0Z" /><path d="M0 50Q90 22 200 44T400 40V60H0Z" /></svg>
        <div className="rj-slots-arc" aria-hidden />
        {times.map(one => <b key={one} aria-hidden style={{ rotate: `${angle(one)}deg` }} />)}
        {sun && <b className="rj-slots-sun" aria-hidden />}
        <div className="rj-slots-now" role="status">
          {done && <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden><circle cx="24" cy="24" r="22" /><path pathLength="1" d="m15 25 6.2 6 12-13.5" /></svg>}
          <span>{done ? booked : title}</span>
          <strong>{shown ? time(shown) : sun ? date(day, { weekday: 'short', day: 'numeric', month: 'short' }) : none}</strong>
          {sun && <span>{shown ? date(day, { weekday: 'long', day: 'numeric', month: 'long' }) : left(times.length)}</span>}
          {done && <button ref={again} type="button" onClick={() => { setState('choose'); setSlot(null); follow.current = true; }}>{change}</button>}
        </div>
      </div>
      {sun && (
        <div className="rj-slots-body" inert={done}>
          <header>
            <strong>{date(day, { month: 'long', year: 'numeric' })}</strong>
            {[-1, 1].map(step => (
              <button key={step} type="button" aria-label={step < 0 ? names.earlier : names.later} disabled={!weeks[at + step]} onClick={() => open(free.find(one => monday(one) === weeks[at + step]))}>
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden><path d={step < 0 ? 'M7.5 2 3.5 6l4 4' : 'm4.5 2 4 4-4 4'} /></svg>
              </button>
            ))}
          </header>
          <div ref={strip} key={`week-${week}`} role="radiogroup" aria-label={names.day} className="rj-slots-days" onKeyDown={event => {
            const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
            const next = free[free.indexOf(day) + (move ?? 0)];
            if (!move) return;
            event.preventDefault();
            if (next === undefined) return;
            follow.current = true;
            open(next);
          }}>
            <i aria-hidden style={{ transform: `translateX(${(day - week) / DAY * 100}%)` }}><u /></i>
            {Array.from({ length: 7 }, (_, i) => week + i * DAY).map(one => (
              <button key={one} type="button" role="radio" aria-checked={one === day} disabled={!days.has(one)} tabIndex={one === day ? 0 : -1}
                aria-label={`${date(one, { weekday: 'long', day: 'numeric', month: 'long' })}, ${left(days.get(one)?.length ?? 0)}`} onClick={() => open(one)}>
                <small>{date(one, { weekday: 'short' })}</small><span>{date(one, { day: 'numeric' })}</span>
              </button>
            ))}
          </div>
          <div className="rj-slots-times" key={`day-${day}`} role="group" aria-label={date(day, { weekday: 'long', day: 'numeric', month: 'long' })} onPointerLeave={() => setNear(null)}>
            {times.map((one, i) => (
              <button key={one} type="button" aria-pressed={one === slot} disabled={state === 'busy'} style={{ '--i': i } as CSSProperties}
                onPointerEnter={event => event.pointerType === 'mouse' && setNear(one)} onFocus={() => setNear(one)} onBlur={() => setNear(null)}
                onClick={() => { setSlot(one); setState('choose'); }}>{time(one)}</button>
            ))}
          </div>
          <button type="button" className="rj-slots-book" disabled={!slot} aria-busy={state === 'busy'} onClick={book}>
            {slot ? `${confirm} ${date(day, { weekday: 'short' })} ${time(slot)}` : choose}
          </button>
          <p role="alert">{state === 'failed' ? error : ''}</p>
        </div>
      )}
    </section>
  );
}

const styles = `
.rj-slots { position: relative; isolation: isolate; width: 100%; max-width: 400px; overflow: clip; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 12px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); font-variant-numeric: tabular-nums; }
.rj-slots button { border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.rj-slots button:disabled { cursor: default; }
.rj-slots :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }

/* The sky is a stack of four times of day. Only their opacity changes. They all go from cool to warm, so halfway between two is never gray. */
.rj-slots-sky { position: absolute; z-index: 1; inset: 0 0 auto; height: 188px; overflow: clip; container-type: inline-size; color: #132038; background: linear-gradient(#63b8f5, #cdeafa 72%, #fdf3d4); transition: height 0.7s cubic-bezier(0.3, 1, 0.3, 1), color 0.4s; }
.rj-slots-sky[data-night='true'] { color: #fff; }
.rj-slots[data-state='done'] .rj-slots-sky { height: 100%; }
.rj-slots-sky > i { position: absolute; inset: 0; transition: opacity 0.6s; }
.rj-slots-dawn { background: linear-gradient(#8fbdf7, #ffd3c4 72%, #ffe0a6); }
.rj-slots-dusk { background: linear-gradient(#8e92f0, #ffab93 72%, #ffc46b); }
.rj-slots-night { background: linear-gradient(#1a2350, #57497f); }
.rj-slots-sky > svg { position: absolute; inset: auto 0 0; width: 100%; height: 54px; fill: currentColor; opacity: 0.09; }
.rj-slots-arc { position: absolute; top: 26px; left: 0; box-sizing: border-box; width: 100cqw; height: 100cqw; border: 1.5px dashed currentColor; border-radius: 50%; opacity: 0.22; }
/* Each free time is a dot on a long arm that turns around the middle of the arc. */
.rj-slots-sky > b { position: absolute; top: 27px; left: 50%; width: 0; height: calc(50cqw - 1px); transform-origin: 0 100%; }
.rj-slots-sky > b::before { content: ''; position: absolute; top: -3px; left: -3px; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.55; }
.rj-slots-sky > .rj-slots-sun { rotate: var(--sun); transition: rotate 0.7s cubic-bezier(0.3, 1.25, 0.4, 1); }
.rj-slots-sky > .rj-slots-sun::before { top: -12px; left: -12px; width: 24px; height: 24px; background: #fffbe9; box-shadow: 0 0 0 7px #fffbe966; opacity: 1; }
.rj-slots-now { position: absolute; inset: 62px 0 auto; display: grid; justify-items: center; gap: 1px; text-align: center; transition: top 0.7s cubic-bezier(0.3, 1, 0.3, 1); }
.rj-slots-now strong { font-size: 2em; line-height: 1.2; font-weight: 650; letter-spacing: -0.02em; }
.rj-slots-now span { font-size: 0.94em; }
.rj-slots[data-state='done'] .rj-slots-now { top: calc(50% - 84px); }
.rj-slots-now > svg { margin-bottom: 10px; fill: none; stroke: #fff; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; animation: rj-slots-pop 0.5s 0.2s cubic-bezier(0.25, 1, 0.35, 1) backwards; }
.rj-slots-now circle { fill: #132038; stroke: none; }
.rj-slots-now path { stroke-dasharray: 1; animation: rj-slots-draw 0.4s 0.45s ease-out backwards; }
.rj-slots-now button { margin-top: 16px; padding: 9px 16px; border-radius: 99px; font-weight: 500; background: #fff; color: #132038; animation: rj-slots-up 0.5s 0.35s cubic-bezier(0.25, 1, 0.35, 1) backwards; }

.rj-slots-body { padding: 204px 18px 18px; transition: opacity 0.3s; }
.rj-slots[data-state='done'] .rj-slots-body { opacity: 0; }
.rj-slots header { display: flex; align-items: center; gap: 4px; padding-left: 6px; }
.rj-slots header strong { margin-right: auto; font-weight: 600; }
.rj-slots header button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border-radius: 50%; transition: background-color 0.2s, opacity 0.2s; }
.rj-slots header button:hover:enabled { background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-slots header button:disabled { opacity: 0.25; }
.rj-slots header svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rj-slots-days { position: relative; isolation: isolate; display: grid; grid-template-columns: repeat(7, 1fr); margin: 8px 0 16px; animation: rj-slots-in 0.45s cubic-bezier(0.25, 1, 0.35, 1); }
.rj-slots-days button { display: grid; grid-template-columns: 100%; justify-items: center; gap: 4px; padding: 0; outline: 0 !important; }
.rj-slots-days small { font-size: 12px; color: var(--muted-foreground, #777); }
.rj-slots-days span { display: grid; place-items: center; width: min(40px, 100% - 4px); aspect-ratio: 1; border-radius: 50%; font-weight: 600; transition: color 0.25s, background-color 0.2s; }
.rj-slots-days button:enabled[aria-checked='false'] span { background: color-mix(in srgb, currentColor 7%, transparent); }
.rj-slots-days button:enabled[aria-checked='false']:hover span { background: color-mix(in srgb, currentColor 16%, transparent); }
.rj-slots-days button:disabled span { font-weight: 400; color: var(--muted-foreground, #777); opacity: 0.6; }
.rj-slots-days [aria-checked='true'] span { color: var(--primary-foreground, #fff); }
.rj-slots-days button:focus-visible span { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-slots-days > i { position: absolute; z-index: -1; bottom: 0; left: 0; display: grid; grid-template-columns: 100%; justify-items: center; width: calc(100% / 7); transition: transform 0.45s cubic-bezier(0.3, 1.2, 0.35, 1); }
.rj-slots-days u { width: min(40px, 100% - 4px); aspect-ratio: 1; border-radius: 50%; background: var(--primary, #1f5fe0); }
.rj-slots-times { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; align-content: start; min-height: calc(var(--rows) * 52px - 8px); }
.rj-slots-times button { height: 44px; padding: 0; white-space: nowrap; font-weight: 500; border-radius: var(--radius, 10px); background: color-mix(in srgb, currentColor 7%, transparent); transition: background-color 0.2s, color 0.2s; animation: rj-slots-in 0.4s calc(var(--i) * 24ms) cubic-bezier(0.25, 1, 0.35, 1) backwards; }
.rj-slots-times button:hover:enabled { background: color-mix(in srgb, currentColor 16%, transparent); }
.rj-slots-times button[aria-pressed='true'] { background: var(--foreground, CanvasText); color: var(--background, Canvas); }
.rj-slots-book { display: block; width: 100%; height: 48px; margin-top: 16px; font-weight: 600 !important; border-radius: var(--radius, 10px); transition: background-color 0.25s, color 0.25s; }
.rj-slots .rj-slots-book { background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); }
.rj-slots .rj-slots-book:disabled { background: color-mix(in srgb, var(--foreground, CanvasText) 7%, transparent); color: var(--muted-foreground, #777); }
.rj-slots-book[aria-busy='true'] { animation: rj-slots-wait 0.7s ease-in-out infinite alternate; }
.rj-slots-body p { margin: 12px 0 0; text-align: center; font-size: 0.92em; color: #e5484d; }
.rj-slots-body p:empty { display: none; }
@keyframes rj-slots-in { from { opacity: 0; transform: translateX(calc(var(--way) * 22px)); } }
@keyframes rj-slots-up { from { opacity: 0; transform: translateY(12px); } }
@keyframes rj-slots-pop { from { transform: scale(0.3); opacity: 0; } 60% { transform: scale(1.1); } }
@keyframes rj-slots-draw { from { stroke-dashoffset: 1; } }
@keyframes rj-slots-wait { to { opacity: 0.6; } }
@media (prefers-reduced-motion: reduce) { .rj-slots, .rj-slots *, .rj-slots *::before { transition: none !important; animation: none !important; } }
`;
