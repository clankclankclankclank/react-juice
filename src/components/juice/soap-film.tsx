'use client';

import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface SoapFilmProps extends ComponentProps<'div'> {
  /** Your color, mixed into the film. */
  color?: string;
  /** How much of your color goes in, from 0 to 1. */
  tint?: number;
  /** Size of the swirls in pixels. */
  scale?: number;
  /** Thickness of the film. Thin film is dark and silver, thick film is pink and green. */
  thickness?: number;
  /** How fast it flows. 0 holds it still. */
  speed?: number;
  /** How strong the colors are, from 0 to 1. Keep it low behind long text. */
  strength?: number;
  /** Lets the pointer swirl the film. */
  swirl?: boolean;
}

// Light bounces off the front and the back of the film. The two reflections add up or cancel out
// depending on how thick the film is and on the wavelength, and that alone makes the colors.
const FRAGMENT = `
uniform float uTime, uTint, uScale, uThick, uStrength, uDark;
uniform vec3 uColor, uPage;
uniform vec4 uTouch;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += part * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    part *= 0.5;
  }
  return sum;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 away = px - uTouch.xy;
  float near = exp(-dot(away, away) / (2.0 * 120.0 * 120.0));
  float turn = near * uTouch.z;
  px = uTouch.xy + mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * away;

  vec2 p = px / uScale;
  vec2 pull = vec2(cloud(p + uTime * 0.11), cloud(p + vec2(5.2, 1.3) - uTime * 0.09));
  vec2 pull2 = vec2(cloud(p * 1.2 + pull * 2.6 + vec2(1.7, 9.2) + uTime * 0.06), cloud(p * 1.2 + pull * 2.6 + vec2(8.3, 2.8)));
  float body = cloud(p + pull2 * 2.4);
  // Soap drains downward, so the film is thinnest at the top.
  float thick = uThick * (60.0 + 900.0 * body + 260.0 * px.y / uSize.y) * (1.0 - 0.5 * near * uTouch.w);

  vec3 wave = vec3(650.0, 532.0, 450.0);
  vec3 phase = 6.28318 * 1.33 * 2.0 * thick / wave;
  vec3 bounce = 0.5 - 0.5 * cos(phase);
  // Real light is a spread of wavelengths, so the bands wash out as the film gets thicker.
  bounce = mix(vec3(0.5), bounce, exp(-thick / 1500.0));
  float grey = dot(bounce, vec3(0.3, 0.59, 0.11));
  // Real film is pearly rather than neon, so some of the color goes back to silver.
  bounce = mix(vec3(grey), bounce, 0.66);
  vec3 film = mix(bounce, uColor * (0.2 + 1.3 * grey), uTint);

  // A soft window reflected in the surface, bent by the swirls.
  float shine = smoothstep(0.62, 0.95, noise(p * 0.8 + pull2 * 1.1 + 4.0));
  vec3 color = uDark > 0.5
    ? mix(uPage, 0.07 + pow(film, vec3(1.15)) * 0.82, uStrength * 0.85) + shine * 0.06 * uStrength
    : mix(uPage, mix(vec3(1.0), film, 0.62), uStrength * 0.85) + shine * 0.08 * uStrength;
  color += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** A sheet of soap film, with colors worked out from how thick it is at every point. */
export default function SoapFilm({
  color = 'var(--primary, #4f8dff)',
  tint = 0.5,
  scale = 420,
  thickness = 0.8,
  speed = 1,
  strength = 0.7,
  swirl = true,
  children,
  style,
  onPointerMove,
  ...rest
}: SoapFilmProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const film = useRef({ clock: 8, x: 0, y: 0, toX: 0, toY: 0, turn: 0, toTurn: 0, press: 0, last: 0, placed: false });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    if (!surface || !shader.current) return false;
    const f = film.current;
    f.clock += delta * speed;
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    f.x += (f.toX - f.x) * ease;
    f.y += (f.toY - f.y) * ease;
    f.toTurn *= still ? 0 : Math.exp(-delta * 0.9);
    f.turn += (f.toTurn - f.turn) * (still ? 1 : 1 - Math.exp(-delta * 4));
    f.press *= still ? 0 : Math.exp(-delta * 1.4);
    const css = getComputedStyle(surface);
    const page = toRgb(css.outlineColor);
    shader.current.draw({
      uTime: f.clock,
      uTint: tint,
      uScale: Math.max(60, scale),
      uThick: thickness,
      uStrength: strength,
      uDark: page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.5 ? 1 : 0,
      uColor: toRgb(css.color),
      uPage: page,
      uTouch: [f.x, f.y, f.turn, f.press]
    }, 1.25);
    return speed > 0 || Math.abs(f.turn) > 0.005 || f.press > 0.01;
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

  const stir = (event: PointerEvent<HTMLDivElement>) => {
    if (swirl) {
      const f = film.current;
      const box = canvas.current!.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      if (!f.placed || event.timeStamp - f.last > 1500) Object.assign(f, { x, y, placed: true });
      else {
        const [dx, dy] = [x - f.toX, y - f.toY];
        f.toTurn = Math.max(-2.6, Math.min(2.6, f.toTurn + (dx - dy * 0.6) * 0.012));
        f.press = Math.min(1, f.press + Math.hypot(dx, dy) * 0.006);
      }
      Object.assign(f, { toX: x, toY: y, last: event.timeStamp });
      wake();
    }
    onPointerMove?.(event);
  };

  return (
    <div {...rest} ref={root} onPointerMove={stir} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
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
