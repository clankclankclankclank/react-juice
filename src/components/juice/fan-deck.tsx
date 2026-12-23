'use client';
import { useRef, useState, type ComponentProps } from 'react';

export interface FanShelf {
  title: string;
  /** Large text under the cards, such as a count. */
  value: string | number;
  note?: string;
  href: string;
  /** Pictures on the cards, front card first. Four or five fan out best. */
  images: string[];
}
export interface FanDeckProps extends Omit<ComponentProps<'ul'>, 'children' | 'onSelect'> {
  shelves: FanShelf[];
  /** Angle between two cards in degrees when a shelf is open. */
  spread?: number;
  /** How much a closed shelf fades, from 0 to 1. */
  dim?: number;
  onNavigate?: (shelf: FanShelf, event: React.MouseEvent<HTMLAnchorElement>) => void;
}

const css = `
.rp-fan { display: flex; margin: 0; padding: 0; list-style: none; }
.rp-fan li { flex: 1 1 0; min-width: 0; transition: flex-grow .6s cubic-bezier(.25, 1.15, .4, 1); }
.rp-fan li[data-open=true] { flex-grow: 1.75; }
.rp-fan a { display: block; color: inherit; text-decoration: none; border-radius: var(--radius, 12px); }
.rp-fan a:focus-visible { outline: 2px solid var(--ring, currentColor); outline-offset: 6px; }
.rp-fan-cards { position: relative; display: block; height: var(--rp-tall, 210px); }
.rp-fan-cards img { position: absolute; left: 0; bottom: 14px; width: min(var(--rp-wide, 190px), 100%); aspect-ratio: 8 / 5; object-fit: cover; border-radius: 10px; background: var(--card, #151515); transform-origin: 50% 190%; transform: translate(calc(var(--i) * 5px), calc(var(--i) * -5px)) scale(calc(1 - var(--i) * .035)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--foreground, #fff) 13%, transparent), 0 14px 30px #0006; transition: transform .6s cubic-bezier(.22, 1.25, .36, 1), filter .4s, opacity .4s; transition-delay: calc(var(--i) * 18ms); }
.rp-fan li[data-open=false] img { filter: grayscale(.85) brightness(.7); opacity: calc(1 - var(--rp-dim) * .8); }
.rp-fan li[data-open=true] img { transform: translate(calc(var(--at) * 25px + 26px), calc(var(--lift) * -1px)) rotate(calc(var(--at) * var(--rp-spread))) scale(1.04); }
.rp-fan-value { display: block; font-size: clamp(1.9rem, 3vw, 2.7rem); font-weight: 500; letter-spacing: -.045em; line-height: 1.1; }
.rp-fan-title { display: block; margin-top: 4px; font-weight: 500; }
.rp-fan-note { display: block; color: var(--muted-foreground, #a0a0a0); font-size: .9rem; }
.rp-fan-value, .rp-fan-title, .rp-fan-note { transition: opacity .35s; }
.rp-fan li[data-open=false] :is(.rp-fan-value, .rp-fan-title, .rp-fan-note) { opacity: calc(1 - var(--rp-dim) * .62); }
@container (max-width: 720px) {
  .rp-fan { flex-wrap: wrap; gap: 26px 14px; }
  .rp-fan li, .rp-fan li[data-open=true] { flex: 0 0 calc(50% - 7px); }
  .rp-fan-cards { --rp-tall: 150px; --rp-wide: 118px; }
}
@media (prefers-reduced-motion: reduce) { .rp-fan * { transition: none !important; } }
`;

export default function FanDeck({ shelves, spread = 11, dim = 0.7, onNavigate, style, className = '', ...props }: FanDeckProps) {
  const [open, setOpen] = useState(0);
  const touched = useRef(false);
  return (
    <div style={{ containerType: 'inline-size' }}>
      <style>{css}</style>
      <ul {...props} className={`rp-fan ${className}`} style={{ ['--rp-spread' as string]: `${spread}deg`, ['--rp-dim' as string]: dim, ...style }}>
        {shelves.map((shelf, index) => (
          <li key={shelf.title} data-open={index === open}>
            <a
              href={shelf.href}
              onPointerEnter={event => event.pointerType === 'mouse' && setOpen(index)}
              onPointerDown={event => {
                touched.current = event.pointerType !== 'mouse' && index !== open;
              }}
              onFocus={event => event.currentTarget.matches(':focus-visible') && setOpen(index)}
              onClick={event => {
                // On a touch screen the first tap opens the fan and the second follows the link.
                if (touched.current) {
                  event.preventDefault();
                  touched.current = false;
                  setOpen(index);
                } else onNavigate?.(shelf, event);
              }}
            >
              <span className="rp-fan-cards">
                {shelf.images.map((src, i) => {
                  const middle = (shelf.images.length - 1) / 2;
                  const at = middle - i;
                  return (
                    <img
                      key={src}
                      src={src}
                      alt=""
                      loading="lazy"
                      style={{ zIndex: 10 - i, ['--i' as string]: i, ['--at' as string]: at, ['--lift' as string]: Math.max(0, 14 - Math.abs(at) * 7) }}
                    />
                  );
                })}
              </span>
              <span className="rp-fan-value">{shelf.value}</span>
              <span className="rp-fan-title">{shelf.title}</span>
              {shelf.note && <span className="rp-fan-note">{shelf.note}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
