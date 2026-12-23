'use client';
import { useRef, useMemo, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
export default function InkGauge({
  children,
  speed = 1,
  amount = 1,
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & { children: string; speed?: number; amount?: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    pointer = useRef(-1),
    clock = useRef(0),
    focus = useRef(0);
  const letters = useMemo(
    () => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(children), (p) => p.segment),
    [children]
  );
  useOnscreenFrame(ref, (_, dt, still) => {
    clock.current += dt * speed;
    const target =
      pointer.current < 0 ? (letters.length - 1) * (0.5 - 0.5 * Math.cos(clock.current * 1.85)) : pointer.current;
    focus.current += (target - focus.current) * (1 - Math.exp(-15 * dt));
    Array.from(ref.current!.children).forEach((node, i) => {
      const el = node as HTMLElement,
        s = el.style;
      const weight = still ? 0 : Math.exp(-0.56 * (i - focus.current) ** 2);

      const level = still ? 1 : 1 - amount * (1 - weight);
      s.background =
        'linear-gradient(0deg,var(--primary,#527cff) ' + level * 100 + '%,transparent ' + (level * 100 + 1) + '%)';
      s.backgroundClip = 'text';
      s.webkitTextFillColor = still ? 'currentColor' : 'transparent';
      s.webkitTextStroke = '.014em currentColor';
    });
    return !still;
  });
  return (
    <span {...props} ref={ref} aria-label={children}>
      {letters.map((letter, i) => (
        <span
          aria-hidden
          key={i}
          onPointerEnter={() => (pointer.current = i)}
          onPointerLeave={() => (pointer.current = -1)}
          style={{ position: 'relative', display: 'inline-grid', whiteSpace: 'pre', verticalAlign: 'baseline' }}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}
