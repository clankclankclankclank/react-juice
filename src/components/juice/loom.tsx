'use client';

import { useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface LoomProps extends ComponentProps<'div'> {
  weave?: 'plain' | 'twill' | 'herringbone' | 'diamond';
  /** Width of one thread in pixels. */
  thread?: number;
  /** Rows woven each second. */
  speed?: number;
  /** Color of the threads that run down. */
  warp?: string;
  /** Color of the threads that run across. */
  weft?: string;
  /** Color of the stripes. */
  stripe?: string;
  /** Rows between one stripe and the next. 0 leaves the stripes out. */
  every?: number;
  /** How round the threads look, from 0 to 1. */
  relief?: number;
}

/** Whether the thread running down passes over the one running across at this crossing. */
const over = {
  plain: (x: number, y: number) => (x + y) % 2 === 0,
  twill: (x: number, y: number) => (x + y) % 4 < 2,
  herringbone: (x: number, y: number) => ((Math.floor(x / 8) % 2 ? x % 8 : 7 - (x % 8)) + y) % 4 < 2,
  diamond: (x: number, y: number) => (Math.abs((x % 16) - 8) + Math.abs((y % 16) - 8)) % 4 < 2
};

/** Cloth that weaves itself row by row in your colors, then lies still. */
export default function Loom({
  weave = 'herringbone',
  thread = 9,
  speed = 26,
  warp = 'var(--card, #e9e9ec)',
  weft = 'var(--muted, #d3d3d8)',
  stripe = 'var(--primary, #4f8dff)',
  every = 24,
  relief = 0.5,
  children,
  style,
  ...rest
}: LoomProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cloth = useRef({ key: '', rows: 0, drawn: 0 });

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    const css = getComputedStyle(surface);
    const [down, across, band] = [css.color, css.outlineColor, css.columnRuleColor];
    const size = Math.max(3, thread);
    const total = Math.ceil(height / size);
    const columns = Math.ceil(width / size);
    const c = cloth.current;
    const key = [width, height, dpr, down, across, band, weave, size, every, relief].join();
    if (key !== c.key) {
      c.key = key;
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      // Everything woven so far is drawn again, so a new size or theme never starts the cloth over.
      c.drawn = 0;
    }
    c.rows = still || speed <= 0 ? total : Math.min(total, c.rows + delta * speed);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stretch = (x: number, y: number, long: number, tall: number, color: string, upright: boolean) => {
      context.globalAlpha = 1;
      context.fillStyle = color;
      context.fillRect(x, y, long, tall);
      if (!relief) return;
      // Thread is round, so its middle is bright and its sides fall away.
      const [w, h] = upright ? [long * 0.3, tall] : [long, tall * 0.3];
      context.fillStyle = '#fff';
      context.globalAlpha = 0.16 * relief;
      context.fillRect(x + (upright ? long * 0.22 : 0), y + (upright ? 0 : tall * 0.18), w, h);
      context.fillStyle = '#000';
      context.globalAlpha = 0.42 * relief;
      if (upright) context.fillRect(x + long * 0.86, y, long * 0.14, tall);
      else context.fillRect(x, y + tall * 0.84, long, tall * 0.16);
    };
    const dye = (y: number) => (every > 0 && (y % every === every - 3 || y % every === every - 1) ? band : across);
    const row = (y: number) => {
      const color = dye(y);
      for (let x = 0; x < columns; x++) {
        const upright = over[weave](x, y);
        stretch(x * size, y * size, size, size, upright ? down : color, upright);
        // A thread dips where it goes under its neighbour.
        const dips = upright ? !over[weave](x, y + 1) : over[weave](x + 1, y);
        if (dips && relief) {
          context.globalAlpha = 0.3 * relief;
          context.fillStyle = '#000';
          if (upright) context.fillRect(x * size, (y + 0.84) * size, size, size * 0.16);
          else context.fillRect((x + 0.86) * size, y * size, size * 0.14, size);
        }
      }
    };

    const done = Math.floor(c.rows);
    for (let y = c.drawn; y < done; y++) row(y);
    c.drawn = done;
    if (done >= total) return false;

    // Below the finished cloth hang the bare threads, with every other one lifted out of the way.
    const edge = done * size;
    context.globalAlpha = 1;
    context.clearRect(0, edge, width, height - edge);
    for (let x = 0; x < columns; x++) {
      const up = over[weave](x, done);
      context.globalAlpha = up ? 1 : 0.55;
      context.fillStyle = down;
      context.fillRect(x * size + size * 0.18, edge, size * 0.64, height - edge);
      context.fillStyle = '#000';
      context.globalAlpha = 0.3 * relief;
      context.fillRect(x * size + size * 0.68, edge, size * 0.14, height - edge);
    }
    // The shuttle runs left on one row and right on the next, pulling thread behind it.
    const part = c.rows - done;
    const right = done % 2 === 0;
    const at = (right ? part : 1 - part) * (width + 120) - 60;
    context.save();
    // Keeps the shuttle off the finished rows, which are never drawn again.
    context.beginPath();
    context.rect(0, edge, width, height);
    context.clip();
    context.globalAlpha = 1;
    context.fillStyle = dye(done);
    context.fillRect(right ? 0 : at, edge + size * 0.15, right ? Math.max(0, at) : Math.max(0, width - at), size * 0.7);
    context.fillStyle = band;
    context.beginPath();
    context.ellipse(at, edge + size * 0.5, Math.max(20, size * 3), Math.max(4, size * 0.75), 0, 0, 7);
    context.fill();
    context.restore();
    return true;
  });

  return (
    <div {...rest} ref={root} style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}>
      {/* The outline and rule are never drawn. They let the browser resolve all three colors. */}
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none', color: warp, outline: `0 solid ${weft}`, columnRuleColor: stripe }} />
      {children}
    </div>
  );
}
