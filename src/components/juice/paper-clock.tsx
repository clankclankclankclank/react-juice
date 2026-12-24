'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';

export type PaperClockUnit = 'days' | 'hours' | 'minutes' | 'seconds';

export interface PaperClockProps extends ComponentProps<'div'> {
  /** The moment to count down to, such as '2027-03-01T09:00:00Z'. */
  to: string | number | Date;
  /** Called once when the time is up. */
  onDone?: () => void;
  /** Which pads to show, from large to small. The first one takes in everything above it. */
  units?: readonly PaperClockUnit[];
  /** Width of one pad in pixels. Pads shrink when there is less room. */
  size?: number;
  /** How wildly the torn sheets fly, from 0 to 2. */
  flutter?: number;
  /** Milliseconds a sheet takes to tear off and fall. */
  duration?: number;
  /** Color of the binding. */
  color?: string;
  /** Words under the pads, for other languages. */
  labels?: Partial<Record<PaperClockUnit, string>>;
}

const LENGTH: Record<PaperClockUnit, number> = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
const ALL: readonly PaperClockUnit[] = ['days', 'hours', 'minutes', 'seconds'];

/** A countdown on paper pads. Every time a number changes, its sheet tears off and flutters away. */
export default function PaperClock({ to, onDone, units = ALL, size = 148, flutter = 1, duration = 950, color = 'var(--primary, #ff5a3d)', labels, style, ...rest }: PaperClockProps) {
  // Empty until the page runs, because the server's clock is not the visitor's.
  const [left, setLeft] = useState<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const end = new Date(to).getTime();

  useEffect(() => {
    let timer = 0;
    let first = true;
    const tick = () => {
      const ms = end - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)) || 0);
      if (ms > 0) timer = window.setTimeout(tick, (ms % 1000) + 4);
      else if (!first) done.current?.();
      first = false;
    };
    tick();
    return () => clearTimeout(timer);
  }, [end]);

  let remaining = left ?? 0;
  const parts = units.map(unit => {
    const value = Math.floor(remaining / LENGTH[unit]);
    remaining -= value * LENGTH[unit];
    return { unit, value, label: labels?.[unit] ?? unit };
  });
  // Seconds are left out, so a screen reader hears something that is still true when it is done talking.
  const spoken = parts.filter(part => part.unit !== 'seconds' || parts.length === 1).map(part => `${part.value} ${part.label}`).join(', ');

  return (
    <div {...rest} role="timer" aria-label={spoken} style={{ display: 'grid', gridTemplateColumns: `repeat(${units.length}, minmax(0, ${size}px))`, justifyContent: 'center', gap: `clamp(8px, ${size * 0.12}px, 2.4vw)`, width: '100%', ...style }}>
      {parts.map(({ unit, value, label }) => (
        <div key={unit} aria-hidden style={{ display: 'grid', gap: 16, containerType: 'inline-size', textAlign: 'center' }}>
          <Pad value={left === null ? '' : String(value).padStart(2, '0')} flutter={flutter} duration={duration} color={color} />
          <span style={{ color: 'var(--muted-foreground, #777)', fontSize: 'clamp(12px, 11cqi, 16px)' }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

function Pad({ value, flutter, duration, color }: { value: string; flutter: number; duration: number; color: string }) {
  const sheet = useRef<HTMLDivElement>(null);
  const before = useRef(value);

  useEffect(() => {
    const old = before.current;
    before.current = value;
    const top = sheet.current!;
    if (!old || old === value || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The number underneath is already the new one. A copy of the old sheet comes off the top.
    const torn = top.cloneNode(true) as HTMLElement;
    torn.firstElementChild!.textContent = old;
    torn.style.zIndex = '3';
    torn.style.boxShadow = '0 10px 24px -8px #0008';
    top.parentElement!.append(torn);
    const way = Math.random() < 0.5 ? -1 : 1;
    const fly = flutter * (0.7 + Math.random() * 0.6);
    torn.style.transformOrigin = way < 0 ? '100% 0' : '0 0';
    const flight = torn.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        // One corner lets go first, and the sheet hangs from the other.
        { transform: `rotateX(-14deg) rotate(${way * 7}deg) translateY(3%)`, offset: 0.24, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { transform: `translate(${way * -10 * fly}%, 52%) rotateX(${-34 * fly}deg) rotate(${way * (12 + 8 * fly)}deg)`, opacity: 1, offset: 0.64, easing: 'linear' },
        { transform: `translate(${way * -26 * fly}%, 150%) rotateX(${30 * fly}deg) rotate(${way * (14 - 22 * fly)}deg)`, opacity: 0 }
      ],
      { duration }
    );
    flight.onfinish = () => torn.remove();
    return () => {
      // Lets the last sheet land unless the pad itself is gone.
      if (!top.isConnected) torn.remove();
    };
  }, [value, flutter, duration]);

  const paper = 'color-mix(in srgb, var(--card, #fff), var(--foreground, #111) 7%)';
  const layer = (step: number) => `0 ${step * 4}px 0 ${-step * 2}px color-mix(in srgb, var(--card, #fff), var(--foreground, #111) ${step % 2 ? 2 : 15}%)`;
  const corner = 'min(var(--radius, 10px), 16px)';
  return (
    <div style={{ position: 'relative', aspectRatio: '1 / 1.08', perspective: 700, borderRadius: corner, boxShadow: [1, 2, 3].map(layer).join(', ') }}>
      <div ref={sheet} style={{ position: 'absolute', inset: '13% 0 0', display: 'grid', placeItems: 'center', overflow: 'hidden', borderRadius: `0 0 ${corner} ${corner}`, background: `linear-gradient(#0002, #0000 12%), ${paper}`, color: 'var(--card-foreground, inherit)' }}>
        <span style={{ font: 'inherit', fontSize: value.length > 2 ? '42cqi' : '58cqi', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}>{value}</span>
      </div>
      <div style={{ position: 'absolute', zIndex: 4, inset: '0 0 auto', height: '15%', borderRadius: `${corner} ${corner} 3px 3px`, background: `linear-gradient(#fff3, #0000 45%, #0002), ${color}`, boxShadow: '0 2px 3px #0004' }}>
        {[24, 76].map(x => <span key={x} style={{ position: 'absolute', left: `${x}%`, top: '50%', width: '6.5%', aspectRatio: 1, borderRadius: '50%', background: 'var(--background, #111)', boxShadow: 'inset 0 1px 2px #000a', translate: '-50% -50%' }} />)}
      </div>
    </div>
  );
}
