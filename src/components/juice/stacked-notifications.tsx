'use client';
import { useRef, useState } from 'react';
const icons = [
  'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM3 17l6-6 4 4 3-3 5 5M15 8h1',
  'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  'M5 4h14q2 0 2 2v10q0 2-2 2h-9l-6 4v-4q-1 0-1-2V6q0-2 2-2zM8 9h8m-8 4h5',
];
const sample = ['Mira shared a photo', 'Your export is ready', 'New comment on Atlas'];
export default function StackedNotifications({
  messages = sample,
  gap = 10,
  onDismiss,
}: {
  messages?: string[];
  gap?: number;
  onDismiss?: (index: number) => void;
}) {
  const [open, toggle] = useState(false);
  const [gone, set] = useState<string[]>([]);
  const start = useRef(0);
  const list = messages
    .map((message, j) => ({ message, j, id: j + ':' + message }))
    .filter((item) => !gone.includes(item.id));
  const expanded = open && list.length > 0;
  const height = expanded
    ? list.length * 60 + (list.length - 1) * gap
    : list.length
      ? 60 + Math.min(2, list.length - 1) * gap
      : 0;
  return (
    <div className="rp-stacked-notifications">
      <style>{styles}</style>
      <button
        type="button"
        className="rp-stack-toggle"
        aria-expanded={expanded}
        disabled={!messages.length}
        onClick={() => {
          if (!list.length) {
            set([]);
            toggle(false);
          } else toggle(!open);
        }}
      >
        <strong>Notifications</strong>
        <span>
          {!messages.length
            ? 'Empty'
            : !list.length
              ? 'Restore'
              : expanded
                ? 'Collapse'
                : 'Show all (' + list.length + ')'}
        </span>
      </button>
      <div className="rp-inbox" style={{ height }}>
        {list.map(({ message, j, id }, k) => {
          function dismiss() {
            set((old) => [...old, id]);
            onDismiss?.(j);
          }
          return (
            <div
              className="rp-notice"
              key={id}
              inert={!expanded && k > 0}
              style={{
                zIndex: list.length - k,
                opacity: expanded || k < 3 ? 1 : 0,
                transform:
                  'translateY(' +
                  (expanded ? k * (60 + gap) : Math.min(2, k) * gap) +
                  'px) scale(' +
                  (expanded ? 1 : 1 - Math.min(2, k) * 0.06) +
                  ')',
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary || (e.target as Element).closest('button')) return;
                start.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const el = e.currentTarget;
                if (!el.hasPointerCapture(e.pointerId)) return;
                el.style.translate = e.clientX - start.current + 'px';
              }}
              onPointerUp={(e) => {
                if (
                  e.currentTarget.hasPointerCapture(e.pointerId) &&
                  Math.abs(e.clientX - start.current) > Math.min(74, e.currentTarget.clientWidth * 0.28)
                )
                  dismiss();
              }}
              onLostPointerCapture={(e) => (e.currentTarget.style.translate = '')}
            >
              <svg
                width="34"
                height="34"
                viewBox="-6 -6 36 36"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                style={{ background: ['#3471f9', '#159168', '#9e52e7'][j % 3] }}
              >
                <path d={messages === sample ? icons[j] : icons[2]} />
              </svg>
              <span title={message}>{message}</span>
              <button type="button" aria-label={'Dismiss ' + message} onClick={dismiss}>
                <svg width="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6">
                  <path d="M4 4l8 8m0-8-8 8" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = `
.rp-stacked-notifications {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --edge: var(--border, #8884);
  --curve: var(--radius, 14px);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(86%, 370px);
}
.rp-stacked-notifications button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-stacked-notifications :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-stacked-notifications .rp-stack-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: clamp(14px, 5cqw, 18px);
  padding: 0 3px 12px;
}
.rp-stacked-notifications .rp-stack-toggle span {
  color: var(--accent);
  font-size: 0.85em;
}
.rp-stacked-notifications .rp-inbox {
  position: relative;
  transition: height 0.46s cubic-bezier(0.22, 0.85, 0.23, 1);
}
.rp-stacked-notifications .rp-notice {
  position: absolute;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  gap: 11px;
  padding: 0 8px 0 12px;
  height: 60px;
  border: 1px solid var(--edge);
  background: linear-gradient(125deg, #8881, transparent), var(--paper);
  border-radius: calc(var(--curve) + 5px);
  box-shadow:
    0 4px 12px #0002,
    inset 0 1px #ffffff10;
  transform-origin: bottom;
  transition:
    transform 0.45s cubic-bezier(0.25, 0.9, 0.22, 1.12),
    opacity 0.24s,
    translate 0.28s;
  touch-action: pan-y;
  user-select: none;
  cursor: grab;
}
.rp-stacked-notifications .rp-notice:active {
  transition: none;
  cursor: grabbing;
}
.rp-stacked-notifications .rp-notice > svg {
  flex: none;
  border-radius: var(--curve);
  box-shadow: inset 0 1px 2px #fffa;
}
.rp-stacked-notifications .rp-notice span {
  font-size: clamp(12px, 4.7cqw, 16px);
  font-weight: 520;
  line-height: 1.2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.rp-stacked-notifications .rp-notice button {
  flex: none;
  display: grid;
  place-items: center;
  margin-left: auto;
  background: #8882;
  width: 28px;
  height: 28px;
  border-radius: 50%;
}
.rp-stacked-notifications .rp-notice button:hover {
  background: #8884;
}
@media (prefers-reduced-motion: reduce) {
  .rp-stacked-notifications *,
  .rp-stacked-notifications *::before,
  .rp-stacked-notifications *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
