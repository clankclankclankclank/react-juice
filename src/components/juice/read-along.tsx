'use client';

import { useEffect, useMemo, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ReadAlongProps extends Omit<ComponentProps<'p'>, 'children'> {
  children: string;
  /** How far the ink has run, from 0 to 1. Leave it out to follow the scroll position. */
  progress?: number;
  /** Where on the screen the first line starts to fill. 0 is the top, 1 is the bottom. */
  start?: number;
  /** Where on the screen the last line is full. */
  end?: number;
  /** Length of the warm edge in front of the ink, in pixels. */
  edge?: number;
  /** How visible the text is before the ink gets there, from 0 to 1. */
  ghost?: number;
  /** How closely the ink follows, from 0 to 1. Lower values trail behind. */
  pace?: number;
  /** Color of the edge. */
  hot?: string;
}

const scroller = (element: HTMLElement) => {
  for (let up = element.parentElement; up && up !== document.body && up !== document.documentElement; up = up.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up;
  }
  return null;
};

/** A paragraph that inks itself in, line after line, as people scroll to it. */
export default function ReadAlong({ children, progress, start = 0.85, end = 0.45, edge = 130, ghost = 0.2, pace = 0.6, hot = 'var(--primary, #4f8dff)', style, ...rest }: ReadAlongProps) {
  const root = useRef<HTMLParagraphElement>(null);
  const words = useMemo(() => children.trim().split(/\s+/), [children]);
  const state = useRef({ at: -1, key: '', places: [] as { from: number; wide: number; shown: number }[], length: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const s = state.current;
    const box = root.current!;
    const spans = [...box.children] as HTMLElement[];
    const key = `${box.offsetWidth} ${box.offsetHeight} ${children}`;
    if (s.key !== key) {
      // Lays all lines end to end, so the ink runs off one line and onto the next.
      let run = 0;
      let line = { top: -1, left: 0, right: 0 };
      s.places = spans.map(span => {
        if (span.offsetTop > line.top + span.offsetHeight / 2) {
          run += line.right - line.left;
          line = { top: span.offsetTop, left: span.offsetLeft, right: 0 };
        }
        line.right = span.offsetLeft + span.offsetWidth;
        return { from: run + span.offsetLeft - line.left, wide: span.offsetWidth, shown: NaN };
      });
      s.length = run + line.right - line.left;
      s.key = key;
    }
    let goal = progress;
    if (goal === undefined) {
      const inside = scroller(box);
      const frame = inside?.getBoundingClientRect() ?? { top: 0, height: innerHeight };
      const text = box.getBoundingClientRect();
      goal = (start * frame.height - (text.top - frame.top)) / Math.max(1, (start - end) * frame.height + text.height);
    }
    goal = Math.max(0, Math.min(1, goal));
    if (s.at < 0 || still) s.at = goal;
    s.at += (goal - s.at) * (1 - Math.exp(-delta * (3 + pace * 17)));
    const busy = Math.abs(goal - s.at) > 0.0005;
    if (!busy) s.at = goal;
    const front = s.at * (s.length + edge);
    s.places.forEach((place, i) => {
      const x = Math.round(Math.max(0, Math.min(place.wide + edge, front - place.from)) * 2) / 2;
      if (x === place.shown) return;
      place.shown = x;
      spans[i].style.setProperty('--ink', `${x}px`);
    });
    return busy;
  });

  useEffect(() => {
    if (progress !== undefined) return;
    // Capture also hears scrolling inside a panel, which doesn't bubble.
    const options = { capture: true, passive: true };
    document.addEventListener('scroll', wake, options);
    return () => document.removeEventListener('scroll', wake, options);
  }, [progress, wake]);

  const pale = `color-mix(in srgb, var(--foreground, CanvasText) ${ghost * 100}%, transparent)`;
  return (
    <p {...rest} ref={root} style={{ position: 'relative', margin: 0, ...style }}>
      {words.map((word, i) => (
        <span
          key={i}
          style={{
            backgroundImage: `linear-gradient(90deg, var(--foreground, CanvasText) calc(var(--ink, 0px) - ${edge}px), ${hot} calc(var(--ink, 0px) - ${edge * 0.45}px), ${pale} var(--ink, 0px))`,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            // Room for letters that reach out of their line.
            padding: '0.12em 0'
          }}
        >
          {word}{i < words.length - 1 && ' '}
        </span>
      ))}
    </p>
  );
}
