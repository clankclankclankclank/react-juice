'use client';
import { useEffect, useRef, type ComponentProps } from 'react';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LightSurfaceProps extends ComponentProps<'div'> {
  scrollFactor?: number;
  speed?: number;
  scale?: number;
  intensity?: number;
  interactive?: boolean;
  paused?: boolean;
  tint?: string;
  /** Most pixels drawn across. Higher is sharper on large screens and costs more. */
  detail?: number;
}
export default function LightSurface({
  fragment,
  children,
  scrollFactor = 0,
  speed = 1,
  scale = 1,
  intensity = 1,
  interactive = true,
  paused = false,
  tint = 'var(--primary,#607aff)',
  detail = 1100,
  style,
  onPointerMove,
  onPointerLeave,
  ...props
}: LightSurfaceProps & { fragment: string }) {
  const ref = useRef<HTMLCanvasElement>(null),
    shader = useRef<PixelShader | null>(null);
  const scene = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, time: 1.4 });
  const wake = useOnscreenFrame(ref, (_, dt, still) => {
    const gpu = shader.current;
    if (!gpu) return false;
    const s = scene.current;
    if (still) {
      s.x = s.y = 0.5;
    } else if (!paused) {
      s.time += dt * speed;
      const ease = 1 - Math.exp(-5 * dt);
      s.x += ((interactive ? s.tx : 0.5) - s.x) * ease;
      s.y += ((interactive ? s.ty : 0.5) - s.y) * ease;
    }
    const css = getComputedStyle(ref.current!);
    gpu.draw(
      {
        time: s.time + (still || paused ? 0 : scrollFactor * window.scrollY),
        cursor: [s.x, s.y],
        scale: Math.max(0.1, scale),
        amount: intensity,
        tint: toRgb(css.color),
        base: toRgb(css.backgroundColor)
      },
      Math.min(1.5, detail / Math.max(1, ref.current!.clientWidth))
    );
    return !paused && !still;
  });
  useEffect(() => {
    const gpu = createPixelShader(ref.current!, fragment, wake);
    shader.current = gpu;
    if (gpu) {
      ref.current!.style.opacity = '1';
      wake();
    }
    return () => {
      gpu?.dispose();
      shader.current = null;
    };
  }, [wake, fragment]);
  return (
    <div
      {...props}
      style={{
        position: 'relative',
        isolation: 'isolate',
        background:
          'radial-gradient(ellipse at 55% 80%,color-mix(in srgb,' +
          tint +
          ' 44%,transparent),var(--background,#080910) 72%)',
        ...style
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        scene.current.tx = (e.clientX - b.left) / b.width;
        scene.current.ty = 1 - (e.clientY - b.top) / b.height;
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        scene.current.tx = scene.current.ty = 0.5;
        onPointerLeave?.(e);
      }}
    >
      <canvas
        aria-hidden
        ref={ref}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: -1,
          pointerEvents: 'none',
          opacity: 0,
          color: tint,
          backgroundColor: 'var(--background,#080910)',
          borderRadius: 'inherit'
        }}
      />
      {children}
    </div>
  );
}
