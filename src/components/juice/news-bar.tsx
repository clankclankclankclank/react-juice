'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface NewsBarProps {
  items: readonly { id: string; text: string; href?: string; link?: string }[];
  /** Seconds each message stays. 0 stops it from turning by itself. */
  seconds?: number;
  onDismiss?: () => void;
  /** Background of the bar. */
  color?: string;
  /** Color of the text. */
  ink?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A strip for announcements across the top of a page. Messages turn over like a block, wait while you read, and the bar folds away when closed. */
export default function NewsBar({ items, seconds = 5, onDismiss, color = 'var(--primary, #1f5fe0)', ink = 'var(--primary-foreground, #fff)', label = 'Announcements', className, style }: NewsBarProps) {
  const [turn, setTurn] = useState({ at: 0, from: 0, way: 1 });
  const [paused, setPaused] = useState(false);
  const [closed, setClosed] = useState(false);
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const held = useRef(false);
  const passed = useRef(0);
  const count = items.length;

  const go = (way: number) => {
    passed.current = 0;
    setTurn(({ at }) => ({ at: (at + way + count) % count, from: at, way }));
  };
  useOnscreenFrame(root, (_, delta, still) => {
    if (closed || paused || still || count < 2 || seconds <= 0) return false;
    if (!held.current) passed.current += delta;
    if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, passed.current / seconds)})`;
    if (passed.current >= seconds) go(1);
    return true;
  });
  if (!count) return null;
  const at = turn.at % count;

  return (
    <section ref={root} aria-label={label} className={`rj-news ${className ?? ''}`} data-closed={closed} inert={closed} style={{ '--way': turn.way, background: color, color: ink, ...style } as CSSProperties}
      onPointerEnter={() => { held.current = true; }} onPointerLeave={() => { held.current = false; }} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }}
      onTransitionEnd={event => { if (closed && event.target === event.currentTarget) onDismiss?.(); }}>
      <style>{styles}</style>
      <div className="rj-news-in">
        {count > 1 && <button type="button" aria-label="Previous announcement" onClick={() => go(-1)}><svg viewBox="0 0 12 12" aria-hidden><path d="M7.5 2.5 4 6l3.5 3.5" /></svg></button>}
        <div className="rj-news-slot" aria-live={paused || !seconds ? 'polite' : 'off'}>
          {items.map((item, i) => (
            <p key={item.id} data-side={i === at ? 'now' : i === turn.from ? 'gone' : 'wait'} inert={i !== at}>
              {item.text}{item.href && <a href={item.href}>{item.link ?? 'Read more'}</a>}
            </p>
          ))}
        </div>
        {count > 1 && <button type="button" aria-label="Next announcement" onClick={() => go(1)}><svg viewBox="0 0 12 12" aria-hidden><path d="M4.5 2.5 8 6 4.5 9.5" /></svg></button>}
        {count > 1 && seconds > 0 && <button type="button" aria-label={paused ? 'Play announcements' : 'Pause announcements'} onClick={() => setPaused(!paused)}><svg viewBox="0 0 12 12" aria-hidden>{paused ? <path d="M4 2.5 9.5 6 4 9.5Z" /> : <path d="M4 2.5v7M8 2.5v7" />}</svg></button>}
        <button type="button" aria-label="Close announcements" onClick={() => setClosed(true)}><svg viewBox="0 0 12 12" aria-hidden><path d="m2.5 2.5 7 7M9.5 2.5l-7 7" /></svg></button>
        {count > 1 && seconds > 0 && !paused && <i ref={bar} aria-hidden />}
      </div>
    </section>
  );
}

const styles = `
.rj-news { display: grid; grid-template-rows: 1fr; width: 100%; font-size: 0.94em; transition: grid-template-rows 0.4s cubic-bezier(0.3, 1, 0.35, 1); }
.rj-news[data-closed='true'] { grid-template-rows: 0fr; }
.rj-news-in { position: relative; display: flex; align-items: center; min-height: 0; overflow: hidden; padding: 0 6px; }
.rj-news-slot { display: grid; flex: 1; min-width: 0; perspective: 500px; }
.rj-news p { grid-area: 1 / 1; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px 12px; min-height: 44px; margin: 0; padding: 7px 8px; box-sizing: border-box; text-align: center; line-height: 1.35; font-weight: 500; backface-visibility: hidden; transform-origin: 50% 50% -22px; transition: transform 0.6s cubic-bezier(0.3, 1, 0.3, 1), opacity 0.35s; }
.rj-news p[data-side='wait'] { opacity: 0; transform: rotateX(calc(var(--way) * -90deg)); transition: none; }
.rj-news p[data-side='gone'] { opacity: 0; transform: rotateX(calc(var(--way) * 90deg)); }
.rj-news p[data-side='now'] { animation: rj-news-in 0.6s cubic-bezier(0.3, 1, 0.3, 1); }
.rj-news a { display: inline-block; padding-block: 4px; color: inherit; font-weight: 600; text-underline-offset: 4px; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); }
.rj-news a:hover { text-decoration-color: currentColor; }
.rj-news button { flex: none; display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; cursor: pointer; transition: background-color 0.2s; }
.rj-news button:hover { background: color-mix(in srgb, currentColor 15%, transparent); }
.rj-news :focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.rj-news svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rj-news i { position: absolute; inset: auto 0 0; height: 2px; background: currentColor; opacity: 0.4; transform: scaleX(0); transform-origin: 0 50%; }
@keyframes rj-news-in { from { opacity: 0; transform: rotateX(calc(var(--way) * -90deg)); } }
@media (prefers-reduced-motion: reduce) { .rj-news, .rj-news * { transition: none !important; animation: none !important; } }
`;
