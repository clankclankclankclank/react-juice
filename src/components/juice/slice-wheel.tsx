'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface SliceWheelProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** One piece of fruit for each. */
  items: readonly string[];
  /** Name of the wheel, read out by screen readers. */
  label?: string;
  /** Chooses where a spin ends, for example after asking your server. Without it, chance does. */
  pick?: () => number;
  /** Called with the position of the piece the wheel stops at. */
  onStop?: (index: number) => void;
  /** How hard the button spins it. */
  power?: number;
  /** How long it rolls before it stops. */
  roll?: number;
  /** Color of the flesh. */
  flesh?: string;
  /** Color of the peel. */
  peel?: string;
  /** Text of the button in the middle. */
  action?: string;
  disabled?: boolean;
}

const TAU = Math.PI * 2;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Paints the slice once. After that it only has to be turned. */
function paint(size: number, items: readonly string[], flesh: string, peel: string, font: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  const R = size / 2, part = TAU / items.length;
  c.translate(R, R);
  const disc = (r: number, fill: string | CanvasGradient) => {
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  };
  disc(R * 0.995, peel);
  // Pores in the peel.
  c.fillStyle = '#0002';
  for (let i = 0; i < 150; i++) {
    const a = i * 2.399, r = R * (0.945 + ((i * 7) % 10) * 0.0045);
    c.beginPath();
    c.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.0055, 0, TAU);
    c.fill();
  }
  disc(R * 0.925, '#fff6e0');
  items.forEach((item, i) => {
    const mid = i * part - TAU / 4;
    c.save();
    c.rotate(mid);
    // A piece with round corners, a little apart from its neighbors.
    const outer = R * 0.875, half = part / 2, gap = R * 0.017, round = R * 0.05;
    const corner = (r: number, side: number) => [r * Math.cos(half) + gap * Math.sin(half) * 0.2, side * (r * Math.sin(half) - gap)] as const;
    c.beginPath();
    c.moveTo(R * 0.21, 0);
    c.arcTo(...corner(outer, -1), outer * 1.02, 0, round);
    c.arcTo(outer * 1.035, 0, ...corner(outer, 1), R * 0.72);
    c.arcTo(...corner(outer, 1), R * 0.21, 0, round);
    c.closePath();
    const juice = c.createRadialGradient(0, 0, R * 0.15, 0, 0, outer);
    juice.addColorStop(0, `color-mix(in oklab, ${flesh}, #fff 42%)`);
    juice.addColorStop(0.55, flesh);
    juice.addColorStop(1, `color-mix(in oklab, ${flesh}, #b52a00 22%)`);
    c.fillStyle = juice;
    c.fill();
    c.clip();
    // Thin drops of pulp, all pointing to the middle.
    for (let n = 0; n < 90; n++) {
      const r = R * (0.25 + ((n * 37) % 97) / 97 * 0.6), a = (((n * 61) % 89) / 89 - 0.5) * part;
      c.save();
      c.rotate(a);
      c.fillStyle = n % 3 ? '#ffffff2e' : '#8a1c0018';
      c.beginPath();
      c.ellipse(r, 0, R * (0.03 + (n % 5) * 0.009), R * (0.005 + (n % 4) * 0.0022), 0, 0, TAU);
      c.fill();
      c.restore();
    }
    // Names run from the edge inward and get smaller until they fit.
    const room = R * 0.49;
    let px = R * Math.min(0.105, part * 0.17);
    c.font = `700 ${px}px ${font}`;
    const wide = c.measureText(item).width;
    if (wide > room) c.font = `700 ${(px *= room / wide)}px ${font}`;
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = px * 0.26;
    c.strokeStyle = `color-mix(in oklab, ${flesh}, #3a0c00 78%)`;
    c.fillStyle = '#fff';
    c.strokeText(item, R * 0.765, px * 0.05);
    c.fillText(item, R * 0.765, px * 0.05);
    c.restore();
  });
  // Seeds between the pieces. The leaf clicks over them.
  for (let i = 0; i < items.length; i++) {
    c.save();
    c.rotate((i + 0.5) * part - TAU / 4);
    c.fillStyle = '#fffaf0';
    c.strokeStyle = '#0000002b';
    c.lineWidth = R * 0.006;
    c.beginPath();
    c.ellipse(R * 0.935, 0, R * 0.036, R * 0.022, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
  }
  return canvas;
}

/** A prize wheel cut from an orange. Flick it, and a leaf clicks over the seeds until it stops. */
export default function SliceWheel({ items, label = 'Prize wheel', pick, onStop, power = 1, roll = 1, flesh = '#ff8a1e', peel = '#ff6a00', action = 'Spin', disabled = false, style, ...rest }: SliceWheelProps) {
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  const wheel = useRef<HTMLCanvasElement>(null);
  const [result, setResult] = useState('');
  const [turning, setTurning] = useState(false);
  const s = useRef({ angle: 0, v: 0, end: 0, k: 0, mode: 'still' as 'still' | 'held' | 'free', leaf: 0, leafV: 0, key: '', from: 0, last: 0, at: 0 });
  const part = TAU / items.length;
  const stop = useRef(onStop);
  useEffect(() => {
    stop.current = onStop;
  });

  const wake = useOnscreenFrame(root, (_, delta, still) => {
    const v = s.current, canvas = sheet.current, c = canvas?.getContext('2d');
    if (!canvas || !c) return false;
    const css = canvas.clientWidth, size = Math.round(css * Math.min(2, devicePixelRatio || 1));
    if (!size) return false;
    const look = getComputedStyle(canvas);
    const colors = [look.accentColor, look.color];
    const key = [size, items.join('|'), ...colors, look.fontFamily].join();
    if (key !== v.key) {
      v.key = key;
      canvas.width = canvas.height = size;
      wheel.current = null;
    }
    const slice = (wheel.current ??= paint(size, items, colors[0], colors[1], look.fontFamily));
    const before = v.angle;
    const done = () => {
      v.angle = v.end;
      v.v = 0;
      v.mode = 'still';
      const index = mod(Math.round(-v.angle / part), items.length);
      setTurning(false);
      setResult(items[index]);
      stop.current?.(index);
    };
    if (v.mode === 'free') {
      if (still) done();
      else {
        // It slows down so that it comes to rest exactly at `end`.
        const left = v.end - v.angle;
        v.angle += left * (1 - Math.exp(-v.k * delta)) + Math.sign(left) * Math.min(Math.abs(left), 0.05 * delta);
        v.v = (v.angle - before) / Math.max(delta, 0.001);
        if (Math.abs(v.end - v.angle) < 0.004) done();
      }
    }
    // The leaf is pushed aside by each seed and springs back.
    const near = mod(-v.angle / part - 0.5, 1), edge = Math.min(near, 1 - near) * part;
    const speed = v.mode === 'held' ? (v.angle - v.last) / Math.max(delta, 0.001) : v.v;
    v.last = v.angle;
    if (edge < 0.055 && Math.abs(speed) > 0.02) v.leafV += Math.sign(speed) * Math.min(26, 6 + Math.abs(speed) * 5) * (1 - edge / 0.055);
    v.leafV += (-v.leaf * 520 - v.leafV * 15) * delta;
    v.leaf = Math.max(-0.75, Math.min(0.75, v.leaf + v.leafV * delta));
    if (still) v.leaf = v.leafV = 0;

    const R = size / 2;
    c.clearRect(0, 0, size, size);
    c.save();
    c.translate(R, R * 1.04);
    c.scale(0.94, 0.94);
    c.rotate(v.angle);
    c.drawImage(slice, -R, -R);
    c.restore();
    // Light stays where it is while the slice turns under it.
    c.save();
    c.translate(R, R * 1.04);
    const shine = c.createRadialGradient(-R * 0.35, -R * 0.45, 0, -R * 0.35, -R * 0.45, R * 1.3);
    shine.addColorStop(0, '#ffffff42');
    shine.addColorStop(0.45, '#fff0');
    shine.addColorStop(1, '#3a0a0038');
    c.fillStyle = shine;
    c.beginPath();
    c.arc(0, 0, R * 0.94, 0, TAU);
    c.fill();
    c.restore();
    // Leaf and stalk.
    c.save();
    c.translate(R, R * 0.035);
    c.rotate(v.leaf);
    c.scale(R, R);
    c.fillStyle = '#0003';
    c.beginPath();
    c.ellipse(0.012, 0.125, 0.06, 0.115, 0, 0, TAU);
    c.fill();
    const leaf = c.createLinearGradient(-0.08, 0, 0.08, 0);
    leaf.addColorStop(0, '#6fce4b');
    leaf.addColorStop(0.5, '#3fa23a');
    leaf.addColorStop(0.51, '#2f8733');
    leaf.addColorStop(1, '#256f2d');
    c.fillStyle = leaf;
    c.beginPath();
    c.moveTo(0, -0.02);
    c.bezierCurveTo(0.115, 0.03, 0.085, 0.16, 0, 0.245);
    c.bezierCurveTo(-0.085, 0.16, -0.115, 0.03, 0, -0.02);
    c.fill();
    c.fillStyle = '#6b4423';
    c.beginPath();
    c.arc(0, 0.006, 0.034, 0, TAU);
    c.fill();
    c.fillStyle = '#a06d3e';
    c.beginPath();
    c.arc(-0.006, -0.002, 0.02, 0, TAU);
    c.fill();
    c.restore();
    return v.mode === 'free' || Math.abs(v.leaf) + Math.abs(v.leafV) * 0.02 > 0.004;
  });

  const launch = useCallback(
    (speed: number) => {
      const v = s.current;
      const way = Math.sign(speed) || 1;
      const index = pick ? pick() : -1;
      // Where friction alone would leave it, then the nearest place that fits.
      const k = 0.62 / Math.max(0.2, roll);
      const reach = v.angle + speed / k;
      const goal = index >= 0 ? -index * part + (Math.random() - 0.5) * part * 0.66 : reach + (mod(-reach / part - 0.5, 1) * part < part * 0.1 ? way * part * 0.2 : 0);
      v.end = index >= 0 ? goal + Math.round((reach - goal) / TAU) * TAU : goal;
      if (way * (v.end - v.angle) < part) v.end += way * TAU;
      v.k = Math.min(3, Math.max(k * 0.6, speed / (v.end - v.angle)));
      v.mode = 'free';
      setTurning(true);
      setResult('');
      wake();
    },
    [part, pick, roll, wake]
  );
  const angleOf = (e: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - box.top - box.height * 0.52, e.clientX - box.left - box.width / 2);
  };

  return (
    <div {...rest} ref={root} role="group" aria-label={label} style={{ position: 'relative', width: '100%', aspectRatio: 1, fontFamily: 'inherit', opacity: disabled ? 0.6 : 1, ...style }}>
      <canvas
        ref={sheet}
        aria-hidden
        onPointerDown={e => {
          const v = s.current;
          if (disabled || v.mode === 'free') return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(v, { mode: 'held', from: angleOf(e), v: 0, at: e.timeStamp });
        }}
        onPointerMove={e => {
          const v = s.current;
          if (v.mode !== 'held') return;
          const now = angleOf(e), step = mod(now - v.from + Math.PI, TAU) - Math.PI;
          const time = Math.max(1, e.timeStamp - v.at) / 1000;
          v.v += (step / time - v.v) * Math.min(1, time * 18);
          Object.assign(v, { angle: v.angle + step, from: now, at: e.timeStamp });
          wake();
        }}
        onPointerUp={e => {
          const v = s.current;
          if (v.mode !== 'held') return;
          v.mode = 'still';
          if (Math.abs(v.v) > 1.2 && e.timeStamp - v.at < 90) launch(Math.max(-16, Math.min(16, v.v)));
        }}
        onPointerCancel={() => (s.current.mode = 'still')}
        style={{ display: 'block', width: '100%', height: '100%', color: peel, accentColor: flesh, borderRadius: '50%', cursor: disabled ? 'default' : 'grab', touchAction: 'pan-y' }}
      />
      <button
        type="button"
        disabled={disabled || turning || !items.length}
        onClick={() => launch((7.5 + Math.random() * 3) * power)}
        style={{ position: 'absolute', left: '50%', top: '52%', width: '23%', aspectRatio: 1, translate: '-50% -50%', padding: 0, border: 0, borderRadius: '50%', background: 'radial-gradient(circle at 35% 28%, #fff, #fff1cf 62%, #f3d79d)', boxShadow: '0 0 0 3px #0000001c, 0 6px 14px #0006, inset 0 -3px 6px #c98a2e66', color: '#3a1a06', font: 'inherit', fontSize: 'clamp(13px, 1em, 22px)', fontWeight: 750, letterSpacing: '-0.02em', cursor: 'pointer', opacity: 1 } as CSSProperties}
      >
        {action}
      </button>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{result}</span>
    </div>
  );
}
