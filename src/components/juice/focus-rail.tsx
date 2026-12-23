'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState, type ReactNode } from 'react';
const panel = {
  width: 'min(94%,420px)',
  padding: 18,
  color: 'var(--foreground,CanvasText)',
  background: 'var(--card,Canvas)',
  borderRadius: 'var(--outer,22px)',
  boxShadow: 'inset 0 0 0 1px var(--border,#8884),0 12px 40px #0002'
} as const;

export default function FocusRail({
  steps,
  onFinish,
  travel = 28
}: {
  steps: readonly { title: string; content: ReactNode }[];
  onFinish?: () => void;
  travel?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [at, set] = useState(0),
    target = Math.min(at, steps.length - 1);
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

    const slides = root.current!.querySelectorAll<HTMLElement>('[data-slide]');
    slides.forEach((el, i) => {
      el.style.transform = 'translateX(' + (i - x) * travel + '%)';
      el.style.opacity = String(Math.max(0, 1 - Math.abs(i - x) * 1.5));
    });
    root.current!.style.setProperty('--progress', ((x + 1) / Math.max(1, steps.length)) * 100 + '%');

    return !done;
  });

  if (!steps.length) return <div hidden ref={root} />;
  return (
    <div ref={root} style={{ ...panel, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ height: 5, flex: 1, background: 'var(--raised,#8883)', overflow: 'hidden', borderRadius: 9 }}>
          <div style={{ width: 'var(--progress)', height: '100%', background: 'var(--primary,#527cff)' }} />
        </div>
        <small style={{ fontFamily: 'monospace' }}>
          {target + 1} / {steps.length}
        </small>
      </div>
      <div style={{ display: 'grid', margin: '14px 0' }} aria-live="polite">
        {steps.map(({ title, content }, i) => (
          <section
            key={i}
            data-slide=""
            inert={i !== target}
            style={{ gridArea: '1/1', opacity: i === target ? 1 : 0 }}
          >
            <strong style={{ display: 'block', fontSize: 20, marginBottom: 12 }}>{title}</strong>
            {content}
          </section>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button
          type="button"
          disabled={!target}
          onClick={() => set(target - 1)}
          style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer' }}
        >
          ← Back
        </button>
        <button
          type="button"
          style={{
            cursor: 'pointer',
            borderRadius: 'var(--radius,10px)',
            padding: '9px 18px',
            border: 0,
            background: 'var(--primary,#527cff)',
            color: 'var(--primary-foreground,white)'
          }}
          onClick={() => {
            if (target < steps.length - 1) set(target + 1);
            else {
              onFinish?.();
              set(0);
            }
          }}
        >
          {target === steps.length - 1 ? 'Finish' : 'Continue →'}
        </button>
      </div>
    </div>
  );
}
