'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, type ComponentProps } from 'react';
export default function ElasticType({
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
      s.transformOrigin = 'center 85%';
      s.transform = 'scale(' + (1 - 0.28 * k) + ',' + (1 + 0.38 * k) + ')';
      s.color = 'color-mix(in srgb,currentColor,var(--primary,#507aff) ' + k * 100 + '%)';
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
