'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

export interface EditInPlaceProps {
  /** What is being edited, for screen readers. */
  label: string;
  value: string;
  /** Save the text. Return a promise and the line keeps running until it settles; throw to keep the editor open. */
  onSave: (value: string) => unknown;
  placeholder?: string;
  maxLength?: number;
  /** Allows an empty value. */
  allowEmpty?: boolean;
  error?: string;
  /** Thickness of the line in pixels. */
  line?: number;
  className?: string;
  style?: CSSProperties;
}

/** Text you can click and change where it stands. A line runs out from your click, and nothing around it moves. */
export default function EditInPlace({ label, value, onSave, placeholder = 'Empty', maxLength = 120, allowEmpty, error = 'Not saved. Press Enter to try again.', line = 2, className, style }: EditInPlaceProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle');
  const [from, setFrom] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLButtonElement>(null);
  const back = useRef(false);
  const editing = draft !== null;

  useEffect(() => {
    if (editing) input.current?.select();
    else if (back.current) {
      back.current = false;
      text.current?.focus();
    }
  }, [editing]);
  useEffect(() => {
    if (state !== 'saved') return;
    const timer = setTimeout(() => setState('idle'), 1400);
    return () => clearTimeout(timer);
  }, [state]);

  async function save() {
    if (draft === null || state === 'busy') return;
    const next = draft.trim();
    if (next === value || (!next && !allowEmpty)) {
      setDraft(null);
      setState('idle');
      return;
    }
    setState('busy');
    try {
      await onSave(next);
      setDraft(null);
      setState('saved');
    } catch {
      setState('failed');
    }
  }
  function keys(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      back.current = true;
      void save();
    } else if (event.key === 'Escape') {
      back.current = true;
      setDraft(null);
      setState('idle');
    }
  }

  return (
    <span className={`rj-edit ${className ?? ''}`} data-editing={editing} data-state={state} style={{ '--from': `${from}%`, '--line': `${line}px`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <span className="rj-edit-box">
        {/* Gives the field the width of its text, so the page never shifts. */}
        <span aria-hidden className="rj-edit-size">{(editing ? draft : value) || placeholder}</span>
        {editing ? (
          <input ref={input} autoFocus aria-label={label} aria-invalid={state === 'failed'} readOnly={state === 'busy'} size={1} maxLength={maxLength} placeholder={placeholder} value={draft}
            onChange={event => { setDraft(event.target.value); setState('idle'); }} onKeyDown={keys} onBlur={() => { if (state !== 'failed') void save(); }} />
        ) : (
          <button ref={text} type="button" aria-label={`${label}: ${value || placeholder}. Edit`} data-empty={!value} onClick={event => {
            const box = event.currentTarget.getBoundingClientRect();
            setFrom(event.detail ? (event.clientX - box.left) / box.width * 100 : 0);
            setDraft(value);
            setState('idle');
          }}>{value || placeholder}</button>
        )}
      </span>
      <svg viewBox="0 0 20 20" aria-hidden>
        <path className="rj-edit-pen" d="m4 16 .8-3.6L13 4.2l2.8 2.8-8.2 8.2L4 16Z" />
        <path className="rj-edit-tick" pathLength="1" d="m4 10.6 4 3.9 8-9" />
      </svg>
      <span role="status" className="rj-edit-note">{state === 'failed' ? error : state === 'saved' ? <span className="rj-edit-hidden">Saved</span> : ''}</span>
    </span>
  );
}

const styles = `
.rj-edit { position: relative; display: inline-flex; align-items: center; gap: 0.35em; max-width: 100%; color: inherit; }
.rj-edit-box { position: relative; display: inline-grid; min-width: 1ch; max-width: 100%; }
.rj-edit-box > * { grid-area: 1 / 1; font: inherit; letter-spacing: inherit; color: inherit; text-align: inherit; }
.rj-edit-size { visibility: hidden; white-space: pre; overflow: hidden; }
.rj-edit button, .rj-edit input { min-width: 0; width: 100%; margin: 0; padding: 0; border: 0; background: none; outline: none; text-align: left; white-space: pre; overflow: hidden; text-overflow: ellipsis; cursor: text; }
.rj-edit button[data-empty='true'], .rj-edit input::placeholder { color: var(--muted-foreground, #777); }
.rj-edit-box::before, .rj-edit-box::after { content: ''; position: absolute; inset: auto 0 calc(var(--line) * -2); height: var(--line); border-radius: 9px; }
.rj-edit-box::before { background: color-mix(in srgb, currentColor 22%, transparent); opacity: 0; transition: opacity 0.2s; }
.rj-edit:hover .rj-edit-box::before, .rj-edit button:focus-visible ~ .rj-edit-size, .rj-edit:focus-within .rj-edit-box::before { opacity: 1; }
.rj-edit-box::after { background: var(--primary, #1f5fe0); clip-path: inset(0 calc(100% - var(--from)) 0 var(--from)); transition: clip-path 0.4s cubic-bezier(0.3, 0.9, 0.3, 1), background-color 0.2s; }
.rj-edit[data-editing='true'] .rj-edit-box::after { clip-path: inset(0); }
.rj-edit[data-state='busy'] .rj-edit-box::after { animation: rj-edit-run 1s ease-in-out infinite; }
.rj-edit[data-state='failed'] .rj-edit-box::after { background: #e5484d; }
.rj-edit:has(button:focus-visible) .rj-edit-box { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 5px; border-radius: 4px; }
.rj-edit svg { flex: none; width: max(14px, 0.62em); height: max(14px, 0.62em); fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; }
.rj-edit-pen { opacity: 0; transform: translate(-3px, 3px); transition: opacity 0.2s, transform 0.3s cubic-bezier(0.3, 1.4, 0.4, 1); }
.rj-edit:hover .rj-edit-pen { opacity: 0.55; transform: none; }
.rj-edit[data-editing='true'] .rj-edit-pen, .rj-edit[data-state='saved'] .rj-edit-pen { opacity: 0; }
.rj-edit-tick { stroke: var(--primary, #1f5fe0); stroke-width: 2.4; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: opacity 0.3s; }
.rj-edit[data-state='saved'] .rj-edit-tick { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.35s ease-out; }
.rj-edit-note { position: absolute; top: calc(100% + 9px); left: 0; white-space: nowrap; font: 400 13px/1.3 system-ui, sans-serif; letter-spacing: 0; color: #e5484d; }
.rj-edit-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@keyframes rj-edit-run { 0% { clip-path: inset(0 100% 0 0); } 50% { clip-path: inset(0); } 100% { clip-path: inset(0 0 0 100%); } }
@media (prefers-reduced-motion: reduce) { .rj-edit *, .rj-edit *::before, .rj-edit *::after { transition: none !important; animation: none !important; } }
`;
