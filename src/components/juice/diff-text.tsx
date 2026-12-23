'use client';
import { useState } from 'react';
export default function DiffText({
  duration = 450,
  values = ['$1,248.00', '$1,926.40', '$2,135.70'],
}: {
  duration?: number;
  values?: string[];
}) {
  const [step, set] = useState(0);
  if (!values.length) return null;
  const value = values[step % values.length];
  const before = step ? values[(step - 1) % values.length] : value;
  const old = Array.from(before);
  const chars = Array.from(value);
  const longest = Math.max(1, ...values.map((v) => Array.from(v).length));
  return (
    <div className="rp-diff-text">
      <style>{styles}</style>
      <button
        type="button"
        onClick={() => set(step + 1)}
        aria-live="polite"
        aria-label={value}
        style={{ fontSize: Math.min(28, 154 / longest) + 'cqw' }}
      >
        {chars.map((s, j) => {
          const place = chars.length - j - 1;
          const prev = old[old.length - place - 1];
          const changed = s !== prev;
          return (
            <span key={place} aria-hidden="true">
              <b
                key={s}
                data-roll={changed}
                style={{
                  animationDuration: duration + 'ms',
                  animationDelay: Math.min(5, place) * duration * 0.055 + 'ms',
                }}
              >
                {changed && <i>{prev}</i>}
                {s}
              </b>
            </span>
          );
        })}
      </button>
    </div>
  );
}

const styles = `
.rp-diff-text {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(88%, 540px);
  display: grid;
  place-items: center;
}
.rp-diff-text button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-diff-text :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-diff-text button {
  display: flex;
  font-family: 'Funnel Display Variable', sans-serif;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  letter-spacing: -0.035em;
  white-space: pre;
}
.rp-diff-text span {
  overflow: hidden;
  display: inline-block;
}
.rp-diff-text b {
  position: relative;
  display: block;
  font-weight: 570;
}
.rp-diff-text i {
  position: absolute;
  bottom: 100%;
  font-style: normal;
  right: 0;
  color: var(--ink);
}
.rp-diff-text [data-roll='true'] {
  animation: rp-number-roll cubic-bezier(0.2, 0.75, 0.22, 1) both;
}
.rp-diff-text span:first-child {
  color: var(--accent);
}
@keyframes rp-number-roll {
  from {
    transform: translateY(100%);
    color: var(--accent);
  }
  65% {
    color: var(--accent);
  }
  to {
    transform: translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-diff-text *,
  .rp-diff-text *::before,
  .rp-diff-text *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
