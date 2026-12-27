'use client';

import { useEffect, useId, useMemo, useRef, type ComponentProps } from 'react';

export interface LastPieceProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Address of the picture. */
  src: string;
  alt: string;
  /** Progress from 0 to 100. */
  value: number;
  /** Pieces from left to right. */
  columns?: number;
  /** Pieces from top to bottom. */
  rows?: number;
  /** Width divided by height. */
  ratio?: number;
  /** How far away pieces come from. */
  toss?: number;
  /** Another number cuts and shuffles it another way. */
  seed?: number;
}

const random = (n: number) => (((Math.sin(n * 78.233 + 12.99) * 43758.5453) % 1) + 1) % 1;
type Point = readonly [number, number];
/** One edge with a knob, from 0 to 1. */
const KNOB: readonly Point[] = [[0, 0], [0.2, 0], [0.43, -0.035], [0.385, 0.07], [0.33, 0.17], [0.38, 0.245], [0.5, 0.245], [0.62, 0.245], [0.67, 0.17], [0.615, 0.07], [0.57, -0.035], [0.8, 0], [1, 0]];

/** Cuts the picture. Neighbors share one edge, so they always fit. */
function cut(columns: number, rows: number, w: number, h: number, seed: number) {
  const knob = Math.min(w, h);
  const edge = (along: 'x' | 'y', r: number, c: number, flat: boolean): Point[] => {
    const sign = random(r * 31 + c * 7 + seed * 101 + (along === 'x' ? 0 : 500)) < 0.5 ? -1 : 1;
    const shift = (random(r * 13 + c * 17 + seed * 53 + (along === 'x' ? 0 : 900)) - 0.5) * 0.12;
    return KNOB.map(([a, b], i) => {
      const t = a + (i && i < 12 && !flat ? shift : 0), out = flat ? 0 : b * sign * knob;
      return along === 'x' ? [(c + t) * w, r * h + out] : [c * w + out, (r + t) * h];
    });
  };
  const line = (points: Point[]) => {
    let d = '';
    for (let i = 1; i < points.length; i += 3) d += 'C' + points.slice(i, i + 3).map(p => p.map(n => n.toFixed(1)).join(' ')).join(' ');
    return d;
  };
  const pieces = Array.from({ length: columns * rows }, (_, i) => {
    const r = Math.floor(i / columns), c = i % columns;
    const top = edge('x', r, c, r === 0), right = edge('y', r, c + 1, c === columns - 1), bottom = edge('x', r + 1, c, r === rows - 1), left = edge('y', r, c, c === 0);
    return { d: `M${top[0].map(n => n.toFixed(1)).join(' ')}${line(top)}${line(right)}${line(bottom.reverse())}${line(left.reverse())}Z`, x: (c + 0.5) * w, y: (r + 0.5) * h, order: random(i * 3.7 + seed * 11) };
  });
  // Pieces are laid in a shuffled order that never changes.
  const order = pieces.map((_, i) => i).sort((a, b) => pieces[a].order - pieces[b].order);
  return { pieces, place: pieces.map((_, i) => order.indexOf(i)) };
}

const css = `
[data-lp-piece]{transform-box:fill-box;transform-origin:center;transition:transform .22s cubic-bezier(.2,1.5,.4,1),filter .22s}
@media(hover:hover) and (prefers-reduced-motion:no-preference){[data-lp-piece]:hover{transform:translate(-3px,-7px) rotate(1.6deg);filter:drop-shadow(5px 11px 7px #000a)}}
`;

/** Progress as a jigsaw. Pieces fly in and click into place until the picture is whole. */
export default function LastPiece({ src, alt, value, columns = 7, rows = 4, ratio = 1.6, toss = 1, seed = 5, style, ...rest }: LastPieceProps) {
  const id = useId();
  const board = useRef<SVGSVGElement>(null);
  const laid = useRef<number | null>(null);
  const width = 1000, height = width / ratio;
  const { pieces, place } = useMemo(() => cut(columns, rows, width / columns, height / rows, seed), [columns, rows, height, seed]);
  const total = pieces.length;
  const share = Math.min(100, Math.max(0, value));
  // The last piece waits until everything is really done.
  const count = share >= 100 ? total : Math.min(total - 1, Math.floor((share / 100) * total));

  useEffect(() => {
    const before = laid.current;
    laid.current = count;
    if (before === null || count <= before || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const svg = board.current!;
    const wait = Math.min(90, 900 / (count - before));
    for (let n = before; n < count; n++) {
      const i = place.indexOf(n), last = n === total - 1;
      const piece = svg.querySelector(`[data-lp-piece='${i}']`);
      if (!piece) continue;
      const a = random(i + 50) * Math.PI * 2, far = (260 + random(i + 70) * 240) * toss * (last ? 1.4 : 1);
      const lean = (random(i + 90) - 0.5) * 200 * Math.min(1, toss);
      piece.animate(
        [
          { transform: `translate(${Math.cos(a) * far}px,${Math.abs(Math.sin(a)) * far + 120 * toss}px) rotate(${lean}deg) scale(1.5)`, opacity: 0, filter: 'drop-shadow(0 40px 26px #0009)', easing: 'cubic-bezier(.2,.7,.2,1)' },
          { transform: `translate(0,-12px) rotate(${lean * 0.04}deg) scale(1.13)`, opacity: 1, filter: 'drop-shadow(0 18px 11px #000a)', offset: 0.68, easing: 'cubic-bezier(.6,0,1,.7)' },
          { transform: 'scale(.96)', opacity: 1, filter: 'drop-shadow(0 0 0 #0000)', offset: 0.84 },
          { transform: 'none', opacity: 1, filter: 'drop-shadow(0 0 0 #0000)' }
        ],
        { duration: last ? 980 : 620, delay: (n - before) * wait, fill: 'backwards' }
      );
    }
    if (count === total) {
      // Once it is whole, light runs across it.
      const delay = (count - before - 1) * wait + 860;
      svg.querySelector('[data-lp-light]')?.animate([{ transform: `translateX(${-width}px)`, opacity: 1 }, { transform: `translateX(${width * 1.4}px)`, opacity: 1 }], { duration: 950, delay, easing: 'cubic-bezier(.4,0,.3,1)' });
      svg.animate([{ transform: 'none' }, { transform: 'scale(1.018)' }, { transform: 'none' }], { duration: 480, delay: delay - 60, easing: 'ease-out' });
    }
  }, [count, place, toss, total]);

  return (
    <div {...rest} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)} aria-label={alt} style={{ width: '100%', ...style }}>
      <style>{css}</style>
      <svg ref={board} viewBox={`0 0 ${width} ${height}`} aria-hidden style={{ display: 'block', width: '100%', overflow: 'visible' }}>
        <defs>
          {pieces.map((piece, i) => <clipPath key={i} id={`${id}${i}`}><path d={piece.d} /></clipPath>)}
          <clipPath id={`${id}all`}><rect width={width} height={height} rx="10" /></clipPath>
          <linearGradient id={`${id}light`}><stop stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <g clipPath={`url(#${id}all)`}>
          <rect width={width} height={height} fill="var(--card, #1a1a1a)" />
          {pieces.map((piece, i) => <path key={i} d={piece.d} fill="none" stroke="var(--foreground, #888)" strokeOpacity=".17" strokeWidth="2" />)}
        </g>
        {pieces.map((piece, i) => place[i] < count && (
          <g key={i} data-lp-piece={i}>
            <g clipPath={`url(#${id}${i})`}>
              <image href={src} width={width} height={height} preserveAspectRatio="xMidYMid slice" />
              {/* Light on the upper left of the cardboard, shade on the lower right. */}
              <path d={piece.d} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="5" transform="translate(2.4 2.4)" />
              <path d={piece.d} fill="none" stroke="#000" strokeOpacity=".42" strokeWidth="5" transform="translate(-2.4 -2.4)" />
            </g>
            <path d={piece.d} fill="none" stroke="#000" strokeOpacity=".4" strokeWidth="1.4" />
          </g>
        ))}
        <g clipPath={`url(#${id}all)`} style={{ pointerEvents: 'none' }}>
          <g data-lp-light style={{ opacity: 0 }}><rect width="320" height={height * 1.6} y={-height * 0.3} fill={`url(#${id}light)`} transform="skewX(-18)" /></g>
        </g>
      </svg>
    </div>
  );
}
