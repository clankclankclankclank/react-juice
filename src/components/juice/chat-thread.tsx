'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';

export interface ChatMessage { id: string; mine?: boolean; text: string; /** Shown under the last message of a group. */ note?: string }

export interface ChatThreadProps {
  messages: readonly ChatMessage[];
  onSend: (text: string) => void;
  /** Shows that the other side is writing. */
  typing?: boolean;
  /** Who you are talking to. */
  name: string;
  placeholder?: string;
  /** Height in pixels. */
  height?: number;
  /** How much a bubble springs when it lands, from 0 to 1. */
  bounce?: number;
  className?: string;
  style?: CSSProperties;
}

/** A chat window. Your words lift out of the text box into a bubble, and the typing dots grow into the reply. */
export default function ChatThread({ messages, onSend, typing = false, name, placeholder = 'Write a message', height = 420, bounce = 0.5, className, style }: ChatThreadProps) {
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const before = useRef({ count: messages.length, typing, dots: { width: 0, height: 0 } });
  const stuck = useRef(true);
  const top = useRef(0);
  const last = messages.at(-1);

  useLayoutEffect(() => {
    const box = log.current!;
    const old = before.current;
    const fresh = messages.length - old.count;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spring = `cubic-bezier(0.25, ${1 + bounce * 0.9}, 0.45, 1)`;
    if (fresh > 0 && last) {
      const bubble = box.querySelector<HTMLElement>('[data-last] > span')!;
      if (last.mine) stuck.current = true;
      else if (!stuck.current) setUnread(count => count + fresh);
      if (stuck.current) box.scrollTop = box.scrollHeight;
      if (!still) {
        const place = bubble.getBoundingClientRect();
        if (last.mine) {
          const from = input.current!.getBoundingClientRect();
          bubble.animate([{ transform: `translate(${from.left - place.left}px, ${from.top - place.top}px)`, zIndex: 3, backgroundColor: 'transparent', color: getComputedStyle(input.current!).color }, { transform: 'none', zIndex: 3 }], { duration: 460, easing: spring });
        } else if (old.typing && old.dots.width) {
          bubble.animate([{ clipPath: `inset(${Math.max(0, place.height - old.dots.height)}px ${Math.max(0, place.width - old.dots.width)}px 0 0 round 18px)` }, { clipPath: 'inset(0 round 18px)' }], { duration: 380, easing: 'cubic-bezier(0.3, 1, 0.35, 1)' });
          bubble.firstElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120, fill: 'backwards' });
        } else bubble.animate([{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: spring });
      }
    } else if (stuck.current) box.scrollTop = box.scrollHeight;
    const dots = box.querySelector<HTMLElement>('.rj-chat-dots');
    before.current = { count: messages.length, typing, dots: dots ? { width: dots.offsetWidth, height: dots.offsetHeight } : old.dots };
  }, [messages, typing]);

  function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    onSend(text);
    input.current?.focus();
  }
  function bottom() {
    stuck.current = true;
    setUnread(0);
    log.current!.scrollTo({ top: log.current!.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  return (
    <section aria-label={`Chat with ${name}`} className={`rj-chat ${className ?? ''}`} style={{ height, ...style }}>
      <style>{styles}</style>
      <div ref={log} role="log" tabIndex={0} aria-label="Messages" className="rj-chat-log" onScroll={event => {
        const box = event.currentTarget;
        // Only scrolling up lets go of the bottom. New messages also move it, and those should be followed.
        if (box.scrollHeight - box.scrollTop - box.clientHeight < 40) stuck.current = true;
        else if (box.scrollTop < top.current) stuck.current = false;
        top.current = box.scrollTop;
        if (stuck.current && unread) setUnread(0);
      }}>
        <div className="rj-chat-space" />
        {messages.map((message, i) => {
          const ends = !messages[i + 1] || !messages[i + 1].mine !== !message.mine;
          const starts = !messages[i - 1] || !messages[i - 1].mine !== !message.mine;
          return (
            <div key={message.id} data-mine={!!message.mine} data-ends={ends} data-starts={starts} data-last={message === last || undefined}>
              <span><span><b>{message.mine ? 'You' : name}: </b>{message.text}</span></span>
              {ends && message.note && <small>{message.note}</small>}
            </div>
          );
        })}
        {typing && <div data-mine="false" data-ends="true" data-starts="true"><span className="rj-chat-dots" role="status" aria-label={`${name} is typing`}><i /><i /><i /></span></div>}
      </div>
      <button type="button" className="rj-chat-jump" data-on={unread > 0} inert={!unread} onClick={bottom}>{unread} new<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden><path d="M6 2v8M2.8 7 6 10.2 9.2 7" /></svg></button>
      <form onSubmit={send}>
        <input ref={input} aria-label={placeholder} placeholder={placeholder} autoComplete="off" value={draft} onChange={event => setDraft(event.target.value)} />
        <button aria-label="Send" disabled={!draft.trim()}><svg viewBox="0 0 16 16" width="17" height="17" aria-hidden><path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" /></svg></button>
      </form>
    </section>
  );
}

const styles = `
.rj-chat { position: relative; display: flex; flex-direction: column; width: 100%; max-width: 400px; box-sizing: border-box; overflow: hidden; border: 1px solid var(--border, #8886); border-radius: calc(var(--radius, 10px) + 10px); background: var(--card, Canvas); color: var(--card-foreground, var(--foreground, CanvasText)); }
.rj-chat-log { position: relative; flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden auto; padding: 16px 16px 72px; scroll-padding-bottom: 72px; overscroll-behavior: contain; scrollbar-width: thin; }
.rj-chat-space { flex: 1; }
.rj-chat-log > div:not(.rj-chat-space) { display: flex; flex-direction: column; align-items: flex-start; flex: none; margin-top: 3px; }
.rj-chat-log > div[data-starts='true'] { margin-top: 12px !important; }
.rj-chat-log > div[data-mine='true'] { align-items: flex-end; }
/* The form lies over the end of the list, so a bubble can rise out of it. */
.rj-chat-log > div > span { position: relative; max-width: 82%; padding: 9px 14px; box-sizing: border-box; border-radius: 18px; line-height: 1.4; overflow-wrap: anywhere; background: color-mix(in srgb, currentColor 11%, transparent); transform-origin: 0 100%; transition: border-radius 0.3s; }
.rj-chat-log > div[data-mine='true'] > span { background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); }
.rj-chat-log > div[data-mine='false'][data-ends='true'] > span { border-bottom-left-radius: 5px; }
.rj-chat-log > div[data-mine='true'][data-ends='true'] > span { border-bottom-right-radius: 5px; }
.rj-chat b { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.rj-chat small { margin: 4px 4px 0; font-size: 12px; color: var(--muted-foreground, #777); }
.rj-chat-log > div > .rj-chat-dots { display: flex; align-items: center; gap: 4px; height: 38px; animation: rj-chat-in 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
.rj-chat-dots i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: 0.35; animation: rj-chat-dot 1.1s infinite; }
.rj-chat-dots i:nth-child(2) { animation-delay: 0.14s; }
.rj-chat-dots i:nth-child(3) { animation-delay: 0.28s; }
.rj-chat button { border: 0; font: inherit; cursor: pointer; }
.rj-chat svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rj-chat-jump { position: absolute; z-index: 2; left: 50%; bottom: 72px; display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 13px; border-radius: 99px; font-weight: 600 !important; font-size: 13px !important; background: var(--foreground, #111); color: var(--background, #fff); opacity: 0; transform: translate(-50%, 14px) scale(0.9); transition: opacity 0.2s, transform 0.35s cubic-bezier(0.3, 1.5, 0.5, 1); }
.rj-chat-jump[data-on='true'] { opacity: 1; transform: translate(-50%, 0); }
.rj-chat form { position: absolute; z-index: 2; inset: auto 10px 10px; isolation: isolate; display: flex; align-items: center; padding: 4px; border-radius: 24px; background: color-mix(in srgb, currentColor 8%, var(--card, Canvas)); transition: box-shadow 0.2s; }
.rj-chat::after { content: ''; position: absolute; z-index: 1; inset: auto 0 0; height: 36px; background: var(--card, Canvas); }
.rj-chat form:focus-within { box-shadow: 0 0 0 2px var(--primary, #1f5fe0); }
.rj-chat input { all: unset; flex: 1; min-width: 0; height: 38px; padding: 0 14px; }
.rj-chat input::placeholder { color: var(--muted-foreground, #777); }
.rj-chat form button { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--primary, #1f5fe0); color: var(--primary-foreground, #fff); transition: scale 0.35s cubic-bezier(0.3, 1.8, 0.5, 1), opacity 0.2s; }
.rj-chat form button:disabled { scale: 0.7; opacity: 0.25; cursor: default; }
.rj-chat :is(button, .rj-chat-log):focus-visible { outline: 2px solid var(--ring, var(--primary, #1f5fe0)); outline-offset: -2px; }
@keyframes rj-chat-in { from { transform: scale(0.4); opacity: 0; } }
@keyframes rj-chat-dot { 30% { opacity: 1; transform: translateY(-4px); } 60% { opacity: 0.35; transform: none; } }
@media (prefers-reduced-motion: reduce) { .rj-chat * { transition: none !important; animation: none !important; } }
`;
