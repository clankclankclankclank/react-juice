'use client';

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

export interface Mentionable { id: string; name: string; /** A role or a handle, shown next to the name. */ about?: string; picture?: string }

export interface MentionFieldProps {
  people: readonly Mentionable[];
  label: string;
  value?: string;
  defaultValue?: string;
  /** Receives the text and the ids of everyone mentioned in it. */
  onValueChange?: (text: string, mentioned: string[]) => void;
  placeholder?: string;
  rows?: number;
  /** Most names to offer at once. */
  limit?: number;
  className?: string;
  style?: CSSProperties;
}

const initials = (name: string) => name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A text field for comments. Type @ and a list opens at the caret; the name you pick is inked into the line. */
export default function MentionField({ people, label, value, defaultValue = '', onValueChange, placeholder, rows = 4, limit = 5, className, style }: MentionFieldProps) {
  const [inner, setInner] = useState(defaultValue);
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(-1);
  const [active, setActive] = useState(0);
  const [spot, setSpot] = useState({ x: 0, y: 0 });
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const next = useRef<number | null>(null);
  const id = useId();
  const text = value ?? inner;

  const token = /(?:^|\s)@([\p{L}\p{N}]*(?: [\p{L}\p{N}]*)?)$/u.exec(text.slice(0, caret));
  const start = token ? caret - token[1].length - 1 : -1;
  const found = useMemo(() => {
    const words = token?.[1].toLowerCase();
    if (words === undefined) return [];
    const has = (text = '') => ` ${text}`.toLowerCase().includes(` ${words}`);
    // Names first: "@p" means Priya before someone in Product.
    return people.filter(one => has(one.name) || has(one.about)).sort((a, b) => Number(has(b.name)) - Number(has(a.name))).slice(0, limit);
  }, [people, token?.[1], limit]);
  const names = useMemo(() => people.length ? new RegExp(`@(${people.map(p => escape(p.name)).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}\\p{N}])`, 'gu') : null, [people]);
  const exact = found.some(person => person.name === token?.[1]);
  const open = focused && start >= 0 && start !== dismissed && found.length > 0 && !exact;
  const at = Math.min(active, found.length - 1);

  useLayoutEffect(() => {
    if (next.current !== null) {
      area.current?.setSelectionRange(next.current, next.current);
      next.current = null;
    }
    if (!open || !marker.current || !root.current) return;
    const scroll = area.current!.scrollTop;
    const x = Math.max(0, Math.min(marker.current.offsetLeft - 8, root.current.offsetWidth - 248));
    const y = marker.current.offsetTop + marker.current.offsetHeight - scroll + 6;
    if (x !== spot.x || y !== spot.y) setSpot({ x, y });
  });

  function change(written: string, place: number) {
    setInner(written);
    setCaret(place);
    setActive(0);
    onValueChange?.(written, [...new Set(names ? Array.from(written.matchAll(names), hit => people.find(p => p.name === hit[1])!.id) : [])]);
  }
  function pick(person: Mentionable) {
    const before = `${text.slice(0, start)}@${person.name} `;
    next.current = before.length;
    change(before + text.slice(caret).replace(/^ /, ''), before.length);
    area.current?.focus();
  }
  function keys(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === 'ArrowDown') setActive((at + 1) % found.length);
    else if (event.key === 'ArrowUp') setActive((at + found.length - 1) % found.length);
    else if ((event.key === 'Enter' || event.key === 'Tab') && !event.nativeEvent.isComposing) pick(found[at]);
    else if (event.key === 'Escape') setDismissed(start);
    else return;
    event.preventDefault();
  }

  // The same text sits behind the field, so highlights and the list line up with the real letters.
  const layer: ReactNode[] = [];
  let done = 0;
  const upTo = (end: number) => {
    if (open && start >= done && start < end) {
      layer.push(text.slice(done, start), <span ref={marker} key="marker">@</span>, text.slice(start + 1, end));
    } else layer.push(text.slice(done, end));
    done = end;
  };
  if (names) for (const hit of text.matchAll(names)) {
    upTo(hit.index);
    layer.push(<mark key={`${hit[0]}${hit.index}`}>{hit[0]}</mark>);
    done += hit[0].length;
  }
  upTo(text.length);

  return (
    <div ref={root} className={`rj-mention ${className ?? ''}`} style={style}>
      <style>{styles}</style>
      <div className="rj-mention-layer" ref={mirror} aria-hidden>{layer}{'\u200b'}</div>
      <textarea ref={area} rows={rows} aria-label={label} placeholder={placeholder} value={text} role="combobox" aria-autocomplete="list" aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${at}` : undefined}
        onChange={event => change(event.target.value, event.target.selectionStart)} onKeyDown={keys}
        onSelect={event => setCaret(event.currentTarget.selectionStart)}
        onScroll={event => { mirror.current!.scrollTop = event.currentTarget.scrollTop; }}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      {open && (
        <ul id={id} role="listbox" aria-label="People" style={{ left: spot.x, top: spot.y }}>
          <li role="presentation" className="rj-mention-bar" style={{ transform: `translateY(${at * 44}px)` }} />
          {found.map((person, i) => (
            <li key={person.id} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => i !== at && setActive(i)} onPointerDown={event => { event.preventDefault(); pick(person); }}>
              {person.picture ? <img src={person.picture} alt="" /> : <b aria-hidden>{initials(person.name)}</b>}
              <span>{person.name}</span>
              {person.about && <small>{person.about}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const styles = `
.rj-mention { position: relative; width: min(100%, 460px); color: var(--foreground, CanvasText); text-align: left; }
.rj-mention textarea, .rj-mention-layer {
  display: block; width: 100%; margin: 0; padding: 14px 16px; box-sizing: border-box; border: 1px solid transparent; border-radius: var(--radius, 10px);
  font: inherit; font-size: 16px; line-height: 1.6; letter-spacing: inherit; white-space: pre-wrap; overflow-wrap: break-word; scrollbar-width: none;
}
.rj-mention textarea { position: relative; resize: none; background: none; color: inherit; border-color: var(--border, #8886); outline: none; transition: border-color 0.2s, box-shadow 0.2s; }
.rj-mention textarea::placeholder { color: var(--muted-foreground, #777); }
.rj-mention textarea:focus { border-color: var(--primary, #1f5fe0); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary, #1f5fe0) 22%, transparent); }
.rj-mention-layer { position: absolute; inset: 0; overflow: hidden; color: transparent; background: var(--card, Canvas); pointer-events: none; }
.rj-mention mark {
  color: transparent; border-radius: 5px; box-decoration-break: clone; -webkit-box-decoration-break: clone; box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary, #1f5fe0) 30%, transparent);
  background: linear-gradient(color-mix(in srgb, var(--primary, #1f5fe0) 30%, transparent) 0 0) no-repeat 0 / 100% 100%; animation: rj-mention-ink 0.4s cubic-bezier(0.3, 0.8, 0.3, 1);
}
.rj-mention ul {
  position: absolute; z-index: 20; width: 248px; margin: 0; padding: 5px; box-sizing: border-box; list-style: none; border: 1px solid var(--border, #8886);
  border-radius: calc(var(--radius, 10px) + 3px); background: var(--card, Canvas); box-shadow: 0 16px 40px -12px #0007; animation: rj-mention-open 0.2s cubic-bezier(0.2, 1.2, 0.3, 1); transform-origin: 16px 0;
}
.rj-mention li { position: relative; display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 10px; cursor: pointer; }
.rj-mention .rj-mention-bar {
  position: absolute; inset: 5px 5px auto; padding: 0; border-radius: var(--radius, 10px); background: color-mix(in srgb, var(--foreground, #000) 9%, transparent);
  transition: transform 0.24s cubic-bezier(0.3, 1.3, 0.4, 1);
}
.rj-mention li b, .rj-mention li img { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; object-fit: cover; font-size: 11px; font-weight: 600; background: color-mix(in srgb, var(--primary, #1f5fe0) 24%, var(--card, Canvas)); }
.rj-mention li span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rj-mention li small { margin-left: auto; white-space: nowrap; font-size: 0.82em; color: var(--muted-foreground, #777); }
@keyframes rj-mention-ink { from { background-size: 0 100%; box-shadow: 0 0 0 2px transparent; } }
@keyframes rj-mention-open { from { opacity: 0; transform: scale(0.95) translateY(-5px); } }
@media (prefers-reduced-motion: reduce) { .rj-mention * { transition: none !important; animation: none !important; } }
`;
