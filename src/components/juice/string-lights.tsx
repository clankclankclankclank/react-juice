'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface StringLightsProps extends Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> {
  /** What is being rated, such as 'Your stay'. */
  label: string;
  /** Rating so far. 0 means not rated. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Only shows a rating. Fractions such as 4.3 light part of a bulb. */
  readOnly?: boolean;
  /** Number of bulbs. */
  bulbs?: number;
  /** Size of one bulb in pixels. */
  size?: number;
  /** How far the wire hangs down, from 0 to 1. */
  sag?: number;
  /** Color of the light. */
  color?: string;
  /** Sends the rating along with a form under this name. */
  name?: string;
  /** Reads out one choice, such as '4 out of 5'. */
  describe?: (value: number, bulbs: number) => string;
}

/** A star rating made of light bulbs on a wire. Each one you light sets the string swinging. */
export default function StringLights({
  label,
  value,
  defaultValue = 0,
  onValueChange,
  readOnly = false,
  bulbs = 5,
  size = 44,
  sag = 0.5,
  color = '#ffc24a',
  name,
  describe = (n, of) => `${n} out of ${of}`,
  style,
  ...rest
}: StringLightsProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const rated = value ?? inner;
  const [near, setNear] = useState(0);
  const lit = near || rated;
  const root = useRef<HTMLDivElement>(null);
  const wire = useRef<SVGPathElement>(null);
  const hung = useRef<(SVGGElement | null)[]>([]);
  const glows = useRef<(SVGGElement | null)[]>([]);
  const bodies = useRef<{ lean: number; leanSpeed: number; drop: number; dropSpeed: number; glow: number }[]>([]);
  const pointer = useRef(0);

  const pitch = size * 1.25;
  const width = pitch * bulbs;
  const dip = size * sag;
  const height = dip + size * 1.75;
  const hang = (i: number) => {
    const t = (i + 0.5) / bulbs;
    return { x: t * width, y: 5 + 4 * dip * t * (1 - t) };
  };
  const string = (drops: readonly number[]) => {
    const points = [{ x: 0, y: 4 }, ...Array.from({ length: bulbs }, (_, i) => ({ x: hang(i).x, y: hang(i).y + (drops[i] ?? 0) })), { x: width, y: 4 }];
    return points.slice(1).reduce((path, p, i) => {
      // Each stretch leaves a point along the line between its neighbours, so the wire never kinks.
      const from = points[i];
      const before = points[i - 1] ?? from;
      const after = points[i + 2] ?? p;
      return `${path}C${from.x + (p.x - before.x) / 6} ${from.y + (p.y - before.y) / 6} ${p.x - (after.x - from.x) / 6} ${p.y - (after.y - from.y) / 6} ${p.x} ${p.y}`;
    }, 'M0 4');
  };

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    let busy = false;
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    for (let i = 0; i < bulbs; i++) {
      const goal = Math.min(1, Math.max(0, lit - i));
      const b = (bodies.current[i] ??= { lean: 0, leanSpeed: 0, drop: 0, dropSpeed: 0, glow: goal });
      if (still) Object.assign(b, { lean: 0, leanSpeed: 0, drop: 0, dropSpeed: 0, glow: goal });
      for (let s = 0; s < parts; s++) {
        const [left, right] = [bodies.current[i - 1]?.drop ?? 0, bodies.current[i + 1]?.drop ?? 0];
        // Neighbours share the wire, so a knock travels along it.
        b.dropSpeed += ((left + right - 2 * b.drop) * 90 - b.drop * 60 - b.dropSpeed * 4) * dt;
        b.drop += b.dropSpeed * dt;
        b.leanSpeed += (-b.lean * 70 - b.leanSpeed * 2.4) * dt;
        b.lean += b.leanSpeed * dt;
      }
      // A filament warms up faster than it cools.
      b.glow += (goal - b.glow) * (1 - Math.exp(-delta * (goal > b.glow ? 16 : 7)));
      const at = hang(i);
      hung.current[i]?.setAttribute('transform', `translate(${at.x} ${at.y + b.drop}) rotate(${b.lean})`);
      const glow = glows.current[i];
      if (glow) glow.style.opacity = String(readOnly ? 1 : b.glow);
      busy ||= Math.abs(goal - b.glow) > 0.004 || Math.abs(b.lean) > 0.05 || Math.abs(b.leanSpeed) > 0.4 || Math.abs(b.drop) > 0.04 || Math.abs(b.dropSpeed) > 0.4;
    }
    wire.current?.setAttribute('d', string(bodies.current.map(b => b.drop)));
    return busy;
  });

  const knock = (i: number, force: number) => {
    const b = bodies.current[i];
    if (!b) return;
    b.dropSpeed += force;
    b.leanSpeed += (i % 2 ? 1 : -1) * force * 0.9;
    wake();
  };
  const pick = (n: number) => {
    setInner(n);
    onValueChange?.(n);
    knock(n - 1, size * 2.4);
  };

  const s = size / 44;
  const glass = 'M-6 11C-6 17 -13 20 -13 29A13 13 0 0 0 13 29C13 20 6 17 6 11Z';
  return (
    <div
      {...rest}
      ref={root}
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={readOnly ? `${label}: ${describe(rated, bulbs)}` : label}
      onPointerLeave={() => setNear(0)}
      style={{ position: 'relative', display: 'inline-block', width, maxWidth: '100%', ...style }}
    >
      <svg aria-hidden viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${id}h`}><stop stopColor={color} stopOpacity="0.55" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
          {readOnly && Array.from({ length: bulbs }, (_bulb, i) => <clipPath key={i} id={`${id}c${i}`}><rect x="-14" y="-40" width={28 * Math.min(1, Math.max(0, rated - i))} height="120" /></clipPath>)}
        </defs>
        <path ref={wire} d={string([])} fill="none" stroke="var(--muted-foreground, #888)" strokeWidth={2.2 * s} strokeLinecap="round" />
        {Array.from({ length: bulbs }, (_bulb, i) => (
          <g key={i} ref={element => { hung.current[i] = element; }} transform={`translate(${hang(i).x} ${hang(i).y})`}>
            <g transform={`scale(${s})`}>
              <path d={glass} fill="var(--muted, #8884)" />
              <path d="M-3.5 13L-4 24 0 20 4 24 3.5 13" fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="1.4" strokeLinejoin="round" />
              <g ref={element => { glows.current[i] = element; }} clipPath={readOnly ? `url(#${id}c${i})` : undefined} style={{ opacity: readOnly || lit > i ? 1 : 0 }}>
                {!readOnly && <circle cy="28" r="34" fill={`url(#${id}h)`} />}
                <path d={glass} fill={color} />
                <ellipse cx="0" cy="26" rx="7" ry="9" fill="#fff" opacity="0.65" />
              </g>
              <rect x="-7" y="-2" width="14" height="14" rx="3" fill="var(--foreground, #222)" />
              <path d="M-7 3.5h14M-7 7.5h14" stroke="var(--background, #fff)" strokeWidth="1.2" opacity="0.5" />
            </g>
          </g>
        ))}
      </svg>
      {!readOnly && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
          {Array.from({ length: bulbs }, (_bulb, i) => (
            <input
              key={i}
              type="radio"
              name={name ?? id}
              value={i + 1}
              aria-label={describe(i + 1, bulbs)}
              checked={rated === i + 1}
              onChange={() => pick(i + 1)}
              onPointerEnter={event => {
                if (event.pointerType !== 'mouse') return;
                setNear(i + 1);
                knock(i, Math.min(size, Math.abs(event.clientX - pointer.current)) * 0.7);
                pointer.current = event.clientX;
              }}
              style={{ flex: 1, minWidth: 0, height: '100%', margin: 0, appearance: 'none', background: 'none', borderRadius: 'var(--radius, 10px)', cursor: 'pointer' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
