'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LouverImage {
  src: string;
  /** Describes the picture for people who can't see it. */
  alt: string;
}

export interface LouverCompareProps {
  before: LouverImage;
  after: LouverImage;
  /** Name read out by screen readers. */
  label: string;
  /** Number of slats. */
  slats?: number;
  /** How many slats turn at the same time. */
  spread?: number;
  /** How much of the second picture shows, from 0 to 100, when you control it. */
  value?: number;
  /** Starting amount, when you don't. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Follows the pointer without pressing. */
  follow?: boolean;
  className?: string;
  style?: CSSProperties;
}

const face: CSSProperties = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

/** A before and after picture on the two sides of a blind. Drag across to turn the slats over. */
export default function LouverCompare({
  before,
  after,
  label,
  slats = 16,
  spread = 7,
  value,
  defaultValue = 50,
  onValueChange,
  follow = false,
  className,
  style
}: LouverCompareProps) {
  const [inner, setInner] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const current = Math.min(100, Math.max(0, value ?? inner));
  const count = Math.max(2, Math.round(slats));
  const root = useRef<HTMLDivElement>(null);
  const blind = useRef<HTMLDivElement>(null);
  const motion = useRef({ at: -1, speed: 0 });

  useOnscreenFrame(root, (_, delta, still) => {
    if (!blind.current) return false;
    const m = motion.current;
    if (m.at < 0 || still) Object.assign(m, { at: current, speed: 0 });
    const steps = Math.max(1, Math.ceil(delta / 0.008));
    for (let i = 0; i < steps; i++) {
      m.speed += ((current - m.at) * 170 - m.speed * 21) * (delta / steps);
      m.at += m.speed * (delta / steps);
    }
    const wide = Math.max(spread, 0.5);
    const edge = (m.at / 100) * (count + wide);
    Array.from(blind.current.children as HTMLCollectionOf<HTMLElement>).forEach((slat, i) => {
      const turn = Math.min(1, Math.max(0, (edge - i) / wide));
      const angle = turn * turn * (3 - 2 * turn) * 180;
      const flat = angle === 0 || angle === 180;
      slat.style.transform = flat && !angle ? '' : `perspective(700px) rotateY(${angle.toFixed(2)}deg)`;
      // Slats darken as they turn away and flash as they face the light.
      const tilt = Math.sin((angle * Math.PI) / 180);
      const glint = Math.exp(-(((angle - 38) / 13) ** 2)) * 0.32;
      slat.style.setProperty('--shade', flat ? '0' : (tilt * 0.62).toFixed(3));
      slat.style.setProperty('--glint', flat ? '0' : glint.toFixed(3));
    });
    return Math.abs(current - m.at) > 0.02 || Math.abs(m.speed) > 0.05;
  });

  const change = (next: number) => {
    setInner(next);
    onValueChange?.(next);
  };
  const hover = (event: PointerEvent<HTMLInputElement>) => {
    if (!follow || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    change(Math.round(((event.clientX - box.left) / box.width) * 100));
  };

  return (
    <div
      ref={root}
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 'var(--radius, 10px)',
        background: 'color-mix(in srgb, var(--foreground, CanvasText) 12%, #000)',
        outline: focused ? '2px solid var(--ring, var(--primary, #4f8dff))' : undefined,
        outlineOffset: 3,
        ...style
      }}
    >
      {/* The first picture sets the size. Both stay in the page for screen readers and saving. */}
      <img src={before.src} alt={before.alt} draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', opacity: 0 }} />
      <img src={after.src} alt={after.alt} draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0 }} />
      <div ref={blind} aria-hidden style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: count }, (_, i) => {
          const print = (src: string): CSSProperties => ({
            ...face,
            backgroundImage: `linear-gradient(rgb(255 255 255 / var(--glint, 0)), rgb(255 255 255 / var(--glint, 0))), linear-gradient(rgb(0 0 0 / var(--shade, 0)), rgb(0 0 0 / var(--shade, 0))), url("${src}")`,
            backgroundSize: `auto, auto, ${count * 100}% 100%`,
            backgroundPosition: `0 0, 0 0, ${(i / (count - 1)) * 100}% 0`
          });
          return (
            // Slats overlap by half a pixel, so no gaps show while they are flat.
            <div key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i / count) * 100}%`, width: `calc(${100 / count}% + 0.5px)`, transformStyle: 'preserve-3d' }}>
              <div style={print(before.src)} />
              <div style={{ ...print(after.src), transform: 'rotateY(180deg)' }} />
            </div>
          );
        })}
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={current}
        aria-label={label}
        aria-valuetext={`${Math.round(current)}% turned over`}
        onChange={event => change(event.currentTarget.valueAsNumber)}
        onPointerMove={hover}
        onFocus={event => setFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'ew-resize', touchAction: 'pan-y' }}
      />
    </div>
  );
}
