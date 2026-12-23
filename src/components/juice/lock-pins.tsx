'use client';

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';

export interface LockPinsRule {
  /** Short name shown under the pin. */
  label: string;
  /** Return true or false, or a number from 0 to 1 to raise the pin part of the way. */
  test: (value: string) => boolean | number;
}

export interface LockPinsProps extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'type'> {
  label: string;
  /** Current password, when you control it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called when every rule is met, and again with false when one stops being met. */
  onLockedChange?: (locked: boolean) => void;
  /** One pin for each rule. */
  rules?: readonly LockPinsRule[];
  /** Height of the pins in pixels. */
  pins?: number;
  /** How much the pins bounce, from 0 to 1. */
  bounce?: number;
  /** Names of the button that shows the password. */
  toggle?: { show: string; hide: string };
}

const RULES: readonly LockPinsRule[] = [
  { label: '12 characters', test: value => value.length / 12 },
  { label: 'Upper and lower case', test: value => (Number(/\p{Ll}/u.test(value)) + Number(/\p{Lu}/u.test(value))) / 2 },
  { label: 'A number', test: value => /\d/.test(value) },
  { label: 'A symbol', test: value => /[^\p{L}\d\s]/u.test(value) }
];

const hidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' } as const;

/** A password field with a lock inside. Each rule lifts one pin, and the last one snaps it shut. */
export default function LockPins({
  label,
  value,
  defaultValue = '',
  onValueChange,
  onLockedChange,
  rules = RULES,
  pins = 40,
  bounce = 0.6,
  toggle = { show: 'Show', hide: 'Hide' },
  disabled,
  onChange,
  className,
  style,
  ...rest
}: LockPinsProps) {
  const [inner, setInner] = useState(defaultValue);
  const [plain, setPlain] = useState(false);
  const [focused, setFocused] = useState(false);
  const id = useId();
  const padlock = useRef<SVGSVGElement>(null);
  const text = value ?? inner;
  const raised = rules.map(rule => Math.min(1, Math.max(0, Number(rule.test(text)))));
  const met = raised.filter(r => r === 1).length;
  const locked = met === rules.length && rules.length > 0;

  const before = useRef(locked);
  useEffect(() => {
    if (before.current === locked) return;
    before.current = locked;
    onLockedChange?.(locked);
    if (!locked || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The body jolts when the shackle lands in it.
    padlock.current?.animate(
      [{ transform: 'none' }, { transform: 'translateY(3px) rotate(-3deg)' }, { transform: 'translateY(-1px) rotate(2deg)' }, { transform: 'none' }],
      { duration: 380, delay: 170, easing: 'ease-out' }
    );
  }, [locked, onLockedChange]);

  const spring = `cubic-bezier(0.3, ${(1 + bounce * 1.3).toFixed(2)}, 0.45, 1)`;

  return (
    <div className={className} style={{ display: 'grid', gap: 10, opacity: disabled ? 0.5 : 1, ...style }}>
      <label htmlFor={id} style={{ fontSize: 14, fontWeight: 500 }}>{label}</label>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: 52,
          padding: '0 8px 0 12px',
          borderRadius: 'var(--radius, 10px)',
          background: 'var(--card, #8881)',
          outline: focused ? '2px solid var(--ring, var(--primary, #4f8dff))' : '1px solid var(--border, #8884)',
          outlineOffset: focused ? 1 : -1
        }}
      >
        <svg ref={padlock} aria-hidden width="26" height="32" viewBox="0 0 26 32" style={{ flex: 'none', overflow: 'visible' }}>
          <path
            d="M7 17V9.5a6 6 0 0 1 12 0V17"
            fill="none"
            stroke={locked ? 'var(--primary, #4f8dff)' : 'var(--muted-foreground, #888)'}
            strokeWidth="3"
            strokeLinecap="round"
            style={{ transformOrigin: '19px 17px', transform: locked ? 'none' : 'translateY(-4px) rotate(16deg)', transition: `transform 0.32s ${locked ? 'cubic-bezier(0.5, 0, 0.8, 0.4)' : spring}, stroke 0.2s` }}
          />
          <rect x="3" y="15" width="20" height="15" rx="4" fill={locked ? 'var(--primary, #4f8dff)' : 'var(--muted-foreground, #888)'} style={{ transition: 'fill 0.2s 0.15s' }} />
          <path d="M13 20.5v4" stroke="var(--card, #fff)" strokeWidth="2.6" strokeLinecap="round" style={{ transformOrigin: '13px 22.5px', transform: locked ? 'rotate(90deg)' : 'none', transition: `transform 0.4s ${spring} 0.2s` }} />
        </svg>
        <input
          autoComplete="new-password"
          {...rest}
          id={id}
          type={plain ? 'text' : 'password'}
          value={text}
          disabled={disabled}
          aria-describedby={`${id}r`}
          onChange={event => {
            setInner(event.currentTarget.value);
            onValueChange?.(event.currentTarget.value);
            onChange?.(event);
          }}
          onFocus={event => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={{ flex: 1, minWidth: 0, height: '100%', padding: '0 12px', border: 0, outline: 'none', background: 'none', color: 'var(--card-foreground, inherit)', font: 'inherit' }}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={`${plain ? toggle.hide : toggle.show} ${label}`}
          onClick={() => setPlain(!plain)}
          style={{ height: 36, padding: '0 12px', border: 0, borderRadius: 'calc(var(--radius, 10px) * 0.7)', background: 'none', color: 'var(--muted-foreground, #888)', font: 'inherit', fontSize: 14, cursor: 'pointer' }}
        >
          {plain ? toggle.hide : toggle.show}
        </button>
      </div>
      <ul id={`${id}r`} style={{ display: 'grid', gridTemplateColumns: `repeat(${rules.length}, 1fr)`, gap: 8, margin: 0, padding: 0, listStyle: 'none' }}>
        {rules.map((rule, i) => {
          const done = raised[i] === 1;
          return (
            <li key={rule.label} style={{ display: 'grid', gap: 7, fontSize: 13, lineHeight: 1.3, color: done ? 'var(--card-foreground, inherit)' : 'var(--muted-foreground, #888)', transition: 'color 0.2s' }}>
              {/* Each pin rises in its own chamber. A met rule fills it to the top. */}
              <span aria-hidden style={{ position: 'relative', height: pins, overflow: 'hidden', borderRadius: 'min(calc(var(--radius, 10px) * 0.7), 10px)', background: 'var(--muted, #8883)' }}>
                <span
                  style={{
                    position: 'absolute',
                    inset: '0 0 -60%',
                    borderRadius: 'inherit',
                    background: done ? 'var(--primary, #4f8dff)' : 'color-mix(in srgb, var(--primary, #4f8dff) 45%, var(--muted, #888))',
                    transform: `translateY(${((1 - raised[i]) * 62.5 * 0.9 + (done ? 0 : 6)).toFixed(1)}%)`,
                    transition: `transform 0.5s ${spring}, background 0.25s`
                  }}
                />
              </span>
              <span>{rule.label}<span style={hidden}>{done ? ', met' : ', not met yet'}</span></span>
            </li>
          );
        })}
      </ul>
      <span aria-live="polite" style={hidden}>{text && `${met} of ${rules.length} rules met`}</span>
    </div>
  );
}
