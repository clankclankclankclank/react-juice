'use client';
import { useState } from 'react';
type Phase = 'ready' | 'pending' | 'paid' | 'failed';
export default function MorphingCheckout({
  duration = 1500,
  label = 'Pay $48.00',
  onPay,
}: {
  duration?: number;
  label?: string;
  onPay?: () => Promise<void>;
}) {
  const [phase, set] = useState<Phase>('ready');
  async function pay() {
    if (phase === 'pending') return;
    if (phase === 'paid') {
      set('ready');
      return;
    }
    set('pending');
    try {
      if (onPay) await onPay();
      else await new Promise((resolve) => setTimeout(resolve, duration));
      set('paid');
    } catch {
      set('failed');
    }
  }
  const busy = phase === 'pending';
  return (
    <div className="rp-morphing-checkout">
      <style>{styles}</style>
      <button
        type="button"
        data-phase={phase}
        disabled={busy}
        aria-label={
          busy
            ? 'Processing'
            : phase === 'paid'
              ? 'Paid. Reset'
              : phase === 'failed'
                ? 'Payment failed. Retry'
                : label
        }
        onClick={pay}
      >
        <span key={phase}>
          {busy ? (
            <svg className="rp-spinner" viewBox="0 0 32 32">
              <circle
                cx="16"
                cy="16"
                r="13"
                stroke="currentColor"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="57 25"
              />
            </svg>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  pathLength="1"
                  d={
                    phase === 'paid'
                      ? 'M4 12l5 5L20 6'
                      : phase === 'failed'
                        ? 'M3 4v6h6M4 10a8 8 0 1 1 1 8'
                        : 'M5 9h14v12H5zM8 9V6a4 4 0 0 1 8 0v3M12 14v2'
                  }
                />
              </svg>
              {phase === 'paid' ? 'Paid' : phase === 'failed' ? 'Retry' : label}
            </>
          )}
        </span>
      </button>
      <small role="status">
        {busy
          ? 'Processing…'
          : phase === 'paid'
            ? 'Payment complete'
            : phase === 'failed'
              ? 'Payment failed'
              : ''}
      </small>
    </div>
  );
}

const styles = `
.rp-morphing-checkout {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --curve: var(--radius, 14px);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(82%, 350px);
  display: grid;
  place-items: center;
  position: relative;
}
.rp-morphing-checkout button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-morphing-checkout :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-morphing-checkout button {
  width: min(100%, 240px);
  height: 58px;
  padding: 0 12px;
  display: grid;
  place-items: center;
  overflow: hidden;
  position: relative;
  background: linear-gradient(#fff2, transparent), var(--accent);
  color: var(--primary-foreground, #fff);
  border-radius: calc(var(--curve) + 6px);
  font-weight: 620;
  font-size: 18px;
  box-shadow:
    0 8px 26px color-mix(in srgb, var(--accent) 25%, transparent),
    inset 0 1px 2px #fffa,
    inset 0 -2px 3px #0002;
  transition:
    width 0.44s cubic-bezier(0.3, 0.9, 0.23, 1),
    border-radius 0.38s,
    background-color 0.3s,
    scale 0.24s;
}
.rp-morphing-checkout button:hover {
  scale: 1.03;
}
.rp-morphing-checkout button:active {
  scale: 0.97;
}
.rp-morphing-checkout button:disabled {
  opacity: 1;
  cursor: progress;
}
.rp-morphing-checkout button[data-phase='pending'] {
  width: 58px;
  border-radius: 40px;
}
.rp-morphing-checkout button[data-phase='paid'] {
  width: 146px;
  border-radius: 30px;
  background-color: #50e298;
  box-shadow:
    inset 0 1px #fffb,
    0 6px 22px #50e29833;
  color: #062c1a;
}
.rp-morphing-checkout button[data-phase='failed'] {
  background: #dd483f;
  color: white;
}
.rp-morphing-checkout span {
  display: flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
  animation: rp-pay-in 0.36s ease-out both;
}
.rp-morphing-checkout svg {
  width: 21px;
}
.rp-morphing-checkout .rp-spinner {
  width: 32px;
  animation: rp-pay-spin 0.8s linear infinite;
}
.rp-morphing-checkout [data-phase='paid'] path {
  stroke-dasharray: 1;
  animation: rp-pay-check 0.45s 0.12s both;
}
.rp-morphing-checkout small {
  position: absolute;
  top: calc(100% + 10px);
  font-size: 13px;
}
@keyframes rp-pay-spin {
  to {
    rotate: 360deg;
  }
}
@keyframes rp-pay-in {
  from {
    opacity: 0;
    translate: 0 6px;
    filter: blur(4px);
  }
}
@keyframes rp-pay-check {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-morphing-checkout *,
  .rp-morphing-checkout *::before,
  .rp-morphing-checkout *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
