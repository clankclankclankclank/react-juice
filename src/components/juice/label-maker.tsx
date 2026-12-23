'use client';

import { useEffect, useId, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent } from 'react';

export interface LabelMakerProps extends Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> {
  /** Name of the field, such as 'Topics'. */
  label: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (labels: string[]) => void;
  /** Most labels allowed. */
  max?: number;
  /** Longest label allowed, in letters. */
  longest?: number;
  placeholder?: string;
  /** Color of the tape. */
  tape?: string;
  /** Color of the raised letters. */
  ink?: string;
  /** Milliseconds to punch one letter. */
  punch?: number;
  /** Prints every label in capitals, like the real thing. The value keeps the letters as typed. */
  capitals?: boolean;
  /** Sends every label along with a form under this name. */
  name?: string;
  disabled?: boolean;
  words?: { remove: (label: string) => string; added: (label: string) => string; removed: (label: string) => string; full: (max: number) => string };
}

const clean = (text: string, longest: number) => text.replace(/\s+/g, ' ').trim().slice(0, longest);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const same = (a: string, b: string) => a.toLocaleLowerCase('en') === b.toLocaleLowerCase('en');

/** A tag field that punches each tag out on embossed label tape. */
export default function LabelMaker({
  label,
  value,
  defaultValue = [],
  onValueChange,
  max = 12,
  longest = 24,
  placeholder = 'Type and press Enter',
  tape = 'var(--primary, #4f8dff)',
  ink = 'var(--primary-foreground, #fff)',
  punch = 42,
  capitals = true,
  name,
  disabled = false,
  words = { remove: l => `Remove ${l}`, added: l => `${l} added`, removed: l => `${l} removed`, full: n => `${n} is the most you can add` },
  style,
  ...rest
}: LabelMakerProps) {
  const id = useId();
  const [inner, setInner] = useState<readonly string[]>(defaultValue);
  const labels = value ?? inner;
  const [draft, setDraft] = useState('');
  const [said, setSaid] = useState('');
  // Labels here from the start are already printed.
  const [first] = useState(() => new Set(labels));
  const field = useRef<HTMLInputElement>(null);
  const strips = useRef(new Map<string, HTMLLIElement>());
  const full = labels.length >= max;

  const set = (next: string[]) => {
    setInner(next);
    onValueChange?.(next);
  };
  const add = (texts: string[]) => {
    const next = [...labels];
    for (const text of texts) {
      const fresh = clean(text, longest);
      if (!fresh) continue;
      const twin = next.find(l => same(l, fresh));
      if (twin) {
        // Already on the strip, so point it out instead of printing it twice.
        if (!calm()) strips.current.get(twin)?.animate([{ transform: 'none' }, { transform: 'translateY(-5px) rotate(-3deg)' }, { transform: 'translateY(0) rotate(2deg)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
      } else if (next.length < max) {
        next.push(fresh);
        first.delete(fresh);
      }
    }
    setDraft('');
    if (next.length > labels.length) {
      setSaid(words.added(next.slice(labels.length).join(', ')));
      set(next);
    }
  };
  const remove = (gone: string) => {
    const element = strips.current.get(gone);
    const finish = () => {
      setSaid(words.removed(gone));
      set(labels.filter(l => l !== gone));
      field.current?.focus({ preventScroll: true });
    };
    if (!element || calm()) return finish();
    // Peels up from one corner and drops off.
    element.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'perspective(400px) rotateY(-28deg) rotate(-4deg)', opacity: 1, offset: 0.4 }, { transform: 'perspective(400px) translate(12px, 34px) rotateY(-50deg) rotate(14deg)', opacity: 0 }],
      { duration: 260, easing: 'ease-in', fill: 'forwards' }
    ).onfinish = finish;
  };
  const key = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter also confirms a word in Japanese, Chinese and Korean keyboards. That Enter isn't ours.
    if (event.nativeEvent.isComposing) return;
    if ((event.key === 'Enter' && draft.trim()) || event.key === ',') {
      event.preventDefault();
      add([draft]);
    } else if (event.key === 'Backspace' && !draft && labels.length && !event.repeat) {
      remove(labels[labels.length - 1]);
    }
  };
  const paste = (event: ClipboardEvent) => {
    const text = event.clipboardData.getData('text');
    if (!/[,\n]/.test(text)) return;
    event.preventDefault();
    add((draft + text).split(/[,\n]/));
  };

  const round = 'var(--radius, 10px)';
  return (
    <div {...rest} style={{ width: '100%', textAlign: 'left', opacity: disabled ? 0.5 : 1, ...style }}>
      <label htmlFor={id} style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>{label}</label>
      <div onPointerDown={event => { if (event.target === event.currentTarget) { event.preventDefault(); field.current?.focus(); } }} style={{ boxSizing: 'border-box', minHeight: 54, padding: 9, borderRadius: round, background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', cursor: 'text' }}>
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: 0, padding: 0, listStyle: 'none', pointerEvents: 'none' }}>
          {labels.map(text => (
            <Strip key={text} text={text} fresh={!first.has(text)} punch={punch} capitals={capitals} tape={tape} ink={ink} disabled={disabled} remove={words.remove(text)} onRemove={() => remove(text)} keep={element => { if (element) strips.current.set(text, element); else strips.current.delete(text); }} />
          ))}
          <li style={{ flex: '1 1 150px', pointerEvents: 'auto' }}>
            <input
              ref={field}
              id={id}
              value={draft}
              maxLength={longest}
              disabled={disabled}
              readOnly={full}
              placeholder={full ? words.full(max) : labels.length ? '' : placeholder}
              autoComplete="off"
              onChange={event => setDraft(event.target.value)}
              onKeyDown={key}
              onPaste={paste}
              onBlur={() => { if (draft.trim()) add([draft]); }}
              style={{ boxSizing: 'border-box', width: '100%', height: 36, padding: '0 8px', border: 0, borderRadius: `calc(${round} * 0.6)`, background: 'none', color: 'inherit', font: 'inherit', fontSize: 16 }}
            />
          </li>
        </ul>
      </div>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{said}</span>
      {name && labels.map(text => <input key={text} type="hidden" name={name} value={text} disabled={disabled} />)}
    </div>
  );
}

interface StripProps {
  text: string;
  fresh: boolean;
  punch: number;
  capitals: boolean;
  tape: string;
  ink: string;
  disabled: boolean;
  remove: string;
  onRemove: () => void;
  keep: (element: HTMLLIElement | null) => void;
}

function Strip({ text, fresh, punch, capitals, tape, ink, disabled, remove, onRemove, keep }: StripProps) {
  const root = useRef<HTMLLIElement>(null);
  const [printed] = useState(!fresh);
  const letters = [...text];

  useEffect(() => {
    const element = root.current!;
    if (printed || calm()) return;
    const wide = element.offsetWidth;
    const steps = letters.length + 1;
    // The tape comes out one letter at a time, with a small kick for every punch.
    const feed = element.animate([{ clipPath: 'inset(0 100% 0 0)', marginRight: `${-wide}px` }, { clipPath: 'inset(0 0 0 0)', marginRight: '0px' }], { duration: steps * punch, easing: `steps(${steps}, end)` });
    const marks = [...element.querySelectorAll('[data-letter]')].map((mark, i) =>
      mark.animate([{ transform: 'scale(1.5)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 130, delay: (i + 1) * punch, easing: 'cubic-bezier(0.2, 1.6, 0.4, 1)', fill: 'backwards' })
    );
    return () => [feed, ...marks].forEach(animation => animation.cancel());
    // Prints once, when the label is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <li
      ref={element => { root.current = element; keep(element); }}
      style={{ display: 'flex', alignItems: 'center', height: 36, maxWidth: '100%', borderRadius: 3, background: `linear-gradient(rgb(255 255 255 / 0.22), transparent 18% 82%, rgb(0 0 0 / 0.2)), ${tape}`, color: ink, boxShadow: '0 2px 4px rgb(0 0 0 / 0.22)', transformOrigin: '0 50%', pointerEvents: 'auto', cursor: 'default' }}
    >
      <span style={{ padding: '0 0 0 12px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700, fontSize: 15, letterSpacing: '0.09em', textTransform: capitals ? 'uppercase' : 'none', textShadow: '0 1px 0 rgb(0 0 0 / 0.35), 0 -1px 0 rgb(255 255 255 / 0.3)' }}>
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{text}</span>
        {letters.map((letter, i) => <span key={i} aria-hidden data-letter="" style={{ display: 'inline-block', whiteSpace: 'pre' }}>{letter}</span>)}
      </span>
      <button type="button" aria-label={remove} disabled={disabled} onClick={onRemove} style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 32, height: 36, padding: 0, border: 0, borderRadius: 3, outlineOffset: -4, background: 'none', color: 'inherit', cursor: 'pointer' }}>
        <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
      </button>
    </li>
  );
}
