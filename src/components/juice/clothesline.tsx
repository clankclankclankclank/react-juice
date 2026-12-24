'use client';

import { Children, useEffect, useRef, useState, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ClotheslineProps extends ComponentProps<'div'> {
  /** Pixels the line moves each second. Negative values run the other way, and 0 holds it still. */
  speed?: number;
  /** Space between two things on the line, in pixels. */
  gap?: number;
  /** How far the line hangs down in the middle, in pixels. */
  sag?: number;
  /** How freely things swing, from 0 to 2. */
  swing?: number;
  /** Stops the line while someone points at it or tabs into it. */
  pause?: boolean;
  /** Color of the pegs. */
  peg?: string;
}

type Hung = { angle: number; turn: number };
const TOP = 22;

/** A moving row of photos or cards, pegged to a line. Pull it along, or stop it and watch everything swing on. */
export default function Clothesline({ speed = 46, gap = 40, sag = 30, swing = 1, pause = true, peg = '#d9a566', children, style, onPointerDown, onPointerMove, onPointerUp, onPointerEnter, onPointerLeave, ...rest }: ClotheslineProps) {
  const things = Children.toArray(children);
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const [copies, setCopies] = useState(2);
  const state = useRef({ at: 0, speed: speed as number, over: false, held: -1, x: 0, pull: 0, time: 0, hung: [] as Hung[] });

  // Hangs up enough copies to fill the line, and makes room for the tallest thing on it.
  useEffect(() => {
    const measure = () => {
      // The last resize can arrive after the line has been taken down.
      if (!row.current || !root.current) return;
      const first = ([...row.current.children] as HTMLElement[]).slice(0, things.length);
      const lap = first.reduce((sum, item) => sum + item.offsetWidth + gap, 0);
      if (!lap) return;
      setCopies(Math.min(12, Math.ceil((root.current.offsetWidth + 300) / lap) + 1));
      root.current.style.minHeight = `${TOP + sag + Math.max(...first.map(item => item.offsetHeight)) + 34}px`;
    };
    const watch = new ResizeObserver(measure);
    watch.observe(root.current!);
    for (const item of [...row.current!.children].slice(0, things.length)) watch.observe(item);
    return () => watch.disconnect();
  }, [things.length, gap, sag]);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const s = state.current;
    const items = [...row.current!.children] as HTMLElement[];
    const width = root.current!.offsetWidth;
    const widths = items.map(item => item.offsetWidth);
    const lap = widths.reduce((sum, w) => sum + w + gap, 0);
    if (!lap) return false;
    const held = s.held >= 0;
    const before = s.speed;
    if (still) s.speed = 0;
    else if (held) s.speed += ((delta ? s.pull / delta : 0) - s.speed) * (1 - Math.exp(-22 * delta));
    else {
      const goal = pause && (s.over || root.current!.contains(document.activeElement)) ? 0 : speed;
      s.speed += (goal - s.speed) * (1 - Math.exp(-delta * 3.4));
      if (Math.abs(goal - s.speed) < 0.05) s.speed = goal;
    }
    s.at += held ? s.pull : s.speed * delta;
    s.pull = 0;
    s.time += delta;
    const jerk = delta ? Math.max(-5200, Math.min(5200, (s.speed - before) / delta)) : 0;
    line.current!.setAttribute('d', `M0 ${TOP}Q${width / 2} ${TOP + sag * 2} ${width} ${TOP}`);

    let busy = s.speed !== 0 || held;
    let place = 0;
    items.forEach((item, i) => {
      const hung = (s.hung[i] ??= { angle: 0, turn: 0 });
      const home = place + widths[i] / 2;
      place += widths[i] + gap;
      const x = ((((home + s.at + 200) % lap) + lap) % lap) - 200;
      if (still) hung.angle = hung.turn = 0;
      else {
        // Each thing is a pendulum. When the line speeds up or slows down, it lags behind.
        const steps = Math.max(1, Math.ceil(delta / 0.008));
        const dt = delta / steps;
        const breath = Math.abs(s.speed) > 1 ? Math.sin(s.time * 1.9 + i * 1.3) * 0.32 : 0;
        for (let n = 0; n < steps; n++) {
          hung.turn += (-Math.sin(hung.angle) * (52 - (i % 3) * 7) - hung.turn * 1.5 + (jerk * 0.011 + breath) * swing) * dt;
          hung.angle = Math.max(-1, Math.min(1, hung.angle + hung.turn * dt));
        }
        busy ||= Math.abs(hung.angle) > 0.002 || Math.abs(hung.turn) > 0.01;
      }
      const u = Math.max(0, Math.min(1, x / width));
      item.style.transform = `translate(${x - widths[i] / 2}px, ${TOP + sag * 4 * u * (1 - u)}px) rotate(${hung.angle}rad)`;
    });
    return busy;
  });

  return (
    <div
      {...rest}
      ref={root}
      onPointerDown={event => {
        if (event.button === 0) Object.assign(state.current, { held: event.pointerId, x: event.clientX, pull: 0 });
        onPointerDown?.(event);
      }}
      onPointerMove={event => {
        const s = state.current;
        if (s.held === event.pointerId) {
          // Taken only once it moves, so a plain click still reaches the links.
          if (Math.abs(event.clientX - s.x) > 3 || event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.setPointerCapture(event.pointerId);
            s.pull += event.clientX - s.x;
            s.x = event.clientX;
            wake();
          }
        }
        onPointerMove?.(event);
      }}
      onPointerUp={event => {
        state.current.held = -1;
        wake();
        onPointerUp?.(event);
      }}
      onPointerCancel={() => {
        state.current.held = -1;
        wake();
      }}
      onPointerEnter={event => {
        state.current.over = event.pointerType !== 'touch';
        onPointerEnter?.(event);
      }}
      onPointerLeave={event => {
        state.current.over = false;
        wake();
        onPointerLeave?.(event);
      }}
      onFocus={wake}
      onBlur={wake}
      onDragStart={event => event.preventDefault()}
      style={{ position: 'relative', width: '100%', overflow: 'hidden', cursor: 'grab', touchAction: 'pan-y', userSelect: 'none', ...style }}
    >
      <svg aria-hidden width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path ref={line} fill="none" stroke="color-mix(in srgb, var(--foreground, #111) 55%, var(--background, #fff))" strokeWidth="2" />
      </svg>
      <div ref={row}>
        {Array.from({ length: copies }, (_, copy) =>
          things.map((thing, i) => (
            <div key={`${copy} ${i}`} aria-hidden={copy > 0 || undefined} inert={copy > 0} style={{ position: 'absolute', left: 0, top: 0, width: 'max-content', transformOrigin: '50% 0', willChange: 'transform' }}>
              <div style={{ paddingTop: 7 }}>{thing}</div>
              {['22%', '78%'].map(left => (
                <span key={left} aria-hidden style={{ position: 'absolute', left, top: -8, width: 9, height: 27, marginLeft: -4.5, borderRadius: 3, background: `linear-gradient(90deg, #fff5, #0000 45%, #0003), ${peg}`, boxShadow: '0 1px 3px #0006' }}>
                  <span style={{ position: 'absolute', left: -1, right: -1, top: 9, height: 3, borderRadius: 2, background: '#7d8288' }} />
                </span>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
