'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';

export interface InkMarkProps extends ComponentProps<'span'> {
  /** What the pen does. */
  kind?: 'highlight' | 'underline' | 'circle' | 'strike';
  /** Ink color. */
  color?: string;
  /** Thickness of the pen, where 1 is the usual size for this kind of mark. */
  weight?: number;
  /** How shaky the hand is, from 0 to 1. */
  wobble?: number;
  /** Time to draw one line, in milliseconds. */
  duration?: number;
  /** Wait before drawing, in milliseconds. */
  delay?: number;
  /** Shows or hides the mark. Leave it out to draw when it scrolls into view. */
  show?: boolean;
  /** Any number. Each one gives a slightly different hand-drawn mark. */
  seed?: number;
}

interface Stroke { d: string; width: number; opacity: number; line: number }

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Joins points with a smooth curve that passes through every one of them. */
function smooth(points: [number, number][]) {
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const n = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]];
    d += `C${n.map(v => v.toFixed(1)).join(' ')}`;
  }
  return d;
}

/** A pen mark drawn over real text. It follows line breaks and redraws itself when the text reflows. */
export default function InkMark({
  kind = 'highlight',
  color = 'var(--primary, #4f8dff)',
  weight = 1,
  wobble = 0.5,
  duration = 520,
  delay = 0,
  show,
  seed = 1,
  children,
  style,
  ...rest
}: InkMarkProps) {
  const root = useRef<HTMLSpanElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [seen, setSeen] = useState(false);
  const drawn = show ?? seen;

  const trace = useCallback(() => {
    if (!words.current || !svg.current) return;
    const origin = svg.current.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(words.current).fontSize);
    const next = random(seed * 7919 + kind.length);
    const off = (amount: number) => (next() - 0.5) * 2 * amount * wobble;

    // Nested elements report their own boxes, so boxes on the same line are joined up first.
    const lines: { left: number; right: number; top: number; bottom: number }[] = [];
    for (const r of words.current.getClientRects()) {
      if (r.width < 1) continue;
      const box = { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top };
      const same = lines.find(l => Math.abs(l.top + l.bottom - box.top - box.bottom) < size * 0.8);
      if (!same) lines.push(box);
      else Object.assign(same, { left: Math.min(same.left, box.left), right: Math.max(same.right, box.right) });
    }

    const result: Stroke[] = [];
    lines.forEach(({ left, right, top, bottom }, line) => {
      const width = right - left;
      const middle = (top + bottom) / 2;
      const across = (y: number, from: number, to: number, shake: number, tilt = 0) => {
        const steps = Math.max(2, Math.round(Math.abs(to - from) / (size * 2.2)));
        return Array.from({ length: steps + 1 }, (_, i): [number, number] => [from + ((to - from) * i) / steps, y + tilt * (i / steps - 0.5) + off(shake)]);
      };
      if (kind === 'highlight') {
        // Two passes of a wide tip. Where they overlap the ink is darker, as it is on paper.
        const pen = size * 0.68 * weight;
        for (const side of [-1, 1]) {
          const y = middle + size * 0.05 + side * size * 0.2 * weight;
          const ends = [left - size * 0.12 + off(size * 0.16), right + size * 0.12 + off(size * 0.16)];
          result.push({ d: smooth(across(y, side < 0 ? ends[0] : ends[1], side < 0 ? ends[1] : ends[0], size * 0.045, off(size * 0.1))), width: pen, opacity: 0.34, line });
        }
      } else if (kind === 'underline') {
        const y = middle + size * 0.56;
        const there = across(y, left - size * 0.06, right + size * 0.1, size * 0.05, -size * 0.07);
        const back = across(y + size * 0.13, right - width * 0.04, left + width * (0.16 + 0.2 * next()), size * 0.05, size * 0.05);
        result.push({ d: smooth([...there, ...back]), width: size * 0.075 * weight, opacity: 1, line });
      } else if (kind === 'strike') {
        const y = middle + size * 0.06;
        result.push({ d: smooth(across(y, left - size * 0.12, right + size * 0.12, size * 0.09, -size * 0.12)), width: size * 0.08 * weight, opacity: 1, line });
      } else {
        const rx = width / 2 + size * 0.42;
        const ry = size * 0.86;
        const cx = (left + right) / 2;
        const turns = 1.12;
        const points = Array.from({ length: 19 }, (_, i): [number, number] => {
          const t = i / 18;
          const angle = -2.3 + t * turns * Math.PI * 2;
          // The loop ends a little outside where it began, like a real one.
          const grow = 0.95 + t * 0.12;
          return [cx + Math.cos(angle) * rx * grow + off(size * 0.07), middle + Math.sin(angle) * ry * grow + off(size * 0.07)];
        });
        result.push({ d: smooth(points), width: size * 0.07 * weight, opacity: 1, line });
      }
    });
    setStrokes(result);
  }, [kind, weight, wobble, seed]);

  useLayoutEffect(trace, [trace, children]);
  useEffect(() => {
    const element = root.current!;
    let block: HTMLElement = element.parentElement!;
    while (block.parentElement && getComputedStyle(block).display === 'inline') block = block.parentElement;
    const resize = new ResizeObserver(trace);
    resize.observe(block);
    let live = true;
    document.fonts.ready.then(() => live && trace());
    const view = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: '0px 0px -12% 0px' });
    view.observe(element);
    return () => {
      live = false;
      resize.disconnect();
      view.disconnect();
    };
  }, [trace]);

  const [still, setStill] = useState(false);
  useEffect(() => setStill(matchMedia('(prefers-reduced-motion: reduce)').matches), []);

  return (
    <span {...rest} ref={root} style={{ position: 'relative', zIndex: 0, ...style }}>
      <span ref={words}>{children}</span>
      <svg
        ref={svg}
        aria-hidden
        width="1"
        height="1"
        style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', zIndex: kind === 'highlight' ? -1 : 1 }}
      >
        {strokes.map((stroke, i) => (
          <path
            key={i}
            d={stroke.d}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth={stroke.width}
            strokeLinecap={kind === 'highlight' ? 'butt' : 'round'}
            strokeLinejoin="round"
            strokeOpacity={stroke.opacity}
            style={{
              strokeDasharray: '1 1.1',
              strokeDashoffset: drawn ? 0 : 1.02,
              // Round caps leave a dot behind at zero length.
              visibility: drawn ? 'visible' : 'hidden',
              transition: still ? 'none' : `stroke-dashoffset ${duration}ms cubic-bezier(0.55, 0.1, 0.25, 1) ${delay + i * duration * 0.72}ms, visibility 0s ${drawn ? delay + i * duration * 0.72 : duration + i * duration * 0.72}ms`
            }}
          />
        ))}
      </svg>
    </span>
  );
}
