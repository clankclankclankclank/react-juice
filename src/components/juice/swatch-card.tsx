'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export interface SwatchOption { id: string; label: string; /** Color of the dot. */ color: string; /** Backdrop of the picture. */ backdrop: string; picture: ReactNode; soldOut?: boolean }

export interface SwatchCardProps {
  name: string;
  price: string;
  options: readonly SwatchOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shape of the picture, width divided by height. */
  ratio?: number;
  /** How long a new color takes to spread, in milliseconds. */
  duration?: number;
  /** Anything below the swatches, such as an “Add to cart” button. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** A product card where the color you pick spreads over the picture from the very dot you pressed. */
export default function SwatchCard({ name, price, options, value, defaultValue, onValueChange, ratio = 1, duration = 720, children, className, style }: SwatchCardProps) {
  const first = defaultValue ?? options[0]?.id;
  const [inner, setInner] = useState(first);
  const now = value ?? inner;
  // The last entry is on top. Older ones stay until it covers them.
  const [layers, setLayers] = useState([{ id: value ?? first, key: 0, x: '50%', y: '100%' }]);
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const shown = options.find(option => option.id === now) ?? options[0];

  useEffect(() => {
    setLayers(before => {
      const top = before.at(-1)!;
      if (top.id === now) return before;
      const box = stage.current!.getBoundingClientRect();
      const dot = dots.current?.querySelector(`[data-id="${CSS.escape(now)}"]`)?.getBoundingClientRect();
      return [...before, { id: now, key: top.key + 1, x: dot ? `${dot.left + dot.width / 2 - box.left}px` : '50%', y: dot ? `${dot.top + dot.height / 2 - box.top}px` : '100%' }];
    });
  }, [now]);
  if (!shown) return null;

  return (
    <article className={`rj-swatch ${className ?? ''}`} style={{ '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div ref={stage} className="rj-swatch-stage" style={{ aspectRatio: ratio }}>
        {layers.map(layer => {
          const option = options.find(one => one.id === layer.id);
          return option && (
            <div key={layer.key} aria-hidden={layer !== layers.at(-1)} data-first={layer.key === 0} style={{ background: option.backdrop, '--x': layer.x, '--y': layer.y } as CSSProperties}
              onAnimationEnd={event => { if (event.target === event.currentTarget) setLayers(all => all.filter(one => one.key >= layer.key)); }}>
              <div className="rj-swatch-picture">{option.picture}</div>
            </div>
          );
        })}
      </div>
      <div className="rj-swatch-text"><strong>{name}</strong><span>{price}</span></div>
      <div ref={dots} role="radiogroup" aria-label="Color" className="rj-swatch-dots">
        {options.map(option => (
          <label key={option.id} data-id={option.id} data-on={option.id === now} data-out={option.soldOut} title={option.label} style={{ '--dot': option.color } as CSSProperties}>
            <input type="radio" name={`${name}-color`} checked={option.id === now} disabled={option.soldOut} aria-label={option.soldOut ? `${option.label}, sold out` : option.label} onChange={() => { setInner(option.id); onValueChange?.(option.id); }} />
          </label>
        ))}
        <span key={shown.id} aria-hidden>{shown.label}</span>
      </div>
      {children}
    </article>
  );
}

const styles = `
.rj-swatch { width: 100%; max-width: 320px; padding: 10px 10px 16px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 10px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); }
.rj-swatch-stage { position: relative; overflow: hidden; border-radius: calc(var(--radius, 10px) + 2px); }
.rj-swatch-stage > div { position: absolute; inset: 0; animation: rj-swatch-spread var(--time) cubic-bezier(0.45, 0, 0.2, 1) both; }
.rj-swatch-stage > div[data-first='true'] { animation: none; }
.rj-swatch-picture { position: absolute; inset: 0; display: grid; place-items: center; animation: rj-swatch-settle calc(var(--time) * 1.3) cubic-bezier(0.2, 1, 0.3, 1); }
.rj-swatch-picture > * { width: 100%; height: 100%; object-fit: cover; }
.rj-swatch-text { display: flex; justify-content: space-between; gap: 12px; padding: 14px 8px 10px; }
.rj-swatch-text strong { font-weight: 600; }
.rj-swatch-text span { font-variant-numeric: tabular-nums; }
.rj-swatch-dots { display: flex; align-items: center; gap: 9px; padding: 0 9px; }
.rj-swatch-dots label { position: relative; display: block; width: 26px; height: 26px; border-radius: 50%; background: var(--dot); cursor: pointer; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent); transition: scale 0.3s cubic-bezier(0.3, 1.9, 0.5, 1); }
.rj-swatch-dots label::after { content: ''; position: absolute; inset: -4px; border: 2px solid currentColor; border-radius: 50%; scale: 0.7; opacity: 0; transition: scale 0.35s cubic-bezier(0.3, 1.7, 0.5, 1), opacity 0.2s; }
.rj-swatch-dots label[data-on='true'] { scale: 0.86; }
.rj-swatch-dots label[data-on='true']::after { scale: 1; opacity: 1; }
.rj-swatch-dots label:hover:not([data-on='true'], [data-out='true']) { scale: 1.12; }
.rj-swatch-dots label[data-out='true'] { cursor: not-allowed; opacity: 0.45; background: linear-gradient(135deg, #0000 46%, currentColor 46% 54%, #0000 54%), var(--dot); }
.rj-swatch-dots label:has(:focus-visible) { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 6px; }
.rj-swatch-dots input { position: absolute; inset: -4px; margin: 0; width: calc(100% + 8px); height: calc(100% + 8px); opacity: 0; cursor: inherit; }
.rj-swatch-dots > span { margin-left: auto; font-size: 0.9em; color: var(--muted-foreground, #777); animation: rj-swatch-name 0.35s; }
@keyframes rj-swatch-spread { from { clip-path: circle(0 at var(--x) var(--y)); } to { clip-path: circle(160% at var(--x) var(--y)); } }
@keyframes rj-swatch-settle { from { transform: scale(1.12) translateY(5%); } }
@keyframes rj-swatch-name { from { opacity: 0; transform: translateY(6px); } }
/* One millisecond, so the old picture is still cleared away. */
@media (prefers-reduced-motion: reduce) { .rj-swatch * { transition: none !important; animation-duration: 1ms !important; } }
`;
