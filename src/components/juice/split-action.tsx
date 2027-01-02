'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

export interface SplitActionItem { id: string; label: string; /** One line that explains the choice. */ about?: string }

export interface SplitActionProps {
  actions: readonly SplitActionItem[];
  /** Runs when the main part of the button is pressed. */
  onAction: (id: string) => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  disabled?: boolean;
  /** How long the menu takes to open, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** A button with a menu of alternatives. The one you pick rolls into the button and stays there. */
export default function SplitAction({ actions, onAction, value, defaultValue, onValueChange, disabled, duration = 260, className, style }: SplitActionProps) {
  const [inner, setInner] = useState(defaultValue ?? actions[0]?.id);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  const picked = Math.max(0, actions.findIndex(action => action.id === (value ?? inner)));

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    addEventListener('pointerdown', outside);
    return () => removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open) menu.current?.querySelectorAll<HTMLElement>('[role=menuitemradio]')[active]?.focus({ preventScroll: true });
  }, [open, active]);

  if (!actions.length) return null;
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  function keys(event: KeyboardEvent) {
    const last = actions.length - 1;
    const next = { ArrowDown: active === last ? 0 : active + 1, ArrowUp: active === 0 ? last : active - 1, Home: 0, End: last }[event.key];
    if (event.key === 'Escape') close();
    else if (event.key === 'Tab') setOpen(false);
    else if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    }
  }

  return (
    <div ref={root} className={`rj-split ${className ?? ''}`} data-open={open} style={{ '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <button type="button" className="rj-split-main" disabled={disabled} onClick={() => onAction(actions[picked].id)}>
        {actions.map((action, i) => <span key={action.id} aria-hidden={i !== picked} data-side={Math.sign(i - picked)}>{action.label}</span>)}
      </button>
      <button ref={toggle} type="button" className="rj-split-more" disabled={disabled} aria-label="More options" aria-haspopup="menu" aria-expanded={open} aria-controls={id}
        onClick={() => { setActive(picked); setOpen(!open); }}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M4 6.2 8 10l4-3.8" /></svg>
      </button>
      <div ref={menu} id={id} role="menu" inert={!open} onKeyDown={keys} className="rj-split-menu">
        {actions.map((action, i) => (
          <button key={action.id} type="button" role="menuitemradio" aria-checked={i === picked} tabIndex={-1} style={{ '--i': i } as CSSProperties}
            onPointerEnter={() => open && setActive(i)}
            onClick={() => { setInner(action.id); onValueChange?.(action.id); close(); }}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path pathLength="1" d="m3 8.5 3.2 3.2L13 5" /></svg>
            <span><strong>{action.label}</strong>{action.about && <small>{action.about}</small>}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles = `
.rj-split { position: relative; display: inline-flex; isolation: isolate; color: var(--primary-foreground, #fff); }
.rj-split button { font: inherit; color: inherit; border: 0; cursor: pointer; }
.rj-split button:disabled { opacity: 0.5; cursor: not-allowed; }
.rj-split button:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; z-index: 1; }
.rj-split-main, .rj-split-more { height: 46px; background: var(--primary, #1f5fe0); transition: filter 0.2s, scale 0.15s; }
.rj-split-main:hover, .rj-split-more:hover { filter: brightness(1.1); }
.rj-split-main:active { scale: 0.985; }
.rj-split-main { display: grid; align-items: center; padding: 0 20px; overflow: hidden; font-weight: 600 !important; border-radius: var(--radius, 10px) 0 0 var(--radius, 10px); }
.rj-split-main span { grid-area: 1 / 1; white-space: nowrap; transition: transform 0.45s cubic-bezier(0.3, 1.25, 0.4, 1), opacity 0.25s; }
.rj-split-main span[data-side='1'] { transform: translateY(34px); opacity: 0; }
.rj-split-main span[data-side='-1'] { transform: translateY(-34px); opacity: 0; }
.rj-split-more { display: grid; place-items: center; width: 44px; margin-left: 1px; border-radius: 0 var(--radius, 10px) var(--radius, 10px) 0; }
.rj-split svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rj-split-more svg { transition: rotate var(--time); }
.rj-split[data-open='true'] .rj-split-more svg { rotate: 180deg; }
.rj-split-menu {
  position: absolute; z-index: 20; top: calc(100% + 8px); right: 0; width: max-content; min-width: 100%; max-width: 300px; padding: 5px; box-sizing: border-box;
  border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 4px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText));
  box-shadow: 0 16px 40px -12px #0007; transform-origin: calc(100% - 22px) 0; opacity: 0; visibility: hidden; transform: translateY(-6px) scale(0.94);
  transition: opacity var(--time), transform var(--time) cubic-bezier(0.2, 1.2, 0.3, 1), visibility 0s var(--time);
}
.rj-split[data-open='true'] .rj-split-menu { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
.rj-split-menu button { display: flex; gap: 10px; width: 100%; padding: 9px 12px 9px 8px; text-align: left; border-radius: calc(var(--radius, 10px) - 1px); background: none; outline: none !important; }
.rj-split-menu button:focus { background: color-mix(in srgb, var(--foreground, #000) 9%, transparent); }
.rj-split[data-open='true'] .rj-split-menu button { animation: rj-split-in 0.3s calc(var(--i) * 30ms) backwards; }
.rj-split-menu svg { flex: none; margin-top: 2px; color: var(--primary, #1f5fe0); }
.rj-split-menu path { stroke-dasharray: 1; stroke-dashoffset: 1; stroke-width: 2.2; transition: stroke-dashoffset 0.25s; opacity: 0; }
.rj-split-menu [aria-checked='true'] path { stroke-dashoffset: 0; opacity: 1; }
.rj-split-menu strong { display: block; font-weight: 500; }
.rj-split-menu small { display: block; margin-top: 2px; font-size: 0.86em; line-height: 1.35; color: var(--muted-foreground, #777); }
@keyframes rj-split-in { from { opacity: 0; transform: translateY(-5px); } }
@media (prefers-reduced-motion: reduce) { .rj-split * { transition: none !important; animation: none !important; } }
`;
