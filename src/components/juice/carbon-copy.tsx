'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';

export interface CarbonCopyProps extends Omit<ComponentProps<'button'>, 'onCopy'> {
  /** The text to copy. */
  text: string;
  /** Shown after copying. */
  copied?: string;
  /** Shown when the browser refuses. */
  failed?: string;
  /** How long the sheet stays up, in milliseconds. */
  hold?: number;
  /** How far the sheet slides out, as a share of its height. */
  rise?: number;
  /** How crooked the sheet lands, in degrees. */
  tilt?: number;
  /** Called after the text is on the clipboard. */
  onCopied?: (text: string) => void;
}

const TEETH = Array.from({ length: 21 }, (_, i) => `${i * 5}% ${i % 2 ? 0 : 5}px`).join(', ');

/** A copy button that slides out a carbon copy of what it copied. */
export default function CarbonCopy({
  text,
  copied = 'Copied',
  failed = "Couldn't copy",
  hold = 1100,
  rise = 1,
  tilt = 4,
  onCopied,
  onClick,
  children = 'Copy',
  style,
  ...rest
}: CarbonCopyProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const sheet = useRef<HTMLSpanElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const count = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const slide = () => {
    const paper = sheet.current;
    if (!paper || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Every copy lands a little differently, leaning the other way each time.
    const lean = tilt * (count.current++ % 2 ? -1 : 1);
    const total = 980 + hold;
    const up = -100 * rise;
    paper.getAnimations().forEach(animation => animation.cancel());
    paper.animate(
      [
        { transform: 'translate(-50%, 6%) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
        { transform: `translate(-50%, ${up - 14}%) rotate(${lean * 0.3}deg)`, opacity: 1, offset: 300 / total, easing: 'ease-in-out' },
        { transform: `translate(-50%, ${up - 4}%) rotate(${lean}deg)`, opacity: 1, offset: 520 / total, easing: 'linear' },
        { transform: `translate(-50%, ${up - 6}%) rotate(${lean * 0.8}deg)`, opacity: 1, offset: (520 + hold) / total, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
        { transform: `translate(calc(-50% + ${lean * 7}px), ${up - 120}%) rotate(${lean * 4}deg)`, opacity: 0 }
      ],
      { duration: total }
    );
    // The ink presses through a moment after the sheet appears.
    paper.firstElementChild?.animate([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 420, delay: 160, fill: 'backwards' });
    face.current?.animate([{ transform: 'none' }, { transform: 'translateY(2px) scale(0.985)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  };

  const settle = (next: 'copied' | 'failed') => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), hold + 700);
  };

  return (
    <button
      type="button"
      {...rest}
      onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // The clipboard is missing on pages served without https.
        (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(
          () => {
            settle('copied');
            slide();
            onCopied?.(text);
          },
          () => settle('failed')
        );
      }}
      style={{ position: 'relative', isolation: 'isolate', padding: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', fontWeight: 600, cursor: 'pointer', borderRadius: 'var(--radius, 10px)', ...style }}
    >
      <span
        ref={sheet}
        aria-hidden
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 5,
          zIndex: -1,
          boxSizing: 'border-box',
          width: 'max-content',
          minWidth: '86%',
          maxWidth: 260,
          padding: '14px 16px 18px',
          transform: 'translate(-50%, 6%)',
          opacity: 0,
          background: 'color-mix(in srgb, var(--primary, #4f8dff) 16%, var(--card, #fff))',
          clipPath: `polygon(${TEETH}, 100% 100%, 0 100%)`,
          pointerEvents: 'none'
        }}
      >
        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: '500 13px/1.4 ui-monospace, monospace', color: 'var(--primary, #4f8dff)' }}>{text}</span>
      </span>
      <span
        ref={face}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, height: 44, padding: '0 20px', borderRadius: 'inherit', background: 'var(--primary, #4f8dff)', color: 'var(--primary-foreground, #fff)' }}
      >
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 5.5h8v8h-8z" style={{ opacity: state === 'copied' ? 0 : 1, transition: 'opacity 0.15s' }} />
          <path d="M10.5 2.5h-8v8" style={{ opacity: state === 'copied' ? 0 : 1, transition: 'opacity 0.15s' }} />
          <path d="M2.5 8.5l3.7 3.7 7.3-8" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: state === 'copied' ? 0 : 1, opacity: state === 'copied' ? 1 : 0, transition: 'stroke-dashoffset 0.3s ease-out' }} />
        </svg>
        {/* All the labels share one cell, so the button never changes width. */}
        <span aria-live="polite" style={{ display: 'grid' }}>
          {([['idle', children], ['copied', copied], ['failed', failed]] as const).map(([name, words]) => (
            <span
              key={name}
              aria-hidden={state !== name}
              style={{
                gridArea: '1 / 1',
                visibility: state === name ? 'visible' : 'hidden',
                opacity: state === name ? 1 : 0,
                transform: state === name ? 'none' : `translateY(${name === 'idle' ? -8 : 8}px)`,
                transition: 'opacity 0.18s, transform 0.25s cubic-bezier(0.3, 1.4, 0.4, 1), visibility 0.18s'
              }}
            >
              {words}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}
