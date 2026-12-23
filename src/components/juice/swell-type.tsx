'use client';
import { useMemo, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SwellTypeProps extends Omit<ComponentProps<'span'>, 'children'> {
  children: string;
  /** Height of the wave, as a share of the font size. */
  swell?: number;
  /** How many waves fit across ten characters. */
  waves?: number;
  speed?: number;
  /** Colors that run through the letters, in order. */
  colors?: string[];
  /** Lets the pointer lift the letters near it. */
  interactive?: boolean;
}

/** Letters ride a wave while one band of color runs through all of them. */
export default function SwellType({
  children,
  swell = 0.05,
  waves = 1,
  speed = 1,
  colors = ['var(--foreground, CanvasText)', '#9684ff', '#ff96c8', '#ffb07a'],
  interactive = true,
  style,
  onPointerMove,
  onPointerLeave,
  ...props
}: SwellTypeProps) {
  const row = useRef<HTMLSpanElement>(null);
  const state = useRef({ time: 0, x: 0, over: false, lift: 0 });
  const letters = useMemo(
    () => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(children), part => part.segment),
    [children]
  );

  const wake = useOnscreenFrame(row, (_, dt, still) => {
    const line = row.current!;
    const s = state.current;
    if (!still) s.time += dt * speed;
    s.lift += ((s.over ? 1 : 0) - s.lift) * (1 - Math.exp(-7 * dt));
    const em = parseFloat(getComputedStyle(line).fontSize);
    // The band is wider than the text, so you see a part of it pass by, never all of it at once.
    const band = line.offsetWidth * 1.7;
    const spots = Array.from(line.children, node => ({ s: (node as HTMLElement).style, x: (node as HTMLElement).offsetLeft, w: (node as HTMLElement).offsetWidth }));
    spots.forEach(({ s: css, x, w }) => {
      const at = x + w / 2;
      const phase = (at / em) * waves * 1.35 - s.time * 1.5;
      const near = still ? 0 : s.lift * Math.exp(-(((at - s.x) / (em * 0.75)) ** 2));
      const rise = still ? 0 : Math.sin(phase) * swell;
      const lean = still ? 0 : Math.cos(phase) * swell * 38;
      css.transform = `translateY(${-(rise + near * 0.13)}em) rotate(${-lean}deg) scale(${1 + near * 0.07})`;
      css.backgroundSize = `${band}px 100%`;
      css.backgroundPositionX = `${(still ? 0 : s.time * em * 0.55) - x}px`;
    });
    return !still;
  });

  return (
    <span
      {...props}
      style={{ display: 'inline-block', whiteSpace: 'nowrap', ...style }}
      onPointerMove={event => {
        const s = state.current;
        s.x = event.clientX - row.current!.getBoundingClientRect().left;
        s.over = interactive;
        wake();
        onPointerMove?.(event);
      }}
      onPointerLeave={event => {
        state.current.over = false;
        onPointerLeave?.(event);
      }}
    >
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{children}</span>
      <span ref={row} aria-hidden style={{ position: 'relative', display: 'inline-block' }}>
        {letters.map((letter, i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              whiteSpace: 'pre',
              // Room for italics that lean out of their own box. Without it the color stops short.
              padding: '.16em .18em',
              margin: '-.16em -.18em',
              backgroundImage: `linear-gradient(100deg, ${[...colors, colors[0]].join(', ')})`,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              willChange: 'transform'
            }}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  );
}
