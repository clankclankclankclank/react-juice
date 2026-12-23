'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, type ComponentProps } from 'react';
export default function TypeBuoy({
  children,
  speed = 1,
  strength = 1,
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & { children: string; speed?: number; strength?: number }) {
  const root = useRef<HTMLSpanElement>(null),
    hover = useRef(-1),
    time = useRef(0);
  useOnscreenFrame(root, (_, dt, still) => {
    time.current += dt * speed;
    const letters = root.current!.querySelectorAll('span[data-glyph]');
    letters.forEach((el, i) => {
      const s = (el as HTMLElement).style;
      const phase = hover.current < 0 ? time.current * 3 - i * 0.78 : (hover.current - i) * 1.4;
      const k = still ? 0 : strength * (hover.current < 0 ? ((1 + Math.cos(phase)) / 2) ** 3 : Math.exp(-(phase ** 2)));
      s.transform = 'translateY(' + -0.26 * k + 'em) rotate(' + Math.sin(phase) * k * 24 + 'deg)';
    });
    return !still;
  });
  return (
    <span {...props} ref={root}>
      {Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(children), ({ segment }, i) => (
        <span
          key={i}
          data-glyph=""
          onPointerEnter={() => (hover.current = i)}
          onPointerLeave={() => (hover.current = -1)}
          style={{ display: 'inline-block', whiteSpace: 'pre' }}
        >
          {segment}
        </span>
      ))}
    </span>
  );
}
