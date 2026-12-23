'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, type ComponentProps } from 'react';
export default function ElasticLink({
  children,
  tension = 320,
  onPointerMove,
  onPointerLeave,
  ...props
}: ComponentProps<'a'> & { tension?: number }) {
  const root = useRef<HTMLAnchorElement>(null),
    motion = useRef({ x: 50, y: 0, v: 0, target: 0 });
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const m = motion.current;
    for (let i = 0; i < 4; i++) {
      m.v += (((m.target - m.y) * tension - 10 * m.v) * dt) / 4;
      m.y += (m.v * dt) / 4;
    }
    if (still) m.y = m.v = 0;
    root.current!.querySelector('path[data-cord]')!.setAttribute('d', 'M0 12 Q' + m.x + ' ' + (12 + m.y) + ' 100 12');
    return Math.abs(m.v) + Math.abs(m.y - m.target) > 0.05;
  });
  return (
    <a
      ref={root}
      {...props}
      style={{
        position: 'relative',
        display: 'inline-block',
        fontSize: 24,
        color: 'inherit',
        textDecoration: 'none',
        ...props.style
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        motion.current.x = (100 * (e.clientX - b.left)) / b.width;
        motion.current.target = Math.min(25, Math.max(-16, e.clientY - b.bottom + 14));
        wake();
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        motion.current.target = 0;
        motion.current.v = -120;
        wake();
        onPointerLeave?.(e);
      }}
    >
      {children}
      <svg
        aria-hidden
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        style={{ position: 'absolute', width: '100%', height: 24, left: 0, bottom: -12, overflow: 'visible' }}
      >
        <path
          data-cord=""
          d="M0 12H100"
          stroke="var(--primary,#527cff)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </svg>
    </a>
  );
}
