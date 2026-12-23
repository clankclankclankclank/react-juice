'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState, useEffect } from 'react';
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

export default function HoldGate({
  duration = 1200,
  label = 'Hold to archive',
  onConfirm
}: {
  duration?: number;
  label?: string;
  onConfirm?: () => void;
}) {
  const root = useRef<HTMLButtonElement>(null),
    fill = useRef<HTMLSpanElement>(null),
    progress = useRef(0),
    timer = useRef<number | undefined>(undefined);
  const [state, set] = useState<'idle' | 'holding' | 'done'>('idle');
  const [left, count] = useState(0);
  function cancel() {
    if (state !== 'holding') return;
    clearTimeout(timer.current);
    set((s) => (s === 'holding' ? 'idle' : s));
  }
  function start() {
    if (state !== 'idle') return;
    progress.current = 0;
    set('holding');
    count(Math.ceil(duration / 100));
    const start = performance.now();
    function tick() {
      const remaining = duration - (performance.now() - start);
      if (remaining <= 0) {
        set('done');
        timer.current = window.setTimeout(() => set('idle'), 1450);
        onConfirm?.();
        return;
      }
      count(Math.ceil(remaining / 100));
      timer.current = window.setTimeout(tick, Math.min(remaining, 80));
    }
    tick();
  }
  useEffect(() => {
    const abort = () => {
      if (document.hidden) {
        clearTimeout(timer.current);
        set('idle');
      }
    };
    document.addEventListener('visibilitychange', abort);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', abort);
    };
  }, []);
  useOnscreenFrame(root, (_, dt, still) => {
    const target = state === 'done' ? 1 : state === 'holding' ? 1 - (left * 100) / duration : 0;
    progress.current = still
      ? +(state === 'done')
      : progress.current + (target - progress.current) * (1 - Math.exp(-22 * dt));
    fill.current!.style.transform = 'scaleX(' + Math.max(0, progress.current) + ')';
    return !still && Math.abs(target - progress.current) > 0.001;
  });
  return (
    <button
      ref={root}
      type="button"
      style={{ ...button, width: 218, overflow: 'hidden', userSelect: 'none', touchAction: 'none' }}
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (!e.repeat) start();
        }
        if (e.key === 'Escape') cancel();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel();
      }}
    >
      <span
        ref={fill}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'var(--primary,#527cff)',
          opacity: 0.35,
          transformOrigin: 'left',
          transform: 'scaleX(0)'
        }}
      />
      <span style={{ position: 'relative', fontVariantNumeric: 'tabular-nums' }}>
        {state === 'done'
          ? '✓ Confirmed'
          : state === 'holding'
            ? 'Keep holding · ' + (left / 10).toFixed(1) + 's'
            : label}
      </span>
    </button>
  );
}
