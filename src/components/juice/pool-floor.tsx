'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface PoolFloorProps extends ComponentProps<'div'> {
  /** Color of the water. */
  color?: string;
  /** Depth of the water. Deeper water bends the light more. */
  depth?: number;
  /** Size of the waves in pixels. */
  scale?: number;
  /** Size of the floor tiles in pixels. 0 leaves a smooth floor. */
  tile?: number;
  /** Speed of the water. 0 holds it still. */
  speed?: number;
  /** Strength of the sunlight, from 0 to 1. */
  light?: number;
  /** Lets the pointer make ripples. */
  ripples?: boolean;
}

const DROPS = 8;

// Each point on the surface bends sunlight toward the floor. Where the bent rays bunch up, the floor
// is bright. The bunching comes straight from the curvature of the waves, so the light is worked out
// rather than painted on.
const FRAGMENT = `
uniform float uTime, uDepth, uScale, uTile, uLight, uDark;
uniform vec3 uColor;
uniform vec4 uDrops[${DROPS}];

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }

// Slope in xy, curvature (xx, yy, xy) in the out value.
vec2 water(vec2 p, out vec3 bend) {
  vec2 slope = vec2(0.0);
  bend = vec3(0.0);
  float turn = 0.4;
  float size = 1.0;
  for (int i = 0; i < 9; i++) {
    vec2 k = vec2(cos(turn), sin(turn)) * size;
    float at = dot(k, p) + uTime * sqrt(size) * 1.15 + float(i) * 1.7;
    float tall = 0.36 / pow(size, 1.45);
    slope += k * tall * cos(at);
    bend -= vec3(k.x * k.x, k.y * k.y, k.x * k.y) * tall * sin(at);
    turn += 2.399;
    size *= 1.19;
  }
  for (int i = 0; i < ${DROPS}; i++) {
    float age = uDrops[i].z;
    if (age < 0.0) continue;
    vec2 away = p - uDrops[i].xy;
    float r = max(length(away), 0.05);
    vec2 n = away / r;
    float x = r - age * 2.6;
    float tall = uDrops[i].w * exp(-x * x * 1.6) * exp(-age * 1.1) * smoothstep(0.0, 0.45, age) / (1.0 + r * 0.35);
    float wave = cos(x * 5.0);
    slope += n * tall * wave;
    float curve = -5.0 * tall * sin(x * 5.0);
    bend += curve * vec3(n.x * n.x, n.y * n.y, n.x * n.y);
  }
  return slope;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 p = px / uScale;
  vec3 bend;
  vec2 slope = water(p, bend);
  // Steps back along the ray to the patch of surface that lights this point.
  vec2 from = p - water(p - slope * uDepth, bend) * uDepth;
  water(from, bend);

  float spread = bend.x + bend.y;
  float twist = bend.x * bend.y - bend.z * bend.z;
  // Each color bends by a slightly different amount, which gives the fringes.
  vec3 deep = uDepth * vec3(0.95, 1.0, 1.06);
  vec3 area = 1.0 + deep * spread + deep * deep * twist;
  // Past a fold the area turns negative. Three rays land there instead of one, so it stays bright.
  vec3 focus = 1.0 / (abs(area) + 0.09) + 3.2 * smoothstep(0.05, -0.12, area);
  focus = focus / (1.0 + focus * 0.07);

  vec2 seen = px + slope * uDepth * uScale * 0.22;
  float grout = 0.0;
  float shade = 0.5;
  if (uTile > 1.0) {
    vec2 cell = seen / uTile;
    vec2 edge = (0.5 - abs(fract(cell) - 0.5)) * uTile;
    grout = 1.0 - smoothstep(0.6, 2.2, min(edge.x, edge.y));
    shade = hash(floor(cell));
  }

  vec3 floorColor = uDark > 0.5 ? uColor * (0.2 + 0.07 * shade) : mix(vec3(1.0), uColor, 0.38 + 0.1 * shade);
  floorColor *= 1.0 - grout * (uDark > 0.5 ? 0.45 : 0.14);
  vec3 sun = uDark > 0.5 ? mix(uColor, vec3(1.0), 0.45) * 0.17 : vec3(0.17);
  vec3 color = floorColor + sun * (pow(focus, vec3(1.25)) - 0.8) * uLight * 0.62;
  // The surface itself catches a little sky where it tilts.
  color += (uDark > 0.5 ? 0.05 : 0.09) * uLight * smoothstep(0.55, 1.3, slope.x - slope.y);
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** Sunlight playing over the floor of a pool, with ripples that follow the pointer. */
export default function PoolFloor({
  color = 'var(--primary, #4f8dff)',
  depth = 0.62,
  scale = 54,
  tile = 64,
  speed = 1,
  light = 0.8,
  ripples = true,
  children,
  style,
  onPointerMove,
  onPointerDown,
  ...rest
}: PoolFloorProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const pool = useRef({ clock: 20, drops: new Float32Array(DROPS * 4).fill(-1), next: 0, x: 0, y: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    if (!surface || !shader.current) return false;
    const state = pool.current;
    state.clock += delta * speed;
    let rippling = false;
    for (let i = 0; i < DROPS; i++) {
      const at = i * 4 + 2;
      if (state.drops[at] < 0) continue;
      state.drops[at] += delta;
      if (still || state.drops[at] > 4) state.drops[at] = -1;
      else rippling = true;
    }
    const css = getComputedStyle(surface);
    const [r, g, b] = toRgb(css.outlineColor);
    shader.current.draw({
      uTime: state.clock,
      uDepth: depth,
      uScale: scale,
      uTile: tile,
      uLight: light,
      uDark: r * 0.3 + g * 0.59 + b * 0.11 < 0.5 ? 1 : 0,
      uColor: toRgb(css.color),
      uDrops: state.drops
    }, 1.5);
    return speed > 0 || rippling;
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

  const drop = (event: PointerEvent, strength: number, gap: number) => {
    if (!ripples) return;
    const box = canvas.current!.getBoundingClientRect();
    const state = pool.current;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (Math.hypot(x - state.x, y - state.y) < gap) return;
    Object.assign(state, { x, y });
    state.drops.set([x / scale, y / scale, 0, strength], state.next * 4);
    state.next = (state.next + 1) % DROPS;
    wake();
  };

  return (
    <div
      {...rest}
      ref={root}
      style={{ position: 'relative', isolation: 'isolate', ...style }}
      onPointerMove={event => {
        drop(event, 0.26, 46);
        onPointerMove?.(event);
      }}
      onPointerDown={event => {
        drop(event, 0.6, 0);
        onPointerDown?.(event);
      }}
    >
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the page color for the shader.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: '0 solid var(--background, Canvas)', background: `color-mix(in srgb, ${color} 24%, var(--background, Canvas))` }}
      />
      {children}
    </div>
  );
}
