'use client';
import { useRef } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

type Props = {
  text: string;
  path?: string;
  columns?: number;
  depth?: number;
  radius?: number;
  color?: string;
  onPress?: () => void;
};

const levels = 32;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Rasterize once per design, using a threshold so each pin lands flush with its neighbors.
function stamp(text: string, path: string | undefined, cols: number, rows: number) {
  const mask = document.createElement('canvas');
  mask.width = cols;
  mask.height = rows;
  const ctx = mask.getContext('2d')!;
  ctx.translate(cols / 2, rows / 2 + Math.min(1.6, rows * 0.05));
  if (path) {
    ctx.scale(rows * 0.029, rows * 0.033);
    ctx.translate(-12, -12);
    try {
      ctx.fill(new Path2D(path), 'evenodd');
    } catch {
      return stamp(text, undefined, cols, rows);
    }
  } else {
    ctx.font = '900 100px Arial, sans-serif';
    const metrics = ctx.measureText(text);
    const size = Math.min((cols * 0.87) / Math.max(1, metrics.width), (rows * 0.72) / 78);
    ctx.scale(size, size * 1.12);
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2);
  }
  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  return Float32Array.from({ length: cols * rows }, (_, i) => (pixels[i * 4 + 3] >= 108 ? 1 : 0));
}

// Bake the rim, cylindrical shaft, contact shadow and enamel into a sprite sheet.
function pins(color: string, depth: number) {
  const sheet = document.createElement('canvas');
  const w = 42,
    h = 36 + Math.ceil(depth * 32);
  sheet.width = w * (levels + 1);
  sheet.height = h;
  const c = sheet.getContext('2d')!;
  const steel = c.createLinearGradient(-14, 0, 14, 0);
  ['#04050b', '#6a737e', '#202535', '#070914', '#333843'].forEach((v, i) => steel.addColorStop(i / 4, v));
  const sheen = c.createLinearGradient(-8, -13, 6, 13);
  sheen.addColorStop(0, '#ffffffc0');
  sheen.addColorStop(0.19, '#ffffff48');
  sheen.addColorStop(0.58, '#ffffff02');
  sheen.addColorStop(1, '#00000058');
  for (let i = 0; i <= levels; i++) {
    const t = i / levels;
    c.save();
    c.translate(i * w + 16, h - 18);
    c.fillStyle = '#000a';
    c.beginPath();
    c.ellipse(4 + t * 5, 4, 16, 13, 0, 0, Math.PI * 2);
    c.fill();
    const lift = depth * 32 * t;
    c.fillStyle = steel;
    c.fillRect(-14, -lift, 28, lift);
    c.beginPath();
    c.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.translate(0, -lift);
    c.beginPath();
    c.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
    c.fillStyle = '#232832';
    c.fill();
    c.globalAlpha = clamp(t * 1.4);
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 0.25 + 0.75 * t;
    c.fillStyle = sheen;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = '#ffffff7a';
    c.stroke();
    c.restore();
  }
  return { sheet, w, h };
}

type Matrix = {
  cols: number;
  rows: number;
  text: string;
  path?: string;
  design: Float32Array;
  heights: Float32Array;
  speeds: Float32Array;
  material: ReturnType<typeof pins>;
  color: string;
  depth: number;
};

export default function PinMatrix({ text, path, columns = 96, depth = 2.6, radius = 9, color, onPress }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const board = useRef<Matrix | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const wave = useRef<{ x: number; y: number; age: number } | null>(null);
  const wake = useOnscreenFrame(ref, (_, dt, still) => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx || !canvas.clientWidth) return false;
    const cols = Math.round(Math.max(32, Math.min(columns, 168)));
    const rows = Math.round(cols * 0.46);
    const accent = getComputedStyle(canvas).color;
    const relief = Math.max(0, Math.min(depth, 5, rows * 0.105));
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    const height = Math.round(width * 0.4);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    let m = board.current;
    if (!m || m.cols !== cols) {
      m = board.current = {
        cols,
        rows,
        text,
        path,
        design: stamp(text, path, cols, rows),
        heights: new Float32Array(rows * cols),
        speeds: new Float32Array(rows * cols),
        color: accent,
        depth: relief,
        material: pins(accent, relief)
      };
    }
    if (m.text !== text || path !== m.path) {
      m.design = stamp(text, path, cols, rows);
      m.text = text;
      m.path = path;
    }
    if (m.color !== accent || m.depth !== relief) {
      m.material = pins(accent, relief);
      m.color = accent;
      m.depth = relief;
    }
    const { sheet, w, h } = m.material;
    const pitch = width / cols;
    const ripple = wave.current;
    if (ripple) {
      ripple.age += dt;
      if (ripple.age > 1.35 || still) wave.current = null;
    }
    let moving = !!wave.current;
    ctx.fillStyle = '#080a0e';
    ctx.fillRect(0, 0, width, height);
    const brush = pointer.current;
    for (let i = 0; i < m.design.length; i++) {
      const x = i % cols,
        y = Math.floor(i / cols);
      let goal = m.design[i];
      if (brush && !still) {
        const distance = Math.hypot(x - brush.x * cols, y - brush.y * rows);
        const force = clamp(1 - distance / Math.max(0.1, radius));
        goal += (0.87 - 1.8 * goal) * force * force * (3 - 2 * force);
      }
      if (ripple && !still) {
        const dist = Math.hypot(x / cols - ripple.x, (y / rows - ripple.y) * 0.4);
        const pulse = (dist - ripple.age * 0.84) * 24;
        goal += (0.95 - 1.7 * goal) * Math.exp(-pulse * pulse) * (1 - ripple.age / 1.36);
      }
      let position = m.heights[i],
        velocity = m.speeds[i];
      if (still || (Math.abs(goal - position) < 0.002 && Math.abs(velocity) < 0.02)) {
        position = goal;
        velocity = 0;
      } else {
        for (let step = 0; step < 3; step++) {
          velocity += (((goal - position) * 510 - velocity * 29) * dt) / 3;
          position += (velocity * dt) / 3;
        }
        moving = true;
      }
      m.heights[i] = position;
      m.speeds[i] = velocity;
      const frame = Math.round(clamp(position) * levels);
      ctx.drawImage(
        sheet,
        frame * w,
        0,
        w,
        h,
        x * pitch,
        ((y + 0.5) * height) / rows - ((h - 18) * pitch) / 32,
        (w * pitch) / 32,
        (h * pitch) / 32
      );
    }
    return moving;
  });

  return (
    <button
      type="button"
      aria-label={`Send a ripple through ${text}`}
      style={{
        display: 'block',
        width: '100%',
        border: 0,
        padding: 0,
        background: '#080a0e',
        borderRadius: 'var(--radius, 12px)',
        overflow: 'hidden',
        cursor: 'crosshair',
        touchAction: 'pan-y'
      }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
        wake();
      }}
      onPointerLeave={() => {
        pointer.current = null;
        wake();
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== 'mouse') {
          pointer.current = null;
          wake();
        }
      }}
      onPointerCancel={() => {
        pointer.current = null;
        wake();
      }}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        wave.current = {
          age: 0,
          x: e.detail ? (e.clientX - box.left) / box.width : 0.5,
          y: e.detail ? (e.clientY - box.top) / box.height : 0.5
        };
        wake();
        onPress?.();
      }}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{ width: '100%', aspectRatio: '5 / 2', display: 'block', color: color || 'var(--primary, #528cff)' }}
      />
    </button>
  );
}
