'use client';

import { useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent } from 'react';

export interface CardDetails {
  /** Digits only. */
  number: string;
  /** Four digits, month first. */
  expiry: string;
  cvc: string;
  brand: 'visa' | 'mastercard' | 'amex' | 'card';
  complete: boolean;
}

export interface OneLineCardProps {
  label?: string;
  /** Receives the details after every change. Hand them to your payment provider and never store them. */
  onChange?: (details: CardDetails) => void;
  disabled?: boolean;
  /** How long the number takes to fold away, in milliseconds. */
  duration?: number;
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const WORDS = {
  number: 'Card number', expiry: 'Expiry date, month and year', cvc: 'Security code', expiryHint: 'MM/YY', cvcHint: 'CVC',
  badNumber: 'Check the card number', badExpiry: 'Check the expiry date'
};
const brandOf = (number: string) =>
  /^4/.test(number) ? 'visa' as const : /^(5[1-5]|2[2-7])/.test(number) ? 'mastercard' as const : /^3[47]/.test(number) ? 'amex' as const : 'card' as const;
const group = (number: string) =>
  (brandOf(number) === 'amex' ? [number.slice(0, 4), number.slice(4, 10), number.slice(10)] : number.match(/.{1,4}/g) ?? []).filter(Boolean).join(' ');

/** The checksum every card number carries, so a typo shows before the form is sent. */
function valid(number: string) {
  const sum = [...number].reverse().reduce((total, digit, i) => {
    const n = Number(digit) * (i % 2 ? 2 : 1);
    return total + (n > 9 ? n - 9 : n);
  }, 0);
  return sum % 10 === 0;
}
function current(expiry: string) {
  const month = Number(expiry.slice(0, 2));
  const now = new Date();
  return month >= 1 && month <= 12 && Number(expiry.slice(2)) * 12 + month >= (now.getFullYear() % 100) * 12 + now.getMonth() + 1;
}

/** A card form on one line. A finished number folds down to its last four digits and makes room for the rest. */
export default function OneLineCard({ label = 'Card details', onChange, disabled, duration = 520, words, className, style }: OneLineCardProps) {
  const say = { ...WORDS, ...words };
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });
  const [at, setAt] = useState<'number' | 'expiry' | 'cvc' | null>(null);
  const number = useRef<HTMLInputElement>(null);
  const expiry = useRef<HTMLInputElement>(null);
  const cvc = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const id = useId();

  const brand = brandOf(card.number);
  const size = brand === 'amex' ? 15 : 16;
  const code = brand === 'amex' ? 4 : 3;
  const full = card.number.length === size;
  const folded = full && valid(card.number) && at !== 'number';
  const problem = full && !valid(card.number) ? say.badNumber : card.expiry.length === 4 && !current(card.expiry) ? say.badExpiry : '';
  const written = group(card.number);

  // Spaces come and go while typing, so keep the caret behind the same digit.
  useLayoutEffect(() => {
    if (caret.current === null || !number.current) return;
    let left = caret.current;
    let place = 0;
    while (left > 0 && place < written.length) if (written[place++] !== ' ') left--;
    number.current.setSelectionRange(place, place);
    caret.current = null;
  }, [written]);

  function update(part: Partial<typeof card>) {
    const next = { ...card, ...part };
    setCard(next);
    const kind = brandOf(next.number);
    onChange?.({
      ...next, brand: kind,
      complete: next.number.length === (kind === 'amex' ? 15 : 16) && valid(next.number) && next.expiry.length === 4 && current(next.expiry) && next.cvc.length === (kind === 'amex' ? 4 : 3)
    });
  }
  function typeNumber(event: ChangeEvent<HTMLInputElement>) {
    const { value, selectionStart } = event.target;
    const digits = value.replace(/\D/g, '');
    const next = digits.slice(0, brandOf(digits) === 'amex' ? 15 : 16);
    caret.current = value.slice(0, selectionStart ?? value.length).replace(/\D/g, '').length;
    update({ number: next });
    if (next.length === (brandOf(next) === 'amex' ? 15 : 16) && valid(next) && next !== card.number) expiry.current?.focus({ preventScroll: true });
  }
  function typeExpiry(value: string) {
    let digits = value.replace(/\D/g, '').slice(0, 4);
    if (/^[2-9]/.test(digits)) digits = `0${digits}`.slice(0, 4);
    update({ expiry: digits });
    if (digits.length === 4 && current(digits)) cvc.current?.focus({ preventScroll: true });
  }
  const back = (empty: boolean, previous: HTMLInputElement | null) => (event: KeyboardEvent) => {
    if (event.key !== 'Backspace' || !empty) return;
    event.preventDefault();
    previous?.focus({ preventScroll: true });
  };

  return (
    <fieldset className={`rj-card-line ${className ?? ''}`} disabled={disabled} data-folded={folded} data-problem={!!problem}
      style={{ '--time': `${duration}ms`, '--hide': Math.max(0, written.length - 4), ...style } as CSSProperties}>
      <style>{styles}</style>
      <legend>{label}</legend>
      <div className="rj-card-row">
        <svg viewBox="0 0 38 26" width="38" height="26" aria-hidden data-back={at === 'cvc'}>
          <g className="rj-card-front">
            <rect x=".5" y=".5" width="37" height="25" rx="4.5" />
            {brand === 'card' && <path d="M5 9h7v5H5zM5 19h15M24 19h8" />}
            {brand === 'visa' && <text key="visa" x="19" y="17.5" textAnchor="middle" fontStyle="italic">VISA</text>}
            {brand === 'amex' && <text key="amex" x="19" y="17" textAnchor="middle" fontSize="9.5">AMEX</text>}
            {brand === 'mastercard' && <g key="mastercard" className="rj-card-discs"><circle cx="15" cy="13" r="7" /><circle cx="23" cy="13" r="7" /></g>}
          </g>
          <g className="rj-card-back">
            <rect x=".5" y=".5" width="37" height="25" rx="4.5" />
            <path className="rj-card-strip" d="M1 6.5h36" />
            <path d="M5 16h17" />
            <circle cx="29" cy="16" r="5.5" />
          </g>
        </svg>
        <div className="rj-card-number">
          <input ref={number} aria-label={say.number} aria-invalid={full && !valid(card.number)} aria-describedby={id} inputMode="numeric" autoComplete="cc-number"
            placeholder="1234 1234 1234 1234" value={written} onChange={typeNumber} onFocus={() => setAt('number')} onBlur={() => setAt(null)} />
        </div>
        <div className="rj-card-rest">
          <input ref={expiry} aria-label={say.expiry} aria-describedby={id} inputMode="numeric" autoComplete="cc-exp" placeholder={say.expiryHint} tabIndex={folded || at ? 0 : -1}
            value={card.expiry.length > 2 ? `${card.expiry.slice(0, 2)}/${card.expiry.slice(2)}` : card.expiry}
            onChange={event => typeExpiry(event.target.value)} onKeyDown={back(!card.expiry, number.current)} onFocus={() => setAt('expiry')} onBlur={() => setAt(null)} />
          <input ref={cvc} aria-label={say.cvc} aria-describedby={id} inputMode="numeric" autoComplete="cc-csc" placeholder={say.cvcHint} tabIndex={folded || at ? 0 : -1}
            value={card.cvc} onChange={event => update({ cvc: event.target.value.replace(/\D/g, '').slice(0, code) })}
            onKeyDown={back(!card.cvc, expiry.current)} onFocus={() => setAt('cvc')} onBlur={() => setAt(null)} />
        </div>
      </div>
      <p id={id} role="status">{problem}</p>
    </fieldset>
  );
}

const styles = `
.rj-card-line {
  --ease: cubic-bezier(0.3, 1.15, 0.4, 1);
  width: min(100%, 420px); min-width: 0; margin: 0; padding: 0; border: 0; color: var(--foreground, CanvasText);
}
.rj-card-line:disabled { opacity: 0.5; }
.rj-card-line legend { padding: 0; margin-bottom: 8px; font-size: 0.9em; font-weight: 500; }
.rj-card-row {
  display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 14px; overflow: hidden; box-sizing: border-box;
  border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--card, Canvas);
  font: 500 15px/1 ui-monospace, 'SF Mono', Menlo, monospace; transition: border-color 0.2s, box-shadow 0.2s;
}
.rj-card-row:focus-within { border-color: var(--primary, #1f5fe0); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary, #1f5fe0) 22%, transparent); }
.rj-card-line[data-problem='true'] .rj-card-row { border-color: #e5484d; animation: rj-card-no 0.36s; }
.rj-card-row svg { flex: none; overflow: visible; perspective: 200px; }
.rj-card-row svg g[class^='rj-card-'] { transform-origin: 50% 50%; }
.rj-card-row svg rect { fill: color-mix(in srgb, var(--foreground, #000) 7%, transparent); stroke: color-mix(in srgb, var(--foreground, #000) 28%, transparent); }
.rj-card-row svg path, .rj-card-back circle { fill: none; stroke: color-mix(in srgb, var(--foreground, #000) 45%, transparent); stroke-width: 1.5; }
.rj-card-back .rj-card-strip { stroke-width: 5; }
.rj-card-back circle { stroke: var(--primary, #1f5fe0); }
.rj-card-front, .rj-card-back { transition: transform 0.22s ease-in; }
.rj-card-front, [data-back='true'] .rj-card-back { transform: scaleX(1); transition: transform 0.22s 0.2s ease-out; }
.rj-card-back, [data-back='true'] .rj-card-front { transform: scaleX(0); transition: transform 0.2s ease-in; }
.rj-card-row text { font: 800 11px system-ui, sans-serif; fill: currentColor; animation: rj-card-in 0.35s var(--ease); }
.rj-card-discs circle { stroke: none; }
.rj-card-discs circle:first-child { fill: #eb001b; animation: rj-card-left 0.45s var(--ease); }
.rj-card-discs circle:last-child { fill: #f79e1b; fill-opacity: 0.88; animation: rj-card-right 0.45s var(--ease); }
.rj-card-row input {
  all: unset; box-sizing: border-box; height: 48px; font: inherit; color: inherit; letter-spacing: 0; cursor: text;
}
.rj-card-row input::placeholder { color: var(--muted-foreground, #777); opacity: 0.75; }
.rj-card-number { flex: 0 0 auto; width: calc(100% - 50px); overflow: hidden; transition: width var(--time) var(--ease); }
.rj-card-number input { width: 21ch; max-width: none; transition: transform var(--time) var(--ease); }
.rj-card-rest { display: flex; flex: 1; justify-content: flex-end; gap: 14px; opacity: 0; transform: translateX(24px); transition: opacity 0.2s, transform var(--time) var(--ease); }
.rj-card-rest input:first-child { width: 6ch; }
.rj-card-rest input:last-child { width: 5ch; }
[data-folded='true'] .rj-card-number { width: 5ch; }
[data-folded='true'] .rj-card-number input { transform: translateX(calc(var(--hide) * -1ch)); }
[data-folded='true'] .rj-card-rest { opacity: 1; transform: none; }
.rj-card-line p { min-height: 1.4em; margin: 7px 0 0; font-size: 0.85em; color: #e5484d; }
@keyframes rj-card-no { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
@keyframes rj-card-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes rj-card-left { from { transform: translateX(4px); opacity: 0; } }
@keyframes rj-card-right { from { transform: translateX(-4px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .rj-card-line * { transition: none !important; animation: none !important; } }
`;
