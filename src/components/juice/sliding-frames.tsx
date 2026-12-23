'use client';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';
import { useRef, useState } from 'react';
export interface Frame {
  src: string;
  alt: string;
}
export default function SlidingFrames({
  images,
  expansion = 6,
  onChange
}: {
  images: readonly Frame[];
  expansion?: number;
  onChange?: (i: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    growth = useRef<{ size: number; v: number }[]>([]);
  const [at, set] = useState(0),
    active = Math.min(images.length - 1, at);
  function select(i: number) {
    set(i);
    onChange?.(i);
  }
  useOnscreenFrame(root, (_, dt, still) => {
    let more = false;
    root.current!.querySelectorAll('button').forEach((el, i) => {
      const a = (growth.current[i] ??= { size: i === active ? 1 : 0, v: 0 });
      const goal = +(active === i);
      for (let j = 0; j < 3; j++) {
        a.v += (((goal - a.size) * 190 - a.v * 23) * dt) / 3;
        a.size += (a.v * dt) / 3;
      }
      if (still || Math.abs(goal - a.size) + Math.abs(a.v) < 0.001) {
        a.size = goal;
        a.v = 0;
      } else more = true;
      el.style.flexGrow = String(1 + a.size * (expansion - 1));
      const image = el.querySelector('img')!;
      image.style.transform =
        'scale(' + (1.18 - 0.18 * a.size) + ') translateX(' + (i < active ? -1 : 1) * (1 - a.size) * 6 + '%)';
      image.style.filter = 'saturate(' + (0.45 + 0.55 * a.size) + ') brightness(' + (0.62 + 0.38 * a.size) + ')';
      const label = el.querySelector('span')!;
      label.style.opacity = String(Math.max(0, a.size * 2 - 1));
      label.style.transform = 'translateY(' + (1 - a.size) * 24 + 'px)';
    });
    return more;
  });
  return (
    <div
      ref={root}
      style={{ display: 'flex', gap: 5, width: '94%', maxWidth: 840, height: 'min(86%,370px)', minHeight: 174 }}
    >
      {images.map((item, i) => (
        <button
          type="button"
          key={i}
          aria-label={item.alt}
          aria-pressed={i === active}
          tabIndex={i === active ? 0 : -1}
          onClick={() => select(i)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              const n = (active + (e.key === 'ArrowRight' ? 1 : -1) + images.length) % images.length;
              select(n);
              root.current!.querySelectorAll('button')[n].focus();
            }
          }}
          style={{
            position: 'relative',
            border: 0,
            background: '#111',
            borderRadius: 'var(--radius,14px)',
            flex: '1 1 0',
            minWidth: 0,
            overflow: 'hidden',
            cursor: 'pointer',
            padding: 0
          }}
        >
          <img
            src={item.src}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <span
            style={{
              position: 'absolute',
              inset: 'auto 0 0',
              background: 'linear-gradient(transparent,#000c)',
              textAlign: 'left',
              padding: '42px 14px 16px',
              fontSize: 16,
              color: 'white',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {item.alt}
          </span>
        </button>
      ))}
    </div>
  );
}
