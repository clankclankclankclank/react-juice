'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';

export interface FeedbackPillProps {
  question?: string;
  /** Called with the answer straight away, and again with a note if one is sent. */
  onSend: (answer: { helpful: boolean; note?: string }) => unknown;
  /** What to ask after a yes and after a no. */
  prompts?: { yes: string; no: string };
  thanks?: string;
  /** How long the pill takes to change shape, in milliseconds. */
  duration?: number;
  /** Every text inside, so you can translate it. */
  words?: Partial<typeof WORDS>;
  className?: string;
  style?: CSSProperties;
}

const WORDS = { yes: 'Yes, helpful', no: 'No, not helpful', optional: 'Optional', send: 'Send note', skip: 'Skip' };

/** “Was this helpful?” in a small pill. An answer opens it into a note, and sending folds it up again. */
export default function FeedbackPill({
  question = 'Was this page helpful?', onSend, prompts = { yes: 'What worked well?', no: 'What was missing?' }, thanks = 'Thanks for telling us', duration = 480, words, className, style
}: FeedbackPillProps) {
  const say = { ...WORDS, ...words };
  const [step, setStep] = useState<'ask' | 'note' | 'sent'>('ask');
  const [helpful, setHelpful] = useState(true);
  const [note, setNote] = useState('');
  const [size, setSize] = useState<{ width: number; height: number }>();
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const element = panel.current!;
    const measure = () => setSize({ width: element.offsetWidth, height: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [step]);
  useEffect(() => { if (step === 'note') field.current?.focus({ preventScroll: true }); }, [step]);

  function answer(yes: boolean) {
    setHelpful(yes);
    setStep('note');
    onSend({ helpful: yes });
  }
  function send(event: FormEvent) {
    event.preventDefault();
    if (note.trim()) onSend({ helpful, note: note.trim() });
    setStep('sent');
  }
  const thumb = <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path d="M6.5 9 10 2.8c1.5 0 2.3 1 2 2.4L11.4 8h4.1c1.2 0 2 1 1.7 2.2l-1.3 5.3a2 2 0 0 1-2 1.5H6.5zM6.5 9H3v8h3.5" /></svg>;

  return (
    <div className={`rj-feedback ${className ?? ''}`} data-step={step} style={{ ...size, '--time': `${duration}ms`, ...style } as CSSProperties}>
      <style>{styles}</style>
      <div ref={panel} key={step} className="rj-feedback-panel">
        {step === 'ask' && <>
          <span>{question}</span>
          <button type="button" aria-label={say.yes} onClick={() => answer(true)}>{thumb}</button>
          <button type="button" aria-label={say.no} className="rj-feedback-down" onClick={() => answer(false)}>{thumb}</button>
        </>}
        {step === 'note' && (
          <form onSubmit={send}>
            <label htmlFor={id}>{helpful ? prompts.yes : prompts.no} <small>{say.optional}</small></label>
            <textarea ref={field} id={id} rows={3} value={note} onChange={event => setNote(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form!.requestSubmit(); }} />
            <button>{note.trim() ? say.send : say.skip}</button>
          </form>
        )}
        {step === 'sent' && <span role="status" className="rj-feedback-sent"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path pathLength="1" d="m4 10.6 4 3.9 8-9" /></svg>{thanks}</span>}
      </div>
    </div>
  );
}

const styles = `
.rj-feedback {
  position: relative; box-sizing: content-box; max-width: 100%; overflow: hidden; color: var(--foreground, CanvasText); background: var(--card, Canvas); border: 1px solid var(--border, #8886); border-radius: 26px;
  transition: width var(--time) cubic-bezier(0.3, 1.15, 0.35, 1), height var(--time) cubic-bezier(0.3, 1.15, 0.35, 1), border-radius var(--time);
}
.rj-feedback[data-step='note'] { border-radius: calc(var(--radius, 10px) + 6px); }
.rj-feedback button, .rj-feedback textarea { font: inherit; color: inherit; }
.rj-feedback button { border: 0; cursor: pointer; }
.rj-feedback :focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: 1px; }
.rj-feedback-panel { display: flex; align-items: center; gap: 4px; width: max-content; max-width: 100%; box-sizing: border-box; padding: 6px 8px 6px 20px; line-height: 36px; white-space: nowrap; animation: rj-feedback-in 0.4s backwards; }
.rj-feedback-panel > span { margin-right: 8px; }
.rj-feedback-panel > button { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: none; transition: background-color 0.2s; }
.rj-feedback-panel > button:hover { background: color-mix(in srgb, currentColor 11%, transparent); }
.rj-feedback svg { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; transform-origin: 20% 90%; transition: rotate 0.35s cubic-bezier(0.3, 2, 0.5, 1); }
.rj-feedback-panel > button:hover svg { rotate: -14deg; }
.rj-feedback-down svg { transform: rotate(180deg); transform-origin: center; }
.rj-feedback form { display: grid; gap: 10px; width: 320px; max-width: 100%; margin: 8px 6px 8px -6px; line-height: 1.4; }
.rj-feedback label { display: flex; justify-content: space-between; font-weight: 500; }
.rj-feedback small { font-weight: 400; color: var(--muted-foreground, #777); }
.rj-feedback textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; resize: none; border: 1px solid var(--border, #8886); border-radius: var(--radius, 10px); background: var(--background, Canvas); }
.rj-feedback form button { justify-self: end; height: 38px; padding: 0 16px; border-radius: var(--radius, 10px); font-weight: 600; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); }
.rj-feedback-sent { display: flex; align-items: center; gap: 9px; margin: 0 12px 0 -4px !important; }
.rj-feedback-sent svg { color: var(--primary, #1f5fe0); stroke-width: 2.4; }
.rj-feedback-sent path { stroke-dasharray: 1; animation: rj-feedback-draw 0.4s 0.25s ease-out backwards; }
@keyframes rj-feedback-in { from { opacity: 0; filter: blur(4px); } }
@keyframes rj-feedback-draw { from { stroke-dashoffset: 1; } }
@media (prefers-reduced-motion: reduce) { .rj-feedback, .rj-feedback * { transition: none !important; animation: none !important; } }
`;
