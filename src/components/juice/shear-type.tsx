'use client';

import { useEffect, useLayoutEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ShearTypeProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** How many strips the text is cut into. */
  slices?: number;
  /** How far the pointer drags the strips along. 0 ignores it. */
  push?: number;
  /** How much each strip pulls on the ones next to it, from 0 to 1. */
  cling?: number;
  /** How springy the strips are, from 0 to 1. */
  spring?: number;
  /** Color of the strips while they are out of place. */
  tint?: string;
  /** Slides the strips into place the first time they are seen. */
  enter?: boolean;
}

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A headline cut into strips that slide into line. Brush across it and it shears like a deck of cards. */
export default function ShearType({ children, slices = 9, push = 1, cling = 0.5, spring = 0.55, tint = 'var(--primary, #4f8dff)', enter = true, style, onPointerMove, ...rest }: ShearTypeProps) {
  const root = useRef<HTMLSpanElement>(null);
  const stack = useRef<HTMLSpanElement>(null);
  const count = Math.max(1, Math.round(slices));
  const state = useRef({ at: [] as number[], speed: [] as number[], show: [] as number[], entered: !enter, x: 0 });

  useBeforePaint(() => {
    if (state.current.entered || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const strip of stack.current!.children) (strip as HTMLElement).style.opacity = '0';
  }, []);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const s = state.current;
    const em = parseFloat(getComputedStyle(root.current!).fontSize);
    if (s.at.length !== count) {
      const start = !s.entered && !still;
      s.at = Array.from({ length: count }, (_, i) => (start ? (i % 2 ? 1 : -1) * em * (1.1 + ((i * 7) % 5) * 0.32) : 0));
      s.speed = Array(count).fill(0);
      s.show = Array(count).fill(start ? 0 : 1);
      s.entered = true;
    }
    if (still) {
      s.at.fill(0);
      s.show.fill(1);
    }
    const steps = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / steps;
    let busy = false;
    for (let n = 0; n < steps && !still; n++) {
      const before = [...s.at];
      for (let i = 0; i < count; i++) {
        // The outer strips only have one neighbor to hold on to.
        const near = (before[i - 1] ?? before[i]) + (before[i + 1] ?? before[i]) - 2 * before[i];
        s.speed[i] += (-before[i] * 150 + near * 260 * cling - s.speed[i] * (24 - 17 * spring)) * dt;
        s.at[i] += s.speed[i] * dt;
      }
    }
    [...stack.current!.children].forEach((child, i) => {
      const css = (child as HTMLElement).style;
      if (!still) s.show[i] = Math.min(1, s.show[i] + delta * 5);
      const moving = Math.abs(s.at[i]) > 0.1 || Math.abs(s.speed[i]) > 2;
      if (!moving) s.at[i] = s.speed[i] = 0;
      busy ||= moving || s.show[i] < 1;
      css.transform = `translateX(${s.at[i].toFixed(2)}px)`;
      css.opacity = String(s.show[i]);
      css.color = `color-mix(in oklab, ${tint} ${Math.round(Math.min(1, Math.abs(s.at[i]) / (em * 0.42)) * 100)}%, currentColor)`;
    });
    return busy;
  });

  return (
    <span
      {...rest}
      ref={root}
      onPointerMove={event => {
        const s = state.current;
        const box = event.currentTarget.getBoundingClientRect();
        // The first event after coming in only sets the place to measure from.
        const moved = Math.abs(event.clientX - s.x) < box.width * 0.4 ? event.clientX - s.x : 0;
        const row = ((event.clientY - box.top) / box.height) * count - 0.5;
        const most = box.height * 0.9;
        s.x = event.clientX;
        s.at.forEach((x, i) => (s.at[i] = Math.max(-most, Math.min(most, x + moved * push * 0.75 * Math.exp(-(((i - row) / Math.max(0.8, count * 0.13)) ** 2))))));
        wake();
        onPointerMove?.(event);
      }}
      style={{ position: 'relative', display: 'inline-block', ...style }}
    >
      {/* The real text holds the space and can be selected. */}
      <span style={{ color: 'transparent' }}>{children}</span>
      <span ref={stack} aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', userSelect: 'none' }}>
        {Array.from({ length: count }, (_, i) => {
          // Strips overlap by a hair, so no gap shows while they are lined up.
          const top = i ? `calc(${(i / count) * 100}% - 0.4px)` : '-30%';
          const bottom = i < count - 1 ? `${(1 - (i + 1) / count) * 100}%` : '-30%';
          return <span key={i} style={{ position: 'absolute', inset: 0, clipPath: `inset(${top} -100vw ${bottom})`, willChange: 'transform' }}>{children}</span>;
        })}
      </span>
    </span>
  );
}
