'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';

export interface SectionTraceProps {
  label?: string;
  /** Ids of the headings on your page, in order. Depth 0 is a main section, 1 and 2 sit deeper. */
  items: readonly { id: string; label: string; depth?: number }[];
  /** The scrolling element, when it isn't the page. */
  scroller?: RefObject<HTMLElement | null>;
  /** Space a fixed header takes at the top, in pixels. */
  offset?: number;
  /** How far each level steps in, in pixels. */
  indent?: number;
  /** Thickness of the line in pixels. */
  line?: number;
  className?: string;
  style?: CSSProperties;
}

/** A table of contents with a line that follows every indent. The lit part covers exactly the sections on screen. */
export default function SectionTrace({ label = 'On this page', items, scroller, offset = 0, indent = 14, line = 2, className, style }: SectionTraceProps) {
  const list = useRef<HTMLUListElement>(null);
  const [rows, setRows] = useState<{ top: number; bottom: number }[]>([]);
  const [seen, setSeen] = useState<[number, number]>([0, 0]);

  useLayoutEffect(() => {
    const measure = () => setRows(Array.from(list.current!.children, row => {
      const { offsetTop: top, offsetHeight: height } = row as HTMLElement;
      return { top, bottom: top + height };
    }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list.current!);
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    const box = scroller?.current;
    const target: HTMLElement | Window = box ?? window;
    let frame = 0;
    const read = () => {
      frame = 0;
      const top = (box?.getBoundingClientRect().top ?? 0) + offset;
      const bottom = box ? box.getBoundingClientRect().bottom : innerHeight;
      const tops = items.map(item => document.getElementById(item.id)?.getBoundingClientRect().top ?? Infinity);
      // A section runs from its heading to the next one.
      const first = Math.max(0, tops.findLastIndex(place => place <= top + 24));
      const last = Math.max(first, tops.findLastIndex(place => place < bottom - 40));
      setSeen(before => before[0] === first && before[1] === last ? before : [first, last]);
    };
    const queue = () => { frame ||= requestAnimationFrame(read); };
    read();
    target.addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
    };
  }, [items, scroller, offset]);

  const { path, lengths, total } = useMemo(() => {
    let path = '';
    let total = 0;
    let last: [number, number] | null = null;
    const to = (x: number, y: number) => {
      if (last) total += Math.hypot(x - last[0], y - last[1]);
      path += `${last ? 'L' : 'M'}${x} ${y}`;
      last = [x, y];
      return total;
    };
    const lengths = rows.map((row, i) => {
      const x = line + (items[i]?.depth ?? 0) * indent;
      const bend = Math.min(7, (row.bottom - row.top) / 4);
      return [to(x, row.top + (i ? bend : 0)), to(x, row.bottom - (i < rows.length - 1 ? bend : 0))];
    });
    return { path, lengths, total };
  }, [rows, items, indent, line]);
  const from = lengths[seen[0]]?.[0] ?? 0;
  const to = lengths[seen[1]]?.[1] ?? 0;

  return (
    <nav aria-label={label} className={`rj-trace ${className ?? ''}`} style={{ '--line': line, ...style } as CSSProperties}>
      <style>{styles}</style>
      <strong>{label}</strong>
      <div>
        <svg aria-hidden width="100%" height="100%">
          <path d={path} />
          <path d={path} className="rj-trace-on" style={{ strokeDasharray: `${to - from} ${total + 10}`, strokeDashoffset: -from }} />
        </svg>
        <ul ref={list}>
          {items.map((item, i) => (
            <li key={item.id}>
              <a href={`#${item.id}`} aria-current={i === seen[0] ? 'location' : undefined} data-on={i >= seen[0] && i <= seen[1]} style={{ paddingLeft: 18 + (item.depth ?? 0) * indent }}
                onClick={event => {
                  const heading = document.getElementById(item.id);
                  if (!heading || event.metaKey || event.ctrlKey) return;
                  event.preventDefault();
                  const box = scroller?.current;
                  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
                  const place = heading.getBoundingClientRect().top - offset;
                  if (box) box.scrollTo({ top: box.scrollTop + place - box.getBoundingClientRect().top, behavior });
                  else {
                    scrollTo({ top: scrollY + place, behavior });
                    history.pushState(null, '', `#${item.id}`);
                  }
                }}>{item.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

const styles = `
.rj-trace { width: 100%; max-width: 260px; color: var(--muted-foreground, #777); font-size: 0.93em; line-height: 1.35; }
.rj-trace strong { display: block; margin-bottom: 10px; font-weight: 600; color: var(--foreground, CanvasText); }
.rj-trace > div { position: relative; }
.rj-trace svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.rj-trace path { fill: none; stroke: var(--border, #8886); stroke-width: var(--line); stroke-linejoin: round; stroke-linecap: round; }
.rj-trace .rj-trace-on { stroke: var(--primary, #1f5fe0); transition: stroke-dasharray 0.45s cubic-bezier(0.25, 1, 0.35, 1), stroke-dashoffset 0.45s cubic-bezier(0.25, 1, 0.35, 1); }
.rj-trace ul { position: relative; margin: 0; padding: 0; list-style: none; }
.rj-trace a { display: block; padding-block: 7px; color: inherit; text-decoration: none; transition: color 0.25s; }
.rj-trace a:hover, .rj-trace a[data-on='true'] { color: var(--foreground, CanvasText); }
.rj-trace a:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; border-radius: 6px; }
@media (prefers-reduced-motion: reduce) { .rj-trace * { transition: none !important; } }
`;
