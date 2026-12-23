'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface LeafShadeProps extends ComponentProps<'div'> {
  /** Color of the light. */
  color?: string;
  /** Width of one window in pixels. */
  scale?: number;
  /** How many leaves hang in front of it, from 0 to 1. */
  leaves?: number;
  /** How strong the light is, from 0 to 1. Keep it low behind long text. */
  light?: number;
  /** How hard the wind blows. 0 holds the leaves still. */
  wind?: number;
  /** How soft the edges of the shadows are, from 0 to 1. */
  soft?: number;
  /** Lets the pointer stir the leaves. */
  stir?: boolean;
}

const FRAGMENT = `
uniform float uTime, uScale, uLeaves, uLight, uSoft, uDark, uGust;
uniform vec3 uColor, uPage;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// One layer of leaves. Leaves close to the wall have crisp shadows, and far ones blur.
float leaves(vec2 p, float size, float blur, float seed) {
  float shade = 0.0;
  vec2 base = floor(p / size);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 cell = base + vec2(x, y);
      float r = hash(cell + seed);
      vec2 at = (cell + 0.5 + 0.55 * (vec2(r, hash(cell + seed + 9.0)) - 0.5)) * size;
      // Leaves bunch along branches, so some stretches of wall stay bare.
      float bunch = noise(at / (uScale * 0.42) + seed) * 0.8 + 0.2 * r;
      if (bunch < 1.0 - uLeaves * 0.9) continue;
      float phase = uTime * (1.1 + r) + r * 6.28 + at.x * 0.006;
      float sway = (sin(phase) * 0.22 + sin(phase * 2.7) * 0.07) * (0.7 + uGust * 2.4);
      vec2 d = p - at - vec2(sway * size * 0.35, 0.0);
      float angle = (hash(cell + seed + 3.0) - 0.5) * 2.2 + 0.9 + sway;
      d = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * d / (size * (0.62 + 0.36 * r));
      // Pointed at both ends, widest a little before the middle.
      float along = clamp(d.x + 0.12, -1.0, 1.0);
      float wide = 0.3 * (1.0 - along * along) * (1.0 - 0.25 * along);
      float edge = max(abs(d.y) - wide, abs(d.x + 0.12) - 1.0);
      shade = max(shade, 1.0 - smoothstep(-blur, blur, edge));
    }
  }
  return shade;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  // The sun is low and to one side, so the window falls across the wall at a slant.
  vec2 q = vec2(p.x - uSize.x * 0.5 + (p.y - uSize.y * 0.5) * 0.42, p.y - uSize.y * 0.5 - (p.x - uSize.x * 0.5) * 0.1);
  float gap = uScale * 1.28;
  vec2 w = vec2(mod(q.x + uScale * 0.5 + gap * 0.5, gap) - gap * 0.5, q.y);
  float tall = max(uScale * 1.3, uSize.y * 0.86);
  float soft = mix(2.0, 16.0, uSoft);
  // Shadows blur more the farther they fall.
  soft *= 0.75 + 0.6 * p.y / uSize.y;
  vec2 frame = vec2(uScale, tall) * 0.5 - abs(w);
  float window = smoothstep(-soft, soft, min(frame.x, frame.y));
  float bar = uScale * 0.028;
  float across = abs(w.x);
  float rows = tall / 3.0;
  float down = abs(mod(w.y + tall * 0.5 + rows * 0.5, rows) - rows * 0.5);
  window *= smoothstep(bar - soft * 0.7, bar + soft * 0.7, across) * smoothstep(bar - soft * 0.7, bar + soft * 0.7, down);

  float blur = 0.05 + 0.16 * uSoft;
  float size = uScale * 0.105;
  // Three branches at different distances. Where they cross, the shade gets deeper.
  float bright = 1.0 - leaves(q, size, blur, 1.0) * 0.8;
  bright *= 1.0 - leaves(q + 71.0, size * 1.35, blur * 1.8, 17.0) * 0.6;
  bright *= 1.0 - leaves(q + 233.0, size * 1.9, blur * 3.0, 31.0) * 0.45;
  float lit = window * bright * (0.88 + 0.12 * noise(q / 260.0 + uTime * 0.05));

  vec3 color = uDark > 0.5
    ? uPage + mix(uColor, vec3(1.0), 0.22) * lit * uLight * 0.5
    : mix(uPage * mix(vec3(1.0), mix(vec3(0.84), uColor, 0.12), uLight * 0.62), mix(uPage, mix(vec3(1.0), uColor, 0.07), 0.6), lit);
  // A touch of noise, so the soft edges never show bands.
  color += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** Window light on a wall, with the shadows of leaves moving in the wind. Calm enough to put text on. */
export default function LeafShade({
  color = 'var(--primary, #4f8dff)',
  scale = 420,
  leaves = 0.6,
  light = 0.6,
  wind = 0.6,
  soft = 0.45,
  stir = true,
  children,
  style,
  onPointerMove,
  ...rest
}: LeafShadeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const air = useRef({ clock: 4, gust: 0, x: 0, y: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    if (!surface || !shader.current) return false;
    const a = air.current;
    a.gust = still ? 0 : a.gust * Math.exp(-delta * 1.1);
    a.clock += delta * (wind + a.gust * 1.5);
    const css = getComputedStyle(surface);
    const page = toRgb(css.outlineColor);
    shader.current.draw({
      uTime: a.clock,
      uScale: Math.max(80, scale),
      uLeaves: leaves,
      uLight: light,
      uSoft: soft,
      uGust: a.gust,
      uDark: page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.5 ? 1 : 0,
      uColor: toRgb(css.color),
      uPage: page
    }, 1.5);
    return wind > 0 || a.gust > 0.01;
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

  const blow = (event: PointerEvent<HTMLDivElement>) => {
    const a = air.current;
    const far = Math.min(60, Math.hypot(event.clientX - a.x, event.clientY - a.y));
    Object.assign(a, { x: event.clientX, y: event.clientY });
    if (stir) {
      a.gust = Math.min(1, a.gust + far * 0.004);
      wake();
    }
    onPointerMove?.(event);
  };

  return (
    <div {...rest} ref={root} onPointerMove={blow} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the page color for the shader.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: '0 solid var(--background, Canvas)' }}
      />
      {children}
    </div>
  );
}
