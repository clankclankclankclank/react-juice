'use client';

import { useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface NeedleDropProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Address of the audio file. */
  src: string;
  title: string;
  artist?: string;
  /** Square picture for the label of the record. */
  cover?: string;
  /** Starts at once. Browsers only allow this together with muted. */
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  onEnded?: () => void;
  /** Turns of the record each minute. */
  rpm?: number;
  /** Seconds the motor takes to get up to speed. The pitch follows it, as on a real turntable. */
  motor?: number;
  /** Color of the record. */
  vinyl?: string;
  labels?: { play: string; pause: string; seek: string };
}

// The deck is drawn on a 230 by 200 grid. The arm turns around PIVOT, and its needle reaches ARM away.
const [CENTER, PIVOT] = [{ x: 96, y: 100 }, { x: 204, y: 36 }];
const APART = Math.hypot(PIVOT.x - CENTER.x, PIVOT.y - CENTER.y);
const ARM = 120;
const [OUTER, INNER, REST] = [79, 38, 62];
const toward = (Math.atan2(CENTER.y - PIVOT.y, CENTER.x - PIVOT.x) * 180) / Math.PI;
/** Degrees between the arm and the middle of the record while the needle is this far from the middle. */
const swing = (radius: number) => (Math.acos((ARM ** 2 + APART ** 2 - radius ** 2) / (2 * ARM * APART)) * 180) / Math.PI;
const reach = (degrees: number) => Math.sqrt(ARM ** 2 + APART ** 2 - 2 * ARM * APART * Math.cos((degrees * Math.PI) / 180));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** An audio player with a record on it. Pick up the arm and put the needle down where you want to listen. */
export default function NeedleDrop({ src, title, artist, cover, autoPlay = false, muted = false, loop = false, onEnded, rpm = 33, motor = 0.7, vinyl = '#17161a', labels = { play: 'Play', pause: 'Pause', seek: 'Position' }, style, ...rest }: NeedleDropProps) {
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const deck = useRef<SVGSVGElement>(null);
  const record = useRef<SVGGElement>(null);
  const arm = useRef<SVGGElement>(null);
  const [playing, setPlaying] = useState(autoPlay);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [focused, setFocused] = useState(false);
  const state = useRef({ turn: 0, power: 0, angle: REST, lift: 0, held: null as number | null, frame: 0 });

  useEffect(() => {
    const player = audio.current!;
    if (!playing) return;
    player.play().catch(() => setPlaying(false));
  }, [playing, src]);

  const wake = useOnscreenFrame(root, (now, delta, still) => {
    const s = state.current;
    const player = audio.current!;
    s.frame = performance.now();
    s.power = still ? Number(playing) : Math.max(0, Math.min(1, s.power + ((playing ? 1 : -1) * delta) / Math.max(0.05, motor)));
    // The sound slows down with the record, then stops.
    if (!player.paused) {
      player.preservesPitch = false;
      player.playbackRate = Math.max(0.3, s.power);
      if (!playing && s.power < 0.25) player.pause();
    }
    if (!still) s.turn = (s.turn + s.power * rpm * 6 * delta) % 360;
    const share = player.duration ? player.currentTime / player.duration : 0;
    const goal = s.held ?? (playing || player.currentTime > 0 ? swing(OUTER + (INNER - OUTER) * share) : REST);
    s.angle += (goal - s.angle) * (still ? 1 : 1 - Math.exp(-delta * (s.held === null ? 7 : 30)));
    const raised = s.held !== null || Math.abs(goal - s.angle) > 1.2 ? 1 : 0;
    s.lift += (raised - s.lift) * (still ? 1 : 1 - Math.exp(-delta * 12));
    // The needle rides the slight warp of the record.
    const warp = still ? 0 : Math.sin(now * rpm * 0.105) * 0.22 * s.power;
    record.current!.style.transform = `rotate(${s.turn}deg)`;
    arm.current!.style.transform = `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${toward - 90 - s.angle + warp}deg) scale(${1 + s.lift * 0.035})`;
    arm.current!.style.filter = `drop-shadow(${1 + s.lift * 5}px ${2 + s.lift * 8}px ${1.5 + s.lift * 3}px #0008)`;
    return playing || s.power > 0 || s.held !== null || Math.abs(goal - s.angle) > 0.05 || s.lift > 0.01;
  });

  const seek = (share: number) => {
    const player = audio.current!;
    if (!Number.isFinite(player.duration)) return;
    player.currentTime = Math.max(0, Math.min(0.999, share)) * player.duration;
    setTime(player.currentTime);
    wake();
  };
  const turnTo = (event: PointerEvent) => {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(deck.current!.getScreenCTM()!.inverse());
    const angle = (Math.atan2(at.y - PIVOT.y, at.x - PIVOT.x) * 180) / Math.PI;
    state.current.held = Math.max(swing(INNER), Math.min(REST + 3, toward - angle));
    wake();
  };
  const land = () => {
    const s = state.current;
    if (s.held === null) return;
    const radius = reach(s.held);
    s.held = null;
    // Put down beside the record, the arm goes back to its rest and the music stops.
    if (radius > OUTER + 9) {
      setPlaying(false);
      seek(0);
    } else {
      seek((OUTER - radius) / (OUTER - INNER));
      setPlaying(true);
    }
    wake();
  };

  return (
    <div {...rest} ref={root} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '18px 24px', width: '100%', maxWidth: 520, padding: 20, borderRadius: 'calc(var(--radius, 10px) * 1.6)', background: 'var(--card, #f3f1ee)', color: 'var(--card-foreground, inherit)', textAlign: 'left', ...style }}>
      <audio
        ref={audio}
        src={src}
        muted={muted}
        loop={loop}
        preload="metadata"
        onLoadedMetadata={event => setLength(event.currentTarget.duration)}
        onDurationChange={event => setLength(event.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onTimeUpdate={event => {
          const player = event.currentTarget;
          setTime(player.currentTime);
          // Off screen no frames run, so the motor has to catch up here.
          if (performance.now() - state.current.frame < 400) return;
          if (playing) player.playbackRate = state.current.power = 1;
          else player.pause();
        }}
        onPause={event => !event.currentTarget.ended && playing && setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          audio.current!.currentTime = 0;
          setTime(0);
          onEnded?.();
        }}
      />
      <svg ref={deck} aria-hidden viewBox="0 0 230 200" style={{ flex: '1 1 210px', minWidth: 0, maxWidth: 250, overflow: 'visible', touchAction: 'none' }}>
        <circle cx={CENTER.x} cy={CENTER.y} r="94" fill="color-mix(in srgb, var(--card, #f3f1ee), var(--foreground, #111) 9%)" />
        <g transform={`translate(${CENTER.x} ${CENTER.y})`} onClick={() => setPlaying(!playing)} style={{ cursor: 'pointer' }}>
          <circle r="88" fill={vinyl} />
          <g ref={record}>
            {[82, 76, 71, 65, 60, 54, 49, 44].map((r, i) => <circle key={r} r={r} fill="none" stroke="#fff" strokeOpacity={i % 3 ? 0.07 : 0.15} strokeWidth={i % 3 ? 1 : 1.6} strokeDasharray={i % 2 ? undefined : `${r * 4.4} ${r * 1.88}`} />)}
            <circle r="32" fill="var(--primary, #ff5a3d)" />
            {cover ? (
              <image href={cover} x="-32" y="-32" width="64" height="64" preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle(32px at 32px 32px)' }} />
            ) : (
              <g fill="none" stroke="var(--primary-foreground, #fff)" strokeWidth="3" strokeLinecap="round">
                <path d="M-14 -17H14" />
                <path d="M-9 -10H9" strokeOpacity="0.55" />
                <path d="M-22 6A23 23 0 0 0 22 6" strokeOpacity="0.35" />
              </g>
            )}
            <circle r="3.4" fill="var(--card, #f3f1ee)" />
          </g>
          {/* The light on the grooves stays where it is while the record turns. */}
          <g fill="#fff" fillOpacity="0.1" style={{ pointerEvents: 'none' }}>
            {[-52, 128].map(turn => <path key={turn} d="M33 -7L86 -17A88 88 0 0 1 86 17L33 7A33 33 0 0 0 33 -7Z" transform={`rotate(${turn})`} />)}
            {[-34, 146].map(turn => <path key={turn} d="M33 -3L87 -7A88 88 0 0 1 87 7L33 3Z" transform={`rotate(${turn})`} fillOpacity="0.07" />)}
          </g>
        </g>
        <circle cx={PIVOT.x} cy={PIVOT.y} r="17" fill="color-mix(in srgb, var(--card, #f3f1ee), var(--foreground, #111) 20%)" />
        <g
          ref={arm}
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId);
            turnTo(event);
          }}
          onPointerMove={event => state.current.held !== null && turnTo(event)}
          onPointerUp={land}
          onPointerCancel={() => {
            state.current.held = null;
            wake();
          }}
          style={{ transform: `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${toward - 90 - REST}deg)`, cursor: 'grab' }}
        >
          <path d="M0 -20V104" stroke="#0000" strokeWidth="30" />
          <rect x="-7" y="-29" width="14" height="17" rx="4" fill="#8d9299" />
          <path d="M0 -14V82Q0 92 -3 99" fill="none" stroke="#d6dade" strokeWidth="5" strokeLinecap="round" />
          <path d="M-1.3 -12V80" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
          <circle r="8.5" fill="#c3c8cd" />
          <circle r="3.5" fill="#6d737a" />
          <g transform="translate(-3.5 99) rotate(14)">
            <rect x="-6.5" y="-3" width="13" height="25" rx="3.5" fill="var(--primary, #ff5a3d)" />
            <path d="M6 6H12" stroke="#d6dade" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </g>
      </svg>
      <div style={{ flex: '1 1 190px', minWidth: 0 }}>
        <strong style={{ display: 'block', fontSize: 21, fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.02em' }}>{title}</strong>
        {artist && <span style={{ color: 'var(--muted-foreground, #777)' }}>{artist}</span>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 20 }}>
          <button type="button" aria-label={playing ? labels.pause : labels.play} onClick={() => setPlaying(!playing)} style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 48, height: 48, padding: 0, border: 0, borderRadius: '50%', background: 'var(--primary, #ff5a3d)', color: 'var(--primary-foreground, #fff)', cursor: 'pointer' }}>
            <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="currentColor">{playing ? <path d="M4.5 3H8V17H4.5ZM12 3H15.5V17H12Z" /> : <path d="M5.5 2.8V17.2L17 10Z" />}</svg>
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ position: 'relative', height: 20, borderRadius: 6, outline: focused ? '2px solid var(--ring, var(--primary, #ff5a3d))' : 'none' }}>
              <span aria-hidden style={{ position: 'absolute', inset: '8px 0', borderRadius: 4, background: `linear-gradient(90deg, var(--primary, #ff5a3d) ${length ? (time / length) * 100 : 0}%, color-mix(in srgb, var(--foreground, #111) 18%, transparent) 0)` }} />
              <input
                type="range"
                min={0}
                max={1000}
                aria-label={labels.seek}
                aria-valuetext={`${clock(time)} / ${clock(length)}`}
                value={length ? Math.round((time / length) * 1000) : 0}
                onChange={event => seek(event.currentTarget.valueAsNumber / 1000)}
                onFocus={event => setFocused(event.currentTarget.matches(':focus-visible'))}
                onBlur={() => setFocused(false)}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'pointer' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted-foreground, #777)', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}><span>{clock(time)}</span><span>{clock(length)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
