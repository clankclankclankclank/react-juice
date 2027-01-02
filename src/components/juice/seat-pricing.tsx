'use client';

import { useId, useState, type CSSProperties } from 'react';
import { useCount } from '@/hooks/use-count';

export interface SeatPricingProps {
  /** Price of one seat per month, by team size. Each applies to every seat once the team reaches `from`. */
  tiers: readonly { from: number; price: number }[];
  max?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (seats: number, total: number) => void;
  /** Months to pay for when paying yearly. 12 means no discount, 0 hides the switch. */
  yearlyMonths?: number;
  format?: (amount: number) => string;
  /** What one seat is called, such as ['person', 'people']. */
  unit?: [string, string];
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const DOTS = 60;
const WORDS = {
  label: 'Price by team size',
  yearly: 'Pay yearly',
  month: 'a month',
  billed: 'a month, paid yearly',
  per: (unit: string) => `per ${unit}`,
  saved: (amount: string) => `You save ${amount} a month`,
  next: (price: string, from: number, units: string) => `${price} each from ${from} ${units}`
};

/** Pricing by team size. Seats fill up as you slide, and the price per seat drops a step each time you reach a new tier. */
export default function SeatPricing({
  tiers, max = 120, value, defaultValue = 12, onValueChange, yearlyMonths = 10, format = amount => `$${amount.toLocaleString('en', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`, unit = ['seat', 'seats'], words, className, style
}: SeatPricingProps) {
  const say = { ...WORDS, ...words };
  const [inner, setInner] = useState(defaultValue);
  const [yearly, setYearly] = useState(false);
  const id = useId();
  const seats = Math.min(max, Math.max(1, Math.round(value ?? inner)));
  const sorted = [...tiers].sort((a, b) => a.from - b.from);
  const index = Math.max(0, sorted.findLastIndex(tier => tier.from <= seats));
  const factor = yearly && yearlyMonths ? yearlyMonths / 12 : 1;
  const each = (sorted[index]?.price ?? 0) * factor;
  const total = each * seats;
  const saved = ((sorted[0]?.price ?? 0) - each) * seats;
  const next = sorted[index + 1];
  const whole = (amount: number) => format(Math.round(amount));
  const sum = useCount(total, whole, 0.35);
  const one = useCount(each, format, 0.35);
  const per = max / DOTS;
  const place = (count: number) => (count - 1) / Math.max(1, max - 1);

  return (
    <div role="group" aria-label={say.label} className={`rj-seats ${className ?? ''}`} style={{ '--at': place(seats), ...style } as CSSProperties}>
      <style>{styles}</style>
      <div className="rj-seats-top">
        <label htmlFor={id}><strong>{seats}{seats === max ? '+' : ''}</strong> {unit[seats === 1 ? 0 : 1]}</label>
        {yearlyMonths > 0 && <button type="button" role="switch" aria-checked={yearly} onClick={() => setYearly(!yearly)}><i />{say.yearly}</button>}
      </div>
      <div className="rj-seats-dots" aria-hidden>
        {Array.from({ length: DOTS }, (_, i) => {
          const tier = sorted.findLastIndex(one => one.from <= (i + 1) * per);
          return <i key={i} data-on={i * per < seats} style={{ '--mix': `${100 - Math.max(0, tier) / Math.max(1, sorted.length - 1) * 55}%`, transitionDelay: `${i % 12 * 9}ms` } as CSSProperties} />;
        })}
      </div>
      <div className="rj-seats-track">
        {sorted.slice(1).map(tier => <span key={tier.from} aria-hidden data-on={tier.from <= seats} style={{ '--place': place(tier.from) } as CSSProperties}><b />{tier.from}</span>)}
        <input id={id} type="range" min={1} max={max} value={seats} aria-valuetext={`${seats} ${unit[seats === 1 ? 0 : 1]}, ${whole(total)} ${say.month}`}
          onChange={event => {
            const count = Number(event.target.value);
            setInner(count);
            onValueChange?.(count, (sorted[Math.max(0, sorted.findLastIndex(tier => tier.from <= count))]?.price ?? 0) * factor * count);
          }} />
      </div>
      <div className="rj-seats-sum">
        <div><strong ref={sum}>{whole(total)}</strong><small>{yearly ? say.billed : say.month}</small></div>
        <div><span data-step={index % 2}><b ref={one}>{format(each)}</b> {say.per(unit[0])}</span><small>{saved > 0.5 ? say.saved(whole(saved)) : next ? say.next(format(next.price * factor), next.from, unit[1]) : ''}</small></div>
      </div>
    </div>
  );
}

const styles = `
.rj-seats { --thumb: 26px; width: 100%; max-width: 460px; padding: 24px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 8px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); font-variant-numeric: tabular-nums; }
.rj-seats small { display: block; min-height: 1.5em; font-size: 0.88em; color: var(--muted-foreground, #777); }
.rj-seats-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.rj-seats-top strong { font-size: 1.6em; font-weight: 600; letter-spacing: -0.02em; }
.rj-seats button { display: flex; align-items: center; gap: 9px; padding: 4px; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.rj-seats button i { position: relative; width: 38px; height: 23px; border-radius: 99px; background: color-mix(in srgb, currentColor 20%, transparent); transition: background-color 0.25s; }
.rj-seats button i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 17px; height: 17px; border-radius: 99px; background: #fff; box-shadow: 0 1px 3px #0005; transition: translate 0.3s cubic-bezier(0.3, 1.5, 0.5, 1), width 0.2s; }
.rj-seats button:active i::after { width: 21px; }
.rj-seats button[aria-checked='true'] i { background: var(--primary, #1f5fe0); }
.rj-seats button[aria-checked='true'] i::after { translate: 15px 0; }
.rj-seats button[aria-checked='true']:active i::after { translate: 11px 0; }
.rj-seats :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; border-radius: 8px; }
.rj-seats-dots { display: grid; grid-template-rows: repeat(5, 1fr); grid-auto-flow: column; grid-auto-columns: 1fr; gap: 7px; margin: 20px 0 22px; }
.rj-seats-dots i { aspect-ratio: 1; max-width: 22px; width: 100%; justify-self: center; border-radius: 34%; background: color-mix(in srgb, currentColor 9%, transparent); transform: scale(0.72); transition: transform 0.35s cubic-bezier(0.3, 1.9, 0.5, 1), background-color 0.25s; }
.rj-seats-dots i[data-on='true'] { transform: none; background: color-mix(in oklab, var(--primary, #1f5fe0) var(--mix), var(--foreground, #111)); }
.rj-seats-track { position: relative; height: 52px; }
.rj-seats-track::before, .rj-seats-track::after { content: ''; position: absolute; top: 11px; inset-inline: 0; height: 4px; border-radius: 9px; background: color-mix(in srgb, currentColor 13%, transparent); }
.rj-seats-track::after { right: auto; width: calc(var(--thumb) / 2 + var(--at) * (100% - var(--thumb))); background: var(--primary, #1f5fe0); }
.rj-seats-track span { position: absolute; z-index: 1; top: 9px; left: calc(var(--thumb) / 2 + var(--place) * (100% - var(--thumb))); display: grid; justify-items: center; gap: 12px; width: 0; font-size: 12.5px; color: var(--muted-foreground, #777); transition: color 0.2s; }
.rj-seats-track span b { width: 8px; height: 8px; border-radius: 50%; background: var(--card, Canvas); box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 60%, var(--card, Canvas)); transition: background-color 0.2s, box-shadow 0.2s; }
.rj-seats-track span[data-on='true'] { color: inherit; }
.rj-seats-track span[data-on='true'] b { box-shadow: 0 0 0 2px var(--primary, #1f5fe0); }
.rj-seats-track input { position: absolute; z-index: 2; inset: 0 0 auto; width: 100%; height: var(--thumb); margin: 0; appearance: none; background: none; cursor: grab; outline-offset: 4px !important; }
.rj-seats-track input::-webkit-slider-thumb { appearance: none; width: var(--thumb); height: var(--thumb); border-radius: 50%; background: var(--foreground, #111); box-shadow: 0 0 0 4px var(--card, Canvas); transition: scale 0.2s; }
.rj-seats-track input::-moz-range-thumb { width: var(--thumb); height: var(--thumb); border: 0; border-radius: 50%; background: var(--foreground, #111); box-shadow: 0 0 0 4px var(--card, Canvas); }
.rj-seats-track input:active { cursor: grabbing; }
.rj-seats-track input:active::-webkit-slider-thumb { scale: 1.14; }
.rj-seats-sum { display: flex; justify-content: space-between; gap: 16px; margin-top: 10px; padding-top: 18px; border-top: 1px solid var(--border, #8886); }
.rj-seats-sum > div:last-child { text-align: right; }
.rj-seats-sum strong { display: block; font-size: 2.3em; font-weight: 600; line-height: 1.1; letter-spacing: -0.04em; }
.rj-seats-sum span { display: inline-block; margin: 9px 0 2px; animation: rj-seats-step 0.45s cubic-bezier(0.3, 1.7, 0.5, 1); }
/* The same hop under a second name, so it plays again on every tier. */
.rj-seats-sum span[data-step='1'] { animation-name: rj-seats-step-again; }
.rj-seats-sum b { font-weight: 600; }
@keyframes rj-seats-step { from { transform: translateY(-9px); opacity: 0.2; } }
@keyframes rj-seats-step-again { from { transform: translateY(-9px); opacity: 0.2; } }
@media (prefers-reduced-motion: reduce) { .rj-seats *, .rj-seats *::after { transition: none !important; animation: none !important; } }
`;
