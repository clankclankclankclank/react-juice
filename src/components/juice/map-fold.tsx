'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface MapFoldLink {
  label: string;
  href: string;
  about?: string;
  icon?: ReactNode;
}

export interface MapFoldMenu {
  id: string;
  label: string;
  /** Makes this a plain link instead of a menu. */
  href?: string;
  /** Each section is one fold of the map. */
  sections?: readonly { title: string; links: readonly MapFoldLink[] }[];
}

export interface MapFoldProps extends Omit<ComponentProps<'nav'>, 'onToggle'> {
  menus: readonly MapFoldMenu[];
  /** Id of the open menu, when you control it. Null means closed. */
  open?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Opens a menu when a mouse rests on it. Clicking always works. */
  hover?: boolean;
  /** Widest a single fold gets, in pixels. */
  fold?: number;
  /** Below this width all menus move into one, behind a single button. */
  narrow?: number;
  /** How dark the creases get, from 0 to 1. */
  shade?: number;
  /** How springy the paper is, from 0 to 1. */
  spring?: number;
  labels?: { main: string; menu: string };
}

const EVERYTHING = '*';

/** Site navigation with big menus that open out like a folded map, one section to a fold. */
export default function MapFold({
  menus,
  open,
  onOpenChange,
  hover = true,
  fold = 290,
  narrow = 560,
  shade = 0.5,
  spring = 0.35,
  labels = { main: 'Main', menu: 'Menu' },
  style,
  ...rest
}: MapFoldProps) {
  const uid = useId();
  const [inner, setInner] = useState<string | null>(null);
  const now = open === undefined ? inner : open;
  const [tight, setTight] = useState(false);
  // The last menu stays drawn while it folds away.
  const [drawn, setDrawn] = useState(now);
  if (now && now !== drawn) setDrawn(now);
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef({ at: 0, speed: 0, id: '' });
  const rest_ = useRef({ timer: 0, hovered: false });

  const set = (id: string | null) => {
    clearTimeout(rest_.current.timer);
    if (id === now) return;
    setInner(id);
    onOpenChange?.(id);
  };
  const later = (id: string | null, wait: number) => {
    clearTimeout(rest_.current.timer);
    rest_.current.timer = window.setTimeout(() => {
      rest_.current.hovered = id !== null;
      set(id);
    }, wait);
  };
  const press = (id: string) => {
    // A click on a menu the mouse already opened keeps it open instead of shutting it.
    if (now === id && rest_.current.hovered) rest_.current.hovered = false;
    else set(now === id ? null : id);
  };

  useEffect(() => {
    const element = root.current!;
    const wait = rest_.current;
    const watch = new ResizeObserver(([entry]) => setTight(entry.contentRect.width < narrow));
    watch.observe(element);
    return () => {
      watch.disconnect();
      clearTimeout(wait.timer);
    };
  }, [narrow]);

  const latest = useRef(set);
  useEffect(() => { latest.current = set; });
  useEffect(() => {
    if (!now) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) latest.current(null);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [now]);

  const all = tight || drawn === EVERYTHING;
  const strips = all
    ? menus.map(menu => ({ title: menu.label, links: menu.href ? [{ label: menu.label, href: menu.href } as MapFoldLink] : (menu.sections ?? []).flatMap(section => section.links) }))
    : (menus.find(menu => menu.id === drawn)?.sections ?? []);

  useOnscreenFrame(root, (_, delta, still) => {
    const m = map.current;
    const box = panel.current!;
    const folds = [...box.children] as HTMLElement[];
    const goal = now ? 1 : 0;
    if (now && now !== m.id) {
      // Changing menus half folds the map and opens it again on the new page.
      if (m.id && m.at > 0.45) Object.assign(m, { at: 0.45, speed: 0 });
      m.id = now;
    }
    if (still) Object.assign(m, { at: goal, speed: 0 });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    for (let i = 0; i < parts; i++) {
      m.speed += ((goal - m.at) * 170 - m.speed * 26 * (1 - spring * 0.6)) * (delta / parts);
      m.at += m.speed * (delta / parts);
    }
    const busy = Math.abs(goal - m.at) > 0.003 || Math.abs(m.speed) > 0.02;
    if (!busy) m.at = goal;
    if (!busy && !goal) m.id = '';
    box.style.visibility = busy || goal ? 'visible' : 'hidden';

    const angle = (1 - m.at) * (Math.PI / 2);
    let from = 0;
    let at = 0;
    folds.forEach((strip, i) => {
      const size = all ? strip.offsetHeight : strip.offsetWidth;
      const step = Math.max(0, size * Math.cos(angle) * (1100 / (1100 + size * Math.abs(Math.sin(angle)))));
      const even = i % 2 === 0;
      const tilt = Math.abs(angle) * (even ? 1 : -1);
      // Each fold turns on the edge it shares with its neighbour, so the creases stay joined.
      const shift = even ? at - from : at + step - (from + size);
      strip.style.transformOrigin = all ? `50% ${even ? 0 : 100}%` : `${even ? 0 : 100}% 50%`;
      strip.style.transform = busy ? `translate${all ? 'Y' : 'X'}(${shift}px) perspective(1100px) rotate${all ? 'X' : 'Y'}(${all ? -tilt : tilt}rad)` : '';
      (strip.lastElementChild as HTMLElement).style.opacity = String(Math.min(1, Math.abs(Math.sin(angle)) * shade * (even ? 0.4 : 1.1)));
      from += size;
      at += step;
    });
    return busy;
  });

  const round = 'var(--radius, 10px)';
  const tab = (active: boolean): CSSProperties => ({ display: 'flex', alignItems: 'center', gap: 7, minHeight: 40, padding: '0 14px', border: 0, borderRadius: round, background: active ? 'var(--card, #f4f4f5)' : 'none', color: 'inherit', font: 'inherit', fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' });
  const arrow = (active: boolean) => (
    <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ transform: active ? 'scaleY(-1)' : 'none', transition: 'transform 0.25s' }}><path d="M1.5 3.2L5 6.8l3.5-3.6" /></svg>
  );
  const trigger = (id: string, label: string) => (
    <button
      type="button"
      data-menu={id}
      aria-expanded={now === id}
      aria-controls={`${uid}p`}
      onClick={() => press(id)}
      onPointerEnter={event => { if (hover && event.pointerType === 'mouse' && now !== id) later(id, now ? 60 : 120); }}
      style={tab(now === id)}
    >
      {label}
      {arrow(now === id)}
    </button>
  );

  return (
    <nav
      {...rest}
      ref={root}
      aria-label={labels.main}
      onPointerEnter={() => { if (now) clearTimeout(rest_.current.timer); }}
      onPointerLeave={event => { if (hover && event.pointerType === 'mouse') { if (now && rest_.current.hovered) later(null, 260); else clearTimeout(rest_.current.timer); } }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !now) return;
        event.stopPropagation();
        root.current!.querySelector<HTMLElement>(`[data-menu="${CSS.escape(now)}"]`)?.focus();
        set(null);
      }}
      onBlur={event => { if (now && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) set(null); }}
      style={{ position: 'relative', width: '100%', textAlign: 'left', ...style }}
    >
      {tight ? trigger(EVERYTHING, labels.menu) : (
        <ul style={{ display: 'flex', gap: 4, margin: 0, padding: 0, listStyle: 'none' }}>
          {menus.map(menu => <li key={menu.id}>{menu.href ? <a href={menu.href} style={tab(false)}>{menu.label}</a> : trigger(menu.id, menu.label)}</li>)}
        </ul>
      )}
      <div
        ref={panel}
        id={`${uid}p`}
        onClick={event => { if ((event.target as Element).closest('a')) set(null); }}
        style={{ position: 'absolute', zIndex: 40, top: '100%', left: 0, right: 0, display: 'flex', flexDirection: all ? 'column' : 'row', marginTop: 8, filter: 'drop-shadow(0 14px 24px rgb(0 0 0 / 0.24))', visibility: 'hidden' }}
      >
        {strips.map((strip, i) => {
          const last = i === strips.length - 1;
          const corners = all
            ? `${i ? 0 : round} ${i ? 0 : round} ${last ? round : 0} ${last ? round : 0}`
            : `${i ? 0 : round} ${last ? round : 0} ${last ? round : 0} ${i ? 0 : round}`;
          return (
            <section key={`${all ? EVERYTHING : drawn}${i}`} aria-labelledby={`${uid}${i}`} style={{ position: 'relative', flex: all ? 'none' : `0 1 ${fold}px`, minWidth: 0, boxSizing: 'border-box', padding: '18px 14px', borderRadius: corners, background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', overflow: 'hidden' }}>
              <h3 id={`${uid}${i}`} style={{ margin: '0 0 6px', padding: '0 10px', font: 'inherit', fontSize: 14, color: 'var(--muted-foreground, #777)' }}>{strip.title}</h3>
              <ul style={{ display: 'grid', gap: 2, margin: 0, padding: 0, listStyle: 'none' }}>
                {strip.links.map(link => (
                  <li key={link.href + link.label}>
                    <a href={link.href} data-fold-link="" style={{ display: 'flex', gap: 12, padding: 10, borderRadius: `calc(${round} * 0.8)`, color: 'inherit', textDecoration: 'none' }}>
                      {link.icon && <span aria-hidden style={{ flex: 'none', marginTop: 2, color: 'var(--primary, #4f8dff)' }}>{link.icon}</span>}
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{link.label}</span>
                        {link.about && <span style={{ display: 'block', color: 'var(--muted-foreground, #777)', fontSize: 14, lineHeight: 1.4 }}>{link.about}</span>}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              {/* A pressed crease along the edge, and the shadow while the fold is turned away. */}
              {!last && <span aria-hidden style={{ position: 'absolute', ...(all ? { left: 0, right: 0, bottom: 0, height: 1 } : { top: 0, bottom: 0, right: 0, width: 1 }), background: 'var(--muted, #8884)' }} />}
              <span aria-hidden style={{ position: 'absolute', inset: 0, background: '#000', opacity: 0, pointerEvents: 'none' }} />
            </section>
          );
        })}
      </div>
      <style>{`[data-fold-link]:hover{background:var(--muted, #8883)}`}</style>
    </nav>
  );
}
