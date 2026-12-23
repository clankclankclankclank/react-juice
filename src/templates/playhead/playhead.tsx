'use client';
import '@fontsource-variable/anybody/wdth.css';
import './playhead.css';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { ABOUT, CLIPS, JOBS, PERSON, type Clip } from './data';
import { SCENES } from './scenes';
import { clamp, ClipContext, ease, FPS, HALF, LENGTH, reduced, STARTS, TOTAL, TransportContext, useProgress, useTransport, type Transport } from './transport';

const two = (value: number) => String(value).padStart(2, '0');
const timecode = (time: number) => {
  const frames = Math.round(time * FPS);
  return `00:${two(Math.floor(frames / FPS / 60))}:${two(Math.floor(frames / FPS) % 60)}:${two(frames % FPS)}`;
};
const clipAt = (time: number) => Math.max(0, STARTS.findLastIndex(start => time >= start));

export default function Playhead() {
  const root = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLElement | null)[]>([]);
  const { transport, speed } = useTransport(root);
  const [current, setCurrent] = useState(0);

  useEffect(
    () =>
      transport.subscribe(time => {
        setCurrent(clipAt(time));
        const half = reduced() ? 0.001 : HALF;
        layers.current.forEach((layer, i) => {
          if (!layer) return;
          const on = time >= STARTS[i] - half && time <= STARTS[i] + CLIPS[i].seconds + half;
          layer.style.visibility = on ? 'visible' : 'hidden';
          if (!on || !i) return;
          const shown = ease(time, STARTS[i] - half, STARTS[i] + half);
          const cut = CLIPS[i].cut;
          layer.style.transform = cut === 'push' ? `translateY(${(1 - shown) * 100}%)` : '';
          layer.style.clipPath =
            shown === 1 || cut === 'push' ? '' : cut === 'iris' ? `circle(${shown * 78}% at 50% 50%)` : `inset(0 0 0 ${(1 - shown) * 100}%)`;
        });
      }),
    [transport]
  );

  useEffect(() => {
    const keys = (event: globalThis.KeyboardEvent) => {
      const at = event.target instanceof Element ? event.target : document.body;
      if (event.metaKey || event.ctrlKey || event.altKey || at.closest('input, textarea')) return;
      const key = event.key.toLowerCase();
      if (key === ' ' && !at.closest('button, a')) transport.shuttle(speed ? 0 : 1);
      else if (key === 'k') transport.shuttle(0);
      else if (key === 'l') transport.shuttle(speed > 0 ? Math.min(4, speed * 2) : 1);
      else if (key === 'j') transport.shuttle(speed < 0 ? Math.max(-4, speed * 2) : -1);
      else return;
      event.preventDefault();
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [transport, speed]);

  return (
    <TransportContext value={transport}>
      <div ref={root} className="ph" style={{ height: `calc(${LENGTH}px + 100svh)` }}>
        <div className="ph-room">
          <main id="main" className="ph-stage" style={{ '--ink': CLIPS[current].ink } as CSSProperties}>
            {CLIPS.map((clip, i) => (
              <ClipContext key={clip.id} value={i}>
                <section
                  ref={node => void (layers.current[i] = node)}
                  className="ph-clip"
                  aria-label={clip.name}
                  style={{ background: clip.stage, color: clip.ink }}
                >
                  {clip.project ? <Project clip={clip} /> : clip.id === 'open' ? <Opening /> : clip.id === 'about' ? <About /> : <Contact />}
                </section>
              </ClipContext>
            ))}
            <header className="ph-top">
              <button type="button" onClick={() => transport.seek(0, true)}>{PERSON.name}</button>
              <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
            </header>
          </main>
          <Timeline transport={transport} speed={speed} current={current} />
        </div>
      </div>
    </TransportContext>
  );
}

/** The name always fills the line. Widening one letter takes the space from the others. */
function Opening() {
  const root = useRef<HTMLHeadingElement>(null);
  const focus = useRef({ at: -1.5, from: 0, pointer: null as number | null });
  const sizes = useRef<{ min: number; more: number }[]>([]);

  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const line = root.current!;
    const letters = [...line.querySelectorAll<HTMLElement>('i')];
    if (!sizes.current.length) return false;
    const f = focus.current;
    const goal = (f.pointer ?? f.from) * letters.length - 0.5;
    f.at = still ? goal : f.at + (goal - f.at) * (1 - Math.exp(-5.5 * dt));
    // On phones the name breaks into words, and each word fills its own line.
    const rows = innerWidth < 720 ? [...line.children].map(word => [...word.querySelectorAll<HTMLElement>('i')]) : [letters];
    let first = 0;
    for (const row of rows) {
      const parts = row.map((_, i) => sizes.current[first + i]);
      const spread = rows.length === 1 ? 1.25 : 0.8;
      const near = row.map((_, i) => Math.exp(-(((first + i - f.at) / spread) ** 2)));
      const least = parts.reduce((sum, part) => sum + part.min, 0);
      const extra = parts.reduce((sum, part) => sum + part.more, 0);
      const size = Math.min((line.clientWidth - (rows.length === 1 ? line.clientWidth * 0.035 : 0)) / (least + extra * (rows.length === 1 ? 0.36 : 0.52)), (line.parentElement!.clientHeight * 0.66) / rows.length);
      const taken = parts.reduce((sum, part, i) => sum + part.more * near[i], 0);
      const base = clamp(((line.clientWidth * (rows.length === 1 ? 0.965 : 1)) / size - least - taken) / Math.max(0.001, extra - taken));
      row.forEach((letter, i) => {
        letter.style.fontSize = `${size}px`;
        letter.style.fontVariationSettings = `"wdth" ${50 + 100 * (base + (1 - base) * near[i])}, "wght" 800`;
      });
      first += row.length;
    }
    return Math.abs(goal - f.at) > 0.002;
  });

  useEffect(() => {
    let live = true;
    document.fonts.load('800 100px "Anybody Variable"').then(() => {
      if (!live || !root.current) return;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:800 100px "Anybody Variable"';
      root.current.append(probe);
      const width = (letter: string, wdth: number) => {
        probe.style.fontVariationSettings = `"wdth" ${wdth}, "wght" 800`;
        probe.textContent = letter;
        return probe.getBoundingClientRect().width / 100;
      };
      sizes.current = [...PERSON.name.replaceAll(' ', '')].map(letter => {
        const min = width(letter, 50);
        return { min, more: width(letter, 150) - min };
      });
      probe.remove();
      root.current.dataset.ready = 'true';
      wake();
    });
    return () => {
      live = false;
    };
  }, [wake]);
  useProgress(p => {
    focus.current.from = 0.08 + p * 0.95;
    wake();
  });

  return (
    <div
      className="ph-opening"
      onPointerMove={event => {
        if (event.pointerType !== 'mouse') return;
        focus.current.pointer = event.clientX / innerWidth;
        wake();
      }}
      onPointerLeave={() => {
        focus.current.pointer = null;
        wake();
      }}
    >
      <h1 ref={root} aria-label={PERSON.name}>
        {PERSON.name.split(' ').map(word => (
          <span key={word} aria-hidden>{[...word].map((letter, i) => <i key={i}>{letter}</i>)}</span>
        ))}
      </h1>
      <p>{PERSON.about} <span>This site is my timeline. Press play, or scroll to scrub through it.</span></p>
    </div>
  );
}

function Project({ clip }: { clip: Clip }) {
  const { kind, year, href, scene, captions, title = true } = clip.project!;
  const Scene = SCENES[scene];
  const heading = useRef<HTMLHeadingElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  useProgress(p => {
    const letters = heading.current!.querySelectorAll<HTMLElement>('i');
    letters.forEach((letter, i) => {
      const wide = ease(p * (letters.length + 5) * 1.5 - 1.4, i, i + 4.5);
      letter.style.fontVariationSettings = `"wdth" ${50 + wide * 82}, "wght" ${280 + wide * 520}`;
    });
    const spot = clamp((p - 0.04) / 0.92) * captions.length;
    [...lines.current!.children].forEach((line, i) => {
      const style = (line as HTMLElement).style;
      const shown = (i ? ease(spot, i, i + 0.14) : 1) * (i < captions.length - 1 ? 1 - ease(spot, i + 0.86, i + 1) : 1);
      style.opacity = String(shown);
      style.transform = `translateY(${spot > i + 0.5 ? (shown - 1) * 16 : (1 - shown) * 16}px)`;
    });
  });
  return (
    <>
      <Scene />
      <div className="ph-words" data-plain={!title}>
        <div>
          <p>{kind}, {year}</p>
          <h2 ref={heading} aria-label={clip.name} className={title ? undefined : 'ph-quiet'} style={{ '--n': clip.name.length } as CSSProperties}>
            {[...clip.name].map((letter, i) => <i key={i} aria-hidden>{letter === ' ' ? '\u00a0' : letter}</i>)}
          </h2>
        </div>
        <div>
          <div ref={lines} className="ph-captions">{captions.map(caption => <p key={caption}>{caption}</p>)}</div>
          <a href={href}>Open the project</a>
        </div>
      </div>
    </>
  );
}

const YEARS = [Math.min(...JOBS.map(job => job.from)), Math.max(...JOBS.map(job => job.to))];

function About() {
  const text = useRef<HTMLParagraphElement>(null);
  const bars = useRef<HTMLOListElement>(null);
  useProgress(p => {
    const words = text.current!.children;
    const read = ease(p, 0.05, 0.72) * (words.length + 4);
    [...words].forEach((word, i) => ((word as HTMLElement).style.opacity = String(0.2 + 0.8 * clamp((read - i) / 4))));
    const year = YEARS[0] + (YEARS[1] - YEARS[0]) * clamp((p - 0.3) / 0.6);
    [...bars.current!.children].forEach((bar, i) => {
      const { from, to } = JOBS[i];
      (bar as HTMLElement).style.setProperty('--grown', String(clamp((year - from) / (to - from))));
    });
  });
  return (
    <div className="ph-about">
      <p ref={text}>{ABOUT.split(' ').map((word, i) => <span key={i}>{word} </span>)}</p>
      <ol ref={bars}>
        {JOBS.map(({ name, from, to }) => (
          <li key={name} style={{ '--from': (from - YEARS[0]) / (YEARS[1] - YEARS[0]), '--long': (to - from) / (YEARS[1] - YEARS[0]) } as CSSProperties}>
            <span>{name}</span> <span>{to > 2026 ? `${from} to now` : `${from} to ${to}`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Test bars, the oldest way to end a tape. They use the colors of the clips. */
function Contact() {
  const bars = useRef<HTMLDivElement>(null);
  useProgress(p => {
    [...bars.current!.children].forEach((bar, i) => {
      const down = ease(p, 0.08 + i * 0.035, 0.42 + i * 0.05);
      (bar as HTMLElement).style.transform = `scaleY(${down})`;
    });
  });
  return (
    <div className="ph-contact">
      <div ref={bars} aria-hidden>{CLIPS.map(clip => <span key={clip.id} style={{ background: clip.label }} />)}</div>
      <h2>Have something that should move?</h2>
      <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
      <p>{PERSON.links.map(link => <a key={link.label} href={link.href}>{link.label}</a>)}</p>
    </div>
  );
}

function Timeline({ transport, speed, current }: { transport: Transport; speed: number; current: number }) {
  const lane = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLOutputElement>(null);
  const now = useRef(0);
  const dragging = useRef(false);

  useEffect(
    () =>
      transport.subscribe(time => {
        now.current = time;
        head.current!.style.left = `${(time / TOTAL) * 100}%`;
        head.current!.setAttribute('aria-valuenow', time.toFixed(1));
        head.current!.setAttribute('aria-valuetext', `${CLIPS[clipAt(time)].name}, ${Math.round(time)} seconds`);
        code.current!.textContent = timecode(time);
      }),
    [transport]
  );

  const scrub = (event: PointerEvent) => {
    const box = lane.current!.getBoundingClientRect();
    transport.seek(clamp((event.clientX - box.left) / box.width) * TOTAL, true);
  };
  const step = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: now.current + (event.shiftKey ? 1 : 1 / FPS),
      ArrowLeft: now.current - (event.shiftKey ? 1 : 1 / FPS),
      ArrowUp: now.current + 1,
      ArrowDown: now.current - 1,
      PageDown: STARTS[current + 1] ?? TOTAL,
      PageUp: now.current > STARTS[current] + 1 ? STARTS[current] : (STARTS[current - 1] ?? 0),
      Home: 0,
      End: TOTAL
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    transport.seek(moves[event.key]);
  };
  const place = (start: number, seconds: number): CSSProperties => ({ left: `${(start / TOTAL) * 100}%`, width: `${(seconds / TOTAL) * 100}%` });

  return (
    <nav className="ph-timeline" aria-label="Timeline">
      <div className="ph-controls">
        <button type="button" aria-label={speed ? 'Pause' : 'Play'} onClick={() => transport.shuttle(speed ? 0 : 1)}>
          <svg aria-hidden viewBox="0 0 24 24" fill="currentColor">{speed ? <path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" /> : <path d="M6.5 3.6v16.8L20.5 12z" />}</svg>
        </button>
        <output ref={code} aria-label="Timecode" aria-live="off">{timecode(0)}</output>
        {Math.abs(speed) > 1 || speed < 0 ? <span>{speed}x</span> : null}
        <strong>{CLIPS[current].name}</strong>
        <p>Space plays. J, K and L shuttle.</p>
      </div>
      <div
        ref={lane}
        className="ph-lane"
        onPointerDown={event => {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          scrub(event);
        }}
        onPointerMove={event => dragging.current && scrub(event)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <div className="ph-ruler" aria-hidden>
          {Array.from({ length: Math.floor(TOTAL / 5) + 1 }, (_, i) => <span key={i} style={{ left: `${((i * 5) / TOTAL) * 100}%` }}>{i * 5 < 60 ? `0:${two(i * 5)}` : `1:${two(i * 5 - 60)}`}</span>)}
        </div>
        <div className="ph-track">
          {CLIPS.map((clip, i) => (
            <button
              key={clip.id}
              type="button"
              aria-current={i === current || undefined}
              style={{ ...place(STARTS[i], clip.seconds), background: clip.label }}
              // A pointer already moved the playhead to where it pressed. A key press goes to the start of the clip.
              onClick={event => event.detail === 0 && transport.seek(STARTS[i] + HALF, true)}
            >
              {clip.name}
            </button>
          ))}
        </div>
        <div className="ph-track ph-notes" aria-hidden>
          {CLIPS.flatMap((clip, i) =>
            (clip.project?.captions ?? []).map((caption, n, all) => (
              <span key={caption} style={place(STARTS[i] + (clip.seconds / all.length) * n, clip.seconds / all.length)}>{caption}</span>
            ))
          )}
        </div>
        <div ref={head} className="ph-head" role="slider" tabIndex={0} aria-label="Playhead" aria-valuemin={0} aria-valuemax={TOTAL} onKeyDown={step}>
          <svg aria-hidden viewBox="0 0 16 20"><path d="M1 2.5A1.5 1.5 0 0 1 2.500 1h11A1.500 1.500 0 0 1 15 2.500V11l-7 8-7-8z" /></svg>
        </div>
      </div>
    </nav>
  );
}
