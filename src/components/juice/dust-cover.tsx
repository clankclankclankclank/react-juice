'use client';

import { useRef, useState, type ComponentProps, type MouseEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface DustCoverProps extends ComponentProps<'span'> {
  /** Whether the text is showing, when you control it. */
  open?: boolean;
  /** Starting state, when you don't. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Lets people cover the text again. */
  recover?: boolean;
  /** Name of the button for screen readers. */
  label?: string;
  /** Amount of dust. 1 is the default. */
  density?: number;
  /** Size of each grain in pixels. */
  grain?: number;
  /** How restless the dust is while it waits. */
  drift?: number;
  /** How hard a click blows the dust away. */
  force?: number;
}

interface Grain { x: number; y: number; vx: number; vy: number; life: number; span: number; size: number; loose: boolean }

/** Hides a spoiler under drifting dust. Click it and the dust blows away from your pointer. */
export default function DustCover({
  open,
  defaultOpen = false,
  onOpenChange,
  recover = true,
  label = 'Hidden text',
  density = 1,
  grain = 1.4,
  drift = 1,
  force = 1,
  children,
  style,
  onClick,
  ...rest
}: DustCoverProps) {
  const [inner, setInner] = useState(defaultOpen);
  const shown = open ?? inner;
  const root = useRef<HTMLSpanElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dust = useRef({ grains: [] as Grain[], left: 0, top: 0, wasShown: defaultOpen, hit: null as null | { x: number; y: number } });
  const bleed = 40;

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context || !words.current) return false;
    const state = dust.current;
    const lines = Array.from(words.current.getClientRects()).filter(r => r.width > 1);
    if (!lines.length) return false;
    const left = Math.min(...lines.map(r => r.left)) - bleed;
    const top = Math.min(...lines.map(r => r.top)) - bleed;
    const width = Math.max(...lines.map(r => r.right)) + bleed - left;
    const height = Math.max(...lines.map(r => r.bottom)) + bleed - top;

    // A wrapped inline element has no single box, so the canvas is placed by measuring where it landed.
    const now = surface.getBoundingClientRect();
    state.left += left - now.left;
    state.top += top - now.top;
    const dpr = Math.min(devicePixelRatio, 2);
    Object.assign(surface.style, { left: `${state.left}px`, top: `${state.top}px`, width: `${width}px`, height: `${height}px` });
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);

    const areas = lines.map(r => r.width * r.height);
    const area = areas.reduce((sum, a) => sum + a, 0);
    const spawn = (fresh: boolean): Grain => {
      let pick = Math.random() * area;
      const line = lines[Math.max(0, areas.findIndex(a => (pick -= a) <= 0))];
      const angle = Math.random() * Math.PI * 2;
      const span = 0.7 + Math.random() * 1.5;
      return {
        x: line.left - left + Math.random() * line.width,
        y: line.top - top + line.height * (0.12 + 0.76 * Math.random()),
        vx: Math.cos(angle) * 9 * drift,
        vy: Math.sin(angle) * 6 * drift,
        life: fresh ? 0 : Math.random() * span,
        span,
        size: grain * (0.55 + Math.random() * 0.75),
        loose: false
      };
    };

    if (shown && !state.wasShown) {
      const hit = state.hit ?? { x: left + width / 2, y: top + height / 2 };
      for (const g of state.grains) {
        const dx = g.x + left - hit.x;
        const dy = g.y + top - hit.y;
        const far = Math.hypot(dx, dy) || 1;
        const push = (260 * force) / (1 + far / 90) + 30;
        g.vx = (dx / far) * push * (0.6 + Math.random() * 0.8);
        g.vy = (dy / far) * push * (0.6 + Math.random() * 0.8) - 24;
        g.loose = true;
        g.life = 0;
        // Dust further from the click leaves later, so it clears outward.
        g.span = 0.35 + far / 520 + Math.random() * 0.45;
      }
      if (still) state.grains = [];
    }
    state.wasShown = shown;

    const wanted = shown ? 0 : Math.min(6000, Math.round((area * density) / 7));
    let settled = state.grains.filter(g => !g.loose).length;
    if (settled > wanted) state.grains = state.grains.filter(g => g.loose || settled-- <= wanted);
    const first = !state.grains.length;
    for (let i = state.grains.filter(g => !g.loose).length; i < wanted; i++) state.grains.push(spawn(!first));

    const groups = Array.from({ length: 4 }, () => new Path2D());
    state.grains = state.grains.flatMap(g => {
      g.life += still ? 0 : delta;
      if (g.life >= g.span) return g.loose ? [] : [spawn(true)];
      if (g.loose) {
        const drag = Math.exp(-delta * 2.6);
        g.vx *= drag;
        g.vy = g.vy * drag + 60 * delta;
      }
      g.x += still ? 0 : g.vx * delta;
      g.y += still ? 0 : g.vy * delta;
      const age = g.life / g.span;
      const alpha = g.loose ? 1 - age : still ? 0.9 : Math.sin(age * Math.PI);
      groups[Math.min(3, Math.floor(alpha * 4))].rect(g.x - g.size / 2, g.y - g.size / 2, g.size, g.size);
      return [g];
    });
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = getComputedStyle(root.current!).color;
    groups.forEach((path, i) => {
      context.globalAlpha = 0.2 + i * 0.26;
      context.fill(path);
    });
    return state.grains.length > 0;
  });

  const change = (next: boolean) => {
    if (next === shown || (!next && !recover)) return;
    setInner(next);
    onOpenChange?.(next);
  };
  const press = (event: MouseEvent<HTMLSpanElement>) => {
    onClick?.(event);
    // Links and selected text keep working once the text is showing.
    if (event.defaultPrevented || (shown && ((event.target as Element).closest('a') || getSelection()?.toString()))) return;
    // Keyboard clicks have no position, so the dust clears from the middle.
    dust.current.hit = event.detail ? { x: event.clientX, y: event.clientY } : null;
    change(!shown);
  };

  return (
    <span
      {...rest}
      ref={root}
      onClick={press}
      style={{ position: 'relative', cursor: shown && !recover ? undefined : 'pointer', borderRadius: 4, outlineOffset: 3, ...style }}
    >
      <span
        ref={words}
        aria-hidden={!shown}
        inert={!shown}
        style={{ opacity: shown ? 1 : 0, userSelect: shown ? undefined : 'none', transition: `opacity ${shown ? 420 : 200}ms ease-out ${shown ? 60 : 0}ms` }}
      >
        {children}
      </span>
      {(recover || !shown) && (
        <button
          type="button"
          aria-label={label}
          aria-expanded={shown}
          onFocus={event => {
            if (event.currentTarget.matches(':focus-visible')) root.current!.style.outline = '2px solid var(--ring, var(--primary, #4f8dff))';
          }}
          onBlur={() => {
            root.current!.style.outline = '';
          }}
          style={{ position: 'absolute', width: 1, height: 1, padding: 0, border: 0, opacity: 0, overflow: 'hidden', pointerEvents: 'none' }}
        />
      )}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', left: 0, top: 0, maxWidth: 'none', pointerEvents: 'none' }} />
    </span>
  );
}
