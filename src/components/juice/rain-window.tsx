'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface RainWindowProps extends ComponentProps<'div'> {
  /** Color of most of the lights outside. */
  color?: string;
  /** How hard it rains, from 0 to 1. */
  rain?: number;
  /** Size of the drops. */
  drops?: number;
  /** How fast drops run down the glass. */
  speed?: number;
  /** How misted up the glass is, from 0 to 1. */
  mist?: number;
  /** How many lights are on outside, from 0 to 1. */
  lights?: number;
  /** Lets the pointer wipe the glass clear. */
  wipe?: boolean;
}

const WIPES = 16;

const FRAGMENT = `
uniform float uTime, uRain, uDrops, uMist, uLights, uDark;
uniform vec3 uColor, uPaper;
uniform vec4 uWipes[${WIPES}];

vec3 hash3(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}

// The street outside, already out of focus. blur runs from 0 (seen through a drop) to 1.
vec3 street(vec2 p, float blur) {
  float glow = exp(-pow((p.y - 0.62) * 2.4, 2.0));
  vec3 night = mix(uPaper, uColor, uDark > 0.5 ? 0.05 + 0.13 * glow : 0.16 + 0.2 * glow);
  vec3 color = night;
  float scale = 4.5;
  for (int layer = 0; layer < 3; layer++) {
    vec2 q = p * scale + float(layer) * 17.3;
    vec2 id = floor(q);
    for (int i = 0; i < 9; i++) {
      vec2 cell = id + vec2(i % 3, i / 3) - 1.0;
      vec3 h = hash3(cell + float(layer) * 71.0);
      vec2 middle = cell + 0.2 + 0.6 * h.xy;
      float height = (middle.y - float(layer) * 17.3) / scale;
      float busy = mix(0.12, 0.85, exp(-pow((height - 0.62) * 3.2, 2.0)));
      if (h.z > busy * uLights * 1.25) continue;
      vec3 k = hash3(cell * 1.7 + 9.0);
      float size = 0.13 + 0.2 * k.x + blur * 0.16;
      float soft = 0.03 + blur * 0.26;
      float d = distance(q, middle);
      float disc = 1.0 - smoothstep(size - soft, size + soft, d);
      disc *= 0.72 + 0.28 * smoothstep(0.0, size, d);
      disc *= 0.8 + 0.2 * sin(uTime * (0.4 + k.y) + k.z * 40.0);
      vec3 tint = k.y < 0.55 ? uColor : k.y < 0.85 ? vec3(1.0, 0.72, 0.4) : vec3(1.0, 0.35, 0.3);
      float amount = disc * (0.75 - 0.33 * blur);
      color = uDark > 0.5 ? color + tint * amount * 0.72 : mix(color, tint, amount * 0.6);
    }
    scale *= 1.55;
  }
  return color;
}

// Beads that cling to the glass. xy is which way the drop bends light, z is how much of it is here.
vec3 beads(vec2 p, float scale, float amount) {
  vec2 q = p * scale;
  vec2 id = floor(q);
  vec3 h = hash3(id + 3.0);
  if (h.z > amount) return vec3(0.0);
  float life = fract(uTime * (0.03 + 0.05 * h.x) + h.y);
  float size = (0.12 + 0.26 * hash3(id + 8.0).x) * smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.86, life);
  vec2 off = q - id - 0.5 - (h.xy - 0.5) * 0.4;
  off.y *= 0.88;
  float d = length(off) / max(size, 1e-3);
  return vec3(off / max(size, 1e-3), 1.0) * (1.0 - smoothstep(0.84, 1.0, d));
}

// Heavy drops that stick, slip and leave a wet trail. w is how much mist the trail has cleared.
vec4 runners(vec2 p, float scale, float amount) {
  vec2 q = p * vec2(scale, scale * 0.17);
  float column = floor(q.x);
  q.y += hash3(vec2(column, 5.0)).x * 7.0;
  vec2 id = vec2(column, floor(q.y));
  vec3 h = hash3(id * 1.3 + 20.0);
  if (h.z > amount) return vec4(0.0);
  vec2 f = vec2(fract(q.x) - 0.5, fract(q.y));
  float k = fract(uTime * (0.045 + 0.05 * h.x) + h.y * 9.0);
  float head = 0.05 + 0.88 * (k + 0.034 * sin(k * 27.0 + h.x * 6.0));
  float path = (h.x - 0.5) * 0.34 + 0.1 * sin(f.y * 11.0 + h.y * 30.0);
  float grown = smoothstep(0.0, 0.05, k) * smoothstep(1.0, 0.94, k);
  float size = (0.15 + 0.11 * h.y) * grown;
  vec2 off = vec2(f.x - path, (f.y - head) / 0.17);
  // Teardrop: narrower above the middle than below it.
  off.x *= 1.0 + 0.7 * smoothstep(0.0, -size * 2.0, off.y);
  off.y *= off.y < 0.0 ? 0.62 : 0.95;
  float drop = (1.0 - smoothstep(0.86, 1.0, length(off) / max(size, 1e-3))) * step(0.01, grown);
  float above = step(f.y, head) * smoothstep(0.02, 0.1, f.y) * grown;
  float fade = smoothstep(0.75, 0.0, head - f.y);
  float trail = above * fade * (1.0 - smoothstep(size * 0.45, size * 0.72, abs(f.x - path)));
  // The trail breaks into little beads behind the drop.
  float step1 = 0.052;
  float slot = floor(f.y / step1);
  vec2 bit = vec2(f.x - path - (hash3(vec2(slot, column)).x - 0.5) * 0.08, (fract(f.y / step1) - 0.5) * step1 / 0.17);
  float little = size * (0.18 + 0.2 * hash3(vec2(slot, column + 4.0)).y);
  float bead = above * fade * (1.0 - smoothstep(0.8, 1.0, length(bit) / max(little, 1e-3)));
  vec2 lens = off / max(size, 1e-3) * drop + bit / max(little, 1e-3) * bead * (1.0 - drop);
  return vec4(lens, max(drop, bead), max(trail, drop));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 p = px / uSize.y;
  // Drops keep their size in pixels, whatever the size of the window.
  vec2 g = px / (560.0 * uDrops);

  vec3 a = beads(g, 34.0, uRain * 0.62);
  vec3 b = beads(g + 4.7, 17.0, uRain * 0.3);
  vec4 c = runners(g, 9.0, uRain * 0.75);
  vec4 d = runners(g * 1.0 + 3.1, 14.0, uRain * 0.6);
  float clear = max(c.w, d.w);

  for (int i = 0; i < ${WIPES}; i++) {
    if (uWipes[i].z <= 0.0) continue;
    vec2 from = uWipes[i].xy;
    clear = max(clear, uWipes[i].z * (1.0 - smoothstep(18.0, 44.0, distance(px, from))));
  }

  // Bigger drops sit in front of smaller ones.
  vec3 lens = a * (1.0 - clear);
  lens = mix(lens, b, step(0.01, b.z) * (1.0 - clear));
  lens = mix(lens, d.xyz, step(0.01, d.z));
  lens = mix(lens, c.xyz, step(0.01, c.z));

  // A drop is a tiny lens, so the street appears upside down in it.
  vec2 view = p - lens.xy * 0.16 * lens.z;
  float blur = mix(uMist, 0.0, max(lens.z, clear * 0.85));
  vec3 color = street(view, 0.12 + blur * 0.88);
  color = mix(color, mix(uPaper, uDark > 0.5 ? vec3(1.0) : uColor, 0.16), blur * (uDark > 0.5 ? 0.2 : 0.35));
  float edge = dot(lens.xy, lens.xy) * lens.z;
  color *= 1.0 - edge * 0.38 * smoothstep(-0.3, 1.0, -lens.y);
  color += lens.z * 0.32 * smoothstep(0.3, 0.0, distance(lens.xy, vec2(-0.32, -0.42)));
  color += lens.z * edge * 0.12 * smoothstep(0.0, 1.0, lens.y);
  color += (hash3(px).x - 0.5) / 160.0;
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** A misted window on a rainy night. Drops bend the street lights behind them. */
export default function RainWindow({
  color = 'var(--primary, #4f8dff)',
  rain = 0.7,
  drops = 1,
  speed = 1,
  mist = 0.8,
  lights = 0.7,
  wipe = true,
  children,
  style,
  onPointerMove,
  ...rest
}: RainWindowProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const glass = useRef({ clock: 40, wipes: new Float32Array(WIPES * 4), next: 0, x: -99, y: -99 });

  const wake = useOnscreenFrame(root, (_, delta) => {
    const surface = canvas.current;
    if (!surface || !shader.current) return false;
    const state = glass.current;
    state.clock += delta * speed;
    let misting = false;
    for (let i = 0; i < WIPES; i++) {
      state.wipes[i * 4 + 2] = Math.max(0, state.wipes[i * 4 + 2] - delta * 0.28);
      misting ||= state.wipes[i * 4 + 2] > 0;
    }
    const css = getComputedStyle(surface);
    const paper = toRgb(css.outlineColor);
    shader.current.draw({
      uTime: state.clock,
      uRain: rain,
      uDrops: Math.max(drops, 0.2),
      uMist: mist,
      uLights: lights,
      uDark: paper[0] * 0.3 + paper[1] * 0.59 + paper[2] * 0.11 < 0.5 ? 1 : 0,
      uColor: toRgb(css.color),
      uPaper: paper,
      uWipes: state.wipes
    }, 1.5);
    return speed > 0 || misting;
  });

  useEffect(() => {
    if (!canvas.current) return;
    shader.current = createPixelShader(canvas.current, FRAGMENT, wake);
    wake();
    return () => {
      shader.current?.dispose();
      shader.current = null;
    };
  }, [wake]);

  const smear = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (!wipe) return;
    const box = canvas.current!.getBoundingClientRect();
    const state = glass.current;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (Math.hypot(x - state.x, y - state.y) < 14) return;
    Object.assign(state, { x, y });
    state.wipes.set([x, y, 1, 0], state.next * 4);
    state.next = (state.next + 1) % WIPES;
    wake();
  };

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', ...style }} onPointerMove={smear}>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the page color for the shader.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: '0 solid var(--background, Canvas)', background: `color-mix(in srgb, ${color} 14%, var(--background, Canvas))` }}
      />
      {children}
    </div>
  );
}
