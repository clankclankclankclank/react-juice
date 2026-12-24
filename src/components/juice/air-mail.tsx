'use client';

import { useId, useRef, useState, type ComponentProps, type FormEvent } from 'react';

const WORDS = {
  title: 'Letters, not noise',
  text: 'One email a month. Leave whenever you like.',
  field: 'Email address',
  placeholder: 'you@example.com',
  send: 'Sign up',
  sending: 'Sending',
  done: 'On its way',
  doneText: 'Look for our first letter at',
  again: 'Use another address',
  failed: 'That didn’t go through. Try again in a moment.'
};

export interface AirMailProps extends Omit<ComponentProps<'form'>, 'onSubmit'> {
  /** Send the address to your list. Return a promise, and the envelope waits for it. If it fails, the letter comes back up. */
  onSubmit: (email: string) => unknown;
  /** Every word it uses. Leave out the ones that are fine. */
  labels?: Partial<typeof WORDS>;
  /** Color of the envelope. */
  paper?: string;
  /** Color of the writing on the letter. */
  ink?: string;
  /** Color of the second stripe along the edge. */
  stripe?: string;
  /** How fast the envelope closes, where 1 is the usual speed. */
  speed?: number;
  /** Shows a step without waiting for anyone, for previews. */
  state?: 'writing' | 'sending' | 'sent';
}

/** A newsletter form written on a letter. Sign up and it slides into its envelope, which folds shut and gets a seal. */
export default function AirMail({ onSubmit, labels, paper = '#f3e9d7', ink = '#231a14', stripe = '#2f6fd0', speed = 1, state, className, style, ...rest }: AirMailProps) {
  const words = { ...WORDS, ...labels };
  const [email, setEmail] = useState('');
  const [inner, setInner] = useState<'writing' | 'sending' | 'sent' | 'failed'>('writing');
  const now = state ?? inner;
  const id = useId();
  const letter = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const sent = now === 'sent';
  const busy = now === 'sending';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inner === 'sending' || inner === 'sent') return;
    setInner('sending');
    try {
      await onSubmit(email);
      setInner('sent');
    } catch {
      setInner('failed');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) letter.current?.animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 380);
    }
  };
  const over = (property: string, seconds: number, delay = 0, curve = 'cubic-bezier(0.4, 0, 0.2, 1)') => `${property} ${seconds / speed}s ${curve} ${delay / speed}s`;
  const inside = `color-mix(in srgb, ${paper}, #5b3a1e 34%)`;
  const crease = `color-mix(in srgb, ${paper}, #5b3a1e 20%)`;
  const button = { height: 46, padding: '0 16px', border: 0, borderRadius: 'min(var(--radius, 10px), 14px)', font: 'inherit', fontWeight: 600, cursor: 'pointer' } as const;

  return (
    <form {...rest} onSubmit={submit} data-air-mail="" className={className} style={{ position: 'relative', width: '100%', maxWidth: 430, height: 396, color: ink, textAlign: 'left', ...style }}>
      <style>{'@media (prefers-reduced-motion: reduce){[data-air-mail],[data-air-mail] *{transition:none!important}}'}</style>

      <div aria-live="polite" style={{ position: 'absolute', inset: '0 0 auto', display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 6, height: 190, color: 'var(--foreground, inherit)', textAlign: 'center', visibility: sent ? 'visible' : 'hidden', opacity: sent ? 1 : 0, translate: sent ? '0 0' : '0 14px', transition: sent ? `${over('opacity', 0.4, 1.15)}, ${over('translate', 0.5, 1.15)}` : 'none' }}>
        {sent && (
          <>
            <strong style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em' }}>{words.done}</strong>
            <span style={{ maxWidth: '34ch', color: 'var(--muted-foreground, #777)', overflowWrap: 'anywhere' }}>{words.doneText} {email}</span>
            <button type="button" onClick={() => { setInner('writing'); setEmail(''); requestAnimationFrame(() => field.current?.focus()); }} style={{ padding: 6, border: 0, background: 'none', color: 'inherit', font: 'inherit', fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' }}>{words.again}</button>
          </>
        )}
      </div>

      <div aria-hidden style={{ position: 'absolute', inset: '206px 0 0', borderRadius: '6px 6px 14px 14px', background: inside }} />
      {/* The flap stands up behind the letter, then folds down over it. */}
      <div aria-hidden style={{ position: 'absolute', zIndex: sent ? 4 : 0, inset: '206px 0 auto', height: 122, perspective: 900, transition: `z-index 0s ${sent ? 0.72 / speed : 0}s` }}>
        <svg viewBox="0 0 400 122" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible', filter: sent ? 'drop-shadow(0 3px 3px #4a2c1455)' : 'none', transformOrigin: '50% 0', transform: sent ? 'rotateX(0deg)' : 'rotateX(180deg)', transition: over('transform', sent ? 0.5 : 0.3, sent ? 0.52 : 0) }}>
          <path d="M0 8Q0 0 6 0H394Q400 0 400 8Q398 16 390 21L214 116Q200 124 186 116L10 21Q2 16 0 8Z" fill={sent ? paper : inside} style={{ transition: `fill 0s ${sent ? 0.74 / speed : 0.12 / speed}s` }} />
        </svg>
      </div>

      <div style={{ position: 'absolute', zIndex: 2, inset: '0 20px 8px', overflow: 'hidden', borderRadius: 10, pointerEvents: sent ? 'none' : 'auto' }}>
        <div inert={sent} style={{ visibility: sent ? 'hidden' : 'visible', transform: sent ? 'translateY(214px)' : busy ? 'translateY(16px)' : 'none', transition: `${over('transform', sent ? 0.6 : 0.5, 0, sent ? 'cubic-bezier(0.6, -0.12, 0.7, 1)' : 'cubic-bezier(0.3, 1.4, 0.5, 1)')}, visibility 0s ${sent ? 1.1 / speed : 0}s` }}>
          <div ref={letter} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', boxSizing: 'border-box', alignContent: 'start', gap: 5, height: 340, padding: '26px clamp(16px, 5.6%, 24px)', borderRadius: '10px 10px 0 0', background: `linear-gradient(#0000 84%, #0001), color-mix(in srgb, ${paper}, #fff 72%)`, boxShadow: '0 4px 16px #0003' }}>
            <strong style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.02em' }}>{words.title}</strong>
            <span id={`${id}t`} role={now === 'failed' ? 'alert' : undefined} style={{ color: now === 'failed' ? '#b3261e' : `color-mix(in srgb, ${ink} 72%, transparent)`, fontSize: 15 }}>{now === 'failed' ? words.failed : words.text}</span>
            <span style={{ display: 'flex', gap: 8, marginTop: 13 }}>
              <input
                ref={field}
                type="email"
                name="email"
                required
                autoComplete="email"
                aria-label={words.field}
                aria-describedby={`${id}t`}
                placeholder={words.placeholder}
                value={email}
                readOnly={busy}
                onChange={event => setEmail(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 0, height: 46, padding: '0 12px', border: `1px solid color-mix(in srgb, ${ink} 45%, transparent)`, borderRadius: button.borderRadius, background: '#fff', color: ink, font: 'inherit', colorScheme: 'light' }}
              />
              <button type="submit" aria-disabled={busy} style={{ ...button, background: 'var(--primary, #ff5a3d)', color: 'var(--primary-foreground, #fff)', opacity: busy ? 0.7 : 1 }}>{busy ? words.sending : words.send}</button>
            </span>
          </div>
        </div>
      </div>

      <div aria-hidden style={{ position: 'absolute', zIndex: 3, inset: '206px 0 0', filter: 'drop-shadow(0 -2px 3px #4a2c1440)', pointerEvents: 'none' }}>
        <svg viewBox="0 0 400 190" preserveAspectRatio="none" style={{ position: 'absolute', width: '100%', height: '100%' }}>
          <path d="M0 12Q0 -2 12 6L188 104Q200 111 212 104L388 6Q400 -2 400 12V176Q400 190 386 190H14Q0 190 0 176Z" fill={paper} />
          <path d="M8 186L176 97M392 186L224 97" fill="none" stroke={crease} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* Airmail stripes, only along the sides and the foot. */}
        <div style={{ position: 'absolute', inset: 0, padding: '0 7px 7px', borderRadius: '0 0 14px 14px', background: `repeating-linear-gradient(-52deg, var(--primary, #ff5a3d) 0 13px, #0000 13px 23px, ${stripe} 23px 36px, #0000 36px 46px)`, mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)', clipPath: 'inset(16px 0 0)' }} />
      </div>

      <svg aria-hidden viewBox="-30 -30 60 60" width="62" height="62" style={{ position: 'absolute', zIndex: 5, left: 'calc(50% - 31px)', top: 288, overflow: 'visible', filter: 'drop-shadow(0 2px 2px #0005)', opacity: sent ? 1 : 0, transform: sent ? 'rotate(-9deg)' : 'scale(1.9) rotate(16deg)', transition: sent ? `${over('opacity', 0.12, 0.98)}, ${over('transform', 0.32, 0.98, 'cubic-bezier(0.5, 0, 0.3, 1.5)')}` : 'none', pointerEvents: 'none' }}>
        <path d="M-2 -27C8 -29 13 -23 19 -19S28 -7 27 1 23 15 17 20 5 28 -4 27 -18 22 -22 16 -28 3 -27 -5 -21 -18 -15 -22 -8 -26 -2 -27Z" fill="var(--primary, #ff5a3d)" />
        <circle r="18.5" fill="#0002" />
        <circle r="18.5" fill="none" stroke="#fff5" strokeWidth="1.2" />
        <path d="M-8 1L-2.5 6.5L8.5 -5.5" fill="none" stroke="var(--primary-foreground, #fff)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </form>
  );
}
