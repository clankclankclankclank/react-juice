'use client';

import { useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useCount } from '@/hooks/use-count';

export interface Promo { code: string; /** Amount taken off, in the same unit as the total. */ off: number }

export interface PromoFieldProps {
  /** Total before the discount. */
  total: number;
  /** Checks a code on your server. Return the amount off, or null when the code is not good. */
  onApply: (code: string) => Promise<number | null>;
  value?: Promo | null;
  defaultValue?: Promo | null;
  onValueChange?: (promo: Promo | null) => void;
  format?: (amount: number) => string;
  prompt?: string;
  error?: string;
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const WORDS = { field: 'Promo code', apply: 'Apply', checking: 'Checking', remove: (code: string) => `Remove code ${code}`, total: 'Total' };

/** A discount code field. A good code becomes a ticket, and the total counts down to the new price. */
export default function PromoField({
  total, onApply, value, defaultValue = null, onValueChange, format = amount => `$${amount.toFixed(2)}`, prompt = 'Add a promo code', error = 'That code isn’t valid. Check the spelling.', words, className, style
}: PromoFieldProps) {
  const say = { ...WORDS, ...words };
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'bad'>('idle');
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const promo = value === undefined ? inner : value;
  const now = Math.max(0, total - (promo?.off ?? 0));
  const price = useCount(now, format, 0.7);

  function change(next: Promo | null) {
    setInner(next);
    onValueChange?.(next);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const typed = code.trim().toUpperCase();
    if (!typed || state === 'busy') return;
    setState('busy');
    // A failed request reads the same as a bad code, and leaves the field ready for another try.
    const off = await onApply(typed).catch(() => null);
    if (!off) {
      setState('bad');
      input.current?.select();
      return;
    }
    setState('idle');
    setOpen(false);
    setCode('');
    change({ code: typed, off });
  }

  return (
    <div className={`rj-promo ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <div className="rj-promo-slot">
        {promo ? (
          <div className="rj-promo-ticket" key={promo.code}>
            <strong>{promo.code}</strong>
            <span>−{format(Math.min(promo.off, total))}</span>
            <button type="button" aria-label={say.remove(promo.code)} onClick={() => change(null)}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="m4 4 8 8M12 4l-8 8" /></svg></button>
          </div>
        ) : open ? (
          <form key="form" onSubmit={submit} data-state={state}>
            <input ref={input} autoFocus aria-label={say.field} aria-invalid={state === 'bad'} aria-describedby={id} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code}
              onChange={event => { setCode(event.target.value); if (state === 'bad') setState('idle'); }} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }} />
            <button disabled={!code.trim()} aria-busy={state === 'busy'}>{state === 'busy' ? say.checking : say.apply}</button>
          </form>
        ) : (
          <button key="prompt" type="button" className="rj-promo-open" onClick={() => { setOpen(true); setState('idle'); }}>{prompt}</button>
        )}
      </div>
      <p id={id} role="status" data-show={state === 'bad'}>{state === 'bad' ? error : ''}</p>
      <div className="rj-promo-total">
        <span>{say.total}</span>
        <del data-show={!!promo} aria-hidden={!promo}>{format(total)}</del>
        <strong ref={price}>{format(now)}</strong>
      </div>
    </div>
  );
}

const styles = `
.rj-promo { width: min(100%, 360px); color: var(--foreground, CanvasText); font-variant-numeric: tabular-nums; }
.rj-promo button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
.rj-promo :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-promo-slot { display: grid; height: 50px; }
.rj-promo-open { justify-self: start; align-self: center; padding: 6px 0 !important; text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); text-underline-offset: 5px; transition: text-decoration-color 0.2s; }
.rj-promo-open:hover { text-decoration-color: currentColor; }
.rj-promo form { display: flex; align-items: center; padding: 4px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--card, Canvas); animation: rj-promo-open 0.4s cubic-bezier(0.2, 0.9, 0.3, 1); }
.rj-promo form:focus-within { border-color: var(--primary, #1f5fe0); }
.rj-promo form[data-state='bad'] { border-color: #e5484d; animation: rj-promo-no 0.36s; }
.rj-promo input { all: unset; flex: 1; min-width: 0; padding: 0 12px; letter-spacing: 0.06em; text-transform: uppercase; }
.rj-promo form button { height: 100%; padding: 0 16px; border-radius: calc(var(--radius, 10px) - 4px); font-weight: 600; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); transition: opacity 0.2s; }
.rj-promo form button:disabled { opacity: 0.35; cursor: default; }
.rj-promo form button[aria-busy='true'] { animation: rj-promo-wait 0.9s ease-in-out infinite alternate; }
.rj-promo-ticket {
  --bite: radial-gradient(circle 7px at 0 50%, #0000 97%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle 7px at 100% 50%, #0000 97%, #000) 100% 0 / 51% 100% no-repeat;
  display: flex; align-items: center; gap: 12px; padding: 0 10px 0 22px; color: var(--primary-foreground, #fff); background: var(--primary, #1f5fe0); border-radius: 6px; -webkit-mask: var(--bite); mask: var(--bite);
  animation: rj-promo-ticket 0.55s cubic-bezier(0.25, 1.3, 0.4, 1);
}
.rj-promo-ticket strong { letter-spacing: 0.06em; }
.rj-promo-ticket span { margin-left: auto; padding-left: 14px; border-left: 2px dashed color-mix(in srgb, currentColor 45%, transparent); line-height: 50px; font-weight: 600; }
.rj-promo-ticket button { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; }
.rj-promo-ticket button:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
.rj-promo svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.rj-promo p { min-height: 1.5em; margin: 6px 0 10px; font-size: 0.86em; color: #e5484d; opacity: 0; transition: opacity 0.2s; }
.rj-promo p[data-show='true'] { opacity: 1; }
.rj-promo-total { display: flex; align-items: baseline; gap: 12px; padding-top: 14px; border-top: 1px solid var(--border, #8886); }
.rj-promo-total span { margin-right: auto; color: var(--muted-foreground, #777); }
.rj-promo-total strong { font-size: 1.6em; font-weight: 600; letter-spacing: -0.02em; }
.rj-promo del { color: var(--muted-foreground, #777); text-decoration: none; background: linear-gradient(currentColor 0 0) no-repeat 0 55% / 0 1.5px; opacity: 0; transform: translateX(14px); transition: opacity 0.25s, transform 0.4s, background-size 0.4s 0.15s; }
.rj-promo del[data-show='true'] { opacity: 1; transform: none; background-size: 100% 1.5px; }
@keyframes rj-promo-open { from { clip-path: inset(0 62% 0 0 round 10px); opacity: 0; } to { clip-path: inset(-4px); } }
@keyframes rj-promo-ticket { from { transform: perspective(500px) rotateX(-80deg); opacity: 0; } }
@keyframes rj-promo-wait { to { opacity: 0.55; } }
@keyframes rj-promo-no { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) { .rj-promo * { transition: none !important; animation: none !important; } }
`;
