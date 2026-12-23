import { useCallback, useEffect, useRef, type RefObject } from 'react';

/** Draws one frame. Return true to keep animating, false to sleep until something changes. */
export type DrawFrame = (time: number, delta: number, reducedMotion: boolean) => boolean;

/**
 * Runs `draw` only while the element is on screen. It sleeps when `draw` returns false and wakes on
 * re-render, resize, a theme change on <html>, or a call to the returned function.
 * With reduced motion turned on, each wake draws a single still frame.
 */
export function useOnscreenFrame(ref: RefObject<HTMLElement | null>, draw: DrawFrame) {
  const latest = useRef(draw);
  const start = useRef(() => {});

  useEffect(() => {
    latest.current = draw;
    start.current();
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let visible = false;

    const tick = (now: number) => {
      frame = 0;
      // A ref can detach before React runs passive effect cleanup.
      if (!visible || !ref.current) return;
      const delta = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      const more = latest.current(now / 1000, delta, reduced.matches);
      if (more && !reduced.matches && !frame) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    start.current = wake;

    const onscreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    const resize = new ResizeObserver(wake);
    const theme = new MutationObserver(wake);
    onscreen.observe(element);
    resize.observe(element);
    theme.observe(document.documentElement, { attributes: true });
    reduced.addEventListener('change', wake);

    return () => {
      cancelAnimationFrame(frame);
      onscreen.disconnect();
      resize.disconnect();
      theme.disconnect();
      reduced.removeEventListener('change', wake);
      start.current = () => {};
    };
  }, [ref]);

  return useCallback(() => start.current(), []);
}
