'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export default function ReactionTide({
  items = ['🔥', '👏', '❤️', '🤯', '🎉'],
  lift = 22,
  onChange
}: {
  items?: readonly string[];
  lift?: number;
  onChange?: (reaction: string | null) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    wave = useRef({ focus: -10, height: [] as number[], age: 1 }),
    echo = useRef<HTMLSpanElement>(null);
  const [chosen, set] = useState<string | null>(null);
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const w = wave.current;
    let moving = false;
    root.current!.querySelectorAll('button').forEach((el, i) => {
      const target = still ? 0 : Math.exp(-((i - w.focus) ** 2) * 0.83);
      const last = w.height[i] ?? 0;
      const h = (w.height[i] = still ? 0 : last + (target - last) * (1 - Math.exp(-17 * dt)));
      if (Math.abs(target - h) > 0.002) moving = true;
      el.firstElementChild!.setAttribute(
        'style',
        'display:block;transform:translateY(' +
          -h * lift +
          'px) rotate(' +
          h * (i % 2 ? 9 : -9) +
          'deg) scale(' +
          (1 + 0.52 * h) +
          ')'
      );
    });
    w.age = still ? 1 : Math.min(1, w.age + dt * 1.35);
    echo.current!.style.transform = 'translate(-50%,' + (-50 - 66 * w.age) + 'px) scale(' + (1 + w.age) + ')';
    echo.current!.style.opacity = String(1 - w.age);
    return moving || w.age < 1;
  });
  function aim(i: number) {
    wave.current.focus = i;
    wake();
  }
  return (
    <div
      ref={root}
      style={{
        position: 'relative',
        display: 'flex',
        maxWidth: '96%',
        padding: 6,
        borderRadius: 42,
        border: '1px solid var(--border,#8884)',
        background: 'var(--card,Canvas)',
        boxShadow: '0 12px 32px #0002'
      }}
      onPointerLeave={() => aim(-10)}
    >
      {items.map((s, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={chosen === s}
          onFocus={() => aim(i)}
          onBlur={() => aim(-10)}
          onPointerEnter={() => aim(i)}
          onClick={(e) => {
            const value = chosen === s ? null : s;
            set(value);
            onChange?.(value);
            if (value) {
              wave.current.age = 0;
              echo.current!.style.left = e.currentTarget.offsetLeft + e.currentTarget.offsetWidth / 2 + 'px';
              wake();
            }
          }}
          style={{
            border: 0,
            minWidth: 0,
            cursor: 'pointer',
            background: chosen === s ? 'color-mix(in srgb,var(--primary,#527cff) 27%,transparent)' : 'none',
            borderRadius: '50%',
            padding: 0,
            fontSize: 25,
            width: 50,
            height: 50
          }}
        >
          <span>{s}</span>
        </button>
      ))}
      <span aria-hidden ref={echo} style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', fontSize: 24 }}>
        {chosen}
      </span>
    </div>
  );
}
