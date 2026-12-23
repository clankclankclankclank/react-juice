'use client';
import { useState } from 'react';
export default function FluidStepper({
  steps = ['Cart', 'Address', 'Review', 'Pay'],
  duration = 480,
  onChange,
  initial = 0,
}: {
  steps?: string[];
  duration?: number;
  onChange?: (index: number) => void;
  initial?: number;
}) {
  const [current, set] = useState(initial);
  const active = Math.max(0, Math.min(steps.length - 1, Math.floor(current)));
  if (!steps.length) return null;
  const inset = 50 / steps.length + '%';
  const progress = (active / Math.max(1, steps.length - 1)) * 100 + '%';
  return (
    <div className="rp-fluid-stepper" role="group" aria-label="Progress">
      <style>{styles}</style>
      <div className="rp-rail" aria-hidden="true" style={{ insetInline: inset }}>
        <i style={{ width: progress, transitionDuration: duration + 'ms' }} />
        <b style={{ left: progress, transitionDuration: duration + 'ms' }} />
      </div>
      {steps.map((step, j) => (
        <button
          key={j}
          type="button"
          aria-current={active === j ? 'step' : undefined}
          data-past={j < active}
          onClick={() => {
            set(j);
            onChange?.(j);
          }}
        >
          <span aria-hidden="true">
            {j < active ? (
              <svg
                width="54%"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path pathLength="1" d="M4 12l5 5L20 6" />
              </svg>
            ) : (
              j + 1
            )}
          </span>
          {step}
        </button>
      ))}
    </div>
  );
}

const styles = `
.rp-fluid-stepper {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --edge: var(--border, #8884);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(92%, 490px);
  display: flex;
  position: relative;
}
.rp-fluid-stepper button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-fluid-stepper :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-fluid-stepper .rp-rail {
  position: absolute;
  top: calc(clamp(26px, 11cqw, 46px) / 2 - 3px);
  height: 6px;
  border-radius: 12px;
  background: var(--edge);
}
.rp-fluid-stepper i,
.rp-fluid-stepper b {
  position: absolute;
  background: var(--accent);
  height: 100%;
  border-radius: 16px;
  transition: width, left;
  transition-timing-function: cubic-bezier(0.4, 0, 0.15, 1);
}
.rp-fluid-stepper b {
  width: clamp(26px, 11cqw, 46px);
  height: clamp(26px, 11cqw, 46px);
  top: 50%;
  translate: -50% -50%;
  border-radius: 50%;
  box-shadow:
    0 0 0 5px color-mix(in srgb, var(--accent) 22%, transparent),
    0 0 24px color-mix(in srgb, var(--accent) 40%, transparent);
}
.rp-fluid-stepper button {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  position: relative;
  font-size: clamp(12px, 4cqw, 16px);
  opacity: 1;
}
.rp-fluid-stepper span {
  width: clamp(26px, 11cqw, 46px);
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 1px var(--edge);
  font-weight: 600;
  background: var(--paper);
  transition:
    background-color 0.24s,
    scale 0.25s;
}
.rp-fluid-stepper button:hover span {
  scale: 1.09;
}
.rp-fluid-stepper button[aria-current],
.rp-fluid-stepper button[data-past='true'] {
  font-weight: 600;
}
.rp-fluid-stepper [aria-current] span,
.rp-fluid-stepper [data-past='true'] span {
  background: var(--accent);
  color: var(--primary-foreground, #fff);
}
.rp-fluid-stepper [aria-current] span {
  animation: rp-pop 0.45s;
}
.rp-fluid-stepper path {
  stroke-dasharray: 1;
  animation: rp-draw 0.4s ease-out both;
}
@keyframes rp-pop {
  50% {
    scale: 1.15;
  }
}
@keyframes rp-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-fluid-stepper *,
  .rp-fluid-stepper *::before,
  .rp-fluid-stepper *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
