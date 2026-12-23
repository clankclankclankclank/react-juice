'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface CutPaperProps extends ComponentProps<'div'> {
  /** Color of the deepest sheet. */
  color?: string;
  /** Color of the top sheet. Your card color by default, so content sits on it naturally. */
  paper?: string;
  /** Number of sheets, from 2 to 10. */
  layers?: number;
  /** Size of the shapes in pixels. */
  scale?: number;
  /** Space between the sheets. More space gives longer shadows. */
  depth?: number;
  /** How fast the cuts change shape. 0 holds them still. */
  speed?: number;
  /** How far the sheets shift with the pointer, from 0 to 1. */
  parallax?: number;
  /** Paper texture, from 0 to 1. */
  grain?: number;
}

const FRAGMENT = `
uniform float uTime, uLayers, uScale, uDepth, uGrain, uDark;
uniform vec2 uLean;
uniform vec3 uColor, uPaper;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec2 slope(vec3 p) {
  float a = 6.2832 * hash(p.xy + p.z * 19.7);
  // Slopes turn in place, so the shapes breathe instead of sliding by.
  a += uTime * (0.5 + 0.7 * hash(p.yx + 3.1));
  return vec2(cos(a), sin(a));
}

float noise(vec2 p, float seed) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(slope(vec3(i, seed)), f);
  float b = dot(slope(vec3(i + vec2(1, 0), seed)), f - vec2(1, 0));
  float c = dot(slope(vec3(i + vec2(0, 1), seed)), f - vec2(0, 1));
  float d = dot(slope(vec3(i + 1.0, seed)), f - 1.0);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// How far inside sheet number n this point is, in pixels. Negative means it has been cut away.
float sheet(vec2 px, float n) {
  float up = n / (uLayers - 1.0);
  vec2 p = (px + uLean * (up - 0.5)) / uScale;
  float land = noise(p * 0.62, 0.0) + 0.42 * noise(p * 1.25 + 7.0, 1.0);
  // Every sheet is cut by hand, so no two edges are quite parallel.
  land += 0.1 * noise(p * 1.5 + n * 3.7, 2.0 + n);
  return (land - (up * 0.92 - 0.52)) * uScale * 0.95;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr) - uSize * 0.5;
  vec3 color = uColor;
  float fibre = hash(floor(px * 1.3)) * 0.6 + noise(px * 0.16, 9.0) * 0.8;
  vec2 lamp = vec2(-0.5, -0.86);
  for (float n = 1.0; n < uLayers; n++) {
    float up = n / (uLayers - 1.0);
    // The shadow is this same sheet, seen from a little closer to the lamp.
    float near = sheet(px + lamp * uDepth * 0.35, n);
    float far = sheet(px + lamp * uDepth, n);
    float dim = 0.42 * smoothstep(-uDepth * 0.25, uDepth * 0.3, near) + 0.32 * smoothstep(-uDepth * 0.8, uDepth * 0.8, far);
    color *= 1.0 - dim * (uDark > 0.5 ? 0.95 : 0.5);

    float d = sheet(px, n);
    float cover = smoothstep(-0.6, 0.6, d);
    vec3 face = mix(uColor, uPaper, pow(up, 0.85));
    // The cut edge of thick paper catches the lamp.
    float lit = smoothstep(2.4, 0.6, d) * clamp((d - sheet(px + lamp * 3.0, n)) * 0.4, 0.0, 1.0);
    face += lit * (uDark > 0.5 ? 0.16 : 0.3);
    face *= 1.0 + (fibre - 0.3) * 0.09 * uGrain;
    color = mix(color, face, cover);
  }
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** Stacked sheets of cut paper, from your card color down to your primary color. */
export default function CutPaper({
  color = 'var(--primary, #4f8dff)',
  paper = 'var(--card, Canvas)',
  layers = 6,
  scale = 420,
  depth = 26,
  speed = 0.35,
  parallax = 0.5,
  grain = 0.6,
  children,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: CutPaperProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const view = useRef({ clock: 3, x: 0, y: 0, toX: 0, toY: 0 });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    if (!surface || !shader.current) return false;
    const at = view.current;
    at.clock += delta * speed;
    const ease = still ? 1 : 1 - Math.exp(-delta * 4);
    at.x += (at.toX - at.x) * ease;
    at.y += (at.toY - at.y) * ease;
    const css = getComputedStyle(surface);
    const top = toRgb(css.outlineColor);
    shader.current.draw({
      uTime: at.clock,
      uLayers: Math.min(Math.max(Math.round(layers), 2), 10),
      uScale: Math.max(scale, 20),
      uDepth: Math.max(depth, 0.5),
      uGrain: grain,
      uDark: top[0] * 0.3 + top[1] * 0.59 + top[2] * 0.11 < 0.5 ? 1 : 0,
      uLean: [at.x * parallax * 120, at.y * parallax * 120],
      uColor: toRgb(css.color),
      uPaper: top
    }, 1.5);
    return speed > 0 || Math.hypot(at.toX - at.x, at.toY - at.y) > 0.002;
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

  const lean = (x: number, y: number) => {
    view.current.toX = x;
    view.current.toY = y;
    wake();
  };

  return (
    <div
      {...rest}
      ref={root}
      style={{ position: 'relative', isolation: 'isolate', ...style }}
      onPointerMove={event => {
        const box = root.current!.getBoundingClientRect();
        lean(0.5 - (event.clientX - box.left) / box.width, 0.5 - (event.clientY - box.top) / box.height);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
        lean(0, 0);
        onPointerLeave?.(event);
      }}
    >
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the paper color for the shader.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: `0 solid ${paper}`, background: paper }}
      />
      {children}
    </div>
  );
}
