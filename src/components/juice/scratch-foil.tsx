'use client';

import { useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ScratchFoilProps extends ComponentProps<'div'> {
  /** Words printed on the foil. */
  label?: string;
  /** Width of the scratch in pixels. */
  brush?: number;
  /** Share of the foil to scratch before the rest falls away, from 0 to 1. */
  finish?: number;
  /** Shavings that fall as you scratch. */
  shavings?: boolean;
  /** Foil color. */
  color?: string;
  /** Shows the prize without scratching, when you control it. */
  revealed?: boolean;
  /** Called once, when enough foil is gone. */
  onReveal?: () => void;
}

interface Shaving { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; life: number }

const COLS = 28;
const ROWS = 14;
const BLEED = 60;

/** A foil panel you scratch off to see what's underneath. */
export default function ScratchFoil({
  label = 'Scratch here',
  brush = 38,
  finish = 0.55,
  shavings = true,
  color = 'var(--primary, #4f8dff)',
  revealed,
  onReveal,
  children,
  style,
  ...rest
}: ScratchFoilProps) {
  const [inner, setInner] = useState(false);
  const done = revealed ?? inner;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    key: '', foil: null as HTMLCanvasElement | null, gone: new Uint8Array(COLS * ROWS), bits: [] as Shaving[],
    light: 0.25, toLight: 0.25, fade: done ? 0 : 1, last: null as null | { x: number; y: number }
  });

  const wake = useOnscreenFrame(root, (time, delta, still) => {
    const element = root.current;
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!element || !surface || !context) return false;
    const s = state.current;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    const css = getComputedStyle(surface);
    const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
    const key = [width, height, radius, css.color, css.outlineColor, css.fontFamily, label, dpr, document.fonts.status].join();
    if (key !== s.key) {
      const old = s.foil;
      s.foil = print(width, height, dpr, css.color, css.outlineColor, css.fontFamily, label, radius);
      // A new theme or size reprints the foil and keeps what was already scratched away.
      if (old) {
        const c = s.foil.getContext('2d')!;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(old, 0, 0, s.foil.width, s.foil.height);
      }
      s.key = key;
    }
    surface.width = Math.round((width + BLEED * 2) * dpr);
    surface.height = Math.round((height + BLEED * 2) * dpr);

    s.fade = still ? (done ? 0 : 1) : Math.max(0, Math.min(1, s.fade + (done ? -delta * 2.6 : delta * 4)));
    if (!s.last && !still) s.toLight = 0.5 + 0.42 * Math.sin(time * 0.7);
    s.light += (s.toLight - s.light) * (still ? 1 : 1 - Math.exp(-delta * 6));

    context.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr);
    if (s.fade > 0) {
      context.globalAlpha = s.fade;
      context.drawImage(s.foil!, 0, 0, width, height);
      context.globalCompositeOperation = 'source-atop';
      const shine = context.createLinearGradient(width * (s.light - 0.34), 0, width * (s.light + 0.34), height * 0.7);
      shine.addColorStop(0, 'rgb(255 255 255 / 0)');
      shine.addColorStop(0.42, 'rgb(255 255 255 / 0.12)');
      shine.addColorStop(0.5, 'rgb(255 255 255 / 0.5)');
      shine.addColorStop(0.58, 'rgb(255 255 255 / 0.12)');
      shine.addColorStop(1, 'rgb(255 255 255 / 0)');
      context.fillStyle = shine;
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = 'source-over';
    }

    s.bits = s.bits.filter(bit => bit.life > 0 && bit.y < height + BLEED);
    for (const bit of s.bits) {
      bit.life -= delta * 1.1;
      bit.vy += 900 * delta;
      bit.vx *= Math.exp(-delta * 2);
      bit.x += bit.vx * delta;
      bit.y += bit.vy * delta;
      bit.turn += bit.spin * delta;
      context.save();
      context.translate(bit.x, bit.y);
      context.rotate(bit.turn);
      context.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(bit.turn * 1.7)));
      context.globalAlpha = Math.min(1, bit.life * 2.4);
      context.fillStyle = css.color;
      context.fillRect(-bit.size, -bit.size * 0.4, bit.size * 2, bit.size * 0.8);
      context.fillStyle = 'rgb(255 255 255 / 0.35)';
      context.fillRect(-bit.size, -bit.size * 0.4, bit.size * 2, bit.size * 0.3);
      context.restore();
    }
    context.globalAlpha = 1;
    return s.fade > 0 || s.bits.length > 0;
  });

  const finishUp = () => {
    if (done) return;
    setInner(true);
    onReveal?.();
  };

  const scratch = (event: PointerEvent) => {
    const s = state.current;
    if (done || !s.foil) return;
    const box = root.current!.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    s.toLight = x / box.width;
    // A mouse scratches while pressed. Moving over the foil only tilts the light.
    if (!event.buttons) {
      s.last = null;
      return;
    }
    const from = s.last ?? { x, y };
    s.last = { x, y };
    const c = s.foil.getContext('2d')!;
    const dpr = s.foil.width / box.width;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.lineCap = 'round';
    // A handful of thin, uneven strokes tear the edge the way a coin does.
    for (let i = 0; i < 9; i++) {
      const off = ((i + 0.5) / 9 - 0.5) * brush;
      const turn = Math.atan2(y - from.y, x - from.x) + Math.PI / 2;
      const jitter = () => (Math.random() - 0.5) * brush * 0.16;
      c.lineWidth = brush * (0.12 + Math.random() * 0.12);
      c.beginPath();
      c.moveTo(from.x + Math.cos(turn) * off + jitter(), from.y + Math.sin(turn) * off + jitter());
      c.lineTo(x + Math.cos(turn) * off + jitter(), y + Math.sin(turn) * off + jitter());
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';

    const far = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(far / 8));
    for (let i = 0; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      for (let cell = 0; cell < COLS * ROWS; cell++) {
        const cx = (((cell % COLS) + 0.5) / COLS) * box.width;
        const cy = ((Math.floor(cell / COLS) + 0.5) / ROWS) * box.height;
        if (Math.hypot(cx - px, cy - py) < brush * 0.55) s.gone[cell] = 1;
      }
    }
    if (shavings && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < Math.min(6, far / 5) && s.bits.length < 160; i++) {
        s.bits.push({
          x: x + (Math.random() - 0.5) * brush, y: y + (Math.random() - 0.5) * brush * 0.6,
          vx: (x - from.x) * 5 + (Math.random() - 0.5) * 120, vy: (y - from.y) * 3 - 60 - Math.random() * 120,
          turn: Math.random() * 6, spin: (Math.random() - 0.5) * 24, size: 1.5 + Math.random() * 3.5, life: 1
        });
      }
    }
    if (s.gone.reduce((sum, v) => sum + v, 0) / (COLS * ROWS) >= finish) finishUp();
    wake();
  };

  return (
    <div
      {...rest}
      ref={root}
      style={{ position: 'relative', touchAction: done ? undefined : 'none', userSelect: done ? undefined : 'none', cursor: done ? undefined : 'grab', borderRadius: 'var(--radius, 10px)', ...style }}
      onPointerDown={event => {
        rest.onPointerDown?.(event);
        if (done) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        scratch(event);
      }}
      onPointerMove={event => {
        rest.onPointerMove?.(event);
        scratch(event);
      }}
      onPointerUp={event => {
        rest.onPointerUp?.(event);
        state.current.last = null;
      }}
    >
      <div inert={!done} aria-hidden={!done}>{children}</div>
      <canvas
        ref={canvas}
        aria-hidden
        // The outline is never drawn. It lets the browser resolve the color of the print.
        style={{ position: 'absolute', left: -BLEED, top: -BLEED, width: `calc(100% + ${BLEED * 2}px)`, height: `calc(100% + ${BLEED * 2}px)`, maxWidth: 'none', pointerEvents: 'none', color, outline: '0 solid var(--primary-foreground, #fff)' }}
      />
      {!done && (
        <button
          type="button"
          // People who can't scratch press this instead. It only shows up when focused.
          onClick={event => !event.detail && finishUp()}
          onFocus={event => event.currentTarget.matches(':focus-visible') && Object.assign(event.currentTarget.style, { opacity: '1' })}
          onBlur={event => Object.assign(event.currentTarget.style, { opacity: '0' })}
          style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', padding: '7px 14px', border: 0, borderRadius: 'var(--radius, 10px)', background: 'var(--background, #fff)', color: 'var(--foreground, #000)', font: 'inherit', fontSize: 14, whiteSpace: 'nowrap', opacity: 0, pointerEvents: 'none' }}
        >
          Reveal without scratching
        </button>
      )}
    </div>
  );
}

/** Prints the foil once: brushed metal, a fine wave pattern like a bank note, and the label. */
function print(width: number, height: number, dpr: number, color: string, ink: string, font: string, label: string, radius: number) {
  const foil = document.createElement('canvas');
  foil.width = Math.max(1, Math.round(width * dpr));
  foil.height = Math.max(1, Math.round(height * dpr));
  const c = foil.getContext('2d')!;
  c.scale(dpr, dpr);
  c.beginPath();
  c.roundRect(0, 0, width, height, Math.min(radius, height / 2));
  c.clip();
  c.fillStyle = color;
  c.fillRect(0, 0, width, height);
  const metal = c.createLinearGradient(0, 0, width, height);
  [0.3, 0, 0.22, 0.05, 0.28].forEach((a, i) => metal.addColorStop(i / 4, `rgb(${i % 2 ? '0 0 0' : '255 255 255'} / ${a})`));
  c.fillStyle = metal;
  c.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y += 1) {
    c.fillStyle = `rgb(${y % 2 ? '255 255 255' : '0 0 0'} / ${0.03 + 0.04 * Math.abs(Math.sin(y * 12.9898))})`;
    c.fillRect(0, y, width, 1);
  }
  c.strokeStyle = ink;
  c.lineWidth = 0.6;
  c.globalAlpha = 0.24;
  for (let row = -4; row < height / 7 + 4; row++) {
    c.beginPath();
    for (let x = 0; x <= width; x += 4) c.lineTo(x, row * 7 + Math.sin(x * 0.045 + row * 0.35) * 9 + Math.sin(x * 0.019 - row * 0.2) * 7);
    c.stroke();
  }
  c.globalAlpha = 1;
  const size = Math.min(22, height * 0.2, width * 0.09);
  c.font = `600 ${size}px ${font}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const wide = c.measureText(label).width + size * 1.9;
  if (label) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect((width - wide) / 2, height / 2 - size * 1.05, wide, size * 2.1, size * 1.05);
    c.fill();
    c.fillStyle = ink;
    c.fillText(label, width / 2, height / 2 + size * 0.05);
  }
  return foil;
}
