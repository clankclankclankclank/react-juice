'use client';

import { useEffect, useRef, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface OneLightProps extends ComponentProps<'div'> {
  /** Light color. Follows your theme by default. */
  color?: string;
  /** How far the light travels, in pixels. */
  reach?: number;
  /** Brightness, from 0 to 1. */
  brightness?: number;
  /** Length of the shadows, in pixels. */
  shadow?: number;
  /** Size of the light source. Bigger lights give softer shadows. */
  softness?: number;
  /** Moves the light with the pointer. When off, people drag the light instead. */
  follow?: boolean;
  /** Sways gently until someone moves the light. */
  sway?: boolean;
}

const MAX = 16;

const FRAGMENT = `
uniform vec2 uLight;
uniform float uReach, uBright, uShadow, uSoft, uCount, uDark;
uniform vec3 uColor;
uniform vec4 uBoxes[${MAX}];
uniform vec4 uCorners[${MAX}];

float nearest(vec2 p) {
  float d = 1e5;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    float r = uCorners[i].x;
    vec2 q = abs(p - uBoxes[i].xy) - uBoxes[i].zw + r;
    d = min(d, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r + uCorners[i].y);
  }
  return d;
}

float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// Walks from the floor to the light. Near misses along the way give the soft edge.
float shade(vec2 from) {
  vec2 ray = uLight - from;
  float total = length(ray);
  ray /= max(total, 1e-3);
  float spread = uSoft / max(total, uSoft);
  float open = 1.0;
  // Each pixel walks at its own pace, which turns visible contour lines into fine grain.
  float stride = 0.6 + 0.8 * grain(gl_FragCoord.xy);
  float t = 1.0;
  for (int i = 0; i < 72; i++) {
    float d = nearest(from + ray * t);
    float reachFade = smoothstep(uShadow * 0.15, uShadow, t);
    open = min(open, mix(clamp(0.5 + 0.5 * d / (spread * t + 0.6), 0.0, 1.0), 1.0, reachFade));
    if (open < 0.004) break;
    t += clamp(abs(d) * 0.5, 1.2, 36.0) * stride;
    if (t >= total || t > uShadow) break;
  }
  return open * open * (3.0 - 2.0 * open);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  float far = distance(p, uLight) / uReach;
  float window = max(0.0, 1.0 - far * far);
  float glow = window * window / (1.0 + 4.0 * far * far);
  if (glow < 0.002) { outColor = vec4(0.0); return; }
  float open = shade(p);

  vec3 color = mix(uColor, vec3(1.0), 0.72 * exp(-far * 9.0));
  float shine = glow * open * uBright;
  float dither = (grain(gl_FragCoord.xy) - 0.5) / 160.0;
  if (uDark > 0.5) {
    float a = clamp(shine * 0.95 + dither * step(0.004, shine), 0.0, 1.0);
    outColor = vec4(color * a, a);
  } else {
    // On a light page the floor is already white, so the shadows do the work.
    float tint = clamp(glow * open * uBright * 0.42 + dither, 0.0, 1.0);
    float dim = (1.0 - open) * pow(window, 0.8) * 0.34 * (0.4 + 0.6 * uBright);
    vec3 shadowColor = uColor * 0.16;
    float a = tint + dim * (1.0 - tint);
    outColor = vec4(uColor * tint + shadowColor * dim * (1.0 - tint), a);
  }
}`;

/** One lamp for everything inside. Wrap each piece in `Lit` to give it a lit edge and a real shadow. */
export function OneLight({
  color = 'var(--primary, #4f8dff)',
  reach = 760,
  brightness = 0.8,
  shadow = 260,
  softness = 26,
  follow = false,
  sway = true,
  children,
  style,
  onPointerMove,
  ...rest
}: OneLightProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lamp = useRef<HTMLButtonElement>(null);
  const shader = useRef<PixelShader | null>(null);
  // Positions run from 0 to 1 across the container, so the light keeps its place on resize.
  const light = useRef({ x: 0.5, y: 0.42, toX: 0.5, toY: 0.42, touched: false, grab: null as null | { x: number; y: number } });

  const wake = useOnscreenFrame(root, (time, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    if (!element || !surface || !lamp.current) return false;
    const at = light.current;
    const swaying = sway && !at.touched && !still;
    if (swaying) {
      at.toX = 0.5 + 0.045 * Math.sin(time * 0.5);
      at.toY = 0.42 + 0.17 * Math.sin(time * 0.83);
    }
    const ease = still ? 1 : 1 - Math.exp(-delta * (at.grab ? 30 : 9));
    at.x += (at.toX - at.x) * ease;
    at.y += (at.toY - at.y) * ease;

    const width = element.clientWidth;
    const height = element.clientHeight;
    const x = at.x * width;
    const y = at.y * height;
    lamp.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;

    const box = surface.getBoundingClientRect();
    const boxes = new Float32Array(MAX * 4);
    const corners = new Float32Array(MAX * 4);
    const items = Array.from(element.querySelectorAll<HTMLElement>('[data-lit]'));
    const rects = items.map(item => item.getBoundingClientRect());
    items.forEach((item, i) => {
      const rect = rects[i];
      const left = rect.left - box.left;
      const top = rect.top - box.top;
      const gap = Math.hypot(Math.max(left - x, 0, x - left - rect.width), Math.max(top - y, 0, y - top - rect.height));
      item.style.setProperty('--light-x', `${(x - left).toFixed(1)}px`);
      item.style.setProperty('--light-y', `${(y - top).toFixed(1)}px`);
      item.style.setProperty('--light-on', (Math.max(0, 1 - gap / reach) ** 1.6 * brightness).toFixed(3));
      if (i >= MAX) return;
      boxes.set([left + rect.width / 2, top + rect.height / 2, rect.width / 2, rect.height / 2], i * 4);
      // A card right under the lamp throws no shadow, so its shadow melts away as the lamp moves over it.
      const inside = Math.min(x - left, left + rect.width - x, y - top, top + rect.height - y);
      const under = Math.min(Math.max((inside + 22) / 34, 0), 1);
      corners[i * 4 + 1] = under === 1 ? 1e4 : under * under * Math.max(rect.width, rect.height) * 0.5;
      corners[i * 4] = Math.min(parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0, rect.width / 2, rect.height / 2);
    });

    const resolved = getComputedStyle(surface);
    const [r, g, b] = toRgb(resolved.outlineColor);
    shader.current?.draw(
      {
        uLight: [x, y],
        uReach: reach,
        uBright: brightness,
        uShadow: shadow,
        uSoft: softness,
        uCount: Math.min(items.length, MAX),
        uDark: r * 0.3 + g * 0.59 + b * 0.11 < 0.5 ? 1 : 0,
        uColor: toRgb(resolved.color),
        uBoxes: boxes,
        uCorners: corners
      },
      1
    );
    return swaying || Math.abs(at.toX - at.x) + Math.abs(at.toY - at.y) > 0.0002;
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

  const moveTo = (x: number, y: number) => {
    const at = light.current;
    at.touched = true;
    at.toX = Math.min(Math.max(x, 0), 1);
    at.toY = Math.min(Math.max(y, 0), 1);
    wake();
  };
  const track = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    const at = light.current;
    if (!at.grab && !follow) return;
    const box = root.current!.getBoundingClientRect();
    const grab = at.grab ?? { x: 0, y: 0 };
    moveTo((event.clientX - box.left - grab.x) / box.width, (event.clientY - box.top - grab.y) / box.height);
  };
  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    light.current.grab = { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
  };
  const release = () => {
    light.current.grab = null;
  };
  const nudge = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.03;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!by) return;
    event.preventDefault();
    moveTo(light.current.toX + by[0], light.current.toY + by[1]);
  };

  return (
    <div {...rest} ref={root} onPointerMove={track} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the theme's background color.
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color, outline: '0 solid var(--background, Canvas)' }}
      />
      {children}
      <button
        ref={lamp}
        type="button"
        aria-label="Light. Drag it or use the arrow keys to move it."
        onPointerDown={grab}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={nudge}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 44,
          height: 44,
          padding: 0,
          border: 0,
          borderRadius: '50%',
          cursor: follow ? 'default' : 'grab',
          touchAction: 'none',
          pointerEvents: follow ? 'none' : 'auto',
          background: `radial-gradient(circle, #fff 0 17%, color-mix(in oklab, ${color} 60%, #fff) 21%, color-mix(in oklab, ${color} 45%, transparent) 34%, transparent 70%)`
        }}
      />
    </div>
  );
}

/** A surface lit by the nearest `OneLight`. */
export function Lit({ children, style, ...rest }: ComponentProps<'div'>) {
  const spot = (size: string, amount: number) =>
    `radial-gradient(${size} circle at var(--light-x, 50%) var(--light-y, 0px), color-mix(in oklab, color-mix(in oklab, var(--primary, #4f8dff) 45%, #fff) calc(var(--light-on, 0) * ${amount}%), transparent), transparent)`;
  return (
    <div
      {...rest}
      data-lit=""
      style={{
        position: 'relative',
        borderRadius: 'var(--radius, 12px)',
        backgroundColor: 'var(--card, Canvas)',
        backgroundImage: spot('420px', 26),
        color: 'var(--card-foreground, CanvasText)',
        ...style
      }}
    >
      {children}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          padding: 1,
          borderRadius: 'inherit',
          pointerEvents: 'none',
          background: `${spot('360px', 130)}, color-mix(in oklab, var(--border, #8884) 80%, transparent)`,
          mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)'
        }}
      />
    </div>
  );
}

export default OneLight;
