'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LightTableImage {
  src: string;
  alt: string;
  /** A larger version, loaded when the picture is opened. */
  full?: string;
  caption?: string;
  /** Real size in pixels. Without it, the size of src is used. */
  width?: number;
  height?: number;
}

export interface LightTableProps extends Omit<ComponentProps<'div'>, 'children'> {
  images: readonly LightTableImage[];
  /** Smallest width of each thumbnail, in pixels. */
  size?: number;
  /** Space between thumbnails, in pixels. */
  gap?: number;
  /** Shape of the thumbnails, as width divided by height. */
  ratio?: number;
  /** How springy pictures are as they lift and land, from 0 to 1. */
  spring?: number;
  /** How dark the page gets behind an open picture, from 0 to 1. */
  dim?: number;
  labels?: { gallery: string; open: string; close: string; previous: string; next: string };
}

/** Middle x, middle y, width and height, each with its speed. */
interface Body { now: number[]; speed: number[] }

const round: CSSProperties = { display: 'grid', placeItems: 'center', width: 42, height: 42, padding: 0, border: 0, borderRadius: 'calc(var(--radius, 10px) * 1.1)', background: 'rgb(255 255 255 / 0.14)', color: '#fff', cursor: 'pointer' };
const Arrow = ({ d }: { d: string }) => <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

/** A photo grid where a picture lifts off the page to full size, and drops back into its place when you let it go. */
export default function LightTable({
  images,
  size = 180,
  gap = 10,
  ratio = 1.25,
  spring = 0.4,
  dim = 0.86,
  labels = { gallery: 'Photo viewer', open: 'Open', close: 'Close', previous: 'Previous picture', next: 'Next picture' },
  style,
  ...rest
}: LightTableProps) {
  const [at, setAt] = useState<number | null>(null);
  // Every picture off the page: the open one, and any still falling back into place.
  const [flying, setFlying] = useState<readonly number[]>([]);
  const [over, setOver] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const planes = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef(new Map<number, Body>());
  const dark = useRef(0);
  const last = useRef(0);
  const hand = useRef<{ x: number; y: number; dx: number; dy: number; vx: number; vy: number; time: number } | null>(null);

  const wake = useOnscreenFrame(dialog, (_, delta, still) => {
    const landed: number[] = [];
    let busy = false;
    const pull = hand.current;
    const away = pull ? Math.hypot(pull.dx, pull.dy) : 0;
    for (const i of flying) {
      const plane = planes.current[i];
      const thumb = thumbs.current[i];
      if (!plane || !thumb) continue;
      const rect = thumb.getBoundingClientRect();
      const home = [rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width, rect.height];
      const up = i === at;
      let body = bodies.current.get(i);
      if (!body) {
        body = { now: home, speed: [0, 0, 0, 0] };
        bodies.current.set(i, body);
        thumb.style.opacity = '0';
      }
      let goal = home;
      if (up) {
        const picture = thumb.querySelector('img')!;
        const image = images[i];
        const width = image.width ?? (picture.naturalWidth || 1200);
        const height = image.height ?? (picture.naturalHeight || 800);
        const phone = innerWidth < 640;
        // Never blown up past its real size, unless there is a larger version to show.
        const scale = Math.min((innerWidth - (phone ? 24 : 160)) / width, (innerHeight - 170) / height, image.full ? Infinity : 1);
        const small = pull ? 1 - Math.min(0.3, away / 1400) : 1;
        goal = [innerWidth / 2 + (pull?.dx ?? 0), (innerHeight - 40) / 2 + (pull?.dy ?? 0), width * scale * small, height * scale * small];
      }
      if (still) Object.assign(body, { now: goal, speed: [0, 0, 0, 0] });
      const stiff = pull && up ? 900 : 190;
      const parts = Math.max(1, Math.ceil(delta / 0.008));
      const dt = delta / parts;
      const { now, speed } = body;
      for (let s = 0; s < parts; s++) {
        for (let n = 0; n < 4; n++) {
          speed[n] += ((goal[n] - now[n]) * stiff - speed[n] * 2 * Math.sqrt(stiff) * (pull && up ? 1 : 1 - spring * 0.5)) * dt;
          now[n] += speed[n] * dt;
        }
      }
      const moving = now.some((value, n) => Math.abs(goal[n] - value) > 0.4 || Math.abs(speed[n]) > 8);
      if (!moving && !up) {
        landed.push(i);
        bodies.current.delete(i);
        thumb.style.opacity = '';
        continue;
      }
      busy ||= moving;
      const lift = Math.min(1, Math.max(0, dark.current));
      const width = Math.max(1, now[2]);
      const height = Math.max(1, now[3]);
      Object.assign(plane.style, {
        opacity: '1',
        zIndex: up ? '2' : '1',
        width: `${width}px`,
        height: `${height}px`,
        // It leans into the direction it travels, like a sheet held by one corner.
        transform: `translate(${now[0] - width / 2}px, ${now[1] - height / 2}px) rotate(${still ? 0 : Math.max(-9, Math.min(9, speed[0] * 0.0045 + (pull && up ? pull.dx * 0.018 : 0)))}deg)`,
        borderRadius: `${parseFloat(getComputedStyle(thumb).borderTopLeftRadius) || 0}px`,
        boxShadow: `0 ${26 * lift}px ${70 * lift}px rgb(0 0 0 / ${0.5 * lift})`
      });
    }
    const goal = at === null ? 0 : 1 - Math.min(0.65, away / 420);
    dark.current = still ? goal : dark.current + (goal - dark.current) * (1 - Math.exp(-delta * 13));
    shade.current!.style.opacity = String(dark.current);
    chrome.current!.style.opacity = String(pull ? 1 - Math.min(1, away / 120) : dark.current);
    if (landed.length) setFlying(list => list.filter(i => !landed.includes(i)));
    return busy || landed.length > 0 || Math.abs(goal - dark.current) > 0.004;
  });

  const show = useCallback((i: number) => {
    last.current = i;
    setAt(i);
    setFlying(list => (list.includes(i) ? list : [...list, i]));
    // Keeps its place on the page in view, so it has somewhere to land.
    thumbs.current[i]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, []);
  const go = (step: number) => at !== null && images.length > 1 && show((at + step + images.length) % images.length);
  const close = () => setAt(null);

  const open = flying.length > 0;
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    const page = document.documentElement.style;
    const before = page.overflow;
    page.overflow = 'hidden';
    return () => {
      page.overflow = before;
      element.close();
      thumbs.current[last.current]?.focus({ preventScroll: true });
    };
  }, [open]);

  const press = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(step);
  };
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || at === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { x: event.clientX, y: event.clientY, dx: 0, dy: 0, vx: 0, vy: 0, time: event.timeStamp };
  };
  const drag = (event: PointerEvent) => {
    const h = hand.current;
    if (!h) return;
    const dx = event.clientX - h.x;
    const dy = event.clientY - h.y;
    const time = Math.max(1, event.timeStamp - h.time);
    hand.current = { ...h, dx, dy, vx: (dx - h.dx) / time, vy: (dy - h.dy) / time, time: event.timeStamp };
    wake();
  };
  const release = () => {
    const h = hand.current;
    hand.current = null;
    if (!h) return;
    const sideways = Math.abs(h.dx) > Math.abs(h.dy);
    const far = Math.abs(sideways ? h.dx : h.dy);
    const quick = Math.abs(sideways ? h.vx : h.vy) > 0.5 && far > 20;
    if (far > 100 || quick) {
      if (sideways && images.length > 1) go(h.dx < 0 ? 1 : -1);
      else close();
    }
    wake();
  };

  const image = images[at ?? last.current];
  return (
    <div {...rest} style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(${size}px, 100%), 1fr))`, gap, width: '100%', ...style }}>
      {images.map((item, i) => (
        <button
          key={i}
          ref={element => { thumbs.current[i] = element; }}
          type="button"
          aria-label={`${labels.open} ${item.alt}`}
          aria-haspopup="dialog"
          onClick={() => show(i)}
          onPointerEnter={() => setOver(i)}
          onPointerLeave={() => setOver(null)}
          style={{ display: 'block', padding: 0, border: 0, aspectRatio: ratio, borderRadius: 'var(--radius, 10px)', background: 'var(--muted, #8883)', overflow: 'hidden', cursor: 'zoom-in' }}
        >
          <img src={item.src} alt="" draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', scale: over === i ? '1.05' : '1', transition: 'scale 0.35s cubic-bezier(0.2, 1, 0.4, 1)' }} />
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-label={labels.gallery}
        onKeyDown={press}
        onCancel={event => {
          event.preventDefault();
          close();
        }}
        // Browsers may skip onCancel when Escape is pressed twice.
        onClose={() => {
          if (!open) return;
          bodies.current.clear();
          thumbs.current.forEach(thumb => thumb && (thumb.style.opacity = ''));
          setAt(null);
          setFlying([]);
        }}
        style={{ width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: 0, padding: 0, border: 0, overflow: 'hidden', background: 'none', color: '#fff' }}
      >
        <div ref={shade} onClick={close} style={{ position: 'absolute', inset: 0, background: `rgb(0 0 0 / ${dim})`, opacity: 0 }} />
        {flying.map(i => (
          <div
            key={i}
            ref={element => { planes.current[i] = element; }}
            onPointerDown={grab}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={release}
            style={{ position: 'absolute', left: 0, top: 0, opacity: 0, overflow: 'hidden', cursor: 'grab', touchAction: 'none', pointerEvents: i === at ? 'auto' : 'none', background: `center / cover url("${images[i].src}")` }}
          >
            <img src={images[i].full ?? images[i].src} alt={images[i].alt} draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
        <div ref={chrome} style={{ position: 'absolute', inset: 0, zIndex: 3, opacity: 0, pointerEvents: 'none' }}>
          <button type="button" aria-label={labels.close} title={labels.close} onClick={close} style={{ ...round, position: 'absolute', right: 16, top: 16, pointerEvents: 'auto' }}><Arrow d="M3.5 3.5l11 11M14.5 3.5l-11 11" /></button>
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            {images.length > 1 && <button type="button" aria-label={labels.previous} title={labels.previous} onClick={() => go(-1)} style={{ ...round, flex: 'none', pointerEvents: 'auto' }}><Arrow d="M11 3.5L5.5 9l5.5 5.5" /></button>}
            <p aria-live="polite" style={{ margin: 0, minWidth: 0, maxWidth: 420, textAlign: 'center', fontSize: 15, lineHeight: 1.4 }}>
              {image?.caption ?? image?.alt}
              <span style={{ display: 'block', fontSize: 13, opacity: 0.65 }}>{(at ?? last.current) + 1} / {images.length}</span>
            </p>
            {images.length > 1 && <button type="button" aria-label={labels.next} title={labels.next} onClick={() => go(1)} style={{ ...round, flex: 'none', pointerEvents: 'auto' }}><Arrow d="M7 3.5L12.5 9 7 14.5" /></button>}
          </div>
        </div>
      </dialog>
    </div>
  );
}
