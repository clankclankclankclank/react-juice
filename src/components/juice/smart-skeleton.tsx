'use client';
import { useState, useEffect, type ReactNode } from 'react';
export default function SmartSkeleton({
  duration = 1400,
  loading,
  children,
}: {
  duration?: number;
  loading?: boolean;
  children?: ReactNode;
}) {
  const [run, replay] = useState(0);
  const [busy, set] = useState(true);
  useEffect(() => {
    if (loading !== undefined) return;
    set(true);
    const id = setTimeout(() => set(false), duration);
    return () => clearTimeout(id);
  }, [run, duration, loading]);
  const pending = loading ?? busy;
  return (
    <div className="rp-smart-skeleton">
      <style>{styles}</style>
      <article aria-busy={pending}>
        <div inert={pending} className="rp-content">
          {children ?? (
            <div className="rp-profile">
              <div className="rp-print" aria-hidden="true">
                <svg
                  viewBox="0 0 320 100"
                  preserveAspectRatio="xMidYMid slice"
                  width="100%"
                  height="100%"
                >
                  {Array.from({ length: 32 }, (_, i) => (
                    <ellipse
                      key={i}
                      cx={90 + i * 5}
                      cy={50 + Math.sin(i * 0.21) * 20}
                      rx="86"
                      ry="38"
                      transform={'rotate(' + (-48 + i * 3) + ' ' + (90 + i * 5) + ' 50)'}
                      fill="none"
                      stroke="white"
                      strokeWidth="1.4"
                    />
                  ))}
                </svg>
              </div>
              <strong>Studio North</strong>
              <small>Independent design practice</small>
            </div>
          )}
        </div>
        {pending && (
          <div className="rp-ghost" aria-hidden="true">
            {children == null && (
              <>
                <i />
                <i />
                <i />
              </>
            )}
          </div>
        )}
      </article>
      {loading === undefined && (
        <button
          type="button"
          onClick={() => {
            set(true);
            replay(run + 1);
          }}
        >
          <svg
            width="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 5v6h6M4 11a8 8 0 1 1 2 7" />
          </svg>
          Replay
        </button>
      )}
    </div>
  );
}

const styles = `
.rp-smart-skeleton {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  --paper: var(--card, Canvas);
  --edge: var(--border, #8884);
  --curve: var(--radius, 14px);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(84%, 350px);
}
.rp-smart-skeleton > button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-smart-skeleton > button:focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-smart-skeleton > article {
  position: relative;
  margin: 0;
  border-radius: calc(var(--curve) + 6px);
  background: var(--paper);
  border: 1px solid var(--edge);
  padding: 10px;
  box-shadow: 0 9px 25px #0002;
}
.rp-smart-skeleton .rp-content {
  transition:
    filter 0.55s,
    opacity 0.48s,
    transform 0.55s cubic-bezier(0.22, 0.75, 0.2, 1);
}
.rp-smart-skeleton [aria-busy='true'] .rp-content {
  opacity: 0;
  filter: blur(6px);
  transform: translateY(6px);
  transition: none;
}
.rp-smart-skeleton .rp-profile {
  display: grid;
  gap: 3px;
  line-height: 1.2;
  padding-bottom: 5px;
}
.rp-smart-skeleton .rp-print {
  height: 29cqw;
  border-radius: var(--curve);
  overflow: hidden;
  margin-bottom: 6px;
  background: linear-gradient(115deg, #130f38, var(--accent), #ff8964);
}
.rp-smart-skeleton .rp-profile strong,
.rp-smart-skeleton .rp-profile small {
  padding-inline: 5px;
}
.rp-smart-skeleton .rp-profile strong {
  font-size: clamp(16px, 5.4cqw, 22px);
}
.rp-smart-skeleton .rp-profile small {
  opacity: 0.74;
  font-size: clamp(12px, 4cqw, 15px);
}
.rp-smart-skeleton .rp-ghost {
  position: absolute;
  inset: 10px;
  border-radius: var(--curve);
  overflow: hidden;
}
.rp-smart-skeleton .rp-ghost i,
.rp-smart-skeleton .rp-ghost:empty {
  display: block;
  background: #8883;
  border-radius: var(--curve);
}
.rp-smart-skeleton .rp-ghost i:first-child {
  height: 29cqw;
  margin-bottom: 11px;
}
.rp-smart-skeleton .rp-ghost i:nth-child(2) {
  width: 44%;
  height: 5cqw;
}
.rp-smart-skeleton .rp-ghost i:last-child {
  margin-top: 7px;
  width: 70%;
  height: 3cqw;
}
.rp-smart-skeleton .rp-ghost:after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    105deg,
    transparent 20%,
    color-mix(in srgb, var(--ink) 13%, transparent),
    transparent 80%
  );
  animation: rp-shine 1.25s linear infinite;
}
.rp-smart-skeleton > button {
  display: flex;
  gap: 5px;
  align-items: center;
  margin: 9px auto 0;
  font-size: 13px;
}
@keyframes rp-shine {
  from {
    translate: -100%;
  }
  to {
    translate: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-smart-skeleton .rp-content,
  .rp-smart-skeleton .rp-ghost::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
