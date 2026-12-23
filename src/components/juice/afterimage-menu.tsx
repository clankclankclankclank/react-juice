'use client';
import { useRef, useState } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export type Project = { title: string; src: string; subtitle?: string };
type Props = {
  items: readonly Project[];
  label?: string;
  spread?: number;
  follow?: number;
  framed?: boolean;
  onSelect: (item: Project, index: number) => void;
};

const serial = (n: number) => String(n).padStart(2, '0');
export default function AfterimageMenu({
  items,
  label = 'Selected work',
  spread = 12,
  follow = 0.7,
  framed = true,
  onSelect
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const active = order[0] < items.length ? order[0] : 0;
  const target = useRef({ x: 0, y: 0 });
  const positions = useRef(new Map<number, { x: number; y: number; angle: number; scale: number }>());
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const el = root.current!;
    let moving = false;
    const width = el.clientWidth;
    const height = el.clientHeight;
    el.querySelectorAll<HTMLElement>('[data-print]').forEach((node) => {
      const i = Number(node.dataset.print);
      const rank = Number(node.dataset.rank);
      const side = rank % 2 ? -1 : 1;
      const dest = {
        x: width * ((still ? 0 : target.current.x) * follow + side * rank * spread * 0.0018),
        y: height * ((still ? 0 : target.current.y) * follow + rank * 0.008),
        angle: spread * (side * (0.28 + rank * 0.54) + (still ? 0 : target.current.x * 2)),
        scale: 1 - rank * 0.052
      };
      const last = positions.current.get(i) ?? { ...dest };
      const ease = 1 - Math.exp((-dt * 18) / (1 + rank * 0.65));
      for (const key of ['x', 'y', 'angle', 'scale'] as const) {
        const diff = dest[key] - last[key];
        if (still || Math.abs(diff) < 0.001) last[key] = dest[key];
        else {
          last[key] += ease * diff;
          moving = true;
        }
      }
      positions.current.set(i, last);
      node.style.transform = `translate(${last.x}px,${last.y}px) rotate(${last.angle}deg) scale(${last.scale})`;
    });
    return moving;
  });
  function choose(i: number) {
    if (i !== active) setOrder((old) => [i, ...old.filter((j) => j !== i && j < items.length)]);
  }
  function point(x: number, y: number) {
    target.current = { x, y };
    wake();
  }
  const prints = [...new Set([active, ...order, ...items.map((_, i) => i)])]
    .filter((i) => i < items.length)
    .slice(0, 4);
  return (
    <div
      className="rp-after"
      ref={root}
      role="group"
      aria-label={label}
      onPointerLeave={() => point(0, 0)}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return;
        const rect = e.currentTarget.getBoundingClientRect();
        point(
          ((e.clientX - rect.left) / rect.width) * 0.12 - 0.06,
          ((e.clientY - rect.top) / rect.height - 0.5) * 0.43
        );
      }}
    >
      <style>{css}</style>
      <div className="a-head">
        <span>{label}</span>
        <span>({serial(items.length)})</span>
      </div>
      <div className="a-rows">
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            data-active={active === i}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') choose(i);
            }}
            onFocus={() => choose(i)}
            onClick={() => {
              choose(i);
              onSelect(item, i);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
              e.preventDefault();
              const next = (items.length + i + (e.key === 'ArrowDown' ? 1 : -1)) % items.length;
              root.current?.querySelectorAll('button')[next]?.focus();
            }}
          >
            <span>{serial(i + 1)}</span>
            <strong>{item.title}</strong>
            <small>{item.subtitle}</small>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 20 20 4M4 4h16v16" />
            </svg>
          </button>
        ))}
      </div>
      <div className="a-pile" aria-hidden="true">
        {prints.map((i, rank) => (
          <div key={i} data-print={i} data-rank={rank} data-frame={framed} style={{ zIndex: 4 - rank }}>
            <img alt="" src={items[i].src} draggable={false} />
            {framed && (
              <span>
                {items[i].title}
                <b>№ {serial(i + 1)}</b>
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
const css = `
.rp-after{position:relative;container-type:inline-size;width:100%;color:var(--foreground,#171717);isolation:isolate}
.rp-after .a-head,.rp-after button{display:flex;align-items:center;justify-content:space-between;gap:2cqw;border:0;border-bottom:1px solid color-mix(in srgb,currentColor 24%,transparent);width:100%;padding:2.1cqw 0}
.rp-after .a-head,.rp-after button span,.rp-after small,.rp-after [data-print] span{font:500 clamp(10px,1.35cqw,14px)/1.2 ui-monospace,monospace;letter-spacing:.045em;text-transform:uppercase}
.rp-after button{background:transparent;text-align:left;color:inherit;cursor:pointer;min-height:44px}
.rp-after strong{font:500 6.9cqw/1 "Funnel Display Variable",system-ui,sans-serif;letter-spacing:-.065em;flex:1;overflow-wrap:anywhere}
.rp-after button span,.rp-after small{opacity:.73}
.rp-after button[data-active=true] strong{transform:translateX(2cqw);color:var(--primary,#3250db)}
.rp-after button[data-active=true] span{color:var(--primary,#3250db);opacity:1}
.rp-after svg{fill:none;stroke:currentColor;stroke-width:1.4;width:3.2cqw;transform:rotate(45deg)}
.rp-after [data-active=true] svg{transform:none}
.rp-after .a-pile{position:absolute;left:60%;top:54%;width:23%;aspect-ratio:4/5;translate:-50% -50%;pointer-events:none}
.rp-after [data-print]{position:absolute;inset:0;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden;background:#f6f4ef;color:#111;border-radius:calc(var(--radius,10px)*.28);box-shadow:0 1px 3px #0003,0 8px 15px #0002,0 18px 32px #0002}
.rp-after [data-frame=true]{padding:.85cqw}
.rp-after [data-print] span{display:flex;justify-content:space-between;margin-top:.8cqw;font-size:1.05cqw}
.rp-after img{width:100%;object-fit:cover;min-height:0;flex:1}
@media(prefers-reduced-motion:no-preference){
.rp-after strong,.rp-after svg{transition:transform .38s cubic-bezier(.16,.85,.16,1),color .2s}
.rp-after [data-rank="0"] img{animation:rp-develop .46s cubic-bezier(.2,.7,.3,1)}
}
@keyframes rp-develop{from{scale:1.14;filter:brightness(1.4)}}
@container (width < 580px){
.rp-after small{display:none}
.rp-after .a-pile{left:71%;width:28%}
.rp-after button{padding:3cqw 0}
.rp-after strong{font-size:7.9cqw}
.rp-after svg{width:4.6cqw}
.rp-after [data-print] span{font-size:1.5cqw}
}
`;
