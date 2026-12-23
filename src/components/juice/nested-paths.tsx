'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
const panel = {
  width: 'min(94%,400px)',
  boxSizing: 'border-box',
  borderRadius: 'var(--outer,20px)',
  border: '1px solid var(--border,#8884)',
  boxShadow: 'inset 0 1px #fff1,0 12px 32px #0002',
  background: 'var(--card,Canvas)',
  color: 'var(--foreground,CanvasText)',
  padding: 18
} as const;
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } as const;

export interface PathItem {
  name: string;
  children?: readonly PathItem[];
  detail?: string;
}
export default function NestedPaths({
  items,
  onSelect,
  distance = 54
}: {
  items: readonly PathItem[];
  onSelect?: (path: string[]) => void;
  distance?: number;
}) {
  const root = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null),
    delta = useRef(0);
  const [trail, go] = useState<string[]>([]),
    [selected, select] = useState('');
  let visible = items;
  for (const name of trail) visible = visible.find((item) => item.name === name)?.children ?? [];
  function enter(path: string[]) {
    delta.current = path.length > trail.length ? distance : -distance;
    go(path);
    select('');
    list.current!.scrollTop = 0;
    list.current!.focus({ preventScroll: true });
  }
  useOnscreenFrame(root, (_, dt, still) => {
    const x = (delta.current = still ? 0 : delta.current * Math.exp(-16 * dt));
    list.current!.style.transform = 'translateX(' + x + 'px)';
    list.current!.style.opacity = String(1 - Math.min(0.8, Math.abs(x) / Math.max(1, distance)));
    return Math.abs(x) > 0.1;
  });
  const btn = {
    border: 0,
    cursor: 'pointer',
    font: 'inherit',
    padding: 6,
    color: 'inherit',
    background: 'none'
  } as const;
  return (
    <div
      ref={root}
      style={{ ...panel, padding: 12, overflow: 'hidden' }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && trail.length) {
          e.preventDefault();
          enter(trail.slice(0, -1));
        }
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          fontSize: 14,
          borderBottom: '1px solid var(--border,#8884)'
        }}
      >
        {['Library', ...trail].map((s, i) => (
          <button
            type="button"
            key={i}
            style={{ ...btn, color: i === trail.length ? 'inherit' : 'var(--primary,#527cff)' }}
            onClick={() => enter(trail.slice(0, i))}
          >
            {i ? ' / ' : ''}
            {s}
          </button>
        ))}
      </div>
      <div ref={list} tabIndex={-1} style={{ height: 152, overflow: 'auto', paddingTop: 5 }}>
        {!visible.length && <small>Empty folder</small>}
        {visible.map((item) => (
          <button
            key={item.name}
            type="button"
            style={{
              ...btn,
              ...row,
              width: '100%',
              height: 47,
              borderRadius: 10,
              background: selected === item.name ? 'var(--raised,#8883)' : 'none'
            }}
            onClick={() => {
              const path = [...trail, item.name];
              if (item.children) enter(path);
              else {
                select(item.name);
                onSelect?.(path);
              }
            }}
          >
            <svg aria-hidden width="26" height="26" viewBox="0 0 26 26" fill="var(--primary,#527cff)">
              {item.children ? (
                <>
                  <path d="M1 6Q1 4 3 4H10L13 7H22Q24 7 24 10V21H1Z" opacity=".52" />
                  <path d="M1 11H25L23 22H3Z" />
                </>
              ) : (
                <path d="M5 2H15L21 8V24H5ZM14 3V10H20" fillRule="evenodd" />
              )}
            </svg>
            <span
              style={{ flex: 1, textAlign: 'left', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
            >
              {item.name}
            </span>
            <small>{item.children ? item.children.length + '　›' : selected === item.name ? '✓' : item.detail}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
