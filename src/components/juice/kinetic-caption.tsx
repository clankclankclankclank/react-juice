'use client';
import { useRef, useState, useEffect } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
const bars = Array.from(
  { length: 54 },
  (_, i) => 18 + 68 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 1.17)),
);
export default function KineticCaption({
  bpm = 110,
  text = 'Good things take a little time.',
  seconds,
}: {
  bpm?: number;
  text?: string;
  seconds?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [playing, toggle] = useState(false);
  const [index, set] = useState(0);
  const beat = useRef(0);
  const last = useRef<number | null>(null);
  const [reduced, reduce] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => reduce(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const words = text.trim().split(/\s+/);
  const count = words.length;
  const rate = Math.max(1, bpm) / 60;
  const active = seconds === undefined ? index % count : Math.floor(seconds * rate);
  // Explicit playback still advances words without a moving playhead.
  useEffect(() => {
    if (!playing || !reduced || seconds !== undefined) return;
    const timer = setInterval(() => {
      beat.current = (Math.floor(beat.current) + 1) % count;
      set(beat.current);
    }, 1000 / rate);
    return () => clearInterval(timer);
  }, [playing, reduced, seconds, count, rate]);
  useOnscreenFrame(root, (now, _, still) => {
    if (!playing || seconds !== undefined || still) {
      last.current = null;
      root.current!.style.setProperty('--progress', (active / Math.max(1, count - 1)) * 100 + '%');
      return false;
    }
    const elapsed = now - (last.current ?? now);
    last.current = now;
    beat.current = (beat.current + elapsed * rate) % count;
    const next = Math.floor(beat.current);
    if (next !== active) set(next);
    root.current!.style.setProperty(
      '--progress',
      Math.min(1, beat.current / Math.max(1, count - 1)) * 100 + '%',
    );
    return true;
  });
  function seek(i: number) {
    last.current = null;
    beat.current = i;
    set(i);
    root.current!.style.setProperty('--progress', (i / Math.max(1, count - 1)) * 100 + '%');
  }
  return (
    <div ref={root} className="rp-kinetic-caption">
      <style>{styles}</style>
      <div>
        {words.map((word, i) => (
          <span key={i} data-active={i === active}>
            {word}{' '}
          </span>
        ))}
      </div>
      {seconds === undefined && (
        <div className="rp-transport">
          <button
            type="button"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => {
              last.current = playing ? null : performance.now() / 1000;
              toggle(!playing);
            }}
          >
            <svg width="18" viewBox="0 0 20 20" fill="currentColor">
              <path d={playing ? 'M4 3h4v14H4zm8 0h4v14h-4z' : 'M5 2l13 8-13 8z'} />
            </svg>
          </button>
          <label>
            {bars.map((v, i) => (
              <i
                key={i}
                style={{
                  height: v + '%',
                  background:
                    i / (bars.length - 1) <= active / Math.max(1, count - 1)
                      ? 'var(--accent)'
                      : undefined,
                }}
              />
            ))}
            <input
              aria-label="Word"
              aria-valuetext={words[active]}
              type="range"
              min={0}
              max={count - 1}
              value={active}
              onChange={(e) => seek(+e.target.value)}
            />
          </label>
          <small>
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </small>
        </div>
      )}
    </div>
  );
}

const styles = `
.rp-kinetic-caption {
  --accent: var(--primary, #508cff);
  --ink: var(--foreground, CanvasText);
  color: var(--ink);
  container-type: inline-size;
  isolation: isolate;
  width: min(84%, 430px);
}
.rp-kinetic-caption button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}
.rp-kinetic-caption :focus-visible {
  outline: 2px solid var(--ring, var(--accent));
  outline-offset: 3px;
}
.rp-kinetic-caption > div:first-of-type {
  font:
    620 11cqw/1.14 'Funnel Display Variable',
    sans-serif;
  letter-spacing: -0.04em;
  text-align: center;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.rp-kinetic-caption span {
  display: inline-block;
  white-space: normal;
  max-width: 100%;
  margin: 0.03em 0.12em;
  transition:
    color 0.22s,
    transform 0.2s;
}
.rp-kinetic-caption span[data-active='true'] {
  color: var(--primary-foreground, white);
  background: var(--accent);
  box-shadow: 0 0 0 0.06em var(--accent);
  border-radius: 0.15em;
  transform: rotate(-4deg) scale(1.04);
}
.rp-kinetic-caption .rp-transport {
  display: flex;
  align-items: center;
  gap: 4cqw;
  margin-top: 9cqw;
}
.rp-kinetic-caption button {
  background: var(--ink);
  color: var(--background, Canvas);
  display: grid;
  place-items: center;
  border-radius: 50%;
  width: clamp(32px, 11cqw, 46px);
  aspect-ratio: 1;
}
.rp-kinetic-caption label {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  height: 36px;
  justify-content: space-between;
}
.rp-kinetic-caption i {
  display: block;
  width: 1.1%;
  border-radius: 10px;
  background: var(--ink);
  opacity: 0.42;
}
.rp-kinetic-caption label:before {
  content: '';
  position: absolute;
  left: var(--progress, 0%);
  height: 100%;
  width: 2px;
  background: var(--accent);
  box-shadow: 0 0 7px var(--accent);
}
.rp-kinetic-caption input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
}
.rp-kinetic-caption label:focus-within {
  outline: 2px solid var(--accent);
}
.rp-kinetic-caption small {
  font: 12px monospace;
}

@media (prefers-reduced-motion: reduce) {
  .rp-kinetic-caption *,
  .rp-kinetic-caption *::before,
  .rp-kinetic-caption *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
