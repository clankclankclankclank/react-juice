'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, type PixelShader } from '@/lib/pixel-shader';

export interface LocalSkyProps extends ComponentProps<'div'> {
  /** Hour to show, from 0 to 24. Leave it out to follow the visitor's clock. */
  hour?: number;
  /** Hour the sun comes up. */
  sunrise?: number;
  /** Hour the sun goes down. */
  sunset?: number;
  /** Cloud cover, from 0 to 1. */
  clouds?: number;
  /** Wind speed. 0 holds the clouds still. */
  wind?: number;
  /** Shows stars after dark. */
  stars?: boolean;
}

type Color = [number, number, number];
const hex = (value: number): Color => [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];

// Sun height, then the colors of the zenith, middle, horizon and glow at that height.
const MOODS: [number, Color, Color, Color, Color][] = [
  [-0.55, hex(0x03050f), hex(0x080d22), hex(0x131a38), hex(0x000000)],
  [-0.26, hex(0x070b24), hex(0x1b1f4b), hex(0x4a3566), hex(0x5a2c50)],
  [-0.08, hex(0x14204f), hex(0x50457f), hex(0xd8737a), hex(0xe0604e)],
  [0.05, hex(0x2a4785), hex(0x9a7fa6), hex(0xffa869), hex(0xff9a4a)],
  [0.24, hex(0x3a78c6), hex(0x93b8de), hex(0xffe0b4), hex(0xffd08a)],
  [0.6, hex(0x1f6ad0), hex(0x62a6ec), hex(0xc9e4fa), hex(0xfff0cc)]
];

function moodAt(height: number) {
  const next = MOODS.findIndex(([at]) => at >= height);
  if (next === 0) return MOODS[0].slice(1) as Color[];
  if (next < 0) return MOODS[MOODS.length - 1].slice(1) as Color[];
  const [from, ...before] = MOODS[next - 1];
  const [to, ...after] = MOODS[next];
  const mix = (height - from) / (to - from);
  return before.map((color, i) => color.map((v, c) => v + (after[i][c] - v) * mix) as Color);
}

/** Where the sun (or moon) is along its arc, and how high the sun stands from -1 to 1. */
function sunAt(hour: number, sunrise: number, sunset: number) {
  const day = Math.min(Math.max(sunset - sunrise, 1), 23);
  const since = (((hour - sunrise) % 24) + 24) % 24;
  if (since <= day) return { arc: since / day, height: Math.sin((since / day) * Math.PI) };
  const arc = (since - day) / (24 - day);
  return { arc, height: -Math.sin(arc * Math.PI) };
}

const clockHour = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
};

const FRAGMENT = `
uniform vec3 uZenith, uMiddle, uHorizon, uGlow;
uniform vec2 uSun, uMoon;
uniform float uHeight, uClouds, uDrift, uTime, uStars;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += noise(p) * size;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    size *= 0.5;
  }
  return sum;
}
float cover(vec2 p) {
  vec2 warp = vec2(fbm(p * 0.8 + uDrift * 0.4), fbm(p * 0.8 + 5.2)) - 0.5;
  float shape = fbm(p + warp * 1.3 + vec2(uDrift, 0.0));
  float edge = mix(0.74, 0.26, uClouds);
  return smoothstep(edge, edge + 0.3, shape);
}
float starLayer(vec2 p, float scale, float rare) {
  p *= scale;
  vec2 id = floor(p);
  float seed = hash(id);
  if (seed < rare) return 0.0;
  vec2 spot = vec2(hash(id + 3.1), hash(id + 8.7)) * 0.7 + 0.15;
  float d = length(fract(p) - spot);
  float twinkle = 0.65 + 0.35 * sin(uTime * (1.0 + seed * 3.0) + seed * 90.0);
  float size = mix(0.03, 0.09, hash(id + 1.7));
  return exp(-d * d / (size * size)) * twinkle * mix(0.35, 1.0, hash(id + 4.4));
}

void main() {
  vec2 uv = gl_FragCoord.xy / (uSize * uDpr);
  float aspect = uSize.x / uSize.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 sun = vec2(uSun.x * aspect, uSun.y);
  vec2 moon = vec2(uMoon.x * aspect, uMoon.y);
  float toSun = distance(p, sun);
  float dark = 1.0 - smoothstep(-0.34, -0.06, uHeight);
  float dayness = smoothstep(0.0, 0.5, uHeight);
  float low = smoothstep(-0.4, 0.0, uHeight) * (1.0 - smoothstep(0.1, 0.55, uHeight));

  vec3 sky = mix(uHorizon, uMiddle, smoothstep(0.0, 0.48, uv.y));
  sky = mix(sky, uZenith, smoothstep(0.32, 1.05, uv.y));
  sky = mix(sky, uGlow, exp(-toSun * 2.3) * mix(0.35, 0.8, low));
  sky += uGlow * low * 0.28 * exp(-uv.y * 5.0) * exp(-abs(p.x - sun.x) * 0.9);

  if (dark > 0.0) {
    float band = fbm(vec2(p.x * 1.4 + p.y * 1.1, p.y * 2.2 - p.x * 1.2));
    sky += vec3(0.10, 0.11, 0.2) * smoothstep(0.45, 0.8, band) * dark * smoothstep(0.1, 0.8, uv.y) * 0.55;
    float stars = starLayer(p, 26.0, 0.72) + starLayer(p + 3.0, 52.0, 0.7) * 0.7;
    sky += vec3(0.86, 0.91, 1.0) * stars * dark * uStars * smoothstep(0.04, 0.45, uv.y);

    float toMoon = distance(p, moon);
    float face = 1.0 - smoothstep(0.049, 0.052, toMoon);
    float bite = 1.0 - smoothstep(0.046, 0.060, distance(p, moon + vec2(-0.026, 0.014)));
    float marks = 0.86 + 0.2 * noise((p - moon) * 70.0);
    sky += vec3(0.5, 0.58, 0.85) * exp(-toMoon * 7.0) * 0.22 * dark;
    sky = mix(sky, vec3(0.97, 0.95, 0.89) * marks, face * (1.0 - bite) * dark);
  }

  vec3 sunColor = mix(vec3(1.0, 0.63, 0.36), vec3(1.0, 0.985, 0.93), smoothstep(0.0, 0.4, uHeight));
  float up = smoothstep(-0.16, -0.02, uHeight);
  sky = mix(sky, sunColor, exp(-max(toSun - 0.045, 0.0) * 15.0) * 0.75 * up);
  sky = mix(sky, sunColor * 1.08, (1.0 - smoothstep(0.044, 0.049, toSun)) * up);

  if (uClouds > 0.0) {
    vec2 q = vec2(p.x * 1.15, uv.y * 2.7 - 0.4);
    float here = cover(q);
    if (here > 0.002) {
      vec2 toward = normalize(mix(moon, sun, up) - p + 1e-4);
      float ahead = cover(q + toward * vec2(0.16, 0.3));
      float lit = clamp(0.62 + (here - ahead) * 0.9, 0.0, 1.0);
      vec3 bright = mix(uHorizon * 0.55 + uGlow * 0.6, vec3(1.0), dayness);
      vec3 shade = mix(mix(uZenith, uMiddle, 0.75), vec3(0.66, 0.76, 0.89), dayness);
      vec3 cloud = mix(shade, bright, lit);
      cloud += sunColor * exp(-toSun * 4.0) * (1.0 - here) * 0.7 * up;
      cloud = mix(cloud, uMiddle * 1.25 + 0.02, dark * 0.82);
      sky = mix(sky, cloud, here * mix(0.72, 0.94, dayness) * smoothstep(0.0, 0.22, uv.y));
    }
  }
  sky += (hash(gl_FragCoord.xy) - 0.5) / 128.0;
  outColor = vec4(clamp(sky, 0.0, 1.0), 1.0);
}`;

const css = (color: Color) => `rgb(${color.map(v => Math.round(v * 255)).join(' ')})`;

/**
 * A sky that keeps the visitor's time. Text inside it switches between dark and light so it stays
 * readable at any hour.
 */
export default function LocalSky({
  hour,
  sunrise = 6.5,
  sunset = 18.5,
  clouds = 0.45,
  wind = 1,
  stars = true,
  children,
  style,
  ...rest
}: LocalSkyProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const view = useRef({ hour: -1, drift: 0 });

  const wake = useOnscreenFrame(root, (time, delta, still) => {
    const element = root.current;
    if (!element) return false;
    const state = view.current;
    const goal = hour ?? clockHour();
    // Take the short way around midnight when the hour changes.
    const gap = ((((goal - state.hour) % 24) + 36) % 24) - 12;
    state.hour = state.hour < 0 || still || Math.abs(gap) < 0.002 ? goal : (state.hour + gap * (1 - Math.exp(-delta * 6)) + 24) % 24;
    state.drift += delta * wind * 0.022;

    const { arc, height } = sunAt(state.hour, sunrise, sunset);
    const [zenith, middle, horizon, glow] = moodAt(height);
    element.style.color = height > 0.14 ? '#0a1a33' : '#ffffff';
    element.style.background = `linear-gradient(${css(zenith)}, ${css(middle)} 55%, ${css(horizon)})`;
    const across = 0.12 + arc * 0.76;
    shader.current?.draw(
      {
        uZenith: zenith,
        uMiddle: middle,
        uHorizon: horizon,
        uGlow: glow,
        // After sunset the sun carries on just below the edge, so its glow fades instead of jumping.
        uSun: [height >= 0 ? across : arc < 0.5 ? 0.88 : 0.12, 0.09 + height * 0.72],
        uMoon: [across, 0.12 - Math.min(height, 0) * 0.66],
        uHeight: height,
        uClouds: clouds,
        uDrift: state.drift,
        uTime: still ? 0 : time % 1000,
        uStars: stars ? 1 : 0
      },
      1.5
    );
    return true;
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

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none' }} />
      {children}
    </div>
  );
}
