'use client';

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface TearSlipNote {
  id: string;
  title: string;
  body?: ReactNode;
  /** Text on the stub, such as 'Undo'. Leave it out for a slip with no stub. */
  action?: string;
  tone?: 'plain' | 'good' | 'bad';
  /** Seconds on screen, when this slip needs its own time. 0 keeps it until it is closed. */
  duration?: number;
}

export interface TearSlipProps extends Omit<ComponentProps<'section'>, 'children'> {
  /** Slips to show, oldest first. Add one to print it, and remove it when onClose is called. */
  notes: readonly TearSlipNote[];
  /** Someone tore off the stub. onClose is called right after. */
  onAction?: (note: TearSlipNote) => void;
  /** The slip is done: torn, closed or out of time. */
  onClose: (note: TearSlipNote) => void;
  /** Seconds a slip stays. The stub comes loose as they run out. 0 keeps every slip until it is closed. */
  duration?: number;
  place?: 'top-left' | 'top' | 'top-right' | 'bottom-left' | 'bottom' | 'bottom-right';
  /** Stays in the page instead of floating over it. */
  inline?: boolean;
  /** How far the stub hangs loose before it falls, in degrees. */
  hang?: number;
  labels?: { region: string; close: string };
}

type Shown = { note: TearSlipNote; out: '' | 'torn' | 'gone' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Notifications printed on paper slips. The stub tears off to undo, and works itself loose as time runs out. */
export default function TearSlip({
  notes,
  onAction,
  onClose,
  duration = 6,
  place = 'bottom-right',
  inline = false,
  hang = 7,
  labels = { region: 'Notifications', close: 'Close' },
  style,
  ...rest
}: TearSlipProps) {
  const [shown, setShown] = useState<readonly Shown[]>(() => notes.map(note => ({ note, out: '' })));
  const [over, setOver] = useState(false);
  const [inside, setInside] = useState(false);
  const root = useRef<HTMLElement>(null);

  // Slips the owner removed stay a moment longer, so they can leave properly.
  const changed = notes.some(note => {
    const match = shown.find(s => s.note.id === note.id);
    return !match || (!match.out && match.note !== note);
  }) || shown.some(s => !s.out && !notes.some(note => note.id === s.note.id));
  if (changed) {
    setShown([
      ...shown.map(s => {
        const note = notes.find(n => n.id === s.note.id);
        return s.out ? s : note ? { note, out: '' as const } : { ...s, out: 'gone' as const };
      }),
      ...notes.filter(note => !shown.some(s => s.note.id === note.id)).map(note => ({ note, out: '' as const }))
    ]);
  }

  const leave = (note: TearSlipNote, out: 'torn' | 'gone') => {
    // The button being pressed is about to go, so focus moves to the list instead of getting lost.
    if (root.current?.contains(document.activeElement)) root.current.focus({ preventScroll: true });
    setShown(list => list.map(s => (s.note.id === note.id ? { ...s, out } : s)));
    if (out === 'torn') onAction?.(note);
    onClose(note);
  };

  const side = place.split('-').pop();
  const edge = place.startsWith('top') ? 'top' : 'bottom';
  const float: CSSProperties = inline
    ? { position: 'relative', width: '100%' }
    : {
        position: 'fixed',
        zIndex: 60,
        [edge]: 16,
        width: 'min(390px, calc(100vw - 32px))',
        ...(side === 'left' ? { left: 16 } : side === 'right' ? { right: 16 } : { left: '50%', translate: '-50% 0' })
      };

  return (
    <section
      {...rest}
      ref={root}
      aria-label={labels.region}
      tabIndex={-1}
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      onFocus={event => setInside(event.target !== event.currentTarget)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInside(false); }}
      style={{ outline: 'none', textAlign: 'left', ...float, ...style }}
    >
      <ol aria-live="polite" style={{ display: 'flex', flexDirection: edge === 'top' ? 'column-reverse' : 'column', margin: 0, padding: 0, listStyle: 'none' }}>
        {shown.map(({ note, out }) => (
          <Slip
            key={note.id}
            note={note}
            out={out}
            paused={over || inside}
            seconds={note.duration ?? duration}
            hang={hang}
            close={labels.close}
            from={edge === 'top' ? -1 : 1}
            onLeave={reason => leave(note, reason)}
            onGone={() => setShown(list => list.filter(s => s.note.id !== note.id))}
          />
        ))}
      </ol>
    </section>
  );
}

interface SlipProps {
  note: TearSlipNote;
  out: Shown['out'];
  paused: boolean;
  seconds: number;
  hang: number;
  close: string;
  from: number;
  onLeave: (out: 'torn' | 'gone') => void;
  onGone: () => void;
}

// Half a round hole every 10 pixels. Side by side, the two edges make one row of holes.
const holes = (side: 'left' | 'right') => `radial-gradient(circle at ${side === 'left' ? '0' : '100%'} 50%, transparent 2.6px, #000 3.1px) 0 0 / 100% 10px`;

function Slip({ note, out, paused, seconds, hang, close, from, onLeave, onGone }: SlipProps) {
  const root = useRef<HTMLLIElement>(null);
  const stub = useRef<HTMLButtonElement>(null);
  const clock = useRef({ left: seconds * 1000, since: 0 });
  const pull = useRef({ from: 0, x: 0, held: false });
  const latest = useRef({ onLeave, onGone });
  useEffect(() => { latest.current = { onLeave, onGone }; });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    if (!stub.current || out) return false;
    const c = clock.current;
    const left = c.left - (c.since ? performance.now() - c.since : 0);
    const loose = seconds > 0 && !still ? Math.min(1, Math.max(0, 1 - left / (seconds * 1000))) : 0;
    const p = pull.current;
    if (!p.held) p.x *= still ? 0 : Math.exp(-delta * 14);
    const x = Math.max(0, p.x);
    stub.current.style.transform = `translateX(${x * 0.5}px) rotate(${loose ** 1.6 * hang + Math.min(x, 60) * 0.16}deg)`;
    return seconds > 0 || p.x > 0.2;
  });

  useEffect(() => {
    if (paused || out || !(seconds > 0)) return;
    const c = clock.current;
    c.since = performance.now();
    const timer = setTimeout(() => latest.current.onLeave('gone'), Math.max(0, c.left));
    return () => {
      clearTimeout(timer);
      c.left -= performance.now() - c.since;
      c.since = 0;
    };
  }, [paused, out, seconds]);

  useEffect(() => {
    const element = root.current!;
    if (calm()) return;
    // The slip feeds out in short steps, like paper from a printer.
    element.animate([{ height: '0px', opacity: 0 }, { height: `${element.offsetHeight}px`, opacity: 1 }], { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    element.firstElementChild!.animate([{ transform: `translateY(${from * 70}%)` }, { transform: 'none' }], { duration: 460, easing: 'steps(9, end)' });
  }, [from]);

  useEffect(() => {
    if (!out) return;
    const element = root.current!;
    if (calm()) return latest.current.onGone();
    const falling = stub.current;
    if (falling) {
      const now = falling.style.transform || 'none';
      falling.animate(
        [{ transform: now, opacity: 1, easing: 'ease-out' }, { transform: 'translate(20px, -10px) rotate(16deg)', opacity: 1, offset: 0.28, easing: 'ease-in' }, { transform: 'translate(54px, 150px) rotate(64deg)', opacity: 0 }],
        { duration: 640, fill: 'forwards' }
      );
    }
    const end = element.animate(
      [{ height: `${element.offsetHeight}px`, opacity: 1 }, { height: `${element.offsetHeight}px`, opacity: 0, offset: 0.5 }, { height: '0px', opacity: 0 }],
      { duration: 380, delay: falling ? 330 : 0, easing: 'ease-in-out', fill: 'forwards' }
    );
    end.onfinish = () => latest.current.onGone();
    return () => end.cancel();
  }, [out]);

  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = { from: event.clientX, x: 0, held: true };
  };
  const drag = (event: PointerEvent) => {
    if (!pull.current.held) return;
    pull.current.x = event.clientX - pull.current.from;
    wake();
  };
  const drop = () => {
    pull.current.held = false;
    wake();
  };

  const paper: CSSProperties = { background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)' };
  const round = 'var(--radius, 10px)';
  const bad = '#e5484d';
  return (
    <li ref={root} inert={out !== ''} style={{ paddingTop: 10, overflow: 'visible' }}>
      <div style={{ display: 'flex', filter: 'drop-shadow(0 6px 14px rgb(0 0 0 / 0.22))' }}>
        <div style={{ ...paper, display: 'flex', alignItems: 'flex-start', gap: 11, flex: 1, minWidth: 0, padding: '13px 8px 13px 16px', borderRadius: note.action ? `${round} 0 0 ${round}` : round, mask: note.action ? holes('right') : undefined }}>
          {note.tone && note.tone !== 'plain' && (
            <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke={note.tone === 'bad' ? bad : 'var(--primary, #4f8dff)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 3 }}>
              <circle cx="9" cy="9" r="7.6" />
              <path d={note.tone === 'bad' ? 'M9 5v4.6M9 12.7v.1' : 'M5.6 9.4l2.3 2.3 4.5-5'} />
            </svg>
          )}
          <div style={{ flex: 1, minWidth: 0, lineHeight: 1.45 }}>
            <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{note.title}</div>
            {note.body && <div style={{ color: 'var(--muted-foreground, #777)', fontSize: 14 }}>{note.body}</div>}
          </div>
          <button type="button" aria-label={close} onClick={() => onLeave('gone')} style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 28, height: 28, margin: '-2px 0', padding: 0, border: 0, borderRadius: `calc(${round} * 0.6)`, background: 'none', color: 'var(--muted-foreground, #777)', cursor: 'pointer' }}>
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
          </button>
        </div>
        {note.action && (
          <button
            ref={stub}
            type="button"
            onClick={() => onLeave('torn')}
            onPointerDown={grab}
            onPointerMove={drag}
            onPointerUp={drop}
            onPointerCancel={drop}
            style={{ ...paper, flex: 'none', minWidth: 78, padding: '0 18px', border: 0, borderRadius: `0 ${round} ${round} 0`, mask: holes('left'), color: 'var(--primary, #4f8dff)', font: 'inherit', fontWeight: 600, transformOrigin: '0 100%', outlineOffset: -5, touchAction: 'pan-y', cursor: 'grab' }}
          >
            {note.action}
          </button>
        )}
      </div>
    </li>
  );
}
