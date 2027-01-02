'use client';

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface PickManyOption { value: string; label: string }

export interface PickManyProps {
  label: string;
  options: readonly PickManyOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  /** Most choices allowed. */
  max?: number;
  empty?: string;
  /** Sends the choices with a form, one field per choice. */
  name?: string;
  /** How long a choice takes to fly into the field, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** A searchable list for several choices. The option you pick flies out of the list and becomes a chip in the field. */
export default function PickMany({
  label, options, value, defaultValue = [], onValueChange, placeholder = 'Search', max = Infinity, empty = 'Nothing left to pick', name, duration = 460, className, style
}: PickManyProps) {
  const [inner, setInner] = useState(defaultValue);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const picked = value ?? inner;
  const full = picked.length >= max;
  const found = options.filter(option => !picked.includes(option.value) && option.label.toLowerCase().includes(query.trim().toLowerCase()));
  const at = Math.min(active, found.length - 1);
  useGlide(root, { duration });

  function change(next: string[]) {
    setInner(next);
    onValueChange?.(next);
  }
  function add(option: PickManyOption) {
    if (full) return;
    change([...picked, option.value]);
    setQuery('');
  }
  function keys(event: KeyboardEvent) {
    if (event.key === 'Backspace' && !query && picked.length) change(picked.slice(0, -1));
    else if (event.key === 'Escape' && open) setOpen(false);
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else if (found.length) {
        const next = (at + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length;
        setActive(next);
        document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
      }
    } else if (event.key === 'Enter' && open && found[at]) {
      event.preventDefault();
      add(found[at]);
    }
  }

  return (
    <div ref={root} className={`rj-many ${className ?? ''}`} style={style} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <style>{styles}</style>
      <label htmlFor={id}>{label}{max < Infinity && <small>{picked.length} of {max}</small>}</label>
      <div className="rj-many-field" onPointerDown={event => {
        if ((event.target as Element).closest('button, input')) return;
        event.preventDefault();
        input.current?.focus();
        setOpen(true);
      }}>
        {picked.map(one => {
          const text = options.find(option => option.value === one)?.label ?? one;
          return (
            <span key={one} className="rj-many-chip" data-glide={one}>
              {text}
              <button type="button" aria-label={`Remove ${text}`} onClick={() => { change(picked.filter(other => other !== one)); input.current?.focus(); }}>
                <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden><path d="m2 2 8 8M10 2l-8 8" /></svg>
              </button>
              {name && <input type="hidden" name={name} value={one} />}
            </span>
          );
        })}
        <input ref={input} id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && found[at] ? `${id}-${at}` : undefined}
          autoComplete="off" placeholder={picked.length ? '' : placeholder} value={query} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }} onKeyDown={keys} />
      </div>
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} aria-multiselectable>
          {found.map((option, i) => (
            <li key={option.value} id={`${id}-${i}`} role="option" aria-selected={false} aria-disabled={full} data-active={i === at}
              onPointerMove={() => i !== at && setActive(i)} onPointerDown={event => { event.preventDefault(); add(option); }}>
              <span data-glide={option.value}>{option.label}</span>
            </li>
          ))}
          {!found.length && <li className="rj-many-none">{empty}</li>}
        </ul>
      )}
    </div>
  );
}

const styles = `
.rj-many { position: relative; width: min(100%, 420px); color: var(--foreground, CanvasText); text-align: left; }
.rj-many label { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9em; font-weight: 500; }
.rj-many small { font-size: 1em; font-weight: 400; color: var(--muted-foreground, #777); font-variant-numeric: tabular-nums; }
.rj-many-field { display: flex; flex-wrap: wrap; gap: 6px; min-height: 50px; padding: 7px; box-sizing: border-box; cursor: text; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--card, Canvas); transition: border-color 0.2s, box-shadow 0.2s; }
.rj-many-field:focus-within { border-color: var(--primary, #1f5fe0); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary, #1f5fe0) 22%, transparent); }
.rj-many-field > input { all: unset; flex: 1; min-width: 70px; height: 34px; padding: 0 8px; }
.rj-many-field > input::placeholder { color: var(--muted-foreground, #777); }
.rj-many-chip { z-index: 30; display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 5px 0 12px; box-sizing: border-box; white-space: nowrap; border-radius: calc(var(--radius, 10px) - 4px); background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); font-weight: 500; }
.rj-many-field .rj-many-chip { position: relative; }
.rj-many-chip button { display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; cursor: pointer; }
.rj-many-chip button:hover { background: color-mix(in srgb, currentColor 18%, transparent); }
.rj-many-chip button:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.rj-many svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.rj-many ul { position: absolute; z-index: 20; inset: calc(100% + 6px) 0 auto; max-height: 224px; margin: 0; padding: 5px; overflow: hidden auto; box-sizing: border-box; list-style: none; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 3px); background: var(--card, Canvas); box-shadow: 0 16px 40px -12px #0007; animation: rj-many-open 0.2s ease-out; }
.rj-many li { display: flex; align-items: center; min-height: 40px; padding: 0 12px; border-radius: calc(var(--radius, 10px) - 2px); cursor: pointer; }
.rj-many li[data-active='true'] { background: color-mix(in srgb, var(--foreground, #000) 9%, transparent); }
.rj-many li[aria-disabled='true'] { opacity: 0.4; cursor: not-allowed; }
.rj-many .rj-many-none { color: var(--muted-foreground, #777); cursor: default; }
@keyframes rj-many-open { from { opacity: 0; transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .rj-many * { transition: none !important; animation: none !important; } }
`;
