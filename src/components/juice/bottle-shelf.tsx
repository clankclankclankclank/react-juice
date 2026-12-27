'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface BottleShelfProps extends ComponentProps<'div'> {
  /** Space for one bottle in pixels. */
  size?: number;
  /** Brightness of the lamp behind the shelves. */
  glow?: number;
  /** How far the light reaches, in pixels. */
  reach?: number;
  /** How easily bottles wobble. */
  tipsy?: number;
  /** How full the bottles are, from 0 to 1. */
  fill?: number;
  /** Up to eight juices. */
  colors?: readonly string[];
  /** Color of the shelves. */
  wood?: string;
  /** Color of the lamp. */
  light?: string;
}

const MOST = 160;
const JUICES = ['#ff7a12', '#e5263f', '#ffc21a', '#6fbf2a', '#ff4f7b', '#8a2be2', '#ff9d2e', '#c81e5b'];

const FRAGMENT = `
uniform float uCell, uRow, uCols, uGlow, uReach, uDark, uJuices;
uniform vec2 uLamp;
uniform vec3 uBase, uWood, uLight;
uniform vec4 uState[${MOST}];
uniform vec4 uJuice[8];

float hash(float n) { return fract(sin(n * 91.345 + 47.2) * 47453.5453); }
float bell(float x) { return exp(-x * x); }
float lamp(vec2 p) { vec2 d = (p - uLamp) / uReach; return uGlow / pow(1.0 + dot(d, d) * 2.2, 1.7); }

// Half the width at height y. Every bottle was turned on a lathe, so this says it all.
float wide(float y, float kind) {
  float foot = 0.055 * exp(-y * 24.0);
  if (kind < 0.5) return y > 1.44 ? -1.0 : mix(0.335, 0.115, smoothstep(0.82, 1.12, y)) - foot + step(1.26, y) * 0.032;
  if (kind < 1.5) {
    float t = (y - 0.4) / 0.42;
    return y > 1.3 ? -1.0 : max(sqrt(max(0.0, 1.0 - t * t)) * 0.4, y > 0.4 ? 0.1 : 0.2 * step(y, 0.05)) + step(1.13, y) * 0.03;
  }
  return y > 1.13 ? -1.0 : mix(0.365, 0.3, smoothstep(0.84, 0.95, y)) - foot + step(0.96, y) * 0.035;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  float up = uSize.y - px.y, row = floor(up / uRow), y = up - row * uRow, board = uCell * 0.15;
  float x = (px.x + hash(row + 3.0) * uCell) / uCell, col = floor(x), id = row * uCols + col;
  float here = lamp(px), soft = 1.3 / (uCell * uDpr);
  vec3 warm = uLight * here;
  // The wall takes the light of the lamp. On a light page it is simply a pale wall.
  vec3 c = uDark > 0.5 ? uBase + warm * (0.34 + 0.05 * hash(floor(px.y / 3.0))) : uBase * (0.9 + 0.1 * min(1.0, here)) + warm * 0.05;
  vec2 q = vec2(x - col - 0.5, (y - board) / uCell);
  // Boards of the row above throw a shadow down the wall.
  c *= 1.0 - 0.45 * smoothstep(uRow - uCell * 0.42, uRow, y);

  vec4 state = uState[int(min(id, ${MOST - 1}.0))];
  float kind = floor(hash(id + 11.0) * 3.0), full = step(0.09, hash(id + 5.0));
  vec3 juice = uJuice[int(mod(floor(hash(id + 23.0) * uJuices + row), uJuices))].rgb;
  if (y > board && full > 0.5) {
    q /= 0.9 + 0.17 * hash(id + 2.0);
    // It rocks on the edge of its foot.
    float side = sign(state.x) * 0.25, s = sin(state.x), k = cos(state.x);
    q -= vec2(side, 0.0);
    q = vec2(k * q.x + s * -q.y, s * q.x + k * q.y) + vec2(side, 0.0);
    float w = wide(q.y, kind), cover = smoothstep(-soft, soft, w - abs(q.x)) * smoothstep(-soft, soft, q.y);
    if (cover > 0.0) {
      float n = clamp(q.x / max(w, 0.01), -1.0, 1.0), deep = sqrt(1.0 - n * n);
      float neck = kind < 0.5 ? 1.26 : kind < 1.5 ? 1.13 : 0.96, room = kind < 0.5 ? 1.02 : kind < 1.5 ? 0.86 : 0.86;
      // A round bottle is a lens, so what is behind it appears mirrored.
      float through = lamp(px - vec2(n * uCell * 1.9, -(q.y - 0.5) * uCell * 0.5));
      vec3 back = uDark > 0.5 ? uBase * 0.6 + uLight * through * 0.5 : uBase * (0.8 + 0.2 * through);
      float level = room * state.z, top = level + state.y * n * 0.16, wet = smoothstep(soft, -soft, q.y - top);
      float thick = deep * w * 3.0;
      vec3 dyed = pow(juice, vec3(0.3 + thick * 1.25));
      vec3 inside = mix(back * 0.86, (uDark > 0.5 ? back * 1.9 + uLight * through * 0.75 + 0.035 : back * 1.06) * dyed, wet);
      float lift = uDark > 0.5 ? 1.0 : 0.3;
      inside += (juice * 0.75 + 0.25) * bell((q.y - top) * 42.0) * (0.1 + through * 0.75) * deep * lift;
      // Fine bubbles against the glass.
      vec2 b = vec2(n * 3.0, q.y * 11.0) + id;
      float bead = hash(dot(floor(b), vec2(7.0, 31.0)));
      inside += wet * step(0.86, bead) * smoothstep(0.2, 0.08, length(fract(b) - 0.5)) * through * 0.35 * (juice + 0.4) * lift;
      inside *= mix(0.42, 1.0, smoothstep(0.0, 0.5, deep));
      // Some have a paper label, which the lamp shines through.
      float tag = kind < 1.5 && kind > 0.5 ? 0.0 : step(0.38, hash(id + 31.0));
      float paper = tag * smoothstep(0.17, 0.19, q.y) * smoothstep(0.62, 0.6, q.y);
      float mark = smoothstep(0.125, 0.105, length(vec2(asin(n) * w, q.y - 0.42))) + smoothstep(0.012, 0.0, abs(q.y - 0.235)) * step(abs(n), 0.5);
      vec3 sheet = mix(vec3(1.0, 0.95, 0.84), juice * 0.9, min(1.0, mark));
      inside = mix(inside, sheet * (uDark > 0.5 ? 0.05 + uLight * through * 0.75 : vec3(0.92)) * (0.45 + 0.55 * deep), paper);
      if (q.y > neck) inside = mix(vec3(0.93, 0.9, 0.86), juice * 0.55, step(0.5, hash(id + 41.0))) * (uDark > 0.5 ? 0.06 + here * 0.5 : 0.95) * (0.35 + 0.65 * deep) * (0.88 + 0.12 * step(0.5, fract(asin(n) * 5.0)));
      // Glass catches light on both edges and along one side.
      inside += uLight * (pow(1.0 - deep, 3.0) * 0.55 * here * lift + bell((n + 0.64) * 8.0) * smoothstep(0.03, 0.12, q.y) * smoothstep(room, room - 0.14, q.y) * (0.07 + 0.34 * here));
      c = mix(c, inside, cover);
    }
  }
  if (y < board) {
    float grain = 0.86 + 0.14 * hash(floor(px.y * 0.7) + row * 7.0 + floor(px.x / 90.0 + hash(floor(px.y / 4.0)) * 9.0));
    c = uWood * grain * (uDark > 0.5 ? 0.12 + 0.62 * here : 0.95);
    // Colored light falls from each bottle onto the edge of its shelf.
    c += juice * full * state.z * here * (uDark > 0.5 ? 0.5 : 0.14) * bell(q.x * 2.6) * smoothstep(0.0, 1.0, y / board);
    c += uLight * here * 0.35 * smoothstep(board - 2.2, board - 0.6, y);
    c *= 0.72 + 0.28 * smoothstep(0.0, board * 0.5, y);
  }
  outColor = vec4(c, 1.0);
}`;

const random = (n: number) => (((Math.sin(n * 61.7 + 13.1) * 43758.5453) % 1) + 1) % 1;

/** Shelves of juice with a lamp behind them. The light follows the pointer, and bottles wobble when you brush past. */
export default function BottleShelf({
  size = 92,
  glow = 1,
  reach = 330,
  tipsy = 1,
  fill = 0.78,
  colors = JUICES,
  wood = '#9a5d2f',
  light = '#ffe2b0',
  children,
  style,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  ...rest
}: BottleShelfProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const s = useRef({
    time: 0,
    x: -1,
    y: 0,
    aim: null as readonly [number, number] | null,
    cell: 90,
    cols: 1,
    // Lean, speed of leaning, slosh and speed of sloshing for every bottle.
    all: new Float32Array(MOST * 4),
    out: new Float32Array(MOST * 4)
  });

  const wake = useOnscreenFrame(canvas, (_, delta, still) => {
    const gpu = shader.current, element = canvas.current!, v = s.current;
    const w = element.clientWidth, h = element.clientHeight;
    if (!gpu || !w || !h) return false;
    // On huge screens bottles get larger, so there are never too many.
    let cell = size;
    while ((Math.ceil(w / cell) + 1) * Math.ceil(h / (cell * 1.86)) > MOST) cell *= 1.08;
    const row = cell * 1.86;
    v.cell = cell;
    v.cols = Math.ceil(w / cell) + 1;
    if (!still) v.time += delta;
    const wander = [w * (0.5 + 0.32 * Math.sin(v.time * 0.23)), h * (0.5 + 0.2 * Math.sin(v.time * 0.31 + 1))] as const;
    const [gx, gy] = v.aim ?? wander, ease = v.x < 0 || still ? 1 : 1 - Math.exp(-delta * (v.aim ? 9 : 1.6));
    v.x += (gx - v.x) * ease;
    v.y += (gy - v.y) * ease;
    const { all, out } = v, steps = 3, dt = Math.min(delta, 0.034) / steps;
    for (let i = 0; i < MOST; i++) {
      const n = i * 4;
      for (let k = 0; k < steps && !still; k++) {
        if (all[n] || all[n + 1]) {
          const before = all[n];
          // A rocking bottle falls back at the same rate however little it leans, so it speeds up as it settles.
          all[n + 1] -= Math.sign(before || all[n + 1]) * 7.5 * dt;
          all[n] = Math.max(-0.13, Math.min(0.13, before + all[n + 1] * dt));
          if (before * all[n] < 0 || (!before && Math.abs(all[n + 1]) < 0.09)) {
            all[n + 1] *= 0.68;
            if (Math.abs(all[n + 1]) < 0.12) all[n] = all[n + 1] = 0;
          }
        }
        all[n + 3] += (-all[n + 2] * 150 - all[n + 3] * 1.9 - all[n + 1] * 26) * dt;
        all[n + 2] = Math.max(-1.4, Math.min(1.4, all[n + 2] + all[n + 3] * dt));
      }
      out[n] = all[n];
      out[n + 1] = still ? 0 : all[n + 2];
      out[n + 2] = Math.min(1, Math.max(0, fill * (0.72 + 0.42 * random(i))));
    }
    const css = getComputedStyle(element), base = toRgb(css.backgroundColor);
    const juice = new Float32Array(32), palette = colors.length ? colors.slice(0, 8) : JUICES;
    palette.forEach((color, i) => juice.set(toRgb(color), i * 4));
    gpu.draw(
      {
        uCell: cell, uRow: row, uCols: v.cols, uGlow: glow, uReach: reach, uLamp: [v.x, v.y], uState: out, uJuice: juice, uJuices: palette.length,
        uBase: base, uWood: toRgb(css.color), uLight: toRgb(css.outlineColor), uDark: +(base[0] + base[1] + base[2] < 1.5)
      },
      1.5
    );
    return !still;
  });
  useEffect(() => {
    const gpu = createPixelShader(canvas.current!, FRAGMENT, wake);
    shader.current = gpu;
    wake();
    return () => {
      gpu?.dispose();
      shader.current = null;
    };
  }, [wake]);

  /** Position of the bottle under a point. */
  const under = (x: number, y: number) => {
    const v = s.current, row = Math.floor((canvas.current!.clientHeight - y) / (v.cell * 1.86));
    const f = Math.sin((row + 3) * 91.345 + 47.2) * 47453.5453, shift = f - Math.floor(f);
    return { row, col: x / v.cell + shift };
  };
  return (
    <div
      {...rest}
      onPointerMove={e => {
        const v = s.current, box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
        const push = v.aim ? x - v.aim[0] : 0;
        v.aim = [x, y];
        const { row, col } = under(x, y), i = (row * v.cols + Math.floor(col)) * 4;
        // Only a quick brush makes a bottle rock.
        if (Math.abs(push) > 5 && v.all[i] !== undefined && Math.abs(v.all[i + 1]) < 0.5) v.all[i + 1] += Math.sign(push) * Math.min(1.15, Math.abs(push) * 0.05) * tipsy;
        wake();
        onPointerMove?.(e);
      }}
      onPointerLeave={e => {
        s.current.aim = null;
        onPointerLeave?.(e);
      }}
      onPointerDown={e => {
        const v = s.current, box = e.currentTarget.getBoundingClientRect(), hit = under(e.clientX - box.left, e.clientY - box.top);
        // A knock on the shelf runs along the row.
        for (let c = 0; c < v.cols; c++) {
          const far = c + 0.5 - hit.col, i = (hit.row * v.cols + c) * 4;
          if (v.all[i] !== undefined) v.all[i + 1] += (Math.sign(far) || 1) * 1.25 * Math.exp(-Math.abs(far) * 0.32) * tipsy;
        }
        onPointerDown?.(e);
      }}
      style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', background: 'var(--background, #0b0807)', ...style }}
    >
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, zIndex: -1, width: '100%', height: '100%', color: wood, outlineColor: light, backgroundColor: 'var(--background, #0b0807)', pointerEvents: 'none' }} />
      {children}
    </div>
  );
}
