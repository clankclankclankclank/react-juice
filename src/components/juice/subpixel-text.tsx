'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';

export interface SubpixelTextProps {
  children: string;
  /** Largest radius of the magnifier in pixels. It shrinks to fit short text. */
  radius?: number;
  /** How far the magnifier zooms in. */
  zoom?: number;
  /** Size of one screen pixel before zooming. */
  pixelSize?: number;
  /** Drifts across the text until someone points at it. When off, it only shows under the cursor and stays locked to it. */
  drift?: boolean;
  className?: string;
  style?: CSSProperties;
}

const FRAGMENT = `
uniform sampler2D uImage;
uniform vec2 uLens;
uniform float uRadius, uZoom, uPixel, uStrength;
uniform vec3 uInk, uPaper;

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  float d = distance(p, uLens) / uRadius;
  if (d >= 1.0) { outColor = vec4(0.0); return; }

  float bulge = (1.0 - smoothstep(0.45, 1.0, d)) * uStrength;
  vec2 source = uLens + (p - uLens) / mix(1.0, uZoom, bulge);
  vec2 cell = floor(source / uPixel);
  vec2 f = fract(source / uPixel);
  float size = uPixel * uDpr * mix(1.0, uZoom, bulge);

  float lod = max(0.0, log2(uPixel * uDpr) - 1.0);
  int stripe = int(min(2.0, floor(f.x * 3.0)));
  vec2 at = (cell + vec2((float(stripe) + 0.5) / 3.0, 0.5)) * uPixel / uSize;
  vec3 lit = mix(uPaper, uInk, textureLod(uImage, at, lod).r);
  vec3 plain = mix(uPaper, uInk, textureLod(uImage, source / uSize, 0.0).r);

  vec2 local = (vec2(fract(f.x * 3.0), f.y) - 0.5) * vec2(size / 3.0, size);
  float gap = size * 0.045;
  float corner = size * 0.09;
  vec2 q = abs(local) - vec2(size / 6.0, size * 0.5) + gap + corner;
  float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  float shape = clamp(0.5 - edge, 0.0, 1.0);

  vec3 only = vec3(stripe == 0, stripe == 1, stripe == 2);
  vec3 glass = only * (0.13 + 0.87 * lit) * shape;
  // Neighbouring stripes bleed a little, the way a real backlight does.
  glass += lit * 0.07;
  // A lit page is brighter than its stripes, so light themes would otherwise look black in here.
  glass = mix(glass, lit, 0.42 * dot(uPaper, vec3(0.3, 0.59, 0.11)));

  vec3 color = mix(plain, glass, smoothstep(5.0, 13.0, size));
  float alpha = clamp(bulge * 7.0, 0.0, 1.0);
  outColor = vec4(color * alpha, alpha);
}`;

/** Paints the element's text, exactly where the browser laid it out, as white on black. */
function rasterize(root: HTMLElement, text: Text, bleed: number, dpr: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((root.offsetWidth + bleed * 2) * dpr);
  canvas.height = Math.ceil((root.offsetHeight + bleed * 2) * dpr);
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const css = getComputedStyle(root);
  const box = root.getBoundingClientRect();
  context.scale(dpr, dpr);
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#fff';
  context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  if ('letterSpacing' in context) context.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
  const ascent = context.measureText('x').fontBoundingBoxAscent;
  const range = document.createRange();
  for (const word of text.data.matchAll(/\S+/g)) {
    range.setStart(text, word.index);
    range.setEnd(text, word.index + word[0].length);
    const rect = range.getClientRects()[0];
    if (rect) context.fillText(word[0], rect.left - box.left + bleed, rect.top - box.top + bleed + ascent);
  }
  return canvas;
}

export default function SubpixelText({
  children,
  radius = 36,
  zoom = 3,
  pixelSize = 3,
  drift = true,
  className,
  style
}: SubpixelTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const painted = useRef('');
  const lens = useRef({ x: 0, y: 0, toX: 0, toY: 0, strength: 0, hover: false, placed: false });

  const wake = useOnscreenFrame(root, (time, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    const text = element?.firstChild;
    if (!element || !surface || !shader.current || !(text instanceof Text)) return false;
    const { offsetWidth: width, offsetHeight: height } = element;
    const at = lens.current;

    if (!at.hover && drift) {
      at.toX = width * (still ? 0.7 : 0.46 + 0.38 * Math.sin(time * 0.36));
      at.toY = height * (still ? 0.5 : 0.5 + 0.2 * Math.sin(time * 0.67));
    }
    const follow = still || !at.placed || !drift ? 1 : 1 - Math.exp(-delta * (at.hover ? 16 : 3));
    at.x += (at.toX - at.x) * follow;
    at.y += (at.toY - at.y) * follow;
    at.placed = true;
    const goal = at.hover || drift ? 1 : 0;
    at.strength = still ? goal : at.strength + (goal - at.strength) * (1 - Math.exp(-delta * 9));

    const css = getComputedStyle(element);
    const dpr = Math.min(devicePixelRatio, 2);
    const key = [children, width, height, css.font, css.letterSpacing, radius, dpr, document.fonts.status].join();
    if (key !== painted.current) {
      painted.current = key;
      shader.current.setImage(rasterize(element, text, radius, dpr));
    }
    shader.current.draw({
      uLens: [at.x + radius, at.y + radius],
      // Leaves some of the text uncovered on narrow screens.
      uRadius: Math.min(radius, Math.max(20, width * 0.2)),
      uZoom: zoom,
      uPixel: pixelSize,
      uStrength: at.strength,
      uInk: toRgb(css.color),
      uPaper: toRgb(getComputedStyle(surface).outlineColor)
    });
    return drift || Math.abs(goal - at.strength) > 0.002 || Math.hypot(at.toX - at.x, at.toY - at.y) > 0.1;
  });

  useEffect(() => {
    if (!canvas.current) return;
    shader.current = createPixelShader(canvas.current, FRAGMENT, wake);
    painted.current = '';
    document.fonts.ready.then(wake);
    wake();
    return () => {
      shader.current?.dispose();
      shader.current = null;
    };
  }, [wake]);

  const move = (event: PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    lens.current.toX = event.clientX - box.left;
    lens.current.toY = event.clientY - box.top;
    if (!lens.current.hover && lens.current.strength < 0.05) lens.current.placed = false;
    lens.current.hover = true;
    wake();
  };
  const leave = () => {
    lens.current.hover = false;
    wake();
  };

  return (
    <span
      ref={root}
      className={className}
      style={{ position: 'relative', display: 'inline-block', ...style }}
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
    >
      {children}
      <canvas
        ref={canvas}
        aria-hidden
        style={{
          position: 'absolute',
          inset: -radius,
          width: `calc(100% + ${radius * 2}px)`,
          height: `calc(100% + ${radius * 2}px)`,
          maxWidth: 'none',
          pointerEvents: 'none',
          // Never drawn. It lets the browser resolve the theme's background color for the shader.
          outline: '0 solid var(--background, Canvas)'
        }}
      />
    </span>
  );
}
