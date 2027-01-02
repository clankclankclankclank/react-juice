'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useCount } from '@/hooks/use-count';
import { useGlide } from '@/hooks/use-glide';

export interface CartItem { id: string; name: string; /** Price of one. */ price: number; quantity: number; note?: string; picture?: ReactNode }

export interface TidyCartProps {
  items?: readonly CartItem[];
  defaultItems?: readonly CartItem[];
  onItemsChange?: (items: CartItem[]) => void;
  onCheckout?: (items: readonly CartItem[]) => void;
  /** Order value that ships for free. 0 hides the bar. */
  freeFrom?: number;
  format?: (amount: number) => string;
  title?: string;
  checkout?: string;
  empty?: string;
  /** How long rows take to close a gap, in milliseconds. */
  duration?: number;
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const WORDS = {
  items: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
  away: (amount: ReactNode): ReactNode => <>{amount} away from free shipping</>,
  free: 'Shipping is free',
  quantity: (name: string) => `Quantity of ${name}`,
  remove: (name: string) => `Remove ${name}`,
  less: 'One less',
  more: 'One more',
  removed: (name: string) => `${name} removed`,
  undo: 'Undo',
  total: 'Total'
};

/** A shopping cart that keeps itself in order. Rows close the gap when one leaves, the total counts, and a bar runs up to free shipping. */
export default function TidyCart({
  items, defaultItems = [], onItemsChange, onCheckout, freeFrom = 0, format = amount => `$${amount.toFixed(2)}`, title = 'Your cart', checkout = 'Check out', empty = 'Your cart is empty', duration = 420, words, className, style
}: TidyCartProps) {
  const say = { ...WORDS, ...words };
  const [inner, setInner] = useState(defaultItems);
  const [gone, setGone] = useState<{ item: CartItem; at: number } | null>(null);
  const list = useRef<HTMLUListElement>(null);
  useGlide(list, { duration });
  const rows = items ?? inner;
  const total = rows.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const pieces = rows.reduce((sum, item) => sum + item.quantity, 0);
  const sum = useCount(total, format, 0.5);
  const left = freeFrom - total;

  function change(next: CartItem[]) {
    setInner(next);
    onItemsChange?.(next);
  }
  function amount(item: CartItem, quantity: number) {
    if (quantity < 1) {
      setGone({ item, at: rows.indexOf(item) });
      change(rows.filter(one => one.id !== item.id));
    } else change(rows.map(one => one.id === item.id ? { ...one, quantity } : one));
  }
  function undo() {
    if (!gone) return;
    change(rows.toSpliced(gone.at, 0, gone.item));
    setGone(null);
  }

  return (
    <section aria-label={title} className={`rj-cart ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <header><strong>{title}</strong><span>{say.items(pieces)}</span></header>
      {freeFrom > 0 && (
        <div className="rj-cart-free" data-done={left <= 0} style={{ '--share': Math.max(0, Math.min(1, total / freeFrom)) } as CSSProperties}>
          <p>{left > 0 ? say.away(<b>{format(left)}</b>) : <b>{say.free}</b>}</p>
          <i aria-hidden><svg viewBox="0 0 26 18" width="26" height="18"><path d="M1.5 3h14v10.5h-14zM15.5 6.5h4.7l4.3 3.7v3.3h-9" /><circle cx="6.5" cy="14" r="2.3" /><circle cx="19.5" cy="14" r="2.3" /></svg></i>
        </div>
      )}
      <ul ref={list}>
        {rows.map(item => (
          <li key={item.id} data-glide={item.id}>
            {item.picture && <div className="rj-cart-picture">{item.picture}</div>}
            <div className="rj-cart-name"><strong>{item.name}</strong>{item.note && <small>{item.note}</small>}</div>
            <div className="rj-cart-count" role="group" aria-label={say.quantity(item.name)}>
              <button type="button" aria-label={item.quantity === 1 ? say.remove(item.name) : say.less} onClick={() => amount(item, item.quantity - 1)}>
                <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden>{item.quantity === 1 ? <path d="M2.5 4h9M5.5 4V2.5h3V4M3.7 4l.6 7.5h5.4l.6-7.5" /> : <path d="M3 7h8" />}</svg>
              </button>
              <span key={item.quantity} aria-live="polite">{item.quantity}</span>
              <button type="button" aria-label={say.more} onClick={() => amount(item, item.quantity + 1)}><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden><path d="M3 7h8M7 3v8" /></svg></button>
            </div>
            <em>{format(item.price * item.quantity)}</em>
          </li>
        ))}
        {!rows.length && <li key="empty" className="rj-cart-empty" data-glide=":empty">{empty}</li>}
      </ul>
      <div className="rj-cart-undo" data-open={!!gone} inert={!gone} role="status"><div>{gone && <>{say.removed(gone.item.name)}<button type="button" onClick={undo}>{say.undo}</button></>}</div></div>
      <footer>
        <span>{say.total}</span><strong ref={sum}>{format(total)}</strong>
        <button type="button" disabled={!rows.length} onClick={() => onCheckout?.(rows)}>{checkout}</button>
      </footer>
    </section>
  );
}

const styles = `
.rj-cart { width: 100%; max-width: 440px; padding: 20px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 8px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); font-variant-numeric: tabular-nums; container-type: inline-size; }
.rj-cart header, .rj-cart footer { display: flex; align-items: center; justify-content: space-between; }
.rj-cart header strong { font-size: 1.2em; font-weight: 600; }
.rj-cart header span, .rj-cart small { color: var(--muted-foreground, #777); font-size: 0.9em; }
.rj-cart button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
.rj-cart :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-cart svg { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.rj-cart-free { margin-top: 16px; }
.rj-cart-free p { margin: 0 0 20px; font-size: 0.92em; }
.rj-cart-free b { font-weight: 600; }
.rj-cart-free i { position: relative; display: block; height: 4px; border-radius: 9px; background: color-mix(in srgb, currentColor 12%, transparent); }
.rj-cart-free i::before { content: ''; position: absolute; inset: 0; border-radius: inherit; background: var(--primary, #1f5fe0); transform-origin: 0 50%; transform: scaleX(var(--share)); transition: transform 0.7s cubic-bezier(0.3, 1, 0.3, 1); }
.rj-cart-free svg { position: absolute; bottom: 2px; left: calc(var(--share) * (100% - 26px)); transition: left 0.7s cubic-bezier(0.3, 1, 0.3, 1); }
.rj-cart-free svg path, .rj-cart-free svg circle { fill: var(--card, Canvas); }
.rj-cart-free[data-done='true'] svg { animation: rj-cart-hop 0.5s 0.5s; }
.rj-cart ul { position: relative; margin: 14px 0 0; padding: 0; list-style: none; }
.rj-cart li { display: flex; align-items: center; gap: 12px; min-height: 76px; box-sizing: border-box; border-top: 1px solid var(--border, #8886); background: var(--card, Canvas); }
.rj-cart li:first-of-type { border-color: transparent; }
.rj-cart-picture { flex: none; display: grid; place-items: center; width: 52px; height: 52px; overflow: hidden; border-radius: var(--radius, 10px); background: color-mix(in srgb, currentColor 7%, transparent); }
.rj-cart-picture > * { width: 100%; height: 100%; object-fit: cover; }
.rj-cart-name { flex: 1; min-width: 0; display: grid; gap: 2px; line-height: 1.3; }
.rj-cart-name strong { font-weight: 500; }
.rj-cart-count { display: flex; align-items: center; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); }
.rj-cart-count button { display: grid; place-items: center; width: 32px; height: 34px; padding: 0; border-radius: var(--radius, 10px); }
.rj-cart-count button:hover { background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-cart-count span { min-width: 20px; text-align: center; animation: rj-cart-tick 0.25s cubic-bezier(0.3, 1.6, 0.5, 1); }
.rj-cart em { min-width: 66px; text-align: right; font-style: normal; font-weight: 500; }
@container (max-width: 350px) { .rj-cart-picture { display: none; } }
.rj-cart .rj-cart-empty { justify-content: center; color: var(--muted-foreground, #777); }
.rj-cart-undo { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.35s cubic-bezier(0.3, 1, 0.35, 1); }
.rj-cart-undo[data-open='true'] { grid-template-rows: 1fr; }
.rj-cart-undo div { display: flex; justify-content: space-between; min-height: 0; overflow: hidden; font-size: 0.92em; color: var(--muted-foreground, #777); }
.rj-cart-undo button { padding: 6px 4px 10px; font-weight: 600; color: var(--foreground, CanvasText); text-decoration: underline; text-underline-offset: 4px; }
.rj-cart footer { flex-wrap: wrap; padding-top: 16px; border-top: 1px solid var(--border, #8886); }
.rj-cart footer strong { font-size: 1.4em; font-weight: 600; letter-spacing: -0.02em; }
.rj-cart footer button { width: 100%; height: 48px; margin-top: 14px; border-radius: var(--radius, 10px); font-weight: 600; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); transition: opacity 0.2s, filter 0.2s, scale 0.15s; }
.rj-cart footer button:hover:enabled { filter: brightness(1.08); }
.rj-cart footer button:active:enabled { scale: 0.985; }
.rj-cart footer button:disabled { opacity: 0.35; cursor: default; }
@keyframes rj-cart-tick { from { transform: translateY(-9px); opacity: 0; } }
@keyframes rj-cart-hop { 40% { transform: translateY(-6px) rotate(-5deg); } }
@media (prefers-reduced-motion: reduce) { .rj-cart *, .rj-cart *::before { transition: none !important; animation: none !important; } }
`;
