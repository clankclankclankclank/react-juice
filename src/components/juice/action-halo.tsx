'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState, useEffect, type ReactNode } from 'react';
export interface HaloAction {
  label: string;
  icon: ReactNode;
  run: () => void;
}
export default function ActionHalo({
  actions,
  radius = 83,
  defaultOpen = false
}: {
  actions: readonly HaloAction[];
  radius?: number;
  defaultOpen?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [open, set] = useState(defaultOpen),
    [hover, show] = useState(-1);
  const target = +open;
  function close() {
    set(false);
    show(-1);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        set(false);
        show(-1);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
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

    const r = Math.min(radius, root.current!.clientWidth / 2 - 24);
    root.current!.querySelectorAll<HTMLElement>('[data-action]').forEach((el, i) => {
      const f = Math.max(0, Math.min(1, x * 1.35 - (i / actions.length) * 0.35));
      const a = (i * Math.PI * 2) / actions.length + (1 - f) * 0.85;
      el.style.transform = 'translate(' + Math.sin(a) * r * f + 'px,' + -Math.cos(a) * r * f + 'px) scale(' + f + ')';
      el.style.opacity = String(f);
    });
    if (!trigger.current) return false;
    trigger.current.style.transform = 'rotate(' + x * 135 + 'deg)';

    return !done;
  });

  if (!actions.length) return <div hidden ref={root} />;
  return (
    <div
      ref={root}
      style={{
        width: 'min(100%,300px)',
        height: radius * 2 + 50,
        display: 'grid',
        placeItems: 'center',
        position: 'relative'
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          set(false);
          show(-1);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          close();
          return;
        }
        if (open && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
          const next =
            (hover + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1) + actions.length) % actions.length;
          root.current!.querySelectorAll<HTMLButtonElement>('[data-action]')[next]?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-label="Actions"
        onClick={() => {
          set(!open);
          show(-1);
        }}
        style={{
          border: 0,
          width: 54,
          height: 54,
          zIndex: 1,
          borderRadius: '50%',
          background: 'var(--primary,#527cff)',
          color: 'var(--primary-foreground,white)',
          fontSize: 30,
          cursor: 'pointer',
          boxShadow: '0 6px 24px color-mix(in srgb,var(--primary,#527cff) 40%,transparent)'
        }}
      >
        +
      </button>
      {actions.map((item, i) => (
        <button
          type="button"
          key={i}
          data-action=""
          disabled={!open}
          onPointerEnter={() => show(i)}
          onPointerLeave={() => show(-1)}
          onFocus={() => show(i)}
          onClick={() => {
            close();
            item.run();
          }}
          aria-label={item.label}
          style={{
            position: 'absolute',
            width: 44,
            height: 44,
            display: 'grid',
            placeItems: 'center',
            opacity: 0,
            pointerEvents: open ? 'auto' : 'none',
            border: '1px solid var(--border,#8884)',
            borderRadius: '50%',
            background: hover === i ? 'var(--foreground,CanvasText)' : 'var(--card,Canvas)',
            color: hover === i ? 'var(--background,Canvas)' : 'inherit',
            boxShadow: '0 5px 16px #0002',
            cursor: 'pointer',
            fontSize: 21
          }}
        >
          {item.icon}
        </button>
      ))}
      {open && actions[hover] && (
        <span style={{ position: 'absolute', top: 'calc(50% + 30px)', fontSize: 12, pointerEvents: 'none' }}>
          {actions[hover].label}
        </span>
      )}
    </div>
  );
}
