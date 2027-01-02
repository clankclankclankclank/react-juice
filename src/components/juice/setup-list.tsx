'use client';

import { useId, useState, type CSSProperties } from 'react';

export interface SetupTask { id: string; title: string; text?: string; /** Label of the button that starts the task. */ action?: string }

export interface SetupListProps {
  title?: string;
  tasks: readonly SetupTask[];
  /** Ids of finished tasks. */
  done?: readonly string[];
  defaultDone?: readonly string[];
  onDoneChange?: (done: string[]) => void;
  /** Runs when a task's button is pressed. Without it, the button finishes the task. */
  onAction?: (id: string) => void;
  /** Title once everything is finished. */
  finished?: string;
  /** How long a task takes to open, in milliseconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}

/** First steps for a new account. Finish one and the next opens by itself; finish them all and the list folds up. */
export default function SetupList({ title = 'Get set up', tasks, done, defaultDone = [], onDoneChange, onAction, finished = 'You’re all set', duration = 420, className, style }: SetupListProps) {
  const [inner, setInner] = useState(defaultDone);
  const ready = (done ?? inner).filter(id => tasks.some(task => task.id === id));
  const next = tasks.find(task => !ready.includes(task.id))?.id ?? null;
  const all = tasks.length > 0 && next === null;
  const [picked, setPicked] = useState<{ id: string | null; for: string | null }>();
  const [folded, setFolded] = useState(false);
  const id = useId();
  // What someone opened by hand stays open until the next task is finished.
  const open = picked && picked.for === next ? picked.id : next;
  const shut = folded || all;

  function toggle(task: string) {
    const change = ready.includes(task) ? ready.filter(one => one !== task) : [...ready, task];
    setInner(change);
    setFolded(false);
    onDoneChange?.(change);
  }

  return (
    <section aria-labelledby={id} className={`rj-setup ${className ?? ''}`} data-shut={shut} data-all={all} style={{ '--time': `${duration}ms`, '--share': tasks.length ? ready.length / tasks.length : 0, ...style } as CSSProperties}>
      <style>{styles}</style>
      <button type="button" className="rj-setup-head" aria-expanded={!shut} disabled={all} onClick={() => setFolded(!folded)}>
        <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden>
          <circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" pathLength="1" className="rj-setup-ring" /><path pathLength="1" d="m11.5 18.5 4.5 4.4 8.5-9.3" />
        </svg>
        <span><strong id={id}>{all ? finished : title}</strong><small role="status">{ready.length} of {tasks.length} done</small></span>
        {!all && <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden className="rj-setup-arrow"><path d="M4 6.2 8 10l4-3.8" /></svg>}
      </button>
      <div className="rj-setup-fold" inert={shut}>
        <ol>
          {tasks.map(task => {
            const ok = ready.includes(task.id);
            const on = open === task.id;
            return (
              <li key={task.id} data-done={ok} data-open={on}>
                <button type="button" role="checkbox" aria-checked={ok} aria-label={task.title} className="rj-setup-check" onClick={() => toggle(task.id)}>
                  <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden><circle cx="11" cy="11" r="9.5" /><path pathLength="1" d="m6.8 11.4 3 2.9 5.4-6.1" /></svg>
                </button>
                <div>
                  <button type="button" className="rj-setup-title" aria-expanded={on} onClick={() => setPicked({ id: on ? null : task.id, for: next })}><span>{task.title}</span></button>
                  <div className="rj-setup-more" inert={!on}>
                    <div>
                      {task.text && <p>{task.text}</p>}
                      {task.action && !ok && <button type="button" onClick={() => onAction ? onAction(task.id) : toggle(task.id)}>{task.action}</button>}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

const styles = `
.rj-setup { width: 100%; max-width: 420px; box-sizing: border-box; overflow: hidden; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 6px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); }
.rj-setup button { font: inherit; color: inherit; border: 0; background: none; text-align: left; cursor: pointer; }
.rj-setup :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; border-radius: 8px; }
.rj-setup svg { flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.rj-setup-head { display: flex; align-items: center; gap: 13px; width: 100%; padding: 15px 18px; }
.rj-setup-head:disabled { cursor: default; }
.rj-setup-head span { flex: 1; display: grid; gap: 1px; }
.rj-setup-head strong { font-weight: 600; }
.rj-setup-head small { font-size: 0.87em; color: var(--muted-foreground, #777); font-variant-numeric: tabular-nums; }
.rj-setup-head circle { stroke-width: 4; stroke: color-mix(in srgb, currentColor 12%, transparent); }
.rj-setup-head .rj-setup-ring { stroke: var(--primary, #1f5fe0); stroke-dasharray: var(--share) 1.1; transform: rotate(-90deg); transform-origin: center; opacity: min(1, var(--share) * 99); transition: stroke-dasharray 0.7s cubic-bezier(0.3, 1.1, 0.35, 1), fill 0.3s 0.3s; }
.rj-setup-head path { stroke-dasharray: 1; stroke-dashoffset: 1; stroke: var(--primary-foreground, #fff); stroke-width: 3; opacity: 0; }
.rj-setup-head .rj-setup-arrow path { stroke: currentColor; stroke-width: 1.7; stroke-dasharray: none; opacity: 1; }
.rj-setup-arrow { transition: rotate 0.3s; rotate: 180deg; }
.rj-setup[data-shut='true'] .rj-setup-arrow { rotate: 0deg; }
.rj-setup[data-all='true'] .rj-setup-ring { fill: var(--primary, #1f5fe0); }
.rj-setup[data-all='true'] .rj-setup-head path { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.4s 0.5s ease-out, opacity 0s 0.5s; }
.rj-setup-fold, .rj-setup-more { display: grid; grid-template-rows: 1fr; transition: grid-template-rows var(--time) cubic-bezier(0.3, 1, 0.35, 1); }
.rj-setup[data-shut='true'] .rj-setup-fold { grid-template-rows: 0fr; }
.rj-setup[data-all='true'] .rj-setup-fold { transition-delay: 0.45s; }
.rj-setup ol { min-height: 0; overflow: hidden; margin: 0; padding: 0; list-style: none; }
.rj-setup li { display: flex; gap: 4px; padding: 0 18px 0 13px; border-top: 1px solid var(--border, #8886); transition: background-color 0.3s; }
.rj-setup li > div { flex: 1; min-width: 0; }
.rj-setup li[data-open='true'] { background: color-mix(in srgb, currentColor 4%, transparent); }
.rj-setup-check { align-self: flex-start; display: grid; place-items: center; width: 46px; height: 48px; padding: 0; }
.rj-setup-check circle { stroke: color-mix(in srgb, currentColor 40%, transparent); transform-origin: center; transition: fill 0.2s, stroke 0.2s, transform 0.4s cubic-bezier(0.3, 2.2, 0.5, 1); }
.rj-setup-check:hover circle { stroke: var(--primary, #1f5fe0); }
.rj-setup-check path { stroke: var(--primary-foreground, #fff); stroke-width: 2.3; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; }
.rj-setup-check[aria-checked='true'] circle { fill: var(--primary, #1f5fe0); stroke: var(--primary, #1f5fe0); transform: scale(1.06); }
.rj-setup-check[aria-checked='true'] path { opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.3s 0.08s ease-out; }
.rj-setup .rj-setup-title { width: 100%; min-height: 48px; padding: 0; font-weight: 500; }
.rj-setup-title span { background: linear-gradient(currentColor 0 0) no-repeat 0 54% / 0 1.5px; transition: background-size 0.45s cubic-bezier(0.3, 0.8, 0.3, 1), color 0.3s; }
.rj-setup li[data-done='true'] .rj-setup-title span { background-size: 100% 1.5px; color: var(--muted-foreground, #777); }
.rj-setup-more { grid-template-rows: 0fr; }
.rj-setup li[data-open='true'] .rj-setup-more { grid-template-rows: 1fr; }
.rj-setup-more > div { min-height: 0; overflow: hidden; }
.rj-setup p { margin: -4px 0 14px; font-size: 0.94em; line-height: 1.5; color: var(--muted-foreground, #777); text-wrap: pretty; }
.rj-setup-more button { height: 38px; margin-bottom: 16px; padding: 0 15px; border-radius: var(--radius, 10px) !important; font-weight: 600; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); }
@media (prefers-reduced-motion: reduce) { .rj-setup * { transition: none !important; } }
`;
