'use client';

import { useEffect, useMemo, useRef, type ComponentProps } from 'react';

export interface RollCallProps extends Omit<ComponentProps<'span'>, 'children' | 'color'> {
  children: string;
  /** Milliseconds between one letter and the next. */
  stagger?: number;
  /** Milliseconds one letter takes to roll over. */
  duration?: number;
  /** How far letters roll past their place, from 0 to 1. */
  overshoot?: number;
  /** Color of the letters that roll in. */
  color?: string;
  /** Holds the letters rolled over, or not, when you control it. */
  active?: boolean;
}

/** Link text whose letters roll over one by one, starting where your pointer came in. */
export default function RollCall({ children, stagger = 24, duration = 460, overshoot = 0.35, color = 'var(--primary, #4f8dff)', active, style, ...rest }: RollCallProps) {
  const root = useRef<HTMLSpanElement>(null);
  const row = useRef<HTMLSpanElement>(null);
  const letters = useMemo(() => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(children), part => part.segment), [children]);

  useEffect(() => {
    const roll = (on: boolean, x = 0, y = 0) => {
      const cells = [...row.current!.children] as HTMLElement[];
      const box = row.current!.getBoundingClientRect();
      const from = x ? cells.findIndex(cell => cell.getBoundingClientRect().right >= x) : 0;
      const start = from < 0 ? cells.length - 1 : from;
      // Letters roll the way the pointer is going: down when it comes in over the top.
      const way = y && y < box.top + box.height / 2 ? 100 : -100;
      cells.forEach((cell, i) => {
        cell.style.transitionDelay = `${Math.abs(i - start) * stagger}ms`;
        cell.style.transform = on ? `translateY(${way}%)` : 'none';
      });
    };
    if (active !== undefined) return roll(active);
    // The whole link or button around the text counts, not only the letters.
    const host = root.current!.closest<HTMLElement>('a, button, summary') ?? root.current!;
    const enter = (event: PointerEvent) => event.pointerType !== 'touch' && roll(true, event.clientX, event.clientY);
    const leave = (event: PointerEvent) => roll(false, event.clientX, event.clientY);
    const focus = () => host.matches(':focus-visible') && roll(true);
    const blur = () => roll(false);
    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('focus', focus);
    host.addEventListener('blur', blur);
    return () => {
      host.removeEventListener('pointerenter', enter);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('focus', focus);
      host.removeEventListener('blur', blur);
    };
  }, [active, stagger, letters]);

  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', lineHeight: 1.2, ...style }}>
      <style>{'@media (prefers-reduced-motion: reduce){[data-roll-call]>*{transition-duration:0s!important;transition-delay:0s!important}}'}</style>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{children}</span>
      <span ref={row} data-roll-call="" aria-hidden style={{ display: 'inline-block', clipPath: 'inset(0 -0.3em)' }}>
        {letters.map((letter, i) => (
          <span key={i} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'pre', transition: `transform ${duration}ms cubic-bezier(0.3, ${1 + overshoot}, 0.4, 1)` }}>
            {letter}
            {['bottom', 'top'].map(side => <span key={side} style={{ position: 'absolute', left: 0, [side]: '100%', color }}>{letter}</span>)}
          </span>
        ))}
      </span>
    </span>
  );
}
