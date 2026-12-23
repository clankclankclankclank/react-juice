'use client';

import { useId, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface CardWheelCard {
  id: string;
  name: string;
  /** Job, company or anything else that says who this is. */
  role?: string;
  quote: ReactNode;
  /** Address of a small picture of the person. */
  picture?: string;
}

export interface CardWheelProps extends Omit<ComponentProps<'section'>, 'children'> {
  cards: readonly CardWheelCard[];
  /** Position of the front card from 0, when you control it. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** How far each card stands above the one in front, in pixels. */
  rise?: number;
  /** How quickly cards flip. */
  speed?: number;
  labels?: { region: string; previous: string; next: string; of: string };
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Testimonials in a desktop card file. Flip through them, or pick a name from the tabs behind. */
export default function CardWheel({
  cards,
  index,
  defaultIndex = 0,
  onIndexChange,
  rise = 9,
  speed = 1,
  labels = { region: 'What people say', previous: 'Previous card', next: 'Next card', of: 'of' },
  style,
  ...rest
}: CardWheelProps) {
  const id = useId();
  const count = cards.length;
  const [inner, setInner] = useState(defaultIndex);
  const front = wrap(index ?? inner, count || 1);
  // Only changes made by hand are read out, so a wheel that turns by itself stays quiet.
  const [touched, setTouched] = useState(false);
  const root = useRef<HTMLElement>(null);
  const files = useRef<(HTMLElement | null)[]>([]);
  // Counts up without wrapping, so the wheel always turns the short way.
  const wheel = useRef({ at: front, speed: 0, goal: front, held: false, x: 0, start: 0, moved: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const w = wheel.current;
    const off = wrap(front - w.goal, count);
    if (off) w.goal += off > count / 2 ? off - count : off;
    if (still) Object.assign(w, { at: w.goal, speed: 0 });
    if (!w.held) {
      const parts = Math.max(1, Math.ceil(delta / 0.008));
      for (let i = 0; i < parts; i++) {
        w.speed += ((w.goal - w.at) * 52 * speed - w.speed * 13.4 * Math.sqrt(speed)) * (delta / parts);
        w.at += w.speed * (delta / parts);
      }
    }
    const busy = w.held || Math.abs(w.goal - w.at) > 0.002 || Math.abs(w.speed) > 0.01;
    if (!busy) w.at = w.goal;
    cards.forEach((_card, i) => {
      const element = files.current[i];
      if (!element) return;
      for (const [name, value] of Object.entries(pose(wrap(i - w.at, count), count, rise))) element.style.setProperty(name === 'zIndex' ? 'z-index' : name, String(value));
    });
    return busy;
  });

  const go = (next: number) => {
    setTouched(true);
    const to = wrap(next, count);
    setInner(to);
    onIndexChange?.(to);
  };
  const grab = (event: PointerEvent) => {
    if (count < 2 || event.button || (event.target as Element).closest('button, a')) return;
    Object.assign(wheel.current, { held: true, x: event.clientX, start: wheel.current.at, moved: false });
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    const w = wheel.current;
    if (!w.held) return;
    const far = event.clientX - w.x;
    if (!w.moved && Math.abs(far) < 6) return;
    if (!w.moved) event.currentTarget.setPointerCapture(event.pointerId);
    w.moved = true;
    w.at = w.start - Math.max(-1, Math.min(1, far / 260));
    wake();
  };
  const drop = () => {
    const w = wheel.current;
    if (!w.held) return;
    w.held = false;
    const far = w.at - w.start;
    if (w.moved && Math.abs(far) > 0.16) go(front + Math.sign(far));
    wake();
  };

  const round = 'var(--radius, 10px)';
  const knob: CSSProperties = { display: 'grid', placeItems: 'center', width: 42, height: 42, padding: 0, border: 0, borderRadius: 99, background: 'var(--card, #f4f4f5)', color: 'inherit', cursor: 'pointer' };
  const tabWide = 100 / Math.max(count, 1);

  return (
    <section {...rest} ref={root} aria-label={labels.region} style={{ width: '100%', textAlign: 'left', ...style }}>
      <div
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        aria-live={touched ? 'polite' : 'off'}
        style={{ display: 'grid', paddingTop: rise * Math.min(count - 1, 4) + 4, perspective: 1100, perspectiveOrigin: '50% 20%', touchAction: 'pan-y' }}
      >
        {cards.map((card, i) => {
          const here = i === front;
          return (
            <article
              key={card.id}
              ref={element => { files.current[i] = element; }}
              style={{ gridArea: '1 / 1', display: 'flex', flexDirection: 'column', minWidth: 0, transformOrigin: '50% 100%', backfaceVisibility: 'hidden', ...pose(wrap(i - front, count), count, rise) }}
            >
              <button
                type="button"
                aria-label={card.name}
                aria-current={here || undefined}
                onClick={() => go(i)}
                style={{ position: 'relative', width: `${tabWide}%`, marginLeft: `${i * tabWide}%`, height: 34, padding: '0 4px', border: 0, borderRadius: `${round} ${round} 0 0`, background: here ? 'var(--primary, #4f8dff)' : 'var(--paper)', color: here ? 'var(--primary-foreground, #fff)' : 'var(--muted-foreground, #777)', font: 'inherit', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', outlineOffset: -3, cursor: 'pointer', transition: 'color 0.2s' }}
              >
                {card.name.split(' ')[0]}
              </button>
              <figure
                inert={!here}
                style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1, margin: 0, padding: 'clamp(18px, 5cqi, 28px)', borderRadius: `${i ? round : 0} ${i === count - 1 ? 0 : round} ${round} ${round}`, background: 'var(--paper)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, currentColor 9%, transparent)', userSelect: here ? 'auto' : 'none' }}
              >
                <blockquote style={{ flex: 1, margin: 0, fontSize: 18, lineHeight: 1.55, textWrap: 'pretty' }}>{card.quote}</blockquote>
                <figcaption style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {card.picture && <img src={card.picture} alt="" draggable={false} width={42} height={42} style={{ flex: 'none', borderRadius: 99, objectFit: 'cover' }} />}
                  <span style={{ minWidth: 0, lineHeight: 1.4 }}>
                    <span style={{ display: 'block', fontWeight: 600 }}>{card.name}</span>
                    {card.role && <span style={{ display: 'block', color: 'var(--muted-foreground, #777)', fontSize: 15 }}>{card.role}</span>}
                  </span>
                </figcaption>
              </figure>
            </article>
          );
        })}
      </div>
      {/* The bar the cards are clipped to. */}
      <div aria-hidden style={{ position: 'relative', zIndex: 1, height: 10, margin: '-3px -6px 0', borderRadius: 9, background: 'linear-gradient(color-mix(in srgb, var(--muted, #999) 70%, var(--foreground, #000)), var(--muted, #999) 45%, color-mix(in srgb, var(--muted, #999) 75%, #000))' }} />
      {count > 1 && (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 14 }}>
          <button type="button" aria-label={labels.previous} aria-controls={id} onClick={() => go(front - 1)} style={knob}><svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2L4 7l5 5" /></svg></button>
          <span id={id} style={{ minWidth: 54, textAlign: 'center', color: 'var(--muted-foreground, #777)', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{front + 1} {labels.of} {count}</span>
          <button type="button" aria-label={labels.next} aria-controls={id} onClick={() => go(front + 1)} style={knob}><svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2l5 5-5 5" /></svg></button>
        </div>
      )}
    </section>
  );
}

/** Where a card sits when it is `back` places behind the front one. */
function pose(back: number, count: number, rise: number): CSSProperties {
  // Between the last place and the front, a card is falling forward over the bar.
  const fall = count > 1 && back > count - 1 ? count - back : 0;
  const falling = fall > 0 && fall < 0.62;
  const deep = Math.min(fall ? count - 1 : back, 4);
  const settle = fall ? Math.min(1, Math.max(0, (fall - 0.7) / 0.3)) : 1;
  return {
    transform: falling ? `rotateX(${(-((fall / 0.62) ** 1.25) * 118).toFixed(2)}deg)` : `translateY(${(-deep * rise * (0.6 + 0.4 * settle)).toFixed(2)}px) scale(${(1 - deep * 0.022).toFixed(4)})`,
    opacity: String(falling ? Math.min(1, (0.62 - fall) / 0.2) : settle),
    zIndex: String(falling ? 200 : 100 - Math.round((fall ? count : back) * 10)),
    '--paper': `color-mix(in srgb, var(--card, #f4f4f5), #000 ${(deep * 5).toFixed(1)}%)`,
    color: 'var(--card-foreground, inherit)'
  } as CSSProperties;
}
