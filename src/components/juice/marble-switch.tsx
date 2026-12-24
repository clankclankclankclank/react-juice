'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface MarbleSwitchProps extends Omit<ComponentProps<'input'>, 'size' | 'type' | 'color'> {
  /** Text next to the switch. Use aria-label instead when there is no room for it. */
  label?: string;
  onCheckedChange?: (checked: boolean) => void;
  /** Height of the switch in pixels. */
  size?: number;
  /** How far the track tips, in degrees. */
  tilt?: number;
  /** How much the marble bounces off the ends, from 0 to 1. */
  bounce?: number;
  /** Color of the track when it is on. */
  color?: string;
}

/** A switch that tips like a seesaw, so the glass marble inside rolls to the other end. */
export default function MarbleSwitch({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  size = 34,
  tilt = 13,
  bounce = 0.42,
  color = 'var(--primary, #4f8dff)',
  disabled,
  className,
  style,
  ...rest
}: MarbleSwitchProps) {
  const [inner, setInner] = useState(defaultChecked);
  const [focused, setFocused] = useState(false);
  const on = checked ?? inner;
  const id = useId();
  const root = useRef<HTMLLabelElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const marble = useRef<HTMLSpanElement>(null);
  const swirl = useRef<SVGGElement>(null);
  const width = size * 1.95;
  const pad = Math.max(2, size * 0.09);
  const ball = size - pad * 2;
  const run = width - size;
  const state = useRef({ x: on ? 1 : 0, speed: 0, angle: 0, turn: 0 });

  useOnscreenFrame(root, (_, delta, still) => {
    const s = state.current;
    const goal = on ? 1 : 0;
    const side = on ? 1 : -1;
    let busy = false;
    if (still) Object.assign(s, { x: goal, speed: 0, angle: 0, turn: 0 });
    else {
      const steps = Math.max(1, Math.ceil(delta / 0.004));
      const dt = delta / steps;
      for (let i = 0; i < steps; i++) {
        const home = Math.abs(goal - s.x) < 0.01 && Math.abs(s.speed) < 0.25;
        // The track tips toward the new side and only levels out once the marble has come to rest.
        s.turn += ((home ? 0 : side * tilt) - s.angle) * 420 * dt - s.turn * 27 * dt;
        s.angle += s.turn * dt;
        if (home) {
          s.x = goal;
          s.speed = 0;
        } else {
          s.speed += (s.angle * 3.1 - s.speed * 1.1) * dt;
          s.x += s.speed * dt;
          if (s.x < 0 || s.x > 1) {
            s.x = s.x < 0 ? 0 : 1;
            s.speed *= -bounce;
          }
        }
        busy = !home || Math.abs(s.angle) > 0.05 || Math.abs(s.turn) > 0.5;
      }
      if (!busy) s.angle = s.turn = 0;
    }
    const at = s.x * run;
    track.current!.style.transform = `rotate(${s.angle}deg)`;
    marble.current!.style.transform = `translateX(${at}px)`;
    fill.current!.style.clipPath = `inset(0 ${run - at}px 0 0 round ${size}px)`;
    fill.current!.style.opacity = String(Math.min(1, s.x * 3));
    // Rolling without slipping: the marble turns by the distance it covers.
    swirl.current!.style.transform = `rotate(${(at / (ball / 2)) * 57.3}deg)`;
    return busy;
  });

  return (
    <label ref={root} htmlFor={id} className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.4, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, ...style }}>
      <span ref={track} style={{ position: 'relative', flex: 'none', width, height: size, borderRadius: size, background: 'var(--muted, #8885)', boxShadow: 'inset 0 2px 5px #0007, inset 0 -1px 0 #fff2', outline: focused ? '2px solid var(--ring, var(--primary, #4f8dff))' : 'none', outlineOffset: 3 }}>
        <input
          {...rest}
          id={id}
          type="checkbox"
          role="switch"
          checked={on}
          disabled={disabled}
          onChange={event => {
            setInner(event.currentTarget.checked);
            onCheckedChange?.(event.currentTarget.checked);
            onChange?.(event);
          }}
          onFocus={event => {
            setFocused(event.currentTarget.matches(':focus-visible'));
            rest.onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'inherit' }}
        />
        <span ref={fill} aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: size, background: color, boxShadow: 'inset 0 2px 5px #0005, inset 0 -1px 0 #fff4', opacity: 0, pointerEvents: 'none' }} />
        <span ref={marble} aria-hidden style={{ position: 'absolute', left: pad, top: pad, width: ball, height: ball, borderRadius: '50%', boxShadow: '0 2px 5px #0008', pointerEvents: 'none' }}>
          <svg viewBox="-20 -20 40 40" width={ball} height={ball} style={{ display: 'block' }}>
            <defs>
              <radialGradient id={`${id}g`} cx="0.36" cy="0.3" r="0.8">
                <stop stopColor="#fff" />
                <stop offset="0.45" stopColor="#e9f1f6" />
                <stop offset="0.8" stopColor="#a9bccb" />
                <stop offset="1" stopColor="#667a8c" />
              </radialGradient>
              <radialGradient id={`${id}s`} cx="0.42" cy="0.36" r="0.66">
                <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#0b1a2a" stopOpacity="0.55" />
              </radialGradient>
            </defs>
            <circle r="20" fill={`url(#${id}g)`} />
            <g ref={swirl}>
              <path d="M-15 -4C-7 -14 3 -5 0 0S7 14 15 4C9 9 6 4 5 0S-4 -11 -15 -4Z" fill="#ff6a2b" />
              <path d="M-14 6C-8 11 -2 7 -1 2S4 -9 13 -7C6 -13 -2 -8 -3 -1S-9 8 -14 6Z" fill="#1f8fe0" />
              <path d="M-4 -16C1 -11 0 -4 0 0S0 11 5 15C-1 13 -3 6 -2 0S-1 -11 -4 -16Z" fill="#ffd23f" opacity="0.9" />
            </g>
            <circle r="20" fill={`url(#${id}s)`} />
            <ellipse cx="-7" cy="-10" rx="6" ry="3.6" transform="rotate(-32 -7 -10)" fill="#fff" opacity="0.92" />
            <path d="M6 14A15.5 15.5 0 0 0 14 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
          </svg>
        </span>
      </span>
      {label}
    </label>
  );
}
