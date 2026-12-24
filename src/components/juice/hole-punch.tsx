'use client';

import { useId, useState, type ComponentProps } from 'react';

export interface HolePunchItem {
  id: string;
  label: string;
  /** Small text on the right, such as a time or a price. */
  note?: string;
  disabled?: boolean;
}

export interface HolePunchProps extends Omit<ComponentProps<'fieldset'>, 'defaultValue' | 'onChange'> {
  items: readonly HolePunchItem[];
  /** Title above the list. */
  label: string;
  /** Ids of the punched items, when you control them. */
  value?: readonly string[];
  /** Punched at the start, when you don't. */
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Sends the punched ids along with a form. */
  name?: string;
  /** Diameter of a hole in pixels. */
  hole?: number;
  /** How far the paper dots fall before they fade, in pixels. */
  fall?: number;
  /** Dims the text of punched items. */
  dim?: boolean;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sends one dot of paper tumbling out of its hole. */
function drop(dot: HTMLElement, fall: number) {
  const push = (Math.random() - 0.4) * 60;
  const spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 300);
  const flips = 2 + Math.random() * 2;
  const frames = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return {
      transform: `translate(${push * t}px, ${fall * (1.35 * t * t - 0.35 * t)}px) rotate(${spin * t}deg) scaleY(${Math.cos(t * flips * Math.PI).toFixed(3)})`,
      opacity: t < 0.7 ? 1 : (1 - t) / 0.3
    };
  });
  dot.animate(frames, { duration: 520 + fall * 3.2, easing: 'linear' });
}

/** A checklist on a punch card. Ticking an item punches a real hole, and the paper dot falls out. */
export default function HolePunch({ items, label, value, defaultValue = [], onValueChange, name, hole = 22, fall = 150, dim = true, disabled, style, ...rest }: HolePunchProps) {
  const [inner, setInner] = useState<readonly string[]>(defaultValue);
  const [focused, setFocused] = useState('');
  const id = useId();
  const punched = value ?? inner;
  const left = 20;

  const toggle = (item: HolePunchItem, row: HTMLElement) => {
    const add = !punched.includes(item.id);
    const next = items.filter(other => (other.id === item.id ? add : punched.includes(other.id))).map(other => other.id);
    setInner(next);
    onValueChange?.(next);
    if (calm()) return;
    const [card, dot] = ['card', 'dot'].map(part => row.querySelector<HTMLElement>(`[data-${part}]`)!);
    if (add) {
      drop(dot, fall);
      card.animate([{ transform: 'none' }, { transform: 'translateY(2.5px) scale(0.992)', offset: 0.25 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    } else dot.animate([{ transform: 'translateY(26px) scale(0.6) rotate(-50deg)', opacity: 0 }, { transform: 'translateY(-3px) scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
  };

  return (
    <fieldset {...rest} disabled={disabled} style={{ minWidth: 0, margin: 0, padding: 0, border: 0, opacity: disabled ? 0.55 : 1, ...style }}>
      <legend style={{ display: 'flex', justifyContent: 'space-between', width: '100%', padding: '0 0 12px', fontWeight: 600 }}>
        {label}
        <span style={{ color: 'var(--muted-foreground, #888)', fontWeight: 400, fontVariantNumeric: 'tabular-nums' }}>{punched.length} of {items.length}</span>
      </legend>
      {items.map((item, i) => {
        const done = punched.includes(item.id);
        const cut = `radial-gradient(circle ${hole / 2}px at ${left + hole / 2}px 50%, #0000 calc(100% - 0.5px), #000)`;
        const corner = 'var(--radius, 10px)';
        const end = i === items.length - 1;
        return (
          // Earlier rows sit on top, so a falling dot passes in front of the rows under it.
          <label key={item.id} style={{ position: 'relative', zIndex: items.length - i, display: 'flex', alignItems: 'center', gap: 14, minHeight: 54, padding: `10px 20px 10px ${left + hole + 16}px`, color: 'var(--card-foreground, inherit)', cursor: disabled || item.disabled ? 'default' : 'pointer', opacity: item.disabled ? 0.5 : 1 }}>
            <span data-card aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: `${i ? 0 : corner} ${i ? 0 : corner} ${end ? corner : 0} ${end ? corner : 0}`, background: 'var(--card, #f4f1ea)', borderBottom: end ? 0 : '1px dashed var(--border, #8886)', mask: done ? cut : undefined, WebkitMask: done ? cut : undefined }} />
            {/* The cut edge, seen from above. */}
            <span aria-hidden style={{ position: 'absolute', left: left - 1, top: `calc(50% - ${hole / 2 + 1}px)`, width: hole + 2, height: hole + 2, borderRadius: '50%', boxShadow: done ? 'inset 0 2px 3px #0009, inset 0 -1px 0 #ffffff2e' : 'none' }} />
            <span data-dot aria-hidden style={{ position: 'absolute', left, top: `calc(50% - ${hole / 2}px)`, width: hole, height: hole, borderRadius: '50%', background: 'color-mix(in srgb, var(--card, #f4f1ea), var(--foreground, #111) 7%)', boxShadow: 'inset 0 0 0 1.5px color-mix(in srgb, var(--foreground, #111) 34%, transparent)', opacity: done ? 0 : 1, pointerEvents: 'none' }} />
            <input
              type="checkbox"
              name={name}
              value={item.id}
              checked={done}
              disabled={item.disabled}
              aria-describedby={item.note ? `${id}${i}` : undefined}
              onChange={event => toggle(item, event.currentTarget.parentElement!)}
              onFocus={event => event.currentTarget.matches(':focus-visible') && setFocused(item.id)}
              onBlur={() => setFocused('')}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'inherit' }}
            />
            <span style={{ position: 'relative', flex: 1, opacity: done && dim ? 0.5 : 1, transition: 'opacity 0.25s', pointerEvents: 'none' }}>{item.label}</span>
            {item.note && <span id={`${id}${i}`} style={{ position: 'relative', color: 'var(--muted-foreground, #888)', fontSize: '0.92em', opacity: done && dim ? 0.5 : 1, transition: 'opacity 0.25s', pointerEvents: 'none' }}>{item.note}</span>}
            {focused === item.id && <span aria-hidden style={{ position: 'absolute', inset: 2, borderRadius: 'calc(var(--radius, 10px) * 0.7)', outline: '2px solid var(--ring, var(--primary, #4f8dff))', pointerEvents: 'none' }} />}
          </label>
        );
      })}
    </fieldset>
  );
}
