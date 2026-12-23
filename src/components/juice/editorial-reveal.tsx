'use client';
import { useState } from 'react';
export default function EditorialReveal({
  delay = 100,
  lines = ['A study', 'in motion.'],
}: {
  delay?: number;
  lines?: string[];
}) {
  const [take, replay] = useState(0);
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return (
    <div className="rp-editorial-reveal">
      <style>{styles}</style>
      <button
        type="button"
        aria-label={lines.join(' ') + '. Replay'}
        onClick={() => replay(take + 1)}
        style={{ fontSize: Math.min(21, 178 / longest) + 'cqw' }}
      >
        {lines.map((line, i) => (
          <span key={i + '-' + line + '-' + take} style={{ animationDelay: i * delay + 'ms' }}>
            <b>{line}</b>
          </span>
        ))}
      </button>
    </div>
  );
}

const styles = `
.rp-editorial-reveal {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(90%, 660px);
  display: grid;
  place-items: center;
}
.rp-editorial-reveal button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-editorial-reveal :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-editorial-reveal button {
  text-align: left;
  letter-spacing: -0.07em;
  line-height: 0.98;
  font-family: 'Funnel Display Variable', system-ui, sans-serif;
  max-width: 100%;
  position: relative;
}
.rp-editorial-reveal span {
  display: block;
  overflow: hidden;
  padding: 0.08em 0.16em 0.15em 0.04em;
  margin: -0.11em 0;
  overflow-wrap: anywhere;
}
.rp-editorial-reveal span:last-child {
  font-family: Georgia, serif;
  font-style: italic;
  letter-spacing: -0.065em;
  color: var(--accent);
  padding-left: 0.44em;
}
.rp-editorial-reveal b {
  font-weight: 500;
  display: block;
  transform-origin: 0 100%;
  animation: rp-press-rise 1s cubic-bezier(0.16, 0.84, 0.19, 1) backwards;
  animation-delay: inherit;
}
.rp-editorial-reveal span:last-child b {
  animation-name: rp-press-italic;
}
@keyframes rp-press-rise {
  from {
    transform: translateY(118%) rotate(6deg) skewX(12deg);
    letter-spacing: 0.01em;
    filter: blur(0.05em);
  }
}
@keyframes rp-press-italic {
  from {
    transform: translate(-16%, 115%) rotate(4deg);
  }
  65% {
    transform: translate(2%, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .rp-editorial-reveal *,
  .rp-editorial-reveal *::before,
  .rp-editorial-reveal *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
