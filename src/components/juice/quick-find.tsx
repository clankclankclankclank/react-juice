'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface QuickFindItem {
  id: string;
  label: string;
  /** Small text on the right, such as a shortcut or a section name. */
  hint?: string;
  /** Items with the same group sit under one heading until someone types. */
  group?: string;
  icon?: ReactNode;
  /** Other words that should find this item. */
  keywords?: string;
}

export interface QuickFindProps {
  items: readonly QuickFindItem[];
  onSelect: (item: QuickFindItem) => void;
  /** Whether it is open, when you control it. */
  open?: boolean;
  /** Starting state, when you don't. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** What is typed, when you control it. Use it to load results from a server. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** A letter that opens it together with Cmd or Ctrl, such as 'k'. */
  shortcut?: string;
  /** Sits in the page instead of opening over it. */
  inline?: boolean;
  /** Tallest the list gets before it scrolls, in pixels. */
  height?: number;
  /** How much the highlight stretches as it travels, from 0 to 1. */
  stretch?: number;
  labels?: { title: string; placeholder: string; empty: string };
  className?: string;
  style?: CSSProperties;
}

/** Scores a label from 0 (best) and says which letters matched, or returns null. */
function match(item: QuickFindItem, query: string) {
  if (!query) return { score: 0, letters: [] as number[] };
  const text = item.label.toLowerCase();
  const word = ` ${text}`.indexOf(` ${query}`);
  const from = word >= 0 ? word : text.indexOf(query);
  if (from >= 0) return { score: from === 0 ? 0 : word >= 0 ? 1 : 2, letters: Array.from(query, (_, i) => from + i) };
  if (`${item.keywords ?? ''} ${item.group ?? ''}`.toLowerCase().includes(query)) return { score: 3, letters: [] };
  // Finds "new invoice" from "ninv", as long as it begins at the start of a word.
  const letters: number[] = [];
  for (const letter of query.replaceAll(' ', '')) {
    const next = text.indexOf(letter, letters.length ? letters.at(-1)! + 1 : 0);
    if (next < 0) return null;
    letters.push(next);
  }
  return letters.length && (letters[0] === 0 || text[letters[0] - 1] === ' ') ? { score: 4, letters } : null;
}

/** A search menu for pages and actions, with a highlight that stretches from one result to the next. */
export default function QuickFind({
  items,
  onSelect,
  open,
  defaultOpen = false,
  onOpenChange,
  query,
  onQueryChange,
  shortcut,
  inline = false,
  height = 320,
  stretch = 0.6,
  labels = { title: 'Quick find', placeholder: 'Search pages and actions', empty: 'Nothing found. Try another word.' },
  className,
  style
}: QuickFindProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const [innerQuery, setInnerQuery] = useState('');
  const [active, setActive] = useState(0);
  const shown = !inline && (open ?? innerOpen);
  const typed = query ?? innerQuery;
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLLIElement>(null);
  const edges = useRef({ top: 0, bottom: 0, topSpeed: 0, bottomSpeed: 0, placed: false });

  const found = useMemo(() => {
    const words = typed.toLowerCase().trim();
    const results = items.flatMap((item, order) => {
      const hit = match(item, words);
      return hit ? [{ item, order, ...hit }] : [];
    });
    return results.sort((a, b) => a.score - b.score || a.order - b.order);
  }, [items, typed]);
  const at = Math.min(active, found.length - 1);

  useOnscreenFrame(panel, (_, delta, still) => {
    const e = edges.current;
    const option = list.current?.querySelector<HTMLElement>('[aria-selected=true]');
    scroller.current!.style.height = `${Math.min(list.current!.offsetHeight, height)}px`;
    bar.current!.style.opacity = option ? '1' : '0';
    if (!option) {
      e.placed = false;
      return false;
    }
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (still || !e.placed) Object.assign(e, { top, bottom, topSpeed: 0, bottomSpeed: 0, placed: true });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    for (let i = 0; i < parts; i++) {
      // The edge that leads the way is quicker than the one behind, which stretches the highlight.
      const up = top < e.top;
      const lead = 520 * (1 + stretch);
      const trail = 520 * (1 - stretch * 0.6);
      e.topSpeed += ((top - e.top) * (up ? lead : trail) - e.topSpeed * 2 * Math.sqrt(up ? lead : trail) * 0.9) * dt;
      e.bottomSpeed += ((bottom - e.bottom) * (up ? trail : lead) - e.bottomSpeed * 2 * Math.sqrt(up ? trail : lead) * 0.9) * dt;
      e.top += e.topSpeed * dt;
      e.bottom += e.bottomSpeed * dt;
    }
    Object.assign(bar.current!.style, { transform: `translateY(${e.top}px)`, height: `${Math.max(4, e.bottom - e.top)}px` });
    return Math.abs(top - e.top) + Math.abs(bottom - e.bottom) > 0.1 || Math.abs(e.topSpeed) + Math.abs(e.bottomSpeed) > 1;
  });

  const change = useCallback((next: boolean) => {
    setInnerOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange]);
  const type = (next: string) => {
    setInnerQuery(next);
    setActive(0);
    onQueryChange?.(next);
    if (scroller.current) scroller.current.scrollTop = 0;
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element || !shown) return;
    element.showModal();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.current?.animate([{ opacity: 0, transform: 'translateY(-14px) scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 1.2, 0.4, 1)' });
    }
    const page = document.documentElement.style;
    const before = page.overflow;
    page.overflow = 'hidden';
    return () => {
      page.overflow = before;
      element.close();
    };
  }, [shown]);

  useEffect(() => {
    if (!shortcut) return;
    const press = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== shortcut.toLowerCase() || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      change(!shown);
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [shortcut, shown, change]);

  const pick = (item: QuickFindItem) => {
    onSelect(item);
    if (!inline) change(false);
  };
  const press = (event: KeyboardEvent) => {
    // Enter can also mean "accept this word" while typing Japanese or Chinese.
    if (event.nativeEvent.isComposing || !found.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      pick(found[at].item);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + found.length) % found.length;
    setActive(next);
    const option = document.getElementById(`${id}${found[next].item.id}`);
    const box = scroller.current;
    if (!option || !box) return;
    // Scrolls the list only, never the page. The first item also shows its heading.
    if (next === 0) box.scrollTop = 0;
    else box.scrollTop = Math.max(option.offsetTop + option.offsetHeight + 6 - height, Math.min(box.scrollTop, option.offsetTop - 6));
  };

  const grouped = !typed.trim();
  const body = (
    <div
      ref={panel}
      className={className}
      style={{ boxSizing: 'border-box', width: '100%', maxWidth: 560, overflow: 'hidden', borderRadius: 'calc(var(--radius, 10px) * 1.3)', background: 'var(--card, #fff)', color: 'var(--card-foreground, inherit)', boxShadow: inline ? undefined : '0 24px 70px rgb(0 0 0 / 0.4)', textAlign: 'left', ...style }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 18px', borderBottom: '1px solid var(--border, #8883)' }}>
        <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="1.8" strokeLinecap="round" style={{ flex: 'none' }}><circle cx="8" cy="8" r="5.5" /><path d="M12.3 12.3L16 16" /></svg>
        <input
          role="combobox"
          aria-label={labels.title}
          aria-expanded
          aria-controls={`${id}list`}
          aria-activedescendant={at >= 0 ? `${id}${found[at].item.id}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          placeholder={labels.placeholder}
          value={typed}
          onChange={event => type(event.target.value)}
          onKeyDown={press}
          style={{ flex: 1, minWidth: 0, height: 54, padding: 0, border: 0, outline: 'none', background: 'none', color: 'inherit', font: 'inherit', fontSize: 16 }}
        />
      </label>
      <div ref={scroller} style={{ overflowY: 'auto', overscrollBehavior: 'contain', transition: 'height 0.2s ease-out' }}>
        <ul ref={list} id={`${id}list`} role="listbox" aria-label={labels.title} style={{ position: 'relative', boxSizing: 'border-box', margin: 0, padding: 8, listStyle: 'none' }}>
          <li ref={bar} role="presentation" style={{ position: 'absolute', left: 8, right: 8, top: 0, borderRadius: 'calc(var(--radius, 10px) * 0.85)', background: 'color-mix(in srgb, var(--primary, #4f8dff) 20%, transparent)', boxShadow: 'inset 3px 0 0 var(--primary, #4f8dff)', overflow: 'hidden' }} />
          {found.flatMap(({ item, letters }, i) => [
            grouped && item.group && item.group !== found[i - 1]?.item.group && (
              <li key={`group ${item.group}`} role="presentation" style={{ padding: '10px 12px 5px', fontSize: 13, color: 'var(--muted-foreground, #888)' }}>{item.group}</li>
            ),
            <li
              key={item.id}
              id={`${id}${item.id}`}
              role="option"
              aria-selected={i === at}
              aria-label={item.hint ? `${item.label}, ${item.hint}` : item.label}
              onPointerMove={() => i !== at && setActive(i)}
              // Keeps the cursor in the search box.
              onPointerDown={event => event.preventDefault()}
              onClick={() => pick(item)}
              style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, minHeight: 42, padding: '0 12px', cursor: 'pointer', fontSize: 15 }}
            >
              {item.icon && <span aria-hidden style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 20, color: 'var(--muted-foreground, #888)' }}>{item.icon}</span>}
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {letters.length ? Array.from(item.label, (letter, n) => (letters.includes(n) ? <b key={n} style={{ fontWeight: 700, color: 'var(--primary, #4f8dff)' }}>{letter}</b> : letter)) : item.label}
              </span>
              {item.hint && <span style={{ flex: 'none', fontSize: 13, color: 'var(--muted-foreground, #888)' }}>{item.hint}</span>}
            </li>
          ])}
          {!found.length && <li role="presentation" style={{ padding: '22px 12px', textAlign: 'center', fontSize: 15, color: 'var(--muted-foreground, #888)' }}>{labels.empty}</li>}
        </ul>
      </div>
    </div>
  );

  if (inline) return body;
  return (
    <dialog
      ref={dialog}
      aria-label={labels.title}
      onClose={() => {
        type('');
        if (shown) change(false);
      }}
      onClick={event => event.target === event.currentTarget && change(false)}
      style={{ boxSizing: 'border-box', width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: 0, padding: 'min(16vh, 140px) 16px 16px', border: 0, background: 'rgb(0 0 0 / 0.55)' }}
    >
      <div style={{ display: 'grid', justifyItems: 'center', pointerEvents: 'none' }}>
        <div style={{ display: 'grid', justifyItems: 'center', width: '100%', maxWidth: 560, pointerEvents: 'auto' }}>{body}</div>
      </div>
    </dialog>
  );
}
