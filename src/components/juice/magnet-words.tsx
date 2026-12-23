'use client';

import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface MagnetWordsProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** How crookedly the words are stuck on, in degrees. */
  tilt?: number;
  /** Seconds before moved words slide back into the sentence. 0 leaves them where they land. */
  tidy?: number;
  /** How far a thrown word slides, from 0 to 1. */
  slide?: number;
  /** Color of the magnets. */
  color?: string;
  /** Color of the words. */
  ink?: string;
}

interface Body { x: number; y: number; vx: number; vy: number; turn: number; lift: number }
const GAP = 3;

/** A sentence made of fridge magnets. Pick a word up, throw it, or shove the others out of the way. */
export default function MagnetWords({
  children,
  tilt = 2.5,
  tidy = 3,
  slide = 0.5,
  color = 'var(--foreground, #111)',
  ink = 'var(--background, #fff)',
  style,
  ...rest
}: MagnetWordsProps) {
  const root = useRef<HTMLSpanElement>(null);
  const bodies = useRef<Body[]>([]);
  const hand = useRef({ word: -1, x: 0, y: 0, fromX: 0, fromY: 0, calm: 0 });
  const words = children.trim().split(/\s+/);
  const lean = (i: number) => Math.sin(i * 12.9 + 1.3) * tilt;

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const magnets = [...root.current!.querySelectorAll<HTMLElement>('[data-magnet]')];
    const list = (bodies.current = magnets.map((_m, i) => bodies.current[i] ?? { x: 0, y: 0, vx: 0, vy: 0, turn: lean(i), lift: 0 }));
    const h = hand.current;
    const boxes = magnets.map(m => ({ x: m.offsetLeft, y: m.offsetTop, w: m.offsetWidth, h: m.offsetHeight }));
    h.calm = h.word >= 0 ? 0 : h.calm + delta;
    const home = tidy > 0 && h.word < 0 && h.calm > tidy;
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    for (let s = 0; s < parts; s++) {
      list.forEach((b, i) => {
        if (i === h.word) {
          b.vx = (h.x - b.x) * 32;
          b.vy = (h.y - b.y) * 32;
        } else if (home) {
          b.vx += (-b.x * 70 - b.vx * 15) * dt;
          b.vy += (-b.y * 70 - b.vy * 15) * dt;
        } else {
          const drag = Math.exp(-dt * (13 - slide * 11));
          b.vx *= drag;
          b.vy *= drag;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      });
      // On the way home they pass over each other, so nobody gets stuck.
      if (home) continue;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const [a, b, p, q] = [list[i], list[j], boxes[i], boxes[j]];
          // Words that have not been moved never push each other.
          if (!a.x && !a.y && !b.x && !b.y) continue;
          const dx = q.x + b.x + q.w / 2 - (p.x + a.x + p.w / 2);
          const dy = q.y + b.y + q.h / 2 - (p.y + a.y + p.h / 2);
          const ox = (p.w + q.w) / 2 + GAP - Math.abs(dx);
          const oy = (p.h + q.h) / 2 + GAP - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          const [axis, speed, by] = ox < oy ? (['x', 'vx', ox * (Math.sign(dx) || 1)] as const) : (['y', 'vy', oy * (Math.sign(dy) || 1)] as const);
          // The word in your hand doesn't give way.
          const share = i === h.word ? 0 : j === h.word ? 1 : 0.5;
          a[axis] -= by * share;
          b[axis] += by * (1 - share);
          const push = (a[speed] + b[speed]) / 2;
          if (i !== h.word) a[speed] = push;
          if (j !== h.word) b[speed] = push;
        }
      }
    }
    let busy = h.word >= 0;
    list.forEach((b, i) => {
      if (still && h.word < 0 && tidy > 0) Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0 });
      const held = i === h.word;
      const moving = Math.hypot(b.vx, b.vy) > 3;
      if (!moving && !held && Math.hypot(b.x, b.y) < 0.3) Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0 });
      const away = b.x !== 0 || b.y !== 0;
      const turn = held ? Math.max(-9, Math.min(9, b.vx * 0.012)) : lean(i);
      b.turn += (turn - b.turn) * (still ? 1 : 1 - Math.exp(-delta * 11));
      b.lift += ((held ? 1 : 0) - b.lift) * (still ? 1 : 1 - Math.exp(-delta * 18));
      const { style: s } = magnets[i];
      s.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.turn}deg) scale(${1 + b.lift * 0.06})`;
      s.zIndex = held || b.lift > 0.05 ? '2' : away ? '1' : '0';
      s.boxShadow = `0 ${2 + b.lift * 12}px ${3 + b.lift * 20}px rgb(0 0 0 / ${0.28 + b.lift * 0.1})`;
      busy ||= moving || (away && tidy > 0) || Math.abs(turn - b.turn) > 0.05 || b.lift > 0.01;
    });
    return busy;
  });

  const grab = (event: PointerEvent<HTMLElement>, i: number) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const b = bodies.current[i] ?? { x: 0, y: 0 };
    hand.current = { word: i, x: b.x, y: b.y, fromX: event.clientX - b.x, fromY: event.clientY - b.y, calm: 0 };
    wake();
  };
  const move = (event: PointerEvent, i: number) => {
    const h = hand.current;
    if (h.word !== i) return;
    h.x = event.clientX - h.fromX;
    h.y = event.clientY - h.fromY;
    wake();
  };
  const drop = () => {
    const b = bodies.current[hand.current.word];
    if (b) {
      b.vx = Math.max(-1400, Math.min(1400, b.vx));
      b.vy = Math.max(-1400, Math.min(1400, b.vy));
    }
    hand.current.word = -1;
    wake();
  };

  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', ...style }}>
      {words.map((word, i) => (
        <span key={i}>
          <span
            data-magnet=""
            onPointerDown={event => grab(event, i)}
            onPointerMove={event => move(event, i)}
            onPointerUp={drop}
            onPointerCancel={drop}
            style={{ position: 'relative', display: 'inline-block', margin: '0.09em 0.03em', padding: '0.02em 0.26em 0.08em', borderRadius: 'calc(var(--radius, 8px) * 0.6)', background: color, color: ink, boxShadow: '0 2px 3px rgb(0 0 0 / 0.28)', transform: `rotate(${lean(i).toFixed(2)}deg)`, cursor: 'grab', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none' }}
          >
            {word}
          </span>{' '}
        </span>
      ))}
    </span>
  );
}
