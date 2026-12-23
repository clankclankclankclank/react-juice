'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export default function StarDust({
  defaultValue = 3,
  onChange,
  sparks = 12
}: {
  defaultValue?: number;
  onChange?: (v: number) => void;
  sparks?: number;
}) {
  const [score, set] = useState(Math.min(5, Math.max(1, Math.round(defaultValue)))),
    [hover, show] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    motion = useRef({ level: score, age: 1 });
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const m = motion.current,
      goal = hover || score;
    m.level = still ? goal : m.level + (goal - m.level) * (1 - Math.exp(-18 * dt));
    m.age = still ? 1 : Math.min(1, m.age + dt * 1.7);
    root.current!.querySelectorAll('svg').forEach((el, i) => {
      const k = Math.max(0, Math.min(1, m.level - i));
      el.style.transform = 'scale(' + (1 + 0.23 * Math.sin(k * Math.PI)) + ') rotate(' + (k - 1) * 15 + 'deg)';
      el.style.fill = 'color-mix(in srgb,var(--primary,#527cff) ' + k * 100 + '%,var(--muted,#8884))';
    });
    root.current!.querySelectorAll('i').forEach((el, i) => {
      const a = (i / sparks) * Math.PI * 2,
        r = (1 - (1 - m.age) ** 3) * (39 + (i % 3) * 7);
      el.style.transform =
        'translate(' +
        Math.cos(a) * r +
        'px,' +
        (Math.sin(a) * r + m.age * m.age * 18) +
        'px) scale(' +
        (1 - m.age) +
        ')';
    });
    return m.age < 1 || Math.abs(m.level - goal) > 0.001;
  });
  function choose(v: number) {
    set(v);
    motion.current.age = 0;
    wake();
    onChange?.(v);
  }
  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label="Rating"
      style={{ display: 'flex', maxWidth: '96%' }}
      onPointerLeave={() => show(0)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={score === n}
          aria-label={n + ' out of 5'}
          tabIndex={n === score ? 0 : -1}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault();
              const next = ((n + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? 3 : 5)) % 5) + 1;
              choose(next);
              show(0);
              root.current!.querySelectorAll('button')[next - 1].focus();
            }
          }}
          onPointerEnter={() => show(n)}
          onClick={() => {
            show(0);
            choose(n);
          }}
          style={{
            position: 'relative',
            border: 0,
            background: 'none',
            padding: 4,
            width: 50,
            minWidth: 0,
            cursor: 'pointer'
          }}
        >
          <svg viewBox="0 0 48 48" aria-hidden style={{ width: '100%', overflow: 'visible' }}>
            <path
              d="M24 3 30 16 45 18 34 29 37 44 24 37 11 44 14 29 3 18 18 16Z"
              strokeLinejoin="round"
              stroke="var(--primary,#527cff)"
              strokeWidth="1.4"
            />
          </svg>
          {score === n &&
            Array.from({ length: sparks }, (_, i) => (
              <i
                key={i}
                style={{
                  position: 'absolute',
                  left: '47%',
                  top: '47%',
                  width: 5,
                  height: 5,
                  borderRadius: 6,
                  background: 'var(--primary,#527cff)',
                  pointerEvents: 'none',
                  transform: 'scale(0)'
                }}
              />
            ))}
        </button>
      ))}
    </div>
  );
}
