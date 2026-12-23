'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface PullCordProps {
  /** Name read out by screen readers. */
  label: string;
  /** Whether it is on, when you control it. */
  on?: boolean;
  /** Starting state, when you don't. */
  defaultOn?: boolean;
  onChange?: (on: boolean) => void;
  /** Length of the cord in pixels. */
  length?: number;
  /** How far to pull before it clicks, in pixels. */
  pull?: number;
  /** How long the cord keeps swinging. 1 is the default. */
  swing?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const WIDTH = 72;
const KNOB = 26;
/** The cord gives a little and then resists, so it never feels like dragging a loose object. */
const stretch = (dy: number) => (dy > 0 ? 62 * Math.tanh(dy / 80) : 14 * Math.tanh(dy / 60));

/** A light switch on a beaded cord. Pull it down until it clicks, or just press it. */
export default function PullCord({
  label,
  on,
  defaultOn = false,
  onChange,
  length = 110,
  pull = 26,
  swing = 1,
  disabled = false,
  className,
  style
}: PullCordProps) {
  const [inner, setInner] = useState(defaultOn);
  const lit = on ?? inner;
  const root = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  // The knob sits at x, y. The belly is the middle of the cord, which lags a little behind.
  const body = useRef({ x: 0, y: length, vx: 0, vy: 0, belly: 0, bellySpeed: 0 });
  const hand = useRef<null | { x: number; y: number; fromX: number; fromY: number; clicked: boolean; moved: boolean }>(null);
  const skipClick = useRef(false);

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    if (!cord.current || !knob.current) return false;
    const b = body.current;
    const h = hand.current;
    if (still && !h) Object.assign(b, { x: 0, y: length, vx: 0, vy: 0, belly: 0, bellySpeed: 0 });
    const steps = Math.max(1, Math.ceil(delta / 0.004));
    const dt = delta / steps;
    for (let i = 0; i < steps; i++) {
      if (h) {
        const dx = h.x - h.fromX;
        const dy = h.y - h.fromY;
        const goalX = 46 * Math.tanh(dx / 90);
        const goalY = length + stretch(dy);
        b.vx += ((goalX - b.x) * 1400 - b.vx * 62) * dt;
        b.vy += ((goalY - b.y) * 1400 - b.vy * 62) * dt;
      } else {
        const loss = 1.5 / Math.max(swing, 0.1);
        b.vx += (-b.x * (9000 / length) - b.vx * loss) * dt;
        b.vy += ((length - Math.abs(b.x) * 0.12 - b.y) * 620 - b.vy * 11) * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.bellySpeed += ((b.x * 0.5 - b.belly) * 320 - b.bellySpeed * 7) * dt;
      b.belly += b.bellySpeed * dt;
    }
    if (h && !h.clicked && b.y - length > pull) {
      h.clicked = true;
      b.vy -= 160;
      flip();
    }
    const middle = WIDTH / 2;
    // A slack cord bows sideways when it recoils above its resting length.
    const slack = Math.max(0, length - b.y) * 0.5;
    cord.current.setAttribute('d', `M${middle} 0Q${middle + b.belly + slack + (b.belly - b.x * 0.5) * 1.2} ${b.y * 0.55} ${middle + b.x} ${b.y}`);
    knob.current.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${(-Math.atan2(b.x - b.belly * 0.6, b.y) * 0.9).toFixed(4)}rad)`;
    return !!h || Math.abs(b.x) > 0.06 || Math.abs(b.vx) > 0.8 || Math.abs(b.y - length) > 0.06 || Math.abs(b.vy) > 0.8 || Math.abs(b.belly) > 0.06;
  });

  const flip = () => {
    setInner(!lit);
    onChange?.(!lit);
  };
  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    if (disabled || event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { x: event.clientX, y: event.clientY, fromX: event.clientX, fromY: event.clientY, clicked: false, moved: false };
    skipClick.current = false;
    wake();
  };
  const drag = (event: PointerEvent) => {
    const h = hand.current;
    if (!h) return;
    h.x = event.clientX;
    h.y = event.clientY;
    if (Math.hypot(h.x - h.fromX, h.y - h.fromY) > 5) h.moved = true;
    wake();
  };
  const release = () => {
    // Letting go after a drag still fires a click, which must not flip the switch again.
    const h = hand.current;
    skipClick.current = !!h?.moved;
    // A quick tug can be over before the cord has caught up with the hand.
    if (h && !h.clicked && stretch(h.y - h.fromY) > pull) {
      body.current.vy += 420;
      flip();
    }
    hand.current = null;
    wake();
  };

  return (
    <div ref={root} className={className} style={{ position: 'relative', width: WIDTH, height: length + KNOB + 34, opacity: disabled ? 0.5 : 1, ...style }}>
      <svg aria-hidden width={WIDTH} height={length} style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
        <path ref={cord} d={`M${WIDTH / 2} 0V${length}`} fill="none" stroke="var(--muted-foreground, #888)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 6.2" />
      </svg>
      <button
        ref={knob}
        type="button"
        role="switch"
        aria-checked={lit}
        aria-label={label}
        disabled={disabled}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={() => {
          if (skipClick.current) {
            skipClick.current = false;
            return;
          }
          body.current.vy += 520;
          body.current.vx += 70;
          flip();
          wake();
        }}
        style={{
          position: 'absolute',
          left: WIDTH / 2 - KNOB / 2,
          top: -2,
          width: KNOB,
          height: KNOB + 10,
          padding: 0,
          border: 0,
          transform: `translateY(${length}px)`,
          transformOrigin: '50% 0',
          borderRadius: `${KNOB / 2.6}px ${KNOB / 2.6}px ${KNOB / 2}px ${KNOB / 2}px`,
          background: lit
            ? 'linear-gradient(100deg, color-mix(in srgb, var(--primary, #4f8dff), #fff 34%), var(--primary, #4f8dff) 55%, color-mix(in srgb, var(--primary, #4f8dff), #000 22%))'
            : 'linear-gradient(100deg, color-mix(in srgb, var(--muted-foreground, #888), #fff 30%), var(--muted-foreground, #888) 55%, color-mix(in srgb, var(--muted-foreground, #888), #000 26%))',
          boxShadow: lit ? '0 0 22px color-mix(in srgb, var(--primary, #4f8dff) 55%, transparent)' : '0 3px 8px rgb(0 0 0 / 0.22)',
          cursor: disabled ? 'not-allowed' : 'grab',
          touchAction: 'none'
        }}
      />
    </div>
  );
}
