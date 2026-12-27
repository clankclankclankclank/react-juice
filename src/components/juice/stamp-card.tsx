'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';

export interface StampCardProps extends Omit<ComponentProps<'section'>, 'title' | 'defaultValue' | 'onChange'> {
  title: string;
  /** Short line under the title. */
  note?: ReactNode;
  /** Printed on the last place, such as what people get. */
  prize?: string;
  /** Places on the card. */
  count?: number;
  /** Places next to each other. */
  columns?: number;
  /** How many are stamped, when you control it. */
  value?: number;
  /** Stamped at the start, when you don't. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Whether the next stamp can be given now. */
  ready?: boolean;
  /** How hard the stamp comes down, from 0 to 2. */
  force?: number;
  /** How crooked stamps land, in degrees. */
  skew?: number;
  /** Your own stamp, drawn in a 100 by 100 box. It is printed in one color. */
  mark?: ReactNode;
  ink?: string;
  paper?: string;
}

const css = `
[data-sc-next]{position:relative;z-index:2;display:block;width:100%;aspect-ratio:1;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
[data-sc-next]:disabled{cursor:default}
[data-sc-next]:focus-visible{outline:3px solid var(--sc-ink);outline-offset:3px}
[data-sc-stamp]{position:absolute;left:-8%;bottom:-6%;width:116%;overflow:visible;pointer-events:none;opacity:0;transform:translateY(-34%) rotate(5deg);transition:opacity .16s,transform .3s cubic-bezier(.2,1.4,.4,1)}
[data-sc-shade]{position:absolute;inset:4%;border-radius:50%;background:#2a1606;opacity:0;filter:blur(7px);transform:scale(.7);transition:opacity .2s,transform .3s;pointer-events:none}
@media(hover:hover){[data-sc-next]:not(:disabled):hover [data-sc-stamp]{opacity:1;transform:translateY(-58%) rotate(-3deg)}[data-sc-next]:not(:disabled):hover [data-sc-shade]{opacity:.28;transform:none}}
[data-sc-next]:focus-visible:not(:disabled) [data-sc-stamp]{opacity:1;transform:translateY(-58%) rotate(-3deg)}
@media(prefers-reduced-motion:reduce){[data-sc-stamp],[data-sc-shade]{transition:none}}
`;

const at = (r: number, a: number) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
/** A slice of orange: a ring of peel around eight pieces. */
const SLICE = (
  <>
    <circle cx="50" cy="50" r="43.5" fill="none" stroke="currentColor" strokeWidth="6" />
    <path d={Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) * Math.PI) / 4;
      return `M${at(8, a)}L${at(35, a - 0.31)}A36 36 0 0 1 ${at(35, a + 0.31)}Z`;
    }).join('')} fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
  </>
);
const random = (n: number) => (((Math.sin(n * 127.1 + 311.7) * 43758.5) % 1) + 1) % 1;

/** A loyalty card. Press the next place and a rubber stamp thumps down on it, never quite straight. */
export default function StampCard({
  title,
  note,
  prize = 'Free',
  count = 10,
  columns = 5,
  value,
  defaultValue = 0,
  onValueChange,
  ready = true,
  force = 1,
  skew = 14,
  mark = SLICE,
  ink = 'var(--primary, #ff5a3d)',
  paper = '#fff1d2',
  style,
  ...rest
}: StampCardProps) {
  const [inner, setInner] = useState(defaultValue);
  const id = useId();
  const card = useRef<HTMLElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const done = Math.min(count, Math.max(0, value ?? inner));
  const full = done >= count;
  useEffect(() => () => clearTimeout(timer.current), []);

  const land = () => {
    setInner(done + 1);
    onValueChange?.(done + 1);
  };
  const press = () => {
    if (busy.current || full || !ready) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
    busy.current = true;
    const [stamp, shade] = ['stamp', 'shade'].map(part => next.current!.querySelector<Element>(`[data-sc-${part}]`)!);
    const lean = (random(done + 3) - 0.5) * skew;
    // It hangs for a moment, slams down, rests on the paper and lifts off.
    stamp.animate(
      [
        { transform: 'translateY(-58%) rotate(-3deg)', opacity: 1, easing: 'cubic-bezier(.3,0,.5,1)' },
        { transform: 'translateY(-84%) rotate(-7deg)', opacity: 1, offset: 0.2, easing: 'cubic-bezier(.7,0,1,.6)' },
        { transform: `translateY(0) rotate(${lean}deg) scaleY(.95)`, opacity: 1, offset: 0.4 },
        { transform: `translateY(0) rotate(${lean}deg)`, opacity: 1, offset: 0.6, easing: 'cubic-bezier(.4,0,.3,1)' },
        { transform: 'translate(16%,-92%) rotate(12deg)', opacity: 0 }
      ],
      { duration: 640 }
    );
    shade.animate([{ opacity: 0.28 }, { opacity: 0.5, transform: 'none', offset: 0.4 }, { opacity: 0.5, transform: 'none', offset: 0.6 }, { opacity: 0 }], { duration: 640 });
    timer.current = setTimeout(() => {
      land();
      const f = force * (done + 1 === count ? 1.6 : 1);
      const side = (done % columns) / Math.max(1, columns - 1) - 0.5;
      card.current?.animate(
        [
          { transform: 'none' },
          { transform: `translateY(${5 * f}px) rotate(${side * 1.5 * f}deg) scale(${1 - 0.012 * f})`, offset: 0.2 },
          { transform: `translateY(${-3 * f}px) rotate(${side * -0.7 * f}deg)`, offset: 0.55 },
          { transform: 'none' }
        ],
        { duration: 340, easing: 'ease-out' }
      );
      // A little ink flies out from under the rubber.
      for (const drop of next.current?.querySelectorAll('[data-sc-drop]') ?? []) {
        const a = Math.random() * Math.PI * 2, far = (52 + Math.random() * 34 * f) * 1.6;
        drop.animate([{ opacity: 1, transform: `translate(${Math.cos(a) * 80}%,${Math.sin(a) * 80}%)` }, { opacity: 1, offset: 0.5 }, { opacity: 0, transform: `translate(${Math.cos(a) * far * 6}%,${Math.sin(a) * far * 6}%) scale(.4)` }], { duration: 420 + Math.random() * 160, easing: 'cubic-bezier(.1,.7,.4,1)' });
      }
      timer.current = setTimeout(() => (busy.current = false), 300);
    }, 256);
  };

  const cell = (i: number): CSSProperties => ({ gridColumn: (i % columns) + 1, gridRow: Math.floor(i / columns) + 1 });
  return (
    <section
      {...rest}
      ref={card}
      aria-label={title}
      style={{ position: 'relative', width: '100%', maxWidth: columns * 92, padding: 'clamp(16px, 5%, 26px)', borderRadius: 'calc(var(--radius, 12px) + 6px)', background: `radial-gradient(circle at 20% 0, #ffffff80, #0000 60%), ${paper}`, color: '#2a1a12', boxShadow: '0 1px 0 #fff9 inset, 0 24px 44px -22px #000b, 0 3px 8px #0003', '--sc-ink': ink, ...style } as CSSProperties}
    >
      <style>{css}</style>
      <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}>
        {/* Ink never covers evenly, so each print gets one of three patchy masks. */}
        {[0, 1, 2].map(n => (
          <filter key={n} id={`${id}${n}`} x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency="0.07 0.11" numOctaves="3" seed={n * 7 + 3} />
            <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -6 4" />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
        ))}
      </svg>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 14, marginBottom: 18 }}>
        <div>
          <p style={{ margin: 0, fontSize: 'clamp(20px, 1.5em, 28px)', fontWeight: 750, lineHeight: 1.1, letterSpacing: '-0.035em' }}>{title}</p>
          {note && <p style={{ margin: '6px 0 0', fontSize: '0.95em', opacity: 0.72, lineHeight: 1.4 }}>{note}</p>}
        </div>
        <span role="status" style={{ flex: 'none', fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>{done} of {count}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 'clamp(7px, 2.6%, 14px)' }}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} aria-hidden style={{ ...cell(i), position: 'relative', aspectRatio: 1, containerType: 'inline-size' }}>
            <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', border: i === count - 1 ? '2.5px solid currentColor' : '2px dashed #2a1a1266', fontSize: i === count - 1 ? '27cqw' : '32cqw', fontWeight: i === count - 1 ? 750 : 500, letterSpacing: '-0.03em', color: i === count - 1 ? '#2a1a12' : '#2a1a1280' }}>
              {i === count - 1 ? prize : i + 1}
            </span>
            {i < done && (
              <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: '-7%', width: '114%', color: ink, mixBlendMode: 'multiply', transform: `translate(${(random(i) - 0.5) * 7}%, ${(random(i + 40) - 0.5) * 7}%) rotate(${(random(i + 80) - 0.5) * 2 * skew}deg)` }}>
                <g filter={`url(#${id}${i % 3})`}>{mark}</g>
              </svg>
            )}
          </div>
        ))}
        {!full && (
          // One button moves from place to place, so it never loses focus.
          <button ref={next} type="button" data-sc-next disabled={!ready} aria-label={`Stamp ${done + 1} of ${count}`} onClick={press} style={cell(done)}>
            <span data-sc-shade />
            {[0, 1, 2, 3, 4, 5].map(n => <span key={n} data-sc-drop style={{ position: 'absolute', left: '46%', top: '46%', width: `${5 + n * 1.3}%`, aspectRatio: 1, borderRadius: '50%', background: ink, opacity: 0 }} />)}
            <svg data-sc-stamp viewBox="0 0 116 150" aria-hidden>
              <defs>
                <linearGradient id={`${id}w`}><stop stopColor="#8a4b22" /><stop offset=".3" stopColor="#e0a164" /><stop offset=".62" stopColor="#b8703a" /><stop offset="1" stopColor="#6a3515" /></linearGradient>
              </defs>
              <path d="M6 118v10c0 12 23 21 52 21s52-9 52-21v-10z" fill="#33201c" />
              <path d="M6 106v13c0 12 23 21 52 21s52-9 52-21v-13z" fill={`url(#${id}w)`} />
              <ellipse cx="58" cy="106" rx="52" ry="20" fill="#d99a5c" />
              <ellipse cx="58" cy="105" rx="43" ry="15.5" fill="#c98548" />
              <path d="M45 108c0-22 3-30-4-46h34c-7 16-4 24-4 46-6 4-20 4-26 0z" fill={`url(#${id}w)`} />
              <path d="M58 4c20 0 33 13 33 31 0 17-14 30-33 30S25 52 25 35C25 17 38 4 58 4z" fill={`url(#${id}w)`} />
              <ellipse cx="47" cy="22" rx="11" ry="7" fill="#fff" opacity=".5" transform="rotate(-28 47 22)" />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
