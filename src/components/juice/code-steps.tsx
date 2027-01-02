'use client';

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useGlide } from '@/hooks/use-glide';

export interface CodeStepsProps {
  /** The same file at each step of the explanation. */
  steps: readonly { title: string; text?: string; code: string }[];
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** File name above the code. */
  file?: string;
  numbers?: boolean;
  /** How long lines take to move, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

const WORDS = /(\/\/.*|\/\*.*?\*\/|#(?= ).*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(import|from|export|default|const|let|var|function|return|if|else|for|while|of|in|new|await|async|class|extends|type|interface|true|false|null|undefined|try|catch|throw|def|None|True|False|self)\b|\b(\d[\d._]*)\b|([A-Za-z_$][\w$]*)(?=\()|(<\/?[A-Za-z][\w.]*|\/?>)/g;
const KINDS = ['note', 'text', 'word', 'number', 'call', 'tag'];

/** Just enough coloring for an example. It knows nothing about strings that run over several lines. */
function paint(line: string) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const hit of line.matchAll(WORDS)) {
    parts.push(line.slice(at, hit.index), <span key={hit.index} data-kind={KINDS[hit.slice(1).findIndex(Boolean)]}>{hit[0]}</span>);
    at = hit.index + hit[0].length;
  }
  parts.push(line.slice(at));
  return parts;
}

/** Gives each line a key that stays the same for as long as the line does. */
function track(steps: CodeStepsProps['steps']) {
  let made = 0;
  let before: { key: number; text: string }[] = [];
  return steps.map(({ code }, n) => {
    const lines = code.replace(/\n$/, '').split('\n');
    const a = before.length;
    const b = lines.length;
    // Longest run of lines both versions share, in order.
    const best = Array.from({ length: a + 1 }, () => new Uint16Array(b + 1));
    for (let i = a - 1; i >= 0; i--) for (let j = b - 1; j >= 0; j--) best[i][j] = before[i].text === lines[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    const next: { key: number; text: string; fresh: boolean }[] = [];
    for (let i = 0, j = 0; j < b;) {
      if (i < a && before[i].text === lines[j]) next.push({ key: before[i++].key, text: lines[j++], fresh: false });
      else if (i < a && best[i + 1][j] >= best[i][j + 1]) i++;
      else next.push({ key: made++, text: lines[j++], fresh: n > 0 });
    }
    before = next;
    return next;
  });
}

/** Code that explains itself. Between steps, lines you already know slide to their new place and only the new ones light up. */
export default function CodeSteps({ steps, step, defaultStep = 0, onStepChange, file, numbers = true, duration = 480, className, style }: CodeStepsProps) {
  const [inner, setInner] = useState(defaultStep);
  const [height, setHeight] = useState<number>();
  const list = useRef<HTMLOListElement>(null);
  const tracked = useMemo(() => track(steps), [steps]);
  const at = Math.max(0, Math.min(steps.length - 1, step ?? inner));
  useGlide(list, { duration });
  useLayoutEffect(() => setHeight(list.current?.offsetHeight), [at, steps]);
  if (!steps.length) return null;

  function go(next: number) {
    if (next < 0 || next >= steps.length) return;
    setInner(next);
    onStepChange?.(next);
  }

  return (
    <div className={`rj-code ${className ?? ''}`} style={{ '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      {file && <div className="rj-code-file">{file}</div>}
      <div className="rj-code-view" tabIndex={0} role="region" aria-label={`Code, ${steps[at].title}`} style={{ height: height && height + 32 }}>
        <ol ref={list}>
          {tracked[at].map((line, i) => (
            <li key={line.key} data-glide={line.key} data-fresh={line.fresh}>{numbers && <i aria-hidden>{i + 1}</i>}<code>{paint(line.text)}{'\n'}</code></li>
          ))}
        </ol>
      </div>
      <div className="rj-code-foot">
        <div key={at} aria-live="polite"><strong>{steps[at].title}</strong>{steps[at].text && <p>{steps[at].text}</p>}</div>
        <div className="rj-code-go">
          <button type="button" aria-label="Previous step" disabled={at === 0} onClick={() => go(at - 1)}><svg viewBox="0 0 16 16" aria-hidden><path d="M10 3.5 5.5 8l4.5 4.5" /></svg></button>
          <span>{at + 1}/{steps.length}</span>
          <button type="button" aria-label="Next step" disabled={at === steps.length - 1} onClick={() => go(at + 1)}><svg viewBox="0 0 16 16" aria-hidden><path d="M6 3.5 10.5 8 6 12.5" /></svg></button>
        </div>
      </div>
    </div>
  );
}

const styles = `
.rj-code { width: 100%; max-width: 620px; overflow: hidden; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 4px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); }
.rj-code-file { padding: 11px 18px; font-size: 13px; color: var(--muted-foreground, #777); border-bottom: 1px solid var(--border, #8886); }
.rj-code-view { overflow: auto hidden; padding: 16px 0; box-sizing: border-box; transition: height var(--time) cubic-bezier(0.3, 1, 0.35, 1); scrollbar-width: thin; }
.rj-code ol { position: relative; width: max-content; min-width: 100%; margin: 0; padding: 0; list-style: none; font: 13.5px/23px ui-monospace, 'SF Mono', Menlo, monospace; }
.rj-code li { position: relative; display: flex; height: 23px; padding-right: 20px; }
.rj-code li::before { content: ''; position: absolute; inset: 0; background: color-mix(in srgb, var(--primary, #1f5fe0) 15%, transparent); box-shadow: inset 2px 0 var(--primary, #1f5fe0); opacity: 0; }
.rj-code li[data-fresh='true']::before { opacity: 1; transition: opacity 0.4s 0.15s; }
.rj-code li i { flex: none; width: 50px; padding-right: 18px; box-sizing: border-box; text-align: right; font-style: normal; color: var(--muted-foreground, #777); opacity: 0.6; user-select: none; -webkit-user-select: none; }
.rj-code li:not(:has(i)) { padding-left: 18px; }
.rj-code code { position: relative; font: inherit; white-space: pre; background: none; padding: 0; color: inherit; }
.rj-code [data-kind='note'] { color: var(--muted-foreground, #777); font-style: italic; }
.rj-code [data-kind='word'], .rj-code [data-kind='tag'] { color: color-mix(in oklab, var(--primary, #1f5fe0) 88%, var(--foreground, #000)); }
.rj-code [data-kind='text'], .rj-code [data-kind='number'] { color: color-mix(in oklab, var(--primary, #1f5fe0) 42%, var(--foreground, #000)); }
.rj-code [data-kind='call'] { font-weight: 600; }
.rj-code-foot { display: flex; align-items: center; gap: 16px; min-height: 84px; padding: 14px 12px 14px 18px; box-sizing: border-box; border-top: 1px solid var(--border, #8886); }
.rj-code-foot > div:first-child { flex: 1; animation: rj-code-in 0.4s; }
.rj-code-foot strong { font-weight: 600; }
.rj-code-foot p { margin: 3px 0 0; font-size: 0.93em; line-height: 1.45; color: var(--muted-foreground, #777); text-wrap: pretty; }
.rj-code-go { display: flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
.rj-code button { display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: var(--radius, 10px); background: color-mix(in srgb, currentColor 9%, transparent); color: inherit; cursor: pointer; transition: background-color 0.2s, opacity 0.2s, scale 0.15s; }
.rj-code button:hover:enabled { background: color-mix(in srgb, currentColor 17%, transparent); }
.rj-code button:active:enabled { scale: 0.94; }
.rj-code button:disabled { opacity: 0.35; cursor: default; }
.rj-code button:last-child:enabled { background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); }
.rj-code-go span { min-width: 42px; text-align: center; font-size: 0.9em; color: var(--muted-foreground, #777); }
.rj-code svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rj-code :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; }
@keyframes rj-code-in { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) { .rj-code *, .rj-code *::before { transition: none !important; animation: none !important; } }
`;
