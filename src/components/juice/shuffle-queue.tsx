'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
const panel = {
  width: 'min(94%,420px)',
  padding: 18,
  color: 'var(--foreground,CanvasText)',
  background: 'var(--card,Canvas)',
  borderRadius: 'var(--outer,22px)',
  boxShadow: 'inset 0 0 0 1px var(--border,#8884),0 12px 40px #0002'
} as const;

export default function ShuffleQueue({
  items,
  onReorder,
  spacing = 52
}: {
  items: readonly string[];
  onReorder?: (items: string[]) => void;
  spacing?: number;
}) {
  const root = useRef<HTMLDivElement>(null),
    positions = useRef(new Map<string, number>());
  const [sorted, set] = useState<string[]>([]),
    [held, hold] = useState('');
  const startIndex = useRef(0),
    drag = useRef({ from: 0, y: 0 }),
    [status, announce] = useState('');
  const order = sorted.filter((item) => items.includes(item)).concat(items.filter((item) => !sorted.includes(item)));
  function relocate(item: string, to: number) {
    const list = [...order];
    list.splice(list.indexOf(item), 1);
    list.splice(to, 0, item);
    set(list);
    return list;
  }
  function commit(list: string[], item: string) {
    onReorder?.(list);
    announce(item + ' moved to position ' + (list.indexOf(item) + 1));
  }
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    let moving = false;
    root.current!.querySelectorAll<HTMLElement>('button').forEach((el, i) => {
      const item = items[i],
        goal = order.indexOf(item) * spacing;
      const y = positions.current.get(item) ?? goal;
      const next =
        item === held
          ? drag.current.y
          : still || Math.abs(y - goal) < 0.3
            ? goal
            : y + (goal - y) * (1 - Math.exp(-20 * dt));
      positions.current.set(item, next);
      if (next !== goal && item !== held) moving = true;
      el.style.transform = 'translateY(' + next + 'px) scale(' + (held === item && !still ? 1.03 : 1) + ')';
    });
    return moving;
  });
  return (
    <div style={{ ...panel, padding: 12, maxWidth: 350 }}>
      <div ref={root} style={{ height: spacing * items.length, position: 'relative' }}>
        {items.map((item) => {
          const index = order.indexOf(item);
          return (
            <button
              key={item}
              type="button"
              aria-label={item + ', position ' + (index + 1) + '. Arrow keys to move.'}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  commit(
                    relocate(item, Math.max(0, Math.min(items.length - 1, index + (e.key === 'ArrowUp' ? -1 : 1)))),
                    item
                  );
                }
              }}
              onPointerDown={(e) => {
                if (e.button || held) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                startIndex.current = index;
                drag.current = { from: e.clientY - index * spacing, y: index * spacing };
                hold(item);
              }}
              onPointerMove={(e) => {
                if (held !== item) return;
                const y = (drag.current.y = Math.min(
                  (items.length - 1) * spacing,
                  Math.max(0, e.clientY - drag.current.from)
                ));
                const to = Math.round(y / spacing);
                if (to !== index) relocate(item, to);
                wake();
              }}
              onPointerUp={() => {
                if (held === item) {
                  commit(order, item);
                  hold('');
                }
              }}
              onPointerCancel={() => {
                if (held === item) {
                  hold('');
                  relocate(item, startIndex.current);
                }
              }}
              style={{
                display: 'flex',
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                alignItems: 'center',
                padding: '0 14px',
                height: spacing - 5,
                gap: 14,
                border: '1px solid var(--border,#8885)',
                borderRadius: 'var(--radius,12px)',
                background: held === item ? 'var(--raised,#888)' : 'var(--background,Canvas)',
                color: 'inherit',
                touchAction: 'none',
                cursor: held ? 'grabbing' : 'grab',
                zIndex: held === item ? 2 : 1,
                boxShadow: held === item ? '0 10px 26px #0004' : 'none'
              }}
            >
              <small style={{ fontFamily: 'monospace', color: 'var(--primary,#527cff)' }}>
                {String(index + 1).padStart(2, '0')}
              </small>
              {item}
              <span style={{ marginLeft: 'auto', opacity: 0.6 }}>⠿</span>
            </button>
          );
        })}
      </div>
      <span role="status" style={{ position: 'absolute', clipPath: 'inset(50%)' }}>
        {status}
      </span>
    </div>
  );
}
