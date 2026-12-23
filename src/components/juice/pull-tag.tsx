'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export default function PullTag({
  label,
  threshold = 65,
  onRemove
}: {
  label: string;
  threshold?: number;
  onRemove?: () => void;
}) {
  const root = useRef<HTMLButtonElement>(null),
    m = useRef({ origin: 0, delta: 0, drag: false, x: 0, gone: false, done: false });
  const [hidden, set] = useState(false);
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const a = m.current,
      target = a.gone ? (a.x < 0 ? -1 : 1) * 180 : a.drag ? a.delta : 0;
    a.x = still ? target : a.x + (target - a.x) * (1 - Math.exp(-(a.drag ? 40 : 16) * dt));
    const b = root.current!,
      f = Math.min(1, Math.abs(a.x) / threshold);
    b.style.transform = still
      ? 'none'
      : 'translateX(' + a.x + 'px) rotate(' + a.x * 0.08 + 'deg) scale(' + (1 - 0.1 * f) + ')';
    b.style.opacity = String(a.gone ? Math.max(0, 1 - Math.abs(a.x) / 165) : 1 - f * 0.3);
    b.style.borderColor = f > 0.93 ? 'var(--primary,#527cff)' : 'var(--border,#8885)';
    if (a.gone && !a.done && Math.abs(a.x) > 164) {
      a.done = true;
      set(true);
      onRemove?.();
      return false;
    }
    return Math.abs(a.x - target) > 0.1;
  });
  return (
    <button
      hidden={hidden}
      ref={root}
      type="button"
      aria-label={'Remove ' + label}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        m.current.origin = e.clientX;
        m.current.drag = true;
        m.current.delta = 0;
      }}
      onPointerMove={(e) => {
        const a = m.current;
        if (a.drag) {
          a.delta = e.clientX - a.origin;
          wake();
        }
      }}
      onPointerUp={() => {
        const a = m.current;
        a.drag = false;
        a.gone = Math.abs(a.delta) >= threshold;
        wake();
      }}
      onPointerCancel={() => {
        m.current.drag = false;
        m.current.delta = 0;
        wake();
      }}
      onClick={(e) => {
        const a = m.current;
        if (!e.detail || Math.abs(a.delta) < 5) a.gone = true;
        a.delta = 0;
        wake();
      }}
      style={{
        touchAction: 'pan-y',
        userSelect: 'none',
        padding: '11px 16px',
        background: 'var(--card,Canvas)',
        border: '1px solid var(--border,#8885)',
        borderRadius: 40,
        color: 'inherit',
        cursor: 'grab',
        font: 'inherit'
      }}
    >
      <span style={{ color: 'var(--primary,#527cff)' }}>● </span>
      {label}　×
    </button>
  );
}
