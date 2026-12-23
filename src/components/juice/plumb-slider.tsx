'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface PlumbSliderProps {
  /** Name read out by screen readers. */
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** Current value, when you control it. */
  value?: number;
  /** Starting value, when you don't. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Turns the value into the text on the tag. */
  format?: (value: number) => string;
  /** Length of the cord in pixels. */
  cord?: number;
  /** How hard movement throws the tag. 0 keeps it still. */
  swing?: number;
  /** Pull of gravity. Lower values swing slower and wider. */
  gravity?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const THUMB = 24;
const clamp = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit);

/** A range slider whose value hangs from the thumb on a cord, and swings when you move it. */
export default function PlumbSlider({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue = min,
  onValueChange,
  format = String,
  cord = 38,
  swing = 1,
  gravity = 1,
  disabled = false,
  className,
  style
}: PlumbSliderProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const part = max > min ? Math.min(Math.max((current - min) / (max - min), 0), 1) : 0;

  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const string = useRef<SVGPathElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const body = useRef({ x: -1, speed: 0, angle: 0, spin: 0, width: 0 });

  useOnscreenFrame(root, (_, delta, still) => {
    if (!root.current || !fill.current || !thumb.current || !line.current || !string.current || !tag.current) return false;
    const width = root.current.clientWidth - THUMB;
    const goal = part * width;
    const b = body.current;
    if (b.x < 0 || still || b.width !== width) Object.assign(b, { x: goal, speed: 0, angle: 0, spin: 0, width });

    const steps = Math.max(1, Math.ceil(delta / 0.004));
    const dt = delta / steps;
    for (let i = 0; i < steps; i++) {
      const push = (goal - b.x) * 900 - b.speed * 52;
      b.speed += push * dt;
      b.x += b.speed * dt;
      // A pendulum whose pivot is being dragged sideways.
      const pull = (2600 * gravity * Math.sin(b.angle) + clamp(push, 14000) * swing * Math.cos(b.angle)) / cord;
      b.spin += (-pull - b.spin * 2.1) * dt;
      b.angle += b.spin * dt;
      if (Math.abs(b.angle) > 1.3) {
        b.angle = clamp(b.angle, 1.3);
        b.spin *= -0.25;
      }
    }

    const x = Math.min(Math.max(b.x, 0), width);
    fill.current.style.width = `${x + THUMB / 2}px`;
    thumb.current.style.transform = `translateX(${x}px)`;
    line.current.style.transform = `translateX(${x + THUMB / 2}px) rotate(${-b.angle}rad)`;
    string.current.setAttribute('d', `M20 0 Q${20 + clamp(b.spin * 0.9, 12)} ${cord * 0.55} 20 ${cord}`);
    tag.current.style.transform = `translateX(-50%) rotate(${clamp(b.spin * 0.035, 0.3)}rad)`;
    return Math.abs(goal - b.x) > 0.05 || Math.abs(b.speed) > 0.5 || Math.abs(b.angle) > 0.002 || Math.abs(b.spin) > 0.03;
  });

  return (
    <div ref={root} className={className} style={{ position: 'relative', height: THUMB + cord + 38, opacity: disabled ? 0.5 : 1, ...style }}>
      <span aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: THUMB / 2 - 3, height: 6, borderRadius: 6, background: 'var(--muted, #8883)' }} />
      <span ref={fill} aria-hidden style={{ position: 'absolute', left: 0, top: THUMB / 2 - 3, height: 6, borderRadius: 6, background: 'var(--primary, #4f8dff)' }} />
      <span ref={line} aria-hidden style={{ position: 'absolute', left: 0, top: THUMB / 2, width: 0, height: 0, transformOrigin: '0 0', pointerEvents: 'none' }}>
        <svg width="40" height={cord} style={{ position: 'absolute', left: -20, top: 0, overflow: 'visible' }}>
          <path ref={string} fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span
          ref={tag}
          style={{
            position: 'absolute',
            top: cord - 7,
            left: 0,
            transform: 'translateX(-50%)',
            transformOrigin: '50% 7px',
            padding: '15px 12px 7px',
            minWidth: 44,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            font: 'inherit',
            fontWeight: 600,
            fontSize: 14,
            lineHeight: 1.2,
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--primary-foreground, #fff)',
            // The hole the cord ties through.
            background: 'radial-gradient(circle at 50% 7px, transparent 2.6px, var(--primary, #4f8dff) 3.2px)',
            borderRadius: 'min(var(--radius, 10px), 14px)'
          }}
        >
          {format(current)}
        </span>
      </span>
      <span
        ref={thumb}
        aria-hidden
        data-plumb-thumb=""
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: THUMB,
          height: THUMB,
          boxSizing: 'border-box',
          borderRadius: '50%',
          background: 'var(--background, #fff)',
          border: '6px solid var(--primary, #4f8dff)'
        }}
      />
      <input
        type="range"
        aria-label={label}
        aria-valuetext={format(current)}
        min={min}
        max={max}
        step={step}
        value={current}
        disabled={disabled}
        onChange={event => {
          const next = event.currentTarget.valueAsNumber;
          setInner(next);
          onValueChange?.(next);
        }}
        onFocus={event => {
          if (event.currentTarget.matches(':focus-visible')) thumb.current!.style.outline = '2px solid var(--ring, var(--primary, #4f8dff))';
          thumb.current!.style.outlineOffset = '3px';
        }}
        onBlur={() => {
          thumb.current!.style.outline = '';
        }}
        style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: THUMB, margin: 0, opacity: 0, cursor: disabled ? 'not-allowed' : 'grab' }}
      />
    </div>
  );
}
