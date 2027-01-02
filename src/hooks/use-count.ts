import { useLayoutEffect, useRef } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

/** Counts to `value` whenever it changes. Put the ref on an element whose only child is `format(value)`. */
export function useCount<T extends HTMLElement = HTMLSpanElement>(value: number, format: (value: number) => string, seconds = 0.5) {
  const ref = useRef<T>(null);
  const count = useRef({ from: value, shown: value, goal: value, progress: 1 });

  // React has just written the final number. Put the old one back before anyone sees it.
  useLayoutEffect(() => {
    const c = count.current;
    if (c.goal !== value) Object.assign(c, { from: c.shown, goal: value, progress: 0 });
    if (c.progress < 1 && ref.current) ref.current.textContent = format(c.shown);
  });
  useOnscreenFrame(ref, (_, delta, still) => {
    const c = count.current;
    if (c.progress >= 1) return false;
    c.progress = still ? 1 : Math.min(1, c.progress + delta / Math.max(seconds, 0.01));
    c.shown = c.progress === 1 ? c.goal : c.goal + (c.from - c.goal) * (1 - c.progress) ** 3;
    ref.current!.textContent = format(c.shown);
    return c.progress < 1;
  });
  return ref;
}
