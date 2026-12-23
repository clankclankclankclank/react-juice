'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState, useEffect } from 'react';
const button = {
  background: 'var(--card,Canvas)',
  color: 'var(--foreground,CanvasText)',
  border: '1px solid var(--border,#8884)',
  borderRadius: 'var(--radius,14px)',
  padding: '13px 20px',
  font: 'inherit',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  boxShadow: '0 6px 24px #0002'
} as const;

export default function UndoWindow({
  seconds = 5,
  label = 'Archive',
  onCommit,
  onUndo
}: {
  seconds?: number;
  label?: string;
  onCommit?: () => void;
  onUndo?: () => void;
}) {
  const root = useRef<HTMLButtonElement>(null),
    deadline = useRef(0),
    remain = useRef(0),
    timer = useRef<number | undefined>(undefined);
  const [pending, set] = useState(false),
    [paused, pause] = useState(false);
  const commit = useRef(onCommit);
  useEffect(() => {
    commit.current = onCommit;
  }, [onCommit]);
  useEffect(() => {
    if (!pending || paused) return;
    deadline.current = performance.now() + remain.current;
    timer.current = window.setTimeout(() => {
      set(false);
      commit.current?.();
    }, remain.current);
    return () => {
      window.clearTimeout(timer.current);
      remain.current = Math.max(0, deadline.current - performance.now());
    };
  }, [pending, paused]);
  useOnscreenFrame(root, (_, dt, still) => {
    const ring = root.current!.querySelector('circle')!;
    const fraction = paused ? remain.current : deadline.current - performance.now();
    ring.style.strokeDashoffset = String(still ? 0 : 1 - Math.max(0, Math.min(1, fraction / (seconds * 1000))));
    const text = root.current!.querySelector('span')!;
    const y = Number(text.dataset.y || 0) * Math.exp(-16 * dt);
    text.dataset.y = String(y);
    text.style.transform = 'translateY(' + (still ? 0 : y) + 'px)';
    return (pending && !paused) || y > 0.1;
  });
  return (
    <button
      ref={root}
      style={{ ...button, overflow: 'hidden', minWidth: 156 }}
      type="button"
      onFocus={() => {
        if (pending) pause(true);
      }}
      onBlur={() => pause(false)}
      onClick={() => {
        if (pending) {
          set(false);
          pause(false);
          onUndo?.();
        } else {
          remain.current = seconds * 1000;
          set(true);
        }
        root.current!.querySelector('span')!.dataset.y = '24';
      }}
    >
      <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle
          cx="12"
          cy="12"
          r="10"
          pathLength="1"
          strokeDasharray="1"
          opacity={pending ? 1 : 0}
          stroke="var(--primary,#527cff)"
          transform="rotate(-90 12 12)"
        />
        <path d={pending ? 'M10 8L6 12L10 16M7 12H14Q17 12 17 16' : 'M3 4H21V9H3ZM5 9V20H19V9M10 13H14'} />
      </svg>
      <span aria-live="polite">{pending ? 'Undo' : label}</span>
    </button>
  );
}
