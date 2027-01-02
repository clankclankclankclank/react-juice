'use client';

import { useId, useState, type CSSProperties } from 'react';
import { useCount } from '@/hooks/use-count';

export interface PollOption { id: string; label: string; votes: number }

export interface QuickPollProps {
  question: string;
  /** Votes so far, without the vote of the person looking at it. */
  options: readonly PollOption[];
  value?: string | null;
  defaultValue?: string | null;
  /** Receives the chosen id, or null when someone takes their vote back. */
  onVote?: (id: string | null) => void;
  /** Shows the results before anyone has voted. */
  open?: boolean;
  /** Seconds for the bars to fill. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

function Percent({ value, seconds }: { value: number; seconds: number }) {
  const write = (n: number) => `${Math.round(n)}%`;
  return <span ref={useCount(value, write, seconds)}>{write(value)}</span>;
}

/** A poll whose answers turn into the chart. Vote, and each button fills up to its share. */
export default function QuickPoll({ question, options, value, defaultValue = null, onVote, open = false, duration = 0.8, className, style }: QuickPollProps) {
  const [inner, setInner] = useState(defaultValue);
  const id = useId();
  const mine = value === undefined ? inner : value;
  const shown = open || mine !== null;
  const counts = options.map(option => Math.max(0, option.votes) + Number(option.id === mine));
  const total = counts.reduce((sum, n) => sum + n, 0);
  const most = Math.max(...counts);

  function vote(next: string) {
    const change = next === mine ? null : next;
    setInner(change);
    onVote?.(change);
  }

  return (
    <div role="group" aria-labelledby={id} className={`rj-poll ${className ?? ''}`} data-shown={shown} style={{ '--time': `${duration}s`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <h3 id={id}>{question}</h3>
      {options.map((option, i) => {
        const share = shown && total ? counts[i] / total : 0;
        return (
          <button key={option.id} type="button" aria-pressed={option.id === mine} onClick={() => vote(option.id)} style={{ '--share': share, '--i': i } as CSSProperties}>
            <i aria-hidden data-most={shown && counts[i] === most} />
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden><circle cx="9" cy="9" r="7.5" /><path pathLength="1" d="m5.4 9.3 2.5 2.4 4.8-5.2" /></svg>
            <b>{option.label}</b>
            <span className="rj-poll-share" aria-hidden={!shown}><Percent value={share * 100} seconds={duration} /></span>
          </button>
        );
      })}
      <p>{total.toLocaleString('en')} {total === 1 ? 'vote' : 'votes'}{mine !== null && ' · Press your answer again to take it back'}</p>
    </div>
  );
}

const styles = `
.rj-poll { width: min(100%, 420px); color: var(--foreground, CanvasText); }
.rj-poll h3 { margin: 0 0 16px; font-size: 1.2em; font-weight: 600; line-height: 1.3; text-wrap: balance; }
.rj-poll button {
  position: relative; isolation: isolate; display: flex; align-items: center; gap: 11px; width: 100%; min-height: 48px; margin-top: 8px; padding: 10px 16px 10px 13px; box-sizing: border-box; overflow: hidden;
  font: inherit; color: inherit; text-align: left; cursor: pointer; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--card, Canvas); transition: border-color 0.2s, scale 0.15s;
}
.rj-poll button:hover { border-color: color-mix(in srgb, currentColor 45%, transparent); }
.rj-poll button:active { scale: 0.985; }
.rj-poll button:focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 2px; }
.rj-poll button[aria-pressed='true'] { border-color: var(--primary, #1f5fe0); }
.rj-poll i {
  position: absolute; z-index: -1; inset: 0; transform-origin: 0 50%; transform: scaleX(var(--share)); background: color-mix(in srgb, currentColor 11%, transparent);
  transition: transform var(--time) calc(var(--i) * 50ms) cubic-bezier(0.25, 1, 0.35, 1), background-color 0.3s;
}
.rj-poll i[data-most='true'] { background: color-mix(in srgb, var(--primary, #1f5fe0) 34%, transparent); }
.rj-poll b { flex: 1; font-weight: 500; }
.rj-poll svg { flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.rj-poll circle { opacity: 0.45; transform-origin: center; transition: fill 0.2s, opacity 0.2s, transform 0.35s cubic-bezier(0.3, 1.9, 0.5, 1); }
.rj-poll path { stroke: var(--primary-foreground, #fff); stroke-width: 2; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; }
.rj-poll [aria-pressed='true'] circle { fill: var(--primary, #1f5fe0); stroke: var(--primary, #1f5fe0); opacity: 1; transform: scale(1.1); }
.rj-poll [aria-pressed='true'] path { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.3s 0.08s; }
.rj-poll-share { font-weight: 600; font-variant-numeric: tabular-nums; opacity: 0; transform: translateX(10px); transition: opacity 0.3s, transform 0.4s; }
.rj-poll[data-shown='true'] .rj-poll-share { opacity: 1; transform: none; }
.rj-poll p { margin: 14px 0 0; font-size: 0.86em; color: var(--muted-foreground, #777); }
@media (prefers-reduced-motion: reduce) { .rj-poll * { transition: none !important; } }
`;
