'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export default function LiquidTabs({
  items,
  stretch = 18,
  index,
  onChange
}: {
  items: readonly string[];
  stretch?: number;
  index?: number;
  onChange?: (i: number) => void;
}) {
  const [current, set] = useState(0),
    active = Math.min(items.length - 1, Math.max(0, index ?? current));
  const root = useRef<HTMLDivElement>(null),
    bubble = useRef<HTMLSpanElement>(null),
    edges = useRef<number[]>([]);
  function pick(i: number) {
    set(i);
    onChange?.(i);
    root.current?.querySelectorAll('button')[i].focus();
  }
  useOnscreenFrame(root, (_, dt, still) => {
    const el = root.current!.querySelectorAll('button')[active];
    if (!el) return false;
    const target = [el.offsetLeft, el.offsetLeft + el.offsetWidth];
    const a = edges.current;
    const right = target[0] > a[0];
    let moving = false;
    target.forEach((x, i) => {
      if (still || a[i] == null || Math.abs(a[i] - x) < 0.15) a[i] = x;
      else {
        a[i] += (x - a[i]) * (1 - Math.exp(-(15 + (i === +right ? stretch : 0)) * dt));
        moving = true;
      }
    });
    bubble.current!.style.transform = 'translateX(' + a[0] + 'px)';
    bubble.current!.style.width = a[1] - a[0] + 'px';
    return moving;
  });
  return (
    <div
      ref={root}
      role="group"
      aria-label="View"
      style={{
        display: 'flex',
        maxWidth: '96%',
        overflowX: 'auto',
        position: 'relative',
        border: '1px solid var(--border,#8884)',
        borderRadius: 32,
        padding: 5,
        background: 'var(--card,Canvas)'
      }}
    >
      <span
        aria-hidden
        ref={bubble}
        style={{
          position: 'absolute',
          left: 0,
          top: 5,
          bottom: 5,
          borderRadius: 24,
          background: 'var(--primary,#527cff)',
          boxShadow: '0 2px 9px #0003'
        }}
      />
      {items.map((s, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={active === i}
          onClick={() => pick(i)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              pick((i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length);
            }
          }}
          style={{
            position: 'relative',
            border: 0,
            padding: '11px 16px',
            background: 'none',
            fontSize: 14,
            fontWeight: 550,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            borderRadius: 24,
            color: i === active ? 'var(--primary-foreground,white)' : 'inherit'
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
