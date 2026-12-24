'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface AwningOption {
  value: string;
  label: string;
  /** Small text on the right. */
  hint?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface AwningProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  label: string;
  options: readonly AwningOption[];
  /** The chosen value, when you control it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Whether the menu is out, when you control it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  /** Sends the value along with a form. */
  name?: string;
  /** Tallest the menu gets before it scrolls, in pixels. */
  height?: number;
  /** Width of one stripe in pixels. */
  stripe?: number;
  /** How much the edge flaps, from 0 to 2. */
  flap?: number;
  /** Color of every other stripe. */
  color?: string;
  disabled?: boolean;
}

/** A select menu that rolls out like the awning over a shop, with a striped edge that flaps as it lands. */
export default function Awning({
  label,
  options,
  value,
  defaultValue = '',
  onValueChange,
  open,
  onOpenChange,
  placeholder = 'Choose one',
  name,
  height = 264,
  stripe = 26,
  flap = 1,
  color = 'var(--primary, #e5482d)',
  disabled = false,
  style,
  ...rest
}: AwningProps) {
  const [inner, setInner] = useState(defaultValue);
  const [out, setOut] = useState(false);
  const [at, setAt] = useState(0);
  const chosen = value ?? inner;
  const isOpen = (open ?? out) && !disabled;
  const current = options.find(option => option.value === chosen);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const edge = useRef<SVGSVGElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const cloth = useRef({ at: 0, speed: 0, wave: 0, time: 0, markY: NaN, markH: 0 });

  const change = (next: boolean) => {
    if (next) setAt(Math.max(0, options.findIndex(option => option.value === chosen)));
    setOut(next);
    onOpenChange?.(next);
  };
  const pick = (option?: AwningOption) => {
    if (!option || option.disabled) return;
    setInner(option.value);
    onValueChange?.(option.value);
    change(false);
  };
  const step = (from: number, by: number) => {
    for (let i = 1; i <= options.length; i++) {
      const next = (from + by * i + options.length * i) % options.length;
      if (!options[next].disabled) return next;
    }
    return from;
  };

  useEffect(() => {
    if (!isOpen) return;
    const away = (event: PointerEvent) => !root.current?.contains(event.target as Node) && change(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  });
  useEffect(() => {
    // Scrolls the list only, never the page.
    const row = list.current?.children[at] as HTMLElement | undefined;
    const box = list.current;
    if (!isOpen || !row || !box) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop - 6;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight + 6;
  }, [at, isOpen]);

  useOnscreenFrame(root, (_, delta, still) => {
    const c = cloth.current;
    const goal = isOpen ? 1 : 0;
    const steps = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / steps;
    if (still) Object.assign(c, { at: goal, speed: 0, wave: 0 });
    else {
      for (let i = 0; i < steps; i++) {
        c.speed += ((goal - c.at) * (isOpen ? 190 : 300) - c.speed * (isOpen ? 19 : 32)) * dt;
        c.at += c.speed * dt;
      }
      c.time += delta;
      c.wave += (Math.min(1.5, Math.abs(c.speed) * 0.3) - c.wave) * (1 - Math.exp(-delta * (Math.abs(c.speed) * 0.3 > c.wave ? 20 : 2.6)));
    }
    const part = Math.max(0, c.at);
    // Not scrollHeight: it is never less than the box, so each overshoot would make the menu longer.
    const last = list.current!.children[options.length - 1] as HTMLElement;
    const tall = Math.min(height, options.length ? last.offsetTop + last.offsetHeight + 4 : 10);
    const box = sheet.current!;
    box.style.visibility = part < 0.004 ? 'hidden' : 'visible';
    box.style.height = `${tall * Math.min(1.04, part)}px`;
    // It leans out from the wall and swings down as it extends.
    box.style.transform = `perspective(800px) rotateX(${-52 * (1 - Math.min(1, part))}deg)`;
    edge.current!.style.transform = `scaleY(${Math.min(1, part * 5)})`;
    [...edge.current!.children].forEach((scallop, i) => {
      const swing = Math.sin(c.time * 13 - i * 0.75) * c.wave * flap;
      (scallop as SVGElement).style.transform = `scaleY(${1 + swing * 0.42}) skewX(${swing * 9}deg)`;
    });

    const row = list.current!.children[at] as HTMLElement | undefined;
    let sliding = false;
    if (row) {
      const ease = still || Number.isNaN(c.markY) || part < 0.1 ? 1 : 1 - Math.exp(-delta * 22);
      if (Number.isNaN(c.markY)) c.markY = row.offsetTop;
      c.markY += (row.offsetTop - c.markY) * ease;
      c.markH += (row.offsetHeight - c.markH) * ease;
      sliding = Math.abs(row.offsetTop - c.markY) > 0.2;
      Object.assign(mark.current!.style, { transform: `translateY(${c.markY}px)`, height: `${c.markH}px` });
    }
    return Math.abs(goal - c.at) > 0.002 || Math.abs(c.speed) > 0.02 || c.wave > 0.01 || sliding;
  });

  const keys = (event: KeyboardEvent) => {
    const { key } = event;
    if (!isOpen) {
      if (!['ArrowDown', 'ArrowUp'].includes(key)) return;
      event.preventDefault();
      return change(true);
    }
    if (key === 'Tab') return change(false);
    const letter = /^\S$/.test(key) && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (!letter && !['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(key)) return;
    event.preventDefault();
    if (key === 'Escape') change(false);
    else if (key === 'Enter' || key === ' ') pick(options[at]);
    else if (key === 'ArrowDown') setAt(step(at, 1));
    else if (key === 'ArrowUp') setAt(step(at, -1));
    else if (key === 'Home') setAt(step(-1, 1));
    else if (key === 'End') setAt(step(options.length, -1));
    else {
      // Letters typed quickly, one after another, spell the start of a label.
      const t = typed.current;
      t.text = event.timeStamp - t.at < 700 ? t.text + key.toLowerCase() : key.toLowerCase();
      t.at = event.timeStamp;
      const from = t.text.length > 1 ? at : at + 1;
      const found = options.map((_, i) => (from + i) % options.length).find(i => !options[i].disabled && options[i].label.toLowerCase().startsWith(t.text));
      if (found !== undefined) setAt(found);
    }
  };

  return (
    <div {...rest} ref={root} onBlur={event => isOpen && !event.currentTarget.contains(event.relatedTarget) && change(false)} style={{ position: 'relative', display: 'grid', gap: 8, width: '100%', textAlign: 'left', opacity: disabled ? 0.5 : 1, ...style }}>
      <span id={`${id}l`} onClick={() => field.current?.focus()} style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      <div style={{ position: 'relative' }}>
        <button
          ref={field}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-labelledby={`${id}l ${id}v`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={`${id}m`}
          aria-activedescendant={isOpen ? `${id}${at}` : undefined}
          onClick={() => change(!isOpen)}
          onKeyDown={keys}
          style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 12, width: '100%', height: 52, padding: '0 16px', border: '1px solid var(--border, #8884)', borderRadius: 'var(--radius, 10px)', background: 'var(--card, #fff)', color: 'var(--card-foreground, inherit)', font: 'inherit', textAlign: 'left', cursor: disabled ? 'default' : 'pointer' }}
        >
          {current?.icon}
          <span id={`${id}v`} style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: current ? 'inherit' : 'var(--muted-foreground, #888)' }}>{current?.label ?? placeholder}</span>
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', rotate: isOpen ? '180deg' : '0deg', transition: 'rotate 0.25s' }}><path d="M2 4.5L7 9.5L12 4.5" /></svg>
        </button>
        {name && <input type="hidden" name={name} value={chosen} disabled={disabled} />}
        <div ref={sheet} style={{ position: 'absolute', zIndex: 30, left: 8, right: 8, top: '100%', height: 0, visibility: 'hidden', transformOrigin: '50% 0', filter: 'drop-shadow(0 14px 18px #0005)' }}>
          <ul
            ref={list}
            id={`${id}m`}
            role="listbox"
            aria-labelledby={`${id}l`}
            style={{ position: 'relative', boxSizing: 'border-box', height: '100%', margin: 0, padding: '6px 6px 4px', overflowX: 'hidden', overflowY: isOpen ? 'auto' : 'hidden', listStyle: 'none', background: 'color-mix(in srgb, var(--card, #fff), var(--foreground, #111) 6%)', color: 'var(--card-foreground, inherit)', scrollbarWidth: 'thin' }}
          >
            {options.map((option, i) => (
              <li
                key={option.value}
                id={`${id}${i}`}
                role="option"
                aria-selected={option.value === chosen}
                aria-disabled={option.disabled}
                onPointerMove={() => !option.disabled && at !== i && setAt(i)}
                // Keeps the focus on the field, so its keys go on working.
                onMouseDown={event => event.preventDefault()}
                onClick={() => pick(option)}
                style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 12, minHeight: 42, padding: '0 12px', cursor: option.disabled ? 'default' : 'pointer', opacity: option.disabled ? 0.45 : 1 }}
              >
                {option.icon}
                <span style={{ flex: 1 }}>{option.label}</span>
                {option.hint && <span style={{ color: 'var(--muted-foreground, #888)', fontSize: 14 }}>{option.hint}</span>}
                <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', opacity: option.value === chosen ? 1 : 0 }}><path d="M3 8.5L6.5 12L13 4.5" /></svg>
              </li>
            ))}
            <span ref={mark} role="presentation" style={{ position: 'absolute', left: 6, right: 6, top: 0, borderRadius: 'calc(var(--radius, 10px) * 0.7)', background: 'color-mix(in srgb, var(--foreground, #111) 11%, transparent)' }} />
          </ul>
          <Scallops edge={edge} stripe={stripe} color={color} />
        </div>
      </div>
    </div>
  );
}

/** The striped edge. It always holds an odd number of scallops, so both ends match. */
function Scallops({ edge, stripe, color }: { edge: React.RefObject<SVGSVGElement | null>; stripe: number; color: string }) {
  const [count, setCount] = useState(11);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setCount(Math.max(3, Math.round(entry.contentRect.width / stripe / 2) * 2 + 1)));
    watch.observe(edge.current!);
    return () => watch.disconnect();
  }, [edge, stripe]);
  return (
    <svg ref={edge} aria-hidden viewBox={`0 0 ${count * 10} 9`} preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 'calc(100% - 0.5px)', width: '100%', height: 20, overflow: 'visible', transformOrigin: '50% 0' }}>
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={`M${i * 10} 0H${i * 10 + 10}V3.5C${i * 10 + 10} 10.8 ${i * 10} 10.8 ${i * 10} 3.5Z`} fill={i % 2 ? '#fff6ea' : color} style={{ transformOrigin: `${i * 10 + 5}px 0` }} />
      ))}
    </svg>
  );
}
