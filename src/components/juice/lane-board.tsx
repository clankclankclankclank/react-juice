'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface LaneCard { id: string; lane: string; title: string; /** Small content under the title, such as a label or a date. */ foot?: ReactNode }

export interface LaneBoardProps {
  lanes: readonly { id: string; title: string; /** Turns the count red above this many cards. */ limit?: number }[];
  cards?: readonly LaneCard[];
  defaultCards?: readonly LaneCard[];
  /** Receives every card in its new order once a card is put down. */
  onCardsChange?: (cards: LaneCard[]) => void;
  label?: string;
  /** How far a card leans while you carry it, in degrees. */
  tilt?: number;
  /** How long cards take to make room, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** A task board. Pick a card up and it leans into the move, while the others step aside to show where it will land. */
export default function LaneBoard({ lanes, cards, defaultCards = [], onCardsChange, label = 'Board', tilt = 5, duration = 340, className, style }: LaneBoardProps) {
  const [inner, setInner] = useState(defaultCards);
  const [draft, setDraft] = useState<readonly LaneCard[] | null>(null);
  const [held, setHeld] = useState<{ id: string; by: 'pointer' | 'keys' } | null>(null);
  const [said, setSaid] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; x: number; y: number; dx: number; dy: number; lean: number; lastX: number; live: boolean } | null>(null);
  const focus = useRef<string | null>(null);
  const latest = useRef<{ move: (event: PointerEvent) => void; end: (keep: boolean) => void }>({ move() {}, end() {} });
  const all = draft ?? cards ?? inner;
  const find = (id: string) => root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`);
  useGlide(root, { duration });

  function place(list: readonly LaneCard[], id: string, lane: string, index: number) {
    const card = list.find(one => one.id === id)!;
    const rest = list.filter(one => one.id !== id);
    const before = rest.filter(one => one.lane === lane)[index];
    return rest.toSpliced(before ? rest.indexOf(before) : rest.length, 0, { ...card, lane });
  }
  function commit(next: readonly LaneCard[] | null, id: string) {
    setDraft(null);
    setHeld(null);
    if (!next) return;
    setInner(next);
    onCardsChange?.([...next]);
    const card = next.find(one => one.id === id)!;
    setSaid(`${card.title} is in ${lanes.find(lane => lane.id === card.lane)?.title}`);
  }

  // The card stays in its lane in the page. Only its picture follows the pointer.
  function follow() {
    const d = drag.current;
    const element = d && find(d.id);
    if (!d?.live || !element) return;
    element.style.transform = 'none';
    const home = element.getBoundingClientRect();
    element.style.transform = `translate(${d.x - d.dx - home.left}px, ${d.y - d.dy - home.top}px) rotate(${d.lean}deg)`;
  }
  useLayoutEffect(follow);
  useEffect(() => {
    if (!focus.current) return;
    find(focus.current)?.focus({ preventScroll: true });
    focus.current = null;
  });

  latest.current.move = event => {
    const d = drag.current;
    if (!d) return;
    if (!d.live) {
      if (Math.hypot(event.clientX - d.x, event.clientY - d.y) < 5) return;
      d.live = true;
      setHeld({ id: d.id, by: 'pointer' });
    }
    d.lean += (Math.max(-1, Math.min(1, (event.clientX - d.lastX) / 9)) * tilt - d.lean) * 0.25;
    Object.assign(d, { x: event.clientX, y: event.clientY, lastX: event.clientX });
    follow();
    const columns = Array.from(root.current!.querySelectorAll<HTMLElement>('[data-lane]'));
    const over = columns.reduce((best, column) => {
      const box = column.getBoundingClientRect();
      const gap = Math.max(box.left - d.x, d.x - box.right, 0) + Math.max(box.top - d.y, d.y - box.bottom, 0);
      return gap < best.gap ? { gap, column } : best;
    }, { gap: Infinity, column: columns[0] }).column;
    const middle = d.y - d.dy + find(d.id)!.offsetHeight / 2;
    // Measured where each card rests, so cards that are still moving don't confuse it.
    const top = over.getBoundingClientRect().top;
    const others = Array.from(over.querySelectorAll<HTMLElement>('[data-card]')).filter(card => card.dataset.card !== d.id);
    const index = others.filter(card => top + card.offsetTop + card.offsetHeight / 2 < middle).length;
    const now = all.find(card => card.id === d.id)!;
    const same = now.lane === over.dataset.lane && all.filter(card => card.lane === now.lane).indexOf(now) === index;
    if (!same) setDraft(place(all, d.id, over.dataset.lane!, index));
  };
  latest.current.end = keep => {
    const d = drag.current;
    drag.current = null;
    if (!d?.live) return;
    const element = find(d.id);
    if (element) {
      const from = element.style.transform;
      element.style.transform = '';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) element.animate([{ transform: from }, { transform: 'none' }], { duration: duration * 0.9, easing: 'cubic-bezier(0.25, 1.2, 0.4, 1)' });
    }
    commit(keep ? draft : null, d.id);
  };
  useEffect(() => {
    const move = (event: PointerEvent) => latest.current.move(event);
    const up = () => latest.current.end(true);
    const cancel = () => latest.current.end(false);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', cancel);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', cancel);
    };
  }, []);

  function down(event: ReactPointerEvent<HTMLElement>, id: string) {
    const grip = (event.target as Element).closest('[data-grip]');
    // On touch screens only the grip picks a card up, so the page still scrolls.
    if (event.button || (event.pointerType !== 'mouse' && !grip) || (event.target as Element).closest('a, button')) return;
    const box = event.currentTarget.getBoundingClientRect();
    drag.current = { id, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, lean: 0, lastX: event.clientX, live: false };
  }
  function keys(event: KeyboardEvent, card: LaneCard) {
    if (event.target !== event.currentTarget) return;
    const mine = held?.id === card.id && held.by === 'keys';
    if (event.key === ' ' || (event.key === 'Enter' && mine)) {
      event.preventDefault();
      focus.current = card.id;
      if (mine) commit(draft ?? all, card.id);
      else {
        setHeld({ id: card.id, by: 'keys' });
        setDraft(all);
        setSaid(`${card.title} picked up. Move it with the arrow keys, press Space to put it down or Escape to cancel`);
      }
    } else if (event.key === 'Escape' && mine) {
      focus.current = card.id;
      commit(null, card.id);
      setSaid('Put back');
    } else if (mine && event.key.startsWith('Arrow')) {
      event.preventDefault();
      const at = lanes.findIndex(lane => lane.id === card.lane);
      const row = all.filter(one => one.lane === card.lane).indexOf(card);
      const lane = lanes[at + ({ ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0)];
      const index = Math.max(0, row + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0));
      if (!lane) return;
      focus.current = card.id;
      setDraft(place(all, card.id, lane.id, index));
      setSaid(`${lane.title}, place ${index + 1}`);
    }
  }

  return (
    <div ref={root} role="group" aria-label={label} className={`rj-board ${className ?? ''}`} data-dragging={held?.by === 'pointer'} style={style}>
      <style>{styles}</style>
      {lanes.map(lane => {
        const own = all.filter(card => card.lane === lane.id);
        return (
          <section key={lane.id} aria-label={lane.title}>
            <h3>{lane.title}<span key={own.length} data-over={lane.limit !== undefined && own.length > lane.limit}>{own.length}{lane.limit !== undefined && `/${lane.limit}`}</span></h3>
            <ul data-lane={lane.id} data-target={held !== null && own.some(card => card.id === held.id)}>
              {own.map(card => {
                const up = held?.id === card.id;
                return (
                  <li key={card.id} data-card={card.id} data-glide={card.id} data-held={up ? held.by : undefined} tabIndex={0}
                    aria-roledescription="Movable card" onPointerDown={event => down(event, card.id)} onKeyDown={event => keys(event, card)}>
                    <div><strong>{card.title}</strong>{card.foot && <div>{card.foot}</div>}</div>
                    <svg data-grip viewBox="0 0 10 16" width="10" height="16" aria-hidden><path d="M2 3h.01M8 3h.01M2 8h.01M8 8h.01M2 13h.01M8 13h.01" /></svg>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p aria-live="assertive">{said}</p>
    </div>
  );
}

const styles = `
.rj-board { position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(210px, 1fr); gap: 12px; width: 100%; color: var(--foreground, CanvasText); }
.rj-board[data-dragging='true'] { cursor: grabbing; user-select: none; -webkit-user-select: none; }
.rj-board section { display: flex; flex-direction: column; min-width: 0; padding: 12px 8px 8px; box-sizing: border-box; border-radius: calc(var(--radius, 10px) + 6px); background: color-mix(in srgb, currentColor 5%, transparent); }
.rj-board h3 { display: flex; align-items: center; gap: 8px; margin: 0 6px 10px; font-size: 0.95em; font-weight: 600; }
.rj-board h3 span { min-width: 24px; padding: 1px 7px; box-sizing: border-box; text-align: center; font-size: 0.85em; font-variant-numeric: tabular-nums; border-radius: 99px; color: var(--muted-foreground, #777); background: color-mix(in srgb, var(--foreground, #000) 9%, transparent); animation: rj-board-count 0.3s cubic-bezier(0.3, 1.8, 0.5, 1); }
.rj-board h3 span[data-over='true'] { background: #e5484d; color: #fff; }
.rj-board ul { position: relative; flex: 1; display: flex; flex-direction: column; gap: 7px; min-height: 96px; margin: 0; padding: 0; list-style: none; border-radius: var(--radius, 10px); transition: box-shadow 0.2s; }
.rj-board ul[data-target='true'] { box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary, #1f5fe0) 22%, transparent); background: color-mix(in srgb, var(--primary, #1f5fe0) 6%, transparent); }
.rj-board li { position: relative; display: flex; align-items: flex-start; gap: 8px; padding: 12px 10px 12px 13px; box-sizing: border-box; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--card, Canvas); cursor: grab; transition: border-color 0.2s, box-shadow 0.25s; }
.rj-board li:hover { border-color: color-mix(in srgb, currentColor 35%, transparent); }
.rj-board li:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-board li[data-held] { z-index: 10; border-color: var(--primary, #1f5fe0); box-shadow: 0 18px 34px -12px #0009; }
.rj-board li[data-held='pointer'] { cursor: grabbing; pointer-events: none; }
.rj-board section:has([data-held]) { z-index: 1; }
.rj-board li > div { flex: 1; min-width: 0; }
.rj-board li strong { display: block; font-weight: 500; line-height: 1.35; text-wrap: pretty; }
.rj-board li > div > div { margin-top: 9px; font-size: 0.86em; color: var(--muted-foreground, #777); }
.rj-board svg { flex: none; padding: 4px; margin: -2px -4px 0 0; touch-action: none; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; opacity: 0.25; transition: opacity 0.2s; box-sizing: content-box; }
.rj-board li:hover svg { opacity: 0.6; }
.rj-board p { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@keyframes rj-board-count { from { scale: 0.6; } }
@media (prefers-reduced-motion: reduce) { .rj-board * { transition: none !important; animation: none !important; } }
`;
