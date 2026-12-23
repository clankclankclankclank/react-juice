'use client';

import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface FlipDotsProps {
  /** The message. Change it and only the dots that differ flip over. Use \n for more lines. */
  children: string;
  /** Fewest columns on the board. It grows when the message needs more. */
  columns?: number;
  /** Empty dots around the message. */
  margin?: number;
  /** Size of each dot compared to its slot, from 0 to 1. */
  dot?: number;
  /** Time one dot takes to turn over, in milliseconds. */
  flip?: number;
  /** Wait between one column and the next, in milliseconds. */
  stagger?: number;
  /** Lets the pointer brush dots over. They turn back on their own. */
  pointer?: boolean;
  /** Color of a dot that is on. */
  color?: string;
  /** Color of a dot that is off. */
  off?: string;
  className?: string;
  style?: CSSProperties;
}

// Five columns per character, one byte each, for ASCII 32 to 90. The lowest bit is the top row.
const FONT =
  '000000000000005f00000007000700147f147f14242a7f2a12231308646236495620500005030000001c2241000041221c002a1c7f1c2a08083e080800503000000808080808006060000020100804023e5149453e00427f400042615149462141454b311814127f1027454545393c4a49493001710905033649494936064949291e003636000000563600000814224100141414141400412214080201510906324979413e7e1111117e7f494949363e414141227f4141221c7f494949417f090909013e4149497a7f0808087f00417f41002040413f017f081422417f404040407f020c027f7f0408107f3e4141413e7f090909063e4151215e7f09192946464949493101017f01013f4040403f1f2040201f3f4038403f631408146307087008076151494543';

/** Turns a line of text into columns of seven dots. */
function typeset(line: string) {
  const columns: number[] = [];
  for (const char of line.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()) {
    if (columns.length) columns.push(0);
    if (char === ' ') {
      columns.push(0, 0);
      continue;
    }
    const code = char.charCodeAt(0) - 32;
    const at = (code > 0 && code <= 58 ? code : 31) * 10;
    const glyph = Array.from({ length: 5 }, (_, i) => parseInt(FONT.slice(at + i * 2, at + i * 2 + 2), 16));
    while (glyph.length && !glyph[0]) glyph.shift();
    while (glyph.length && !glyph[glyph.length - 1]) glyph.pop();
    columns.push(...glyph);
  }
  return columns;
}

/** A departures-board display. Every pixel is a disc that physically turns over. */
export default function FlipDots({
  children,
  columns = 0,
  margin = 2,
  dot = 0.84,
  flip = 320,
  stagger = 16,
  pointer = true,
  color = 'var(--primary, #4f8dff)',
  off = 'var(--muted, #333)',
  className,
  style
}: FlipDotsProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef({ key: '', turn: new Float32Array(0), wait: new Float32Array(0), goal: new Uint8Array(0), brushed: new Float32Array(0) });

  const lines = children.split('\n').map(typeset);
  const cols = Math.max(columns, ...lines.map(l => l.length + margin * 2));
  const rows = lines.length * 9 - 2 + margin * 2;

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const state = board.current;
    const total = cols * rows;
    const fresh = state.turn.length !== total;
    if (fresh) Object.assign(state, { key: '', turn: new Float32Array(total), wait: new Float32Array(total), goal: new Uint8Array(total), brushed: new Float32Array(total) });
    const key = `${children}|${cols}|${margin}`;
    if (key !== state.key) {
      state.key = key;
      const goal = new Uint8Array(total);
      lines.forEach((line, row) => {
        const left = Math.floor((cols - line.length) / 2);
        line.forEach((bits, x) => {
          for (let y = 0; y < 7; y++) if (bits & (1 << y)) goal[(margin + row * 9 + y) * cols + left + x] = 1;
        });
      });
      for (let i = 0; i < total; i++) {
        // A little unevenness between dots keeps the wave from looking printed.
        if (goal[i] !== state.goal[i]) state.wait[i] = ((i % cols) * stagger + ((i * 7919) % 5) * stagger * 0.5) / 1000;
      }
      state.goal = goal;
    }

    const dpr = Math.min(devicePixelRatio, 2);
    const width = Math.max(1, Math.round(surface.clientWidth * dpr));
    const height = Math.max(1, Math.round(surface.clientHeight * dpr));
    if (surface.width !== width) surface.width = width;
    if (surface.height !== height) surface.height = height;
    const css = getComputedStyle(surface);
    const pitch = width / cols;
    const radius = (pitch * Math.min(Math.max(dot, 0.2), 1)) / 2;
    context.clearRect(0, 0, width, height);
    let busy = false;
    const resting = [new Path2D(), new Path2D()];
    const moving: [number, number, number][] = [];

    for (let i = 0; i < total; i++) {
      if (state.brushed[i] > 0) {
        state.brushed[i] = still ? 0 : state.brushed[i] - delta;
        busy = true;
      }
      const goal = state.brushed[i] > 0 ? 1 - state.goal[i] : state.goal[i];
      if (still) state.turn[i] = goal;
      else if (state.wait[i] > 0) {
        state.wait[i] -= delta;
        busy = true;
      } else if (state.turn[i] !== goal) {
        const step = (delta * 1000) / Math.max(flip, 1);
        state.turn[i] = goal ? Math.min(1, state.turn[i] + step) : Math.max(0, state.turn[i] - step);
        busy = true;
      }
      const x = ((i % cols) + 0.5) * pitch;
      const y = (Math.floor(i / cols) + 0.5) * pitch;
      const turn = state.turn[i];
      if (turn === 0 || turn === 1) {
        resting[turn].moveTo(x + radius, y);
        resting[turn].arc(x, y, radius, 0, Math.PI * 2);
      } else moving.push([x, y, turn]);
    }
    context.fillStyle = css.outlineColor;
    context.fill(resting[0]);
    context.fillStyle = css.color;
    context.fill(resting[1]);

    for (const [x, y, turn] of moving) {
      const eased = turn * turn * (3 - 2 * turn);
      const face = Math.cos(eased * Math.PI);
      context.save();
      context.translate(x, y);
      context.rotate(-Math.PI / 4);
      context.beginPath();
      context.ellipse(0, 0, radius, Math.max(Math.abs(face) * radius, radius * 0.09), 0, 0, Math.PI * 2);
      context.fillStyle = face > 0 ? css.outlineColor : css.color;
      context.fill();
      // A turning disc catches the light for a moment.
      context.globalAlpha = 0.5 * (1 - Math.abs(face));
      context.fillStyle = '#fff';
      context.fill();
      context.restore();
    }
    return busy;
  });

  const brush = (event: PointerEvent) => {
    if (!pointer) return;
    const box = canvas.current!.getBoundingClientRect();
    const pitch = box.width / cols;
    const x = (event.clientX - box.left) / pitch - 0.5;
    const y = (event.clientY - box.top) / pitch - 0.5;
    const state = board.current;
    for (let row = Math.max(0, Math.ceil(y - 1.6)); row <= Math.min(rows - 1, y + 1.6); row++) {
      for (let col = Math.max(0, Math.ceil(x - 1.6)); col <= Math.min(cols - 1, x + 1.6); col++) {
        if (Math.hypot(col - x, row - y) < 1.6) state.brushed[row * cols + col] = 0.75;
      }
    }
    wake();
  };

  return (
    <div ref={root} role="img" aria-label={children.replaceAll('\n', ', ')} className={className} style={{ width: '100%', aspectRatio: `${cols} / ${rows}`, ...style }} onPointerMove={brush}>
      <canvas
        ref={canvas}
        // The outline is never drawn. It lets the browser resolve the second color for the canvas.
        style={{ display: 'block', width: '100%', height: '100%', color, outline: `0 solid ${off}` }}
      />
    </div>
  );
}
