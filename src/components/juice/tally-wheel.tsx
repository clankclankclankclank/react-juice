'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface TallyWheelProps extends Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> {
  /** What is being counted, such as 'Tickets'. */
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Sends the number along with a form under this name. */
  name?: string;
  disabled?: boolean;
  /** Height of one digit in pixels. */
  size?: number;
  /** How round the wheels look, from 0 to 1. */
  curve?: number;
  labels?: { less: string; more: string };
}

/** A quantity picker with number wheels like an old mileage counter. Press, type, or roll it with a finger. */
export default function TallyWheel({
  label,
  value,
  defaultValue = 1,
  onValueChange,
  min = 0,
  max = 99,
  step = 1,
  name,
  disabled = false,
  size = 40,
  curve = 0.7,
  labels = { less: 'Less', more: 'More' },
  style,
  ...rest
}: TallyWheelProps) {
  const [inner, setInner] = useState(defaultValue);
  const now = value ?? inner;
  const digits = String(Math.max(Math.abs(max), Math.abs(min))).length;
  // Numbers below zero need one more wheel for the minus sign.
  const places = digits + (min < 0 ? 1 : 0);
  const root = useRef<HTMLDivElement>(null);
  const wheels = useRef<(HTMLSpanElement | null)[]>([]);
  const roll = useRef({ at: now, speed: 0 });
  const hand = useRef({ held: false, y: 0, start: 0 });
  const typed = useRef({ text: '', at: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const r = roll.current;
    if (still) Object.assign(r, { at: now, speed: 0 });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    for (let i = 0; i < parts; i++) {
      r.speed += ((now - r.at) * 210 - r.speed * 23) * (delta / parts);
      r.at += r.speed * (delta / parts);
    }
    const busy = Math.abs(now - r.at) > 0.004 || Math.abs(r.speed) > 0.05;
    if (!busy) r.at = now;
    const shown = Math.abs(r.at);
    const minus = r.at <= -0.5 ? places - 1 - String(Math.floor(shown + 0.001)).length : -1;
    wheels.current.forEach((wheel, i) => {
      if (!wheel) return;
      const unit = 10 ** (places - 1 - i);
      const whole = Math.floor(shown / unit);
      // A wheel only turns while the one to its right passes from 9 to 0.
      const carry = unit === 1 ? shown - whole : Math.max(0, (shown / unit - whole) * unit - (unit - 1));
      const spot = (whole % 10) + carry;
      [...wheel.children].forEach((digit, n) => {
        // Each wheel holds five faces around the front one, so it can roll either way.
        const face = Math.round(spot) + n - 2;
        const away = face - spot;
        const angle = away * (0.35 + curve * 0.5);
        const element = digit as HTMLElement;
        const blank = whole === 0 && carry === 0 && face === 0 && unit > 1;
        element.textContent = blank ? (i === minus ? '−' : '') : String(((face % 10) + 10) % 10);
        element.style.transform = `translateY(${(Math.sin(angle) / (0.35 + curve * 0.5)) * size}px) scaleY(${Math.max(0, Math.cos(angle))})`;
        element.style.opacity = String(Math.max(0, 1 - Math.abs(away) * 0.75));
      });
    });
    return busy;
  });

  const set = (next: number) => {
    if (disabled) return;
    const fitted = Math.min(max, Math.max(min, Math.round((next - min) / step) * step + min));
    if (fitted === now) {
      // Already at the end: the wheel gives a little and falls back.
      roll.current.speed += Math.sign(next - now) * 5;
      wake();
      return;
    }
    setInner(fitted);
    onValueChange?.(fitted);
  };
  const key = (event: KeyboardEvent) => {
    const jump = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 10, PageDown: -step * 10 }[event.key];
    if (jump) set(now + jump);
    else if (event.key === 'Home') set(min);
    else if (event.key === 'End') set(max);
    else if (/^\d$/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const t = typed.current;
      t.text = event.timeStamp - t.at < 900 ? (t.text + event.key).slice(-digits) : event.key;
      t.at = event.timeStamp;
      set(Number(t.text));
    } else return;
    event.preventDefault();
  };
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { held: true, y: event.clientY, start: now };
  };
  const drag = (event: PointerEvent) => {
    const h = hand.current;
    if (!h.held) return;
    const next = h.start + Math.round((h.y - event.clientY) / (size * 0.55)) * step;
    if (next !== now) set(next);
  };

  const round = 'var(--radius, 10px)';
  const button = (sign: 1 | -1) => (
    <button
      type="button"
      aria-label={sign > 0 ? labels.more : labels.less}
      tabIndex={-1}
      disabled={disabled || (sign > 0 ? now >= max : now <= min)}
      onClick={() => set(now + step * sign)}
      style={{ display: 'grid', placeItems: 'center', width: size + 4, height: size + 8, padding: 0, border: 0, borderRadius: round, background: 'var(--muted, #8883)', color: 'inherit', cursor: 'pointer', touchAction: 'manipulation' }}
    >
      <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d={sign > 0 ? 'M7 2v10M2 7h10' : 'M2 7h10'} /></svg>
    </button>
  );
  const start = `${now < 0 ? '−' : ''}${Math.abs(now)}`.padStart(places, ' ');
  return (
    <div {...rest} ref={root} role="group" aria-label={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: 6, borderRadius: `calc(${round} + 6px)`, background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', opacity: disabled ? 0.5 : 1, ...style }}>
      {button(-1)}
      <div
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuenow={now}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-disabled={disabled || undefined}
        onKeyDown={key}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={() => { hand.current.held = false; }}
        onPointerCancel={() => { hand.current.held = false; }}
        style={{ display: 'flex', alignItems: 'center', gap: 2, padding: 2, borderRadius: round, background: 'var(--background, #fff)', touchAction: 'none', cursor: disabled ? 'default' : 'ns-resize', userSelect: 'none' }}
      >
        {Array.from({ length: places }, (_place, i) => (
          <span
            key={places - i}
            ref={element => { wheels.current[i] = element; }}
            aria-hidden
            style={{ position: 'relative', width: size * 0.7, height: size + 4, overflow: 'hidden', borderRadius: `calc(${round} * 0.7)`, fontSize: size * 0.68, fontWeight: 600, lineHeight: `${size + 4}px`, textAlign: 'center', fontVariantNumeric: 'tabular-nums', background: `linear-gradient(color-mix(in srgb, var(--foreground, #000) ${curve * 16}%, transparent), transparent 35% 65%, color-mix(in srgb, var(--foreground, #000) ${curve * 16}%, transparent))` }}
          >
            {[0, 1, 2, 3, 4].map(n => <span key={n} style={{ position: 'absolute', inset: 0, opacity: n === 2 ? 1 : 0 }}>{n === 2 ? start[i].trim() : ''}</span>)}
          </span>
        ))}
      </div>
      {button(1)}
      {name && <input type="hidden" name={name} value={now} disabled={disabled} />}
    </div>
  );
}
