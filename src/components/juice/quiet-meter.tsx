'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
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

export default function QuietMeter({
  defaultMuted = false,
  onMuteChange,
  bars = 17
}: {
  defaultMuted?: boolean;
  onMuteChange?: (v: boolean) => void;
  bars?: number;
}) {
  const root = useRef<HTMLButtonElement>(null),
    motion = useRef({ level: +!defaultMuted, t: 0 });
  const [muted, set] = useState(defaultMuted);
  useOnscreenFrame(root, (_, dt, still) => {
    const m = motion.current;
    m.t += dt;
    m.level = still ? +!muted : m.level + (+!muted - m.level) * (1 - Math.exp(-10 * dt));
    root.current!.querySelectorAll('i').forEach((el, i) => {
      const strength = 0.12 + 0.88 * Math.sin((still ? 0 : m.t) * 5 + i * 3.74) ** 2;
      el.style.height = 3 + Math.sin(((i + 1) / (bars + 1)) * Math.PI) * 28 * strength * m.level + 'px';
    });
    return !muted || m.level > 0.002;
  });
  return (
    <button
      type="button"
      ref={root}
      aria-label="Mute"
      aria-pressed={muted}
      style={button}
      onClick={() => {
        set(!muted);
        onMuteChange?.(!muted);
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 3, height: 32 }}>
        {Array.from({ length: bars }, (_, i) => (
          <i key={i} style={{ width: 3, background: 'var(--primary,#527cff)', borderRadius: 5 }} />
        ))}
      </span>
      <span style={{ width: 58 }}>{muted ? 'Muted' : 'Sound'}</span>
    </button>
  );
}
