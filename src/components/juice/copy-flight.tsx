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

export default function CopyFlight({
  text,
  label = 'Copy link',
  reset = 2200
}: {
  text: string;
  label?: string;
  reset?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [state, set] = useState<'idle' | 'busy' | 'copied' | 'failed'>('idle');
  const target = +(state === 'copied');
  useEffect(() => {
    if (state !== 'copied') return;
    const id = setTimeout(() => set('idle'), reset);
    return () => clearTimeout(id);
  }, [state, reset]);
  const position = useRef({ x: 0, v: 0 });
  useOnscreenFrame(root, (_, dt, still) => {
    const s = position.current;
    for (let i = 0; i < 4; i++) {
      s.v += (((target - s.x) * 240 - s.v * 24) * dt) / 4;
      s.x += (s.v * dt) / 4;
    }
    const done = still || (Math.abs(s.x - target) < 0.0005 && Math.abs(s.v) < 0.005);
    if (done) {
      s.x = target;
      s.v = 0;
    }
    const x = s.x;

    const [sheet, check] = root.current!.querySelectorAll('g');
    sheet.setAttribute('transform', 'translate(' + x * 14 + ' ' + -x * 18 + ') rotate(' + x * 25 + ')');
    sheet.style.opacity = String(1 - x);
    check.style.strokeDashoffset = String(1 - Math.max(0, x));

    return !done;
  });

  return (
    <div ref={root} style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
      <button
        type="button"
        style={button}
        disabled={state === 'busy'}
        onClick={async () => {
          set('busy');
          try {
            await navigator.clipboard.writeText(text);
            set('copied');
          } catch {
            set('failed');
          }
        }}
      >
        <svg
          aria-hidden
          width="24"
          height="24"
          style={{ overflow: 'visible' }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <rect x="3" y="6" width="15" height="16" rx="4" />
          <g>
            <rect x="7" y="2" width="15" height="16" fill="var(--card,Canvas)" rx="4" />
          </g>
          <g stroke="var(--primary,#527cff)" strokeDasharray="1" strokeDashoffset="1">
            <path pathLength="1" d="M6 14l3 3 6-6" />
          </g>
        </svg>
        <span role="status">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy manually' : label}</span>
      </button>
      {state === 'failed' && (
        <input aria-label="Text to copy" value={text} readOnly onFocus={(e) => e.currentTarget.select()} />
      )}
    </div>
  );
}
