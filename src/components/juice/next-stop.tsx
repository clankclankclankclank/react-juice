'use client';

import { useRef, useState, useEffect, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface NextStopStep {
  id: string;
  label: string;
  /** Short line under the name, such as the chosen address. */
  note?: string;
}

export interface NextStopProps extends Omit<ComponentProps<'nav'>, 'onSelect'> {
  steps: readonly NextStopStep[];
  /** Position of the current step from 0. Pass the number of steps once everything is done. */
  current: number;
  /** Called when someone goes back to a finished step. Leave it out to make the line for looking at only. */
  onSelect?: (index: number) => void;
  /** Something on this step needs fixing. The train stays at a red signal. */
  problem?: boolean;
  /** Number of cars on the train. */
  cars?: number;
  /** How quickly the train travels. */
  speed?: number;
  /** Writes the line that stands in for the names when there is no room for them. */
  summary?: (step: number, steps: number, label: string) => string;
  labels?: { line: string; done: string; problem: string };
}

const GAP = 19;
const hidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' } as const;

/** Checkout or setup steps as stops on a train line. The train pulls in as each step is finished. */
export default function NextStop({
  steps,
  current,
  onSelect,
  problem = false,
  cars = 3,
  speed = 1,
  summary = (step, count, label) => `Step ${step} of ${count}: ${label}`,
  labels = { line: 'Progress', done: 'Done', problem: 'Needs fixing' },
  style,
  ...rest
}: NextStopProps) {
  const root = useRef<HTMLElement>(null);
  const train = useRef<(HTMLSpanElement | null)[]>([]);
  const fill = useRef<HTMLSpanElement>(null);
  const bodies = useRef<{ x: number; v: number }[]>([]);
  const jolt = useRef({ was: false, at: 0 });
  const measured = useRef(0);
  const [tight, setTight] = useState(false);
  const count = steps.length;
  const stop = Math.min(Math.max(0, current), count - 1);
  const finished = current >= count;
  const red = '#e5484d';

  useEffect(() => {
    const element = root.current!;
    const watch = new ResizeObserver(([entry]) => setTight(entry.contentRect.width < count * 96));
    watch.observe(element);
    return () => watch.disconnect();
  }, [count]);

  useOnscreenFrame(root, (_, delta, still) => {
    const width = root.current!.clientWidth;
    const pitch = width / count;
    const middle = ((cars - 1) * GAP) / 2;
    const goal = (stop + 0.5) * pitch;
    const list = bodies.current;
    // A resize stretches the line under the train rather than making it travel.
    if (measured.current) list.forEach(car => { car.x *= width / measured.current; });
    measured.current = width;
    if (list.length !== cars || still) bodies.current = Array.from({ length: cars }, (_car, i) => ({ x: goal + middle - i * GAP, v: 0 }));
    const line = bodies.current;
    if (problem && !jolt.current.was) jolt.current.at = still ? 0 : 1;
    jolt.current.was = problem;
    jolt.current.at = Math.max(0, jolt.current.at - delta * 2.2);
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    let busy = jolt.current.at > 0;
    for (let s = 0; s < parts; s++) {
      line.forEach((car, i) => {
        if (i === 0) {
          // The engine pulls away gently and brakes early.
          const pull = Math.max(-900, Math.min(900, (goal + middle - car.x) * 16 * speed));
          car.v += (pull - car.v * 8 * Math.sqrt(speed)) * dt;
        } else {
          const ahead = line[i - 1];
          car.v += ((ahead.x - GAP - car.x) * 190 + (ahead.v - car.v) * 17) * dt;
        }
        car.x += car.v * dt;
      });
    }
    const shake = Math.sin(jolt.current.at * 34) * jolt.current.at * 5;
    line.forEach((car, i) => {
      const element = train.current[i];
      if (element) element.style.transform = `translate(${car.x - goal + shake}px, -50%) translateX(-50%)`;
      busy ||= Math.abs(goal + middle - i * GAP - car.x) > 0.1 || Math.abs(car.v) > 0.5;
    });
    const centre = (line[0].x + line[cars - 1].x) / 2;
    fill.current!.style.transform = `scaleX(${finished && !busy ? 1 : Math.max(0, (centre - pitch / 2) / Math.max(1, width - pitch))})`;
    return busy;
  });

  return (
    <nav {...rest} ref={root} aria-label={labels.line} style={{ position: 'relative', width: '100%', textAlign: 'center', ...style }}>
      <span aria-hidden style={{ position: 'absolute', top: 15, left: `${50 / count}%`, right: `${50 / count}%`, height: 6, borderRadius: 9, overflow: 'hidden', background: 'var(--muted, #8884)' }}>
        <span ref={fill} style={{ position: 'absolute', inset: 0, background: 'var(--primary, #4f8dff)', transformOrigin: '0 50%', transform: `scaleX(${count > 1 ? stop / (count - 1) : 1})` }} />
      </span>
      <ol style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, margin: 0, padding: 0, listStyle: 'none' }}>
        {steps.map((step, i) => {
          const done = i < current;
          const here = i === stop && !finished;
          const inside = (
            <>
              <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, margin: '6px auto', borderRadius: 99, boxSizing: 'border-box', border: `4px solid ${here && problem ? red : done || here ? 'var(--primary, #4f8dff)' : 'var(--muted, #8884)'}`, background: done ? 'var(--primary, #4f8dff)' : 'var(--background, #fff)', transition: 'background 0.3s 0.15s, border-color 0.3s 0.15s' }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="var(--primary-foreground, #fff)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: done ? 1 : 0, transition: 'opacity 0.2s 0.25s' }}><path d="M2 6.4l2.6 2.6L10 3.4" /></svg>
              </span>
              <span style={tight ? hidden : { display: 'block', padding: '4px 6px 0', fontWeight: here ? 600 : 500, fontSize: 15, lineHeight: 1.35, color: done || here ? 'inherit' : 'var(--muted-foreground, #777)' }}>
                {step.label}
                {done && <span style={hidden}> ({labels.done})</span>}
                {here && problem && <span style={hidden}> ({labels.problem})</span>}
                {step.note && <span style={{ display: 'block', fontWeight: 400, fontSize: 14, color: 'var(--muted-foreground, #777)' }}>{step.note}</span>}
              </span>
            </>
          );
          return (
            <li key={step.id} aria-current={here ? 'step' : undefined} style={{ position: 'relative' }}>
              {done && onSelect
                ? <button type="button" onClick={() => onSelect(i)} style={{ display: 'block', width: '100%', padding: '0 0 6px', border: 0, borderRadius: 'var(--radius, 10px)', background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer' }}>{inside}</button>
                : inside}
            </li>
          );
        })}
      </ol>
      {tight && <p aria-hidden style={{ margin: '6px 0 0', fontSize: 15, fontWeight: 600 }}>{finished ? labels.done : summary(stop + 1, count, steps[stop].label)}</p>}
      <span aria-hidden style={{ position: 'absolute', top: 18, left: `${((stop + 0.5) / count) * 100}%`, opacity: finished ? 0 : 1, transition: 'opacity 0.3s', pointerEvents: 'none' }}>
        <span style={{ position: 'absolute', left: -11, top: -42, display: 'grid', placeItems: 'center', width: 22, height: 22, borderRadius: 99, background: red, color: '#fff', fontSize: 15, fontWeight: 700, lineHeight: 1, transform: problem ? 'none' : 'translateY(18px) scale(0)', transition: 'transform 0.3s cubic-bezier(0.3, 1.5, 0.5, 1)' }}>!</span>
        {Array.from({ length: cars }, (_car, i) => (
          <span
            key={i}
            ref={element => { train.current[i] = element; }}
            style={{ position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: i ? 'center' : 'flex-end', gap: 2, boxSizing: 'border-box', width: 17, height: 20, padding: '0 3px 5px', borderRadius: i === 0 ? '4px 9px 4px 4px' : i === cars - 1 ? '6px 3px 3px 4px' : 3, background: problem ? red : 'var(--primary, #4f8dff)', boxShadow: 'inset 0 -3px 0 rgb(0 0 0 / 0.28), 0 0 0 2.5px var(--background, #fff)', transform: `translate(${((cars - 1) / 2 - i) * GAP}px, -50%) translateX(-50%)`, transition: 'background 0.25s' }}
          >
            <span style={{ width: 4.5, height: 6, borderRadius: 1.5, background: 'var(--primary-foreground, #fff)' }} />
            <span style={{ width: 4.5, height: 6, borderRadius: i ? 1.5 : '1.5px 4px 1.5px 1.5px', background: 'var(--primary-foreground, #fff)' }} />
          </span>
        ))}
      </span>
    </nav>
  );
}
