'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, type ComponentProps } from 'react';
const button = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  borderRadius: 'var(--radius,14px)',
  border: '1px solid var(--border,#8884)',
  padding: '15px 23px',
  background: 'var(--card,Canvas)',
  color: 'var(--foreground,CanvasText)',
  font: 'inherit',
  fontWeight: 550,
  cursor: 'pointer',
  boxShadow: '0 6px 22px #0002,inset 0 1px #ffffff18'
} as const;

export default function PrismPress({
  children,
  tilt = 12,
  style,
  onPointerMove,
  onPointerLeave,
  onClick,
  ...props
}: ComponentProps<'button'> & { tilt?: number }) {
  const root = useRef<HTMLButtonElement>(null),
    shine = useRef<HTMLSpanElement>(null),
    ring = useRef<HTMLSpanElement>(null);
  const point = useRef({ x: 0.25, y: 0.2, a: 0.25, b: 0.2, r: 1 });
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const s = point.current;
    s.x += (s.a - s.x) * (1 - Math.exp(-15 * dt));
    s.y += (s.b - s.y) * (1 - Math.exp(-15 * dt));
    s.r = still ? 1 : Math.min(1, s.r + dt * 1.7);
    const x = still ? 0.25 : s.x,
      y = still ? 0.2 : s.y;
    root.current!.style.transform = still
      ? 'none'
      : 'perspective(500px) rotateX(' +
        (0.5 - y) * tilt +
        'deg) rotateY(' +
        (x - 0.5) * tilt +
        'deg) scale(' +
        (1 - 0.055 * Math.sin(s.r * Math.PI)) +
        ')';
    shine.current!.style.background =
      'radial-gradient(ellipse 65% 140% at ' + x * 100 + '% ' + y * 100 + '%,#fff8,transparent 72%)';
    ring.current!.style.transform = 'translate(-50%,-50%) scale(' + s.r + ')';
    ring.current!.style.opacity = String(1 - s.r);
    return s.r < 1 || Math.abs(s.a - s.x) + Math.abs(s.b - s.y) > 0.001;
  });
  return (
    <button
      ref={root}
      type="button"
      {...props}
      style={{
        ...button,
        overflow: 'hidden',
        background: 'linear-gradient(140deg,var(--primary,#527cff),color-mix(in srgb,var(--primary,#527cff),#000 24%))',
        color: 'var(--primary-foreground,white)',
        boxShadow:
          'inset 0 2px 1px #fff6,inset 0 -3px 3px #0004,0 10px 35px color-mix(in srgb,var(--primary,#527cff) 38%,transparent)',
        ...style
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        point.current.a = (e.clientX - b.left) / b.width;
        point.current.b = (e.clientY - b.top) / b.height;
        wake();
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        point.current.a = 0.5;
        point.current.b = 0.5;
        wake();
        onPointerLeave?.(e);
      }}
      onClick={(e) => {
        point.current.r = 0;
        ring.current!.style.left = point.current.x * 100 + '%';
        ring.current!.style.top = point.current.y * 100 + '%';
        wake();
        onClick?.(e);
      }}
    >
      <span ref={shine} style={{ position: 'absolute', inset: 0 }} />
      <span
        ref={ring}
        style={{
          position: 'absolute',
          opacity: 0,
          width: '230%',
          aspectRatio: '1',
          border: '2px solid #fff9',
          borderRadius: '50%',
          boxShadow: '0 0 22px #fff9'
        }}
      />
      <span style={{ position: 'relative', fontWeight: 600 }}>{children}</span>
    </button>
  );
}
