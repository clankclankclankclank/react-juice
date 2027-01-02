'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface Review { id: string; name: string; /** A whole number from 1 to 5. */ stars: number; title?: string; text: string; date?: string }

export interface ReviewFilterProps {
  reviews: readonly Review[];
  /** Star counts from 1 to 5 when you have more reviews than you load. Counted from `reviews` otherwise. */
  counts?: readonly [number, number, number, number, number];
  /** Color of the stars. */
  star?: string;
  /** How long the reviews take to move, in milliseconds. */
  duration?: number;
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const WORDS = {
  reviews: (count: number) => `${count.toLocaleString('en')} ${count === 1 ? 'review' : 'reviews'}`,
  rating: (stars: string) => `${stars} out of 5 stars`,
  bar: (stars: number, count: number) => `${stars} ${stars === 1 ? 'star' : 'stars'}, ${count} ${count === 1 ? 'review' : 'reviews'}`,
  showing: (stars: number) => `Showing ${stars} ${stars === 1 ? 'star' : 'stars'}`,
  all: 'Show all'
};
const SHAPE = 'M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8L6 11.8l-4.3-4 5.8-.7Z';
function Stars({ value, color, label }: { value: number; color: string; label: (stars: string) => string }) {
  return (
    <span className="rj-reviews-stars" role="img" aria-label={label(value.toFixed(1).replace('.0', ''))} style={{ '--fill': `${value * 20}%`, color } as CSSProperties}>
      {[0, 1].map(layer => <svg key={layer} viewBox="0 0 100 20" aria-hidden>{[0, 1, 2, 3, 4].map(i => <path key={i} d={SHAPE} transform={`translate(${i * 20})`} />)}</svg>)}
    </span>
  );
}

/** Ratings that answer back. Press a bar in the summary and only those reviews stay, sliding up to close the gaps. */
export default function ReviewFilter({ reviews, counts, star = '#f5a524', duration = 460, words, className, style }: ReviewFilterProps) {
  const say = { ...WORDS, ...words };
  const [only, setOnly] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  useGlide(list, { duration, stagger: 24 });
  const tally = counts ?? [1, 2, 3, 4, 5].map(n => reviews.filter(review => Math.round(review.stars) === n).length);
  const total = tally.reduce((a, b) => a + b, 0);
  const average = total ? tally.reduce((sum, n, i) => sum + n * (i + 1), 0) / total : 0;
  const shown = reviews.filter(review => only === null || Math.round(review.stars) === only);

  return (
    <div className={`rj-reviews ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <div className="rj-reviews-in">
        <div className="rj-reviews-sum">
          <div><strong>{average.toFixed(1)}</strong><span><Stars value={average} color={star} label={say.rating} /><small>{say.reviews(total)}</small></span></div>
          {[5, 4, 3, 2, 1].map(n => {
            const count = tally[n - 1];
            return (
              <button key={n} type="button" aria-pressed={only === n} disabled={!count} aria-label={say.bar(n, count)} data-dim={only !== null && only !== n} onClick={() => setOnly(only === n ? null : n)}>
                <span>{n}</span><i style={{ '--share': total ? count / total : 0, '--star': star } as CSSProperties} /><span>{total ? Math.round(count / total * 100) : 0}%</span>
              </button>
            );
          })}
          <p role="status">{only !== null && <>{say.showing(only)} <button type="button" onClick={() => setOnly(null)}>{say.all}</button></>}</p>
        </div>
        <ul ref={list}>
          {shown.map(review => (
            <li key={review.id} data-glide={review.id}>
              <div><Stars value={review.stars} color={star} label={say.rating} />{review.date && <small>{review.date}</small>}</div>
              {review.title && <h4>{review.title}</h4>}
              <p>{review.text}</p>
              <small>{review.name}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const styles = `
.rj-reviews { width: 100%; max-width: 760px; container-type: inline-size; color: var(--foreground, CanvasText); }
.rj-reviews-in { display: grid; gap: 28px; }
@container (min-width: 560px) { .rj-reviews-in { grid-template-columns: 220px 1fr; gap: 40px; } }
.rj-reviews button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
.rj-reviews :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 1px; }
.rj-reviews small { font-size: 0.85em; color: var(--muted-foreground, #777); }
.rj-reviews-sum { align-self: start; font-variant-numeric: tabular-nums; }
.rj-reviews-sum > div { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
.rj-reviews-sum > div > span { display: grid; gap: 4px; }
.rj-reviews-sum strong { font-size: 3em; font-weight: 600; line-height: 1; letter-spacing: -0.05em; }
.rj-reviews-sum > button { display: grid; grid-template-columns: 12px 1fr 38px; align-items: center; gap: 10px; width: calc(100% + 16px); height: 32px; margin: 0 -8px; padding: 0 8px; border-radius: 7px; font-size: 0.9em; text-align: left; transition: background-color 0.2s, opacity 0.2s; }
.rj-reviews-sum > button:last-of-type span:last-child, .rj-reviews-sum > button span:last-child { text-align: right; color: var(--muted-foreground, #777); }
.rj-reviews-sum > button:hover:enabled, .rj-reviews-sum > button[aria-pressed='true'] { background: color-mix(in srgb, currentColor 9%, transparent); }
.rj-reviews-sum > button[data-dim='true'] { opacity: 0.5; }
.rj-reviews-sum > button:disabled { opacity: 0.35; cursor: default; }
.rj-reviews i { position: relative; height: 8px; border-radius: 9px; overflow: hidden; background: color-mix(in srgb, currentColor 12%, transparent); }
.rj-reviews i::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: var(--star); transform-origin: 0 50%; transform: translateX(calc((var(--share) - 1) * 100%)); transition: transform 0.8s cubic-bezier(0.25, 1, 0.35, 1); }
@starting-style { .rj-reviews i::after { transform: translateX(-100%); } }
.rj-reviews-sum p { min-height: 24px; margin: 10px 0 0; font-size: 0.9em; color: var(--muted-foreground, #777); }
.rj-reviews-sum p button { padding: 0; margin-left: 6px; color: var(--foreground, CanvasText); text-decoration: underline; text-underline-offset: 3px; }
.rj-reviews ul { position: relative; display: grid; align-content: start; gap: 10px; margin: 0; padding: 0; list-style: none; }
.rj-reviews li { padding: 16px 18px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 2px); background: var(--card, Canvas); }
.rj-reviews li div { display: flex; justify-content: space-between; align-items: center; }
.rj-reviews h4 { margin: 9px 0 0; font-size: 1em; font-weight: 600; }
.rj-reviews li p { margin: 6px 0 9px; line-height: 1.5; text-wrap: pretty; }
.rj-reviews-stars { position: relative; display: inline-block; width: 90px; height: 18px; }
.rj-reviews-stars svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: currentColor; }
.rj-reviews-stars svg:first-child { opacity: 0.22; }
.rj-reviews-stars svg:last-child { clip-path: inset(0 calc(100% - var(--fill)) 0 0); }
@media (prefers-reduced-motion: reduce) { .rj-reviews *, .rj-reviews *::after { transition: none !important; } }
`;
