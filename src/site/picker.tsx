import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Down } from './icons';
import './picker.css';

export type Choice = { label: string; icon?: ReactNode; count?: number };

/** A dropdown with one highlight that slides to whatever you point at or reach with the keyboard. */
export function Picker({ label, icon, options, value, change }: { label: string; icon?: ReactNode; options: Record<string, Choice>; value: string; change: (key: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const keys = Object.keys(options);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    root.current?.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus({ preventScroll: true });
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const show = () => {
    setAt(keys.indexOf(value));
    setOpen(true);
  };
  const dismiss = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      dismiss();
      return;
    }
    // One letter jumps to the next option that starts with it, as in a native select.
    const letter = open && /^\S$/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (!letter && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (!open) return show();
    const last = keys.length - 1;
    let next = event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowUp' ? (at || keys.length) - 1 : at === last ? 0 : at + 1;
    if (letter) {
      const after = [...keys.keys()].map(i => (at + 1 + i) % keys.length);
      next = after.find(i => options[keys[i]].label.toLowerCase().startsWith(event.key.toLowerCase())) ?? at;
    }
    root.current!.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]')[next].focus();
  };

  return (
    <div className="picker" ref={root} onKeyDown={onKeyDown} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button
        ref={trigger}
        type="button"
        className="picker-trigger"
        aria-label={`${label}, ${options[value].label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? setOpen(false) : show())}
      >
        {icon}
        <span key={value} data-moved={moved}>{options[value].label}</span>
        <Down />
      </button>
      {open && (
        <div id={id} className="picker-menu" role="menu" aria-label={label} style={{ '--at': at } as CSSProperties}>
          <i aria-hidden />
          {keys.map((key, i) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={key === value}
              data-at={i === at}
              tabIndex={-1}
              style={{ '--i': i } as CSSProperties}
              onPointerMove={() => setAt(i)}
              onFocus={() => setAt(i)}
              onClick={() => {
                setMoved(true);
                change(key);
                dismiss();
              }}
            >
              {options[key].icon}
              <span>{options[key].label}</span>
              {key === value ? <Check /> : options[key].count !== undefined && <small>{options[key].count}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
