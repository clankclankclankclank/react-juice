'use client';

import { useMemo, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface TypebarsProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** Letters struck each second. */
  speed?: number;
  /** How often a wrong key gets hit and typed over, from 0 to 1. */
  mistakes?: number;
  /** How uneven the letters sit, from 0 to 1. */
  wear?: number;
  /** Shows the metal guide where the next letter will land. */
  guide?: boolean;
  /** Seconds to wait before the first key. */
  delay?: number;
  /** Each number gives different mistakes and marks. */
  seed?: number;
  onDone?: () => void;
}

const NEAR: Record<string, string> = { a: 's', b: 'v', c: 'x', d: 'f', e: 'r', f: 'd', g: 'h', h: 'j', i: 'o', j: 'k', k: 'l', l: 'k', m: 'n', n: 'm', o: 'p', p: 'o', q: 'w', r: 't', s: 'd', t: 'y', u: 'i', v: 'b', w: 'e', x: 'z', y: 'u', z: 'x' };
const random = (n: number, seed: number) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Text struck by a tired typewriter, with uneven letters and mistakes that get typed over. */
export default function Typebars({ children, speed = 13, mistakes = 0.25, wear = 0.6, guide = true, delay = 0.2, seed = 1, onDone, style, ...rest }: TypebarsProps) {
  const root = useRef<HTMLSpanElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const run = useRef({ text: '', time: 0, done: false, shown: -1 });

  // Every strike is planned up front, so a letter always lands at the same moment.
  const plan = useMemo(() => {
    const letters = [...children];
    let time = delay;
    const beat = 1 / Math.max(speed, 0.5);
    const strikes = letters.map((letter, i) => {
      const slip = NEAR[letter.toLowerCase()];
      const wrong = slip && i > 1 && random(i, seed + 7) < mistakes * 0.22 ? (letter === letter.toLowerCase() ? slip : slip.toUpperCase()) : '';
      const missed = time;
      // Noticing takes a moment, and so does going back for the correction ribbon.
      if (wrong) time += beat * 5;
      const at = time;
      time += beat * (0.65 + random(i, seed) * 0.7) * (/[.,!?;:]/.test(letter) ? 4 : letter === ' ' ? 1.4 : 1);
      return { letter, wrong, missed, at };
    });
    return { strikes, end: time };
  }, [children, speed, mistakes, delay, seed]);

  useOnscreenFrame(root, (_, delta, still) => {
    const element = root.current!;
    const r = run.current;
    const key = `${children}${speed}${mistakes}${delay}${seed}`;
    if (r.text !== key) Object.assign(r, { text: key, time: 0, done: false });
    r.time = still ? plan.end + 1 : r.time + delta;
    const cells = element.querySelectorAll<HTMLElement>('[data-cell]');
    let head = 0;
    let jolt = 0;
    plan.strikes.forEach((strike, i) => {
      const [ink, slip] = cells[i].children as unknown as [HTMLElement, HTMLElement?];
      const since = r.time - strike.at;
      if (since >= 0) head = i + 1;
      ink.style.opacity = since < 0 ? '0' : String(1 - random(i, seed + 3) * 0.34 * wear);
      // The type arrives from below and presses in for an instant.
      const hit = since >= 0 && since < 0.09 ? 1 - since / 0.09 : 0;
      const [x, y, turn] = [random(i, seed + 1) - 0.5, random(i, seed + 2) - 0.5, random(i, seed + 5) - 0.5];
      ink.style.transform = `translate(${x * 0.05 * wear}em, ${y * 0.11 * wear + hit * 0.12}em) rotate(${turn * 5 * wear}deg) scale(${1 + hit * 0.22})`;
      if (slip) slip.style.opacity = r.time < strike.missed ? '0' : since < 0 ? '1' : '0.16';
      if (hit) jolt = Math.max(jolt, hit);
    });
    element.style.transform = jolt ? `translateY(${jolt * 0.012}em)` : '';
    const typing = r.time < plan.end;
    if (mark.current) {
      const next = cells[Math.min(head, cells.length - 1)];
      if (next && r.shown !== head) {
        const box = next.getBoundingClientRect();
        const home = element.getBoundingClientRect();
        mark.current.style.left = `${box.left - home.left + (head >= cells.length ? box.width : 0)}px`;
        mark.current.style.top = `${box.bottom - home.top}px`;
      }
      r.shown = typing ? head : -1;
      mark.current.style.opacity = typing && !still ? '1' : '0';
    }
    if (!typing && !r.done) {
      r.done = true;
      onDone?.();
    }
    return typing;
  });

  let index = 0;
  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'pre-line', ...style }}>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{children}</span>
      <span aria-hidden>
        {/* Words stay whole, and the text takes up its full space before the first key is struck. */}
        {children.split(/(\s)/).filter(Boolean).map((word, w) => (
          <span key={w} style={{ display: /\s/.test(word) ? 'inline' : 'inline-block', whiteSpace: /\s/.test(word) ? 'pre-wrap' : 'nowrap' }}>
            {[...word].map(letter => {
              const i = index++;
              const { wrong } = plan.strikes[i];
              const space = /\s/.test(letter);
              return (
                <span key={i} data-cell="" style={{ position: 'relative', display: space ? 'inline' : 'inline-block' }}>
                  <span style={{ display: space ? 'inline' : 'inline-block', opacity: 0 }}>{letter}</span>
                  {wrong && <span style={{ position: 'absolute', left: 0, top: 0, opacity: 0, transform: `translate(${(random(i, seed + 11) - 0.5) * 0.08}em, ${(random(i, seed + 12) - 0.5) * 0.12}em)` }}>{wrong}</span>}
                </span>
              );
            })}
          </span>
        ))}
      </span>
      {guide && (
        <span ref={mark} aria-hidden style={{ position: 'absolute', width: '0.62em', height: '0.2em', opacity: 0, pointerEvents: 'none', color: 'var(--primary, #4f8dff)' }}>
          <svg width="100%" height="100%" viewBox="0 0 31 10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" style={{ display: 'block' }}><path d="M2 0v8h27V0" /></svg>
        </span>
      )}
    </span>
  );
}
