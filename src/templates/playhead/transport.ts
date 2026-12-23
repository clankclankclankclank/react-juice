import { createContext, useContext, useEffect, useRef, useState, type RefObject } from 'react';
import { CLIPS } from './data';

/** Scroll distance that equals one second. */
const PIXELS = 118;
export const FPS = 24;
export const TOTAL = CLIPS.reduce((sum, clip) => sum + clip.seconds, 0);
export const STARTS = CLIPS.map((_, i) => CLIPS.slice(0, i).reduce((sum, clip) => sum + clip.seconds, 0));
export const LENGTH = TOTAL * PIXELS;
/** Half the length of a transition. */
export const HALF = 0.5;

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const ease = (value: number, from = 0, to = 1) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Listener = (time: number) => void;
export interface Transport {
  subscribe(listener: Listener): () => void;
  seek(time: number, smooth?: boolean): void;
  /** 0 pauses. Negative speeds run backwards. */
  shuttle(speed: number): void;
}

/** The scroll position is the clock, so the scrollbar, the playhead and the play button can never disagree. */
export function useTransport(root: RefObject<HTMLElement | null>) {
  const [speed, setSpeed] = useState(0);
  const [transport] = useState(() => {
    const listeners = new Set<Listener>();
    let time = 0;
    let rate = 0;
    let frame = 0;
    let last = 0;
    const top = () => (root.current?.getBoundingClientRect().top ?? 0) + scrollY;
    const scrolled = () => clamp((scrollY - top()) / PIXELS, 0, TOTAL);
    const emit = () => listeners.forEach(listener => listener(time));

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (rate) {
        time = clamp(time + rate * dt, 0, TOTAL);
        scrollTo(0, top() + time * PIXELS);
        if (time === 0 || time === TOTAL) shuttle(0);
      } else {
        const goal = scrolled();
        const gap = goal - time;
        // A wheel moves in steps. Easing toward it makes the picture glide between them.
        time = reduced() || Math.abs(gap) < 0.002 ? goal : time + gap * (1 - Math.exp(-13 * dt));
      }
      emit();
      if (rate || time !== scrolled()) wake();
    };
    const wake = () => {
      if (frame) return;
      if (!rate) last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    };
    const shuttle = (next: number) => {
      if (next > 0 && time >= TOTAL - 0.05) time = 0;
      rate = next;
      last = performance.now();
      setSpeed(next);
      wake();
    };
    const api: Transport = {
      subscribe(listener) {
        listeners.add(listener);
        listener(time);
        return () => void listeners.delete(listener);
      },
      seek(next, smooth = false) {
        if (rate) shuttle(0);
        scrollTo({ top: top() + clamp(next, 0, TOTAL) * PIXELS, behavior: 'instant' });
        if (!smooth) time = clamp(next, 0, TOTAL);
        wake();
      },
      shuttle
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    return { api, wake, stop, pause: () => rate && shuttle(0) };
  });

  useEffect(() => {
    const { wake, pause, stop } = transport;
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    addEventListener('wheel', pause, { passive: true });
    addEventListener('touchmove', pause, { passive: true });
    wake();
    return () => {
      stop();
      removeEventListener('scroll', wake);
      removeEventListener('resize', wake);
      removeEventListener('wheel', pause);
      removeEventListener('touchmove', pause);
    };
  }, [transport]);

  return { transport: transport.api, speed };
}

export const TransportContext = createContext<Transport | null>(null);
/** The clip being drawn, by its place on the timeline. */
export const ClipContext = createContext(0);

/** Calls `draw` with this clip's progress from 0 to 1 whenever the clip is on the stage and time moves. */
export function useProgress(draw: (progress: number, time: number) => void) {
  const transport = useContext(TransportContext)!;
  const at = useContext(ClipContext);
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });
  useEffect(() => {
    const from = STARTS[at] - HALF;
    const length = CLIPS[at].seconds + HALF * 2;
    let before = -1;
    const run = (time: number) => {
      const progress = clamp((time - from) / length);
      if (progress === before) return;
      before = progress;
      latest.current(progress, time);
    };
    const redraw = () => {
      before = -1;
    };
    addEventListener('resize', redraw);
    const off = transport.subscribe(run);
    return () => {
      off();
      removeEventListener('resize', redraw);
    };
  }, [transport, at]);
}
