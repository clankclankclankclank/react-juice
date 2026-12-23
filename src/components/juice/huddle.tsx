'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface HuddlePerson {
  name: string;
  /** Photo address. Without one, a small pixel portrait is made from the name. */
  src?: string;
}

export interface HuddleProps {
  people: readonly HuddlePerson[];
  /** Name of the group for screen readers. */
  label: string;
  /** Called when someone is pressed. */
  onSelect?: (person: HuddlePerson) => void;
  /** Size of each avatar in pixels. It shrinks when there isn't room. */
  size?: number;
  /** How much the one you point at grows. */
  grow?: number;
  /** Space between avatars in pixels. */
  gap?: number;
  /** How tightly they pull together. */
  pull?: number;
  className?: string;
  style?: CSSProperties;
}

interface Body { x: number; y: number; vx: number; vy: number; r: number; vr: number }

/** An avatar group that behaves like a crowd. The person you point at steps forward and the rest shuffle round. */
export default function Huddle({ people, label, onSelect, size = 60, grow = 1.7, gap = 6, pull = 1, className, style }: HuddleProps) {
  const root = useRef<HTMLDivElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const tag = useRef<HTMLSpanElement>(null);
  const bodies = useRef<Body[]>([]);
  const [active, setActive] = useState(-1);

  useOnscreenFrame(root, (_, delta, still) => {
    if (!root.current) return false;
    const width = root.current.clientWidth;
    const height = root.current.clientHeight;
    const count = people.length;
    if (!count || !width) return false;
    // Packed circles fill about seven tenths of the space, and the big one needs some to spare.
    const fit = Math.sqrt((width * height * 0.5) / (count + grow * grow - 1));
    const base = Math.min(size, fit, height / (grow * 1.15)) / 2;
    const list = bodies.current;
    list.length = Math.min(list.length, count);
    for (let i = list.length; i < count; i++) {
      // Start on a sunflower spiral. It is even, and the same for everyone.
      const angle = i * 2.39996;
      const far = Math.sqrt(i + 0.3) * (base * 2 + gap) * 0.56;
      list.push({ x: Math.cos(angle) * far, y: Math.sin(angle) * far, vx: 0, vy: 0, r: still ? base : base * 0.2, vr: 0 });
    }
    // Wide spaces give a wide crowd.
    const wide = Math.min(1, (height / width) ** 0.8);
    const steps = still ? 240 : Math.max(1, Math.ceil(delta / 0.008));
    const dt = still ? 0.012 : delta / steps;
    let energy = 0;
    for (let s = 0; s < steps; s++) {
      energy = 0;
      list.forEach((b, i) => {
        const goal = i === active ? base * grow : base;
        b.vr += ((goal - b.r) * 260 - b.vr * 21) * dt;
        b.r += b.vr * dt;
        b.vx += (-b.x * 34 * wide * pull - b.vx * 9) * dt;
        b.vy += (-b.y * 34 * pull - b.vy * 9) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      });
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const a = list[i];
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y || 0.01;
          const d = Math.hypot(dx, dy);
          const over = a.r + b.r + gap - d;
          if (over <= 0) continue;
          // The person who grew holds their ground and the others give way.
          const share = i === active ? 0.12 : j === active ? 0.88 : 0.5;
          const push = over * 0.42;
          const [nx, ny] = [dx / d, dy / d];
          a.x -= nx * push * share; a.y -= ny * push * share;
          b.x += nx * push * (1 - share); b.y += ny * push * (1 - share);
          const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (closing < 0) {
            a.vx += closing * nx * share; a.vy += closing * ny * share;
            b.vx -= closing * nx * (1 - share); b.vy -= closing * ny * (1 - share);
          }
        }
      }
      list.forEach((b, i) => {
        b.x = Math.max(b.r - width / 2, Math.min(width / 2 - b.r, b.x));
        b.y = Math.max(b.r - height / 2, Math.min(height / 2 - b.r, b.y));
        energy = Math.max(energy, Math.hypot(b.vx, b.vy), Math.abs(b.vr), Math.abs((i === active ? base * grow : base) - b.r) * 9);
      });
    }
    list.forEach((b, i) => {
      const spot = spots.current[i];
      if (!spot) return;
      // Scaling a full-size avatar keeps faces sharp and avoids layout work.
      spot.style.width = spot.style.height = `${base * grow * 2}px`;
      spot.style.transform = `translate(${width / 2 + b.x - base * grow}px, ${height / 2 + b.y - base * grow}px) scale(${Math.max(0, b.r / (base * grow)).toFixed(4)})`;
      spot.style.zIndex = i === active ? '1' : '';
    });
    const front = list[active];
    if (tag.current && front) {
      const half = tag.current.offsetWidth / 2;
      const x = Math.max(half, Math.min(width - half, width / 2 + front.x));
      tag.current.style.transform = `translate(${x}px, ${height / 2 + front.y + front.r - 8}px) translateX(-50%)`;
    }
    return !still && energy > 1.2;
  });

  return (
    <div ref={root} role="group" aria-label={label} className={className} style={{ position: 'relative', width: '100%', height: 260, ...style }}>
      {people.map((person, i) => (
        <button
          key={person.name}
          ref={node => {
            spots.current[i] = node;
          }}
          type="button"
          aria-label={person.name}
          onPointerEnter={() => setActive(i)}
          onPointerLeave={() => setActive(now => (now === i ? -1 : now))}
          onFocus={() => setActive(i)}
          onBlur={() => setActive(now => (now === i ? -1 : now))}
          onClick={() => onSelect?.(person)}
          style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, padding: 0, border: 0, borderRadius: '50%', overflow: 'hidden', background: 'var(--card, #ddd)', cursor: onSelect ? 'pointer' : 'default', transform: 'scale(0)' }}
        >
          {person.src ? <img src={person.src} alt="" draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} /> : <Portrait name={person.name} />}
        </button>
      ))}
      <span
        ref={tag}
        aria-hidden
        style={{ position: 'absolute', left: 0, top: 0, zIndex: 2, padding: '4px 11px', borderRadius: 'var(--radius, 10px)', background: 'var(--foreground, #111)', color: 'var(--background, #fff)', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', pointerEvents: 'none', opacity: active < 0 ? 0 : 1, transition: 'opacity 0.15s' }}
      >
        {people[active]?.name}
      </span>
    </div>
  );
}

/** A tiny face built from the name, so the same person always looks the same. */
function Portrait({ name }: { name: string }) {
  let seed = 2166136261;
  for (const char of name) seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619);
  const next = (n: number) => {
    seed = Math.imul(seed ^ (seed >>> 13), 1597334677) >>> 0;
    return seed % n;
  };
  const back = `color-mix(in oklab, var(--primary, #4f8dff) ${[40, 52, 66, 80, 94][next(5)]}%, var(--background, #fff))`;
  const skin = ['#f6d3b3', '#e9b48a', '#c98b5e', '#9a633d', '#6f4529'][next(5)];
  const hair = ['#1d1a1f', '#4a2f22', '#8a5a33', '#c9a15a', '#5b5f6b', '#8c3b2e'][next(6)];
  const cut = next(4);
  const smile = next(3);
  const px = (x: number, y: number, w: number, h: number, fill: string) => <rect key={`${x} ${y} ${fill}`} x={x} y={y} width={w} height={h} fill={fill} />;
  const top = 'var(--foreground, #111)';
  return (
    <svg aria-hidden viewBox="0 0 16 16" width="100%" height="100%" shapeRendering="crispEdges" style={{ display: 'block' }}>
      {px(0, 0, 16, 16, back)}
      {cut === 1 && px(3, 4, 10, 9, hair)}
      {px(3, 13, 10, 3, top)}
      {px(6, 11, 4, 3, skin)}
      {px(4, 4, 8, 8, skin)}
      {px(4, 3, 8, 2, hair)}
      {cut === 0 && px(4, 5, 2, 1, hair)}
      {cut === 1 && px(4, 5, 1, 3, hair)}
      {cut === 2 && [px(5, 2, 6, 1, hair), px(11, 5, 1, 2, hair), px(4, 5, 5, 1, hair)]}
      {cut === 3 && [px(3, 3, 1, 4, hair), px(12, 3, 1, 4, hair), px(6, 1, 4, 2, hair)]}
      {px(6, 7, 1, 1, '#1b1b1f')}
      {px(9, 7, 1, 1, '#1b1b1f')}
      {smile === 0 ? px(7, 10, 2, 1, '#8b3a3a') : smile === 1 ? px(6, 9, 4, 1, '#8b3a3a') : [px(6, 9, 1, 1, '#8b3a3a'), px(7, 10, 2, 1, '#8b3a3a'), px(9, 9, 1, 1, '#8b3a3a')]}
    </svg>
  );
}
