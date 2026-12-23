'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LiftListProps<T> {
  items: readonly T[];
  /** Called with the new order. Save it and pass it back as `items`. */
  onItemsChange: (items: T[]) => void;
  /** A steady, unique key for each item. */
  getKey: (item: T) => string;
  /** Name of an item for screen readers. */
  getLabel: (item: T) => string;
  children: (item: T, index: number) => ReactNode;
  /** Space between the rows in pixels. */
  gap?: number;
  /** How much a lifted row grows. */
  lift?: number;
  /** How much a lifted row leans as it moves. 0 keeps it level. */
  tilt?: number;
  /** Stiffness of the springs. Lower values feel looser. */
  spring?: number;
  className?: string;
  style?: CSSProperties;
}

interface Body { y: number; speed: number; up: number; lean: number; moved: string }
interface Drag { key: string; start: number; pointer: number; grab: number; from: number; over: number }

/** A list you reorder by hand. The row you lift leans as it moves and the others spring aside. */
export default function LiftList<T>({
  items,
  onItemsChange,
  getKey,
  getLabel,
  children,
  gap = 8,
  lift = 0.03,
  tilt = 1,
  spring = 420,
  className,
  style
}: LiftListProps<T>) {
  const root = useRef<HTMLUListElement>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const bodies = useRef(new Map<string, Body>());
  const tops = useRef(new Map<string, number>());
  const drag = useRef<Drag | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [news, setNews] = useState('');
  const keys = items.map(getKey);
  const order = keys.join('\n');

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const d = drag.current;
    let busy = false;
    if (d) {
      // The lifted row takes the place of whichever row its middle is over.
      const self = rows.current.get(d.key);
      if (self) {
        const middle = self.offsetTop + self.offsetHeight / 2 + d.pointer - d.start;
        d.over = d.from;
        keys.forEach((key, i) => {
          const row = rows.current.get(key);
          if (!row || i === d.from) return;
          const center = row.offsetTop + row.offsetHeight / 2;
          if (i > d.from && middle > center) d.over = Math.max(d.over, i);
          if (i < d.from && middle < center) d.over = Math.min(d.over, i);
        });
      }
    }
    const room = d ? (rows.current.get(d.key)?.offsetHeight ?? 0) + gap : 0;
    keys.forEach((key, i) => {
      const row = rows.current.get(key);
      if (!row) return;
      let body = bodies.current.get(key);
      if (!body) bodies.current.set(key, (body = { y: 0, speed: 0, up: 0, lean: 0, moved: '' }));
      const lifted = d?.key === key;
      let goal = 0;
      if (lifted) goal = d.pointer - d.start;
      else if (d && i > d.from && i <= d.over) goal = -room;
      else if (d && i < d.from && i >= d.over) goal = room;

      if (still) Object.assign(body, { y: goal, speed: 0, up: 0, lean: 0 });
      else {
        const stiff = lifted ? spring * 4 : spring;
        const steps = Math.max(1, Math.ceil(delta / 0.008));
        for (let s = 0; s < steps; s++) {
          const dt = delta / steps;
          body.speed += ((goal - body.y) * stiff - body.speed * 2 * Math.sqrt(stiff) * (lifted ? 1 : 0.72)) * dt;
          body.y += body.speed * dt;
        }
        body.up += ((lifted ? 1 : 0) - body.up) * (1 - Math.exp(-delta * 16));
        const lean = lifted ? Math.max(-5, Math.min(5, body.speed * 0.0045 * tilt * d.grab)) : 0;
        body.lean += (lean - body.lean) * (1 - Math.exp(-delta * 12));
      }
      const resting = !lifted && Math.abs(body.y - goal) < 0.1 && Math.abs(body.speed) < 2 && body.up < 0.004 && Math.abs(body.lean) < 0.01;
      if (resting) Object.assign(body, { y: goal, speed: 0, up: 0, lean: 0 });
      else busy = true;
      const moved = resting && !goal ? '' : `translateY(${body.y.toFixed(2)}px) scale(${(1 + body.up * lift).toFixed(4)}) rotate(${body.lean.toFixed(3)}deg)`;
      if (moved !== body.moved) {
        body.moved = moved;
        row.style.transform = moved;
        row.style.zIndex = lifted ? '2' : body.up > 0.01 ? '1' : '';
        row.style.filter = body.up > 0.01 ? `drop-shadow(0 ${(16 * body.up).toFixed(1)}px ${(18 * body.up).toFixed(1)}px rgb(0 0 0 / ${(0.34 * body.up).toFixed(3)}))` : '';
      }
    });
    return busy;
  });

  // When the order changes, every row starts from where it was on screen and springs home.
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const key of keys) {
      const row = rows.current.get(key);
      if (!row) continue;
      next.set(key, row.offsetTop);
      const before = tops.current.get(key);
      const body = bodies.current.get(key);
      if (before !== undefined && body && before !== row.offsetTop) body.y += before - row.offsetTop;
    }
    tops.current = next;
    for (const key of bodies.current.keys()) if (!next.has(key)) bodies.current.delete(key);
    wake();
  }, [order, wake]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    // Row heights can change between drops, so positions are read again right before the move.
    for (const key of keys) tops.current.set(key, rows.current.get(key)?.offsetTop ?? 0);
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onItemsChange(next);
    setNews(`${getLabel(items[from])}, moved to position ${to + 1} of ${items.length}`);
  };

  const grab = (event: PointerEvent<HTMLLIElement>, index: number) => {
    const handle = (event.target as Element).closest('[data-lift-handle]');
    if (event.button || drag.current) return;
    // Touch drags start on the handle, so a swipe anywhere else still scrolls the page.
    if (!handle && (event.pointerType !== 'mouse' || (event.target as Element).closest('a, button, input, select, textarea, label'))) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    const key = keys[index];
    drag.current = { key, start: event.clientY, pointer: event.clientY, grab: event.clientX > box.left + box.width / 2 ? 1 : -1, from: index, over: index };
    setHeld(key);
    wake();
  };
  const pull = (event: PointerEvent) => {
    if (!drag.current) return;
    drag.current.pointer = event.clientY;
    wake();
  };
  const drop = (event: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(null);
    if (event.type !== 'pointercancel') move(d.from, d.over);
    wake();
  };
  const nudge = (event: KeyboardEvent, index: number) => {
    const to = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: items.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    move(index, to);
  };

  return (
    <ul ref={root} className={className} style={{ position: 'relative', display: 'grid', gap, margin: 0, padding: 0, listStyle: 'none', ...style }}>
      {items.map((item, index) => {
        const key = keys[index];
        return (
          <li
            key={key}
            ref={node => {
              if (node) rows.current.set(key, node);
              else rows.current.delete(key);
            }}
            onPointerDown={event => grab(event, index)}
            onPointerMove={pull}
            onPointerUp={drop}
            onPointerCancel={drop}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '10px 14px 10px 6px',
              borderRadius: 'var(--radius, 10px)',
              background: 'var(--card, #8881)',
              color: 'var(--card-foreground, inherit)',
              cursor: held === key ? 'grabbing' : 'grab',
              userSelect: 'none'
            }}
          >
            <button
              type="button"
              data-lift-handle=""
              aria-label={`Move ${getLabel(item)}. Position ${index + 1} of ${items.length}. Use the arrow keys`}
              onKeyDown={event => nudge(event, index)}
              style={{ display: 'grid', placeItems: 'center', width: 32, height: 36, padding: 0, border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.7)', background: 'none', color: 'var(--muted-foreground, #888)', cursor: 'inherit', touchAction: 'none' }}
            >
              <svg aria-hidden width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
                {[2, 8, 14].flatMap(y => [2, 8].map(x => <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" />))}
              </svg>
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>{children(item, index)}</div>
          </li>
        );
      })}
      <li aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{news}</li>
    </ul>
  );
}
