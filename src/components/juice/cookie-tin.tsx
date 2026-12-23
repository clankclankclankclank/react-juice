'use client';

import { useId, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface CookieTinOption {
  id: string;
  name: string;
  about?: string;
  /** The site can't work without it, so it can't be switched off. */
  required?: boolean;
}

export type CookieTinChoices = Record<string, boolean>;

export interface CookieTinProps extends Omit<ComponentProps<'section'>, 'title'> {
  options: readonly CookieTinOption[];
  /** Show it while you have no saved answer. It never reads or writes storage itself. */
  open: boolean;
  /** Gets every option's answer. Save it, then set open to false. */
  onSave: (choices: CookieTinChoices) => void;
  /** Saved answers, for when someone opens it again to change their mind. Anything missing starts off. */
  choices?: CookieTinChoices;
  title?: string;
  place?: 'left' | 'center' | 'right';
  /** Stays in the page instead of floating over it. */
  inline?: boolean;
  /** Shows the list of options from the start. */
  defaultExpanded?: boolean;
  labels?: { needed: string; all: string; choose: string; save: string; always: string };
}

const CRUMBS = 18;

/** A cookie banner with a cookie that loses a bite for everything you refuse. */
export default function CookieTin({
  options,
  open,
  onSave,
  choices,
  title = 'Cookies?',
  place = 'left',
  inline = false,
  defaultExpanded = false,
  labels = { needed: 'Only what’s needed', all: 'Accept all', choose: 'Choose', save: 'Save my choice', always: 'Always on' },
  children = 'Some keep the site working. The rest are up to you.',
  style,
  ...rest
}: CookieTinProps) {
  const id = useId();
  const [picked, setPicked] = useState<CookieTinChoices>(choices ?? {});
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Pointing at a button shows what the cookie would look like.
  const [preview, setPreview] = useState<boolean | null>(null);
  const root = useRef<HTMLElement>(null);
  const bites = useRef<(SVGGElement | null)[]>([]);
  const crumbs = useRef<(SVGCircleElement | null)[]>([]);
  const cookie = useRef<SVGGElement>(null);
  const body = useRef({ at: [] as number[], speed: [] as number[], goal: [] as boolean[], tilt: 0, tiltSpeed: 0, next: 0, bits: Array.from({ length: CRUMBS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, life: 0 })) });

  const extras = options.filter(option => !option.required);
  const place3 = (i: number) => {
    const angle = (-68 + (i * 360) / Math.max(extras.length, 3)) * (Math.PI / 180);
    return [50 + Math.cos(angle) * 41, 50 + Math.sin(angle) * 41] as const;
  };
  const refused = extras.map(option => !(preview ?? picked[option.id] ?? false));

  useOnscreenFrame(root, (_, delta, still) => {
    const b = body.current;
    let busy = false;
    refused.forEach((gone, i) => {
      if (b.goal[i] === undefined || still) {
        b.at[i] = gone ? 1 : 0;
        b.speed[i] = 0;
      } else if (gone && !b.goal[i]) {
        b.tiltSpeed += i % 2 ? 260 : -260;
        const [x, y] = place3(i);
        for (let n = 0; n < 6; n++) {
          const bit = b.bits[b.next++ % CRUMBS];
          const out = Math.atan2(y - 50, x - 50) + (Math.random() - 0.5) * 1.6;
          const fast = 26 + Math.random() * 50;
          Object.assign(bit, { x, y, vx: Math.cos(out) * fast, vy: Math.sin(out) * fast - 26, r: 1 + Math.random() * 1.9, life: 1 });
        }
      }
      b.goal[i] = gone;
      const goal = gone ? 1 : 0;
      const parts = Math.max(1, Math.ceil(delta / 0.008));
      for (let s = 0; s < parts; s++) {
        b.speed[i] += ((goal - b.at[i]) * 420 - b.speed[i] * 30) * (delta / parts);
        b.at[i] += b.speed[i] * (delta / parts);
      }
      const [x, y] = place3(i);
      bites.current[i]?.setAttribute('transform', `translate(${x} ${y}) rotate(${i * 120 - 68}) scale(${Math.max(0, b.at[i])})`);
      busy ||= Math.abs(goal - b.at[i]) > 0.003 || Math.abs(b.speed[i]) > 0.02;
    });
    b.tiltSpeed += (-b.tilt * 210 - b.tiltSpeed * 11) * delta;
    b.tilt = still ? 0 : b.tilt + b.tiltSpeed * delta;
    cookie.current?.setAttribute('transform', `rotate(${b.tilt} 50 50)`);
    b.bits.forEach((bit, i) => {
      bit.life = still ? 0 : Math.max(0, bit.life - delta * 1.25);
      bit.vy += 210 * delta;
      bit.x += bit.vx * delta;
      bit.y += bit.vy * delta;
      const dot = crumbs.current[i];
      dot?.setAttribute('cx', String(bit.x));
      dot?.setAttribute('cy', String(bit.y));
      dot?.setAttribute('r', String(bit.r * Math.min(1, bit.life * 3)));
      busy ||= bit.life > 0;
    });
    return busy || Math.abs(b.tilt) > 0.05 || Math.abs(b.tiltSpeed) > 0.5;
  });

  const save = (answer: (option: CookieTinOption) => boolean) => {
    const next = Object.fromEntries(options.map(option => [option.id, option.required || answer(option)]));
    setPicked(next);
    setPreview(null);
    onSave(next);
  };
  const show = (value: boolean | null) => ({
    onPointerEnter: () => setPreview(value),
    onPointerLeave: () => setPreview(null),
    onFocus: () => setPreview(value),
    onBlur: () => setPreview(null)
  });

  const round = 'var(--radius, 10px)';
  // Yes and no get the same button. A quieter "no" is what the law calls a dark pattern.
  const button: CSSProperties = { flex: '1 1 150px', minHeight: 42, padding: '0 14px', border: 0, borderRadius: round, background: 'var(--foreground, #111)', color: 'var(--background, #fff)', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
  const float: CSSProperties = inline
    ? { position: 'relative', width: '100%' }
    : { position: 'fixed', zIndex: 55, bottom: 16, width: 'min(430px, calc(100vw - 32px))', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', ...(place === 'center' ? { left: '50%', translate: '-50% 0' } : { [place]: 16 }) };

  return (
    <section
      {...rest}
      ref={root}
      aria-labelledby={`${id}t`}
      inert={!open}
      style={{
        boxSizing: 'border-box', padding: 20, borderRadius: `calc(${round} * 1.4)`, background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', textAlign: 'left', boxShadow: '0 12px 34px rgb(0 0 0 / 0.24)',
        ...float,
        transform: open ? 'none' : 'translateY(40px)', opacity: open ? 1 : 0, visibility: open ? 'visible' : 'hidden', transition: `transform 0.35s cubic-bezier(0.4, 0, 0.3, 1), opacity 0.25s, visibility 0s ${open ? '0s' : '0.35s'}`, ...style
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <svg aria-hidden width="84" height="84" viewBox="0 0 100 100" style={{ flex: 'none', overflow: 'visible' }}>
          <defs>
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120">
              <rect x="-10" y="-10" width="120" height="120" fill="#fff" />
              {extras.map((option, i) => (
                <g key={option.id} ref={element => { bites.current[i] = element; }} transform="scale(0)" fill="#000">
                  {/* Teeth marks: a few round scoops side by side. */}
                  <circle cx="-9" cy="-9" r="8.5" /><circle cx="-13" cy="1" r="8.5" /><circle cx="-8" cy="11" r="8.5" /><circle cx="6" cy="0" r="18" />
                </g>
              ))}
            </mask>
          </defs>
          <g ref={cookie}>
            <g mask={`url(#${id}m)`}>
              <path d="M50 5c9-1 17 3 24 8s14 11 17 20 5 17 2 26-7 17-14 23-16 12-26 13-19-2-27-7S11 76 8 67 4 48 8 39s8-18 16-24S41 6 50 5z" fill="#d79a55" />
              <path d="M50 5c9-1 17 3 24 8s14 11 17 20 5 17 2 26-7 17-14 23-16 12-26 13-19-2-27-7S11 76 8 67 4 48 8 39s8-18 16-24S41 6 50 5z" fill="none" stroke="#b67738" strokeWidth="5" />
              {[[36, 30, 6.5], [61, 25, 5], [72, 47, 6], [50, 50, 7], [28, 53, 5], [40, 72, 6.5], [63, 70, 5.5]].map(([x, y, r]) => (
                <g key={`${x}`}><circle cx={x} cy={y} r={r} fill="#4a2a18" /><circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.28} fill="#8a5a3c" /></g>
              ))}
            </g>
          </g>
          {Array.from({ length: CRUMBS }, (_bit, i) => <circle key={i} ref={element => { crumbs.current[i] = element; }} r="0" fill={i % 4 ? '#c88943' : '#4a2a18'} />)}
        </svg>
        <div style={{ minWidth: 0 }}>
          <h2 id={`${id}t`} style={{ margin: 0, font: 'inherit', fontSize: 19, fontWeight: 600 }}>{title}</h2>
          <div style={{ marginTop: 4, color: 'var(--muted-foreground, #777)', fontSize: 15, lineHeight: 1.5 }}>{children}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateRows: expanded ? '1fr' : '0fr', transition: 'grid-template-rows 0.3s cubic-bezier(0.3, 0, 0.2, 1)' }}>
        <div inert={!expanded} style={{ minHeight: 0, overflow: 'hidden', visibility: expanded ? 'visible' : 'hidden', transition: 'visibility 0.3s' }}>
          <ul style={{ display: 'grid', gap: 4, margin: 0, padding: '16px 0 0', listStyle: 'none' }}>
            {options.map(option => {
              const on = option.required || !!picked[option.id];
              return (
                <li key={option.id}>
                  <label style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, padding: '9px 0', cursor: option.required ? 'default' : 'pointer' }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 15 }}>
                      <span style={{ display: 'block', fontWeight: 600 }}>{option.name}</span>
                      {option.about && <span style={{ color: 'var(--muted-foreground, #777)', fontSize: 14 }}>{option.about}</span>}
                    </span>
                    {option.required ? (
                      <span style={{ flex: 'none', color: 'var(--muted-foreground, #777)', fontSize: 14 }}>{labels.always}</span>
                    ) : (
                      <span style={{ position: 'relative', flex: 'none', width: 46, height: 26 }}>
                        <input type="checkbox" role="switch" checked={on} onChange={event => { const { checked } = event.currentTarget; setPicked(p => ({ ...p, [option.id]: checked })); }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, appearance: 'none', borderRadius: 99, background: on ? 'var(--primary, #4f8dff)' : 'var(--muted, #8885)', cursor: 'pointer', transition: 'background 0.2s' }} />
                        <span aria-hidden style={{ position: 'absolute', top: 3, left: 3, width: 20, height: 20, borderRadius: 99, background: on ? 'var(--primary-foreground, #fff)' : 'var(--foreground, #111)', transform: on ? 'translateX(20px)' : 'none', transition: 'transform 0.25s cubic-bezier(0.3, 1.4, 0.5, 1)', pointerEvents: 'none' }} />
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
        <button type="button" onClick={() => save(() => false)} {...show(false)} style={button}>{labels.needed}</button>
        <button type="button" onClick={() => save(() => true)} {...show(true)} style={button}>{labels.all}</button>
        <button type="button" aria-expanded={expanded ? undefined : false} onClick={() => (expanded ? save(option => !!picked[option.id]) : setExpanded(true))} style={{ ...button, flexBasis: '100%', background: 'var(--muted, #8883)', color: 'inherit' }}>
          {expanded ? labels.save : labels.choose}
        </button>
      </div>
    </section>
  );
}
