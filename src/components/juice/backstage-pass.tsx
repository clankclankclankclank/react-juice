'use client';
import { useId, useRef, useState, type CSSProperties } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

type Props = {
  title: string;
  venue: string;
  date: string;
  serial: string;
  access?: string;
  details?: string;
  foil?: number;
  tilt?: number;
  perforated?: boolean;
  onFlip?: (back: boolean) => void;
};

// Nested ellipses describe a bent tunnel. The diffraction bands move independently of the paper.
function Engraving({ id }: { id: string }) {
  return (
    <svg className="b-ink" viewBox="0 0 520 300" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1=".15" y2=".65">
          {['#bcaaff', '#667aff', '#69ffea', '#f0ffae', '#ff9281', '#edafff', '#86beff', '#9dffec'].map((color, i) => (
            <stop key={i} offset={i / 7} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth="1.25">
        {Array.from({ length: 96 }, (_, i) => {
          const t = i / 95;
          const x = 42 + 476 * t,
            y = 282 - t * 240 + Math.sin(t * 5.3) * 49;
          return (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx={102 + 46 * Math.cos(t * 6.28)}
              ry={27 + 46 * t}
              transform={`rotate(${t * 260 - 55} ${x} ${y})`}
            />
          );
        })}
      </g>
    </svg>
  );
}

export default function BackstagePass({
  title,
  venue,
  date,
  serial,
  access = 'All access',
  details,
  tilt = 14,
  foil = 0.8,
  perforated = true,
  onFlip
}: Props) {
  const id = useId();
  const [back, setBack] = useState(false);
  const root = useRef<HTMLButtonElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pose = useRef({ x: 0, y: 0, flip: 0 });
  const wake = useOnscreenFrame(root, (_, dt, still) => {
    const card = root.current!.querySelector<HTMLElement>('.b-card')!;
    const p = pose.current;
    const dest = { x: still ? 0 : target.current.x, y: still ? 0 : target.current.y, flip: back ? 180 : 0 };
    let moving = false;
    for (const key of ['x', 'y', 'flip'] as const) {
      const d = dest[key] - p[key];
      if (still || Math.abs(d) < 0.001) p[key] = dest[key];
      else {
        p[key] += d * (1 - Math.exp(-dt * (key === 'flip' ? 8 : 15)));
        moving = true;
      }
    }
    const lift = Math.sin((p.flip * Math.PI) / 180);
    card.style.transform = `rotateX(${-p.y * tilt}deg) rotateY(${p.flip + p.x * tilt}deg) scale(${1 - 0.14 * lift})`;
    card.style.setProperty('--light-x', 44 + p.x * 54 + 35 * lift + '%');
    card.style.setProperty('--light-y', 42 + p.y * 52 + '%');
    card.style.setProperty('--hue', p.x * 170 + p.y * 60 + p.flip + 'deg');
    card.style.setProperty('--fall', -p.x * 2 + 'cqw ' + (2 - p.y * 1.4) + 'cqw');
    return moving;
  });
  function reset() {
    target.current = { x: 0, y: 0 };
    wake();
  }
  const face = (reverse: boolean) => (
    <span className="b-face" data-back={reverse} aria-hidden={back !== reverse}>
      <span className="b-body">
        {!reverse && <Engraving id={id} />}
        <span className="b-header">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <path
                d="M16 0v13"
                key={i}
                stroke="currentColor"
                strokeWidth="3.6"
                transform={`rotate(${30 * i} 16 16)`}
              />
            ))}
          </svg>
          {access}
        </span>
        {reverse ? <span className="b-info">{details || title}</span> : <strong>{title}</strong>}
        <span className="b-footer">
          <span>{date}</span>
          <span>{venue}</span>
        </span>
      </span>
      <span className="b-stub">
        <span className="b-seal" aria-hidden="true">
          ✦
        </span>
        <span className="b-bars" aria-hidden="true" />
        <span>{serial}</span>
      </span>
    </span>
  );
  return (
    <button
      className="rp-pass"
      type="button"
      ref={root}
      style={{ '--foil': foil } as CSSProperties}
      aria-label={`${title}, ${access}, ${date}, ${venue}, ${serial}. ${back ? (details || '') + ' Show front' : 'Show reverse'}`}
      data-cut={perforated}
      onClick={() => {
        setBack(!back);
        onFlip?.(!back);
      }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        target.current = {
          x: (2 * (e.clientX - box.left)) / box.width - 1,
          y: (2 * (e.clientY - box.top)) / box.height - 1
        };
        wake();
      }}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={(e) => {
        if (e.pointerType === 'touch') reset();
      }}
    >
      <style>{css}</style>
      <span className="b-card">
        {face(false)}
        {face(true)}
      </span>
    </button>
  );
}

const css = `
.rp-pass{container-type:inline-size;position:relative;display:block;width:100%;aspect-ratio:2.13;isolation:isolate;perspective:1100px;padding:0;border:none;background:none;text-align:left;cursor:pointer;touch-action:pan-y;user-select:none}
.rp-pass .b-card,.rp-pass .b-face{position:absolute;inset:0;display:flex;pointer-events:none}
.rp-pass .b-card{transform-style:preserve-3d;--light-x:44%;--light-y:42%;--hue:0deg}
.rp-pass .b-face{backface-visibility:hidden;filter:drop-shadow(var(--fall,0 2cqw) 2cqw #0004);font:600 1.85cqw/1.25 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.06em}
.rp-pass .b-face[data-back=true]{transform:rotateY(180deg)}
.rp-pass .b-body,.rp-pass .b-stub{display:flex;box-sizing:border-box;position:relative;overflow:hidden;flex-direction:column;justify-content:space-between}
.rp-pass .b-body{width:81%;padding:3.6cqw 4cqw 3.6cqw;color:#fafafa;background:#111116;border-radius:var(--radius,12px) 0 0 var(--radius,12px);box-shadow:inset 0 0 0 1px #ffffff38}
.rp-pass[data-cut=true] .b-body{mask:radial-gradient(circle at right top,transparent 1.9cqw,#000 2cqw) top/100% 51% no-repeat,radial-gradient(circle at right bottom,transparent 1.9cqw,#000 2cqw) bottom/100% 51% no-repeat}
.rp-pass[data-cut=true] .b-stub{mask:radial-gradient(circle at left top,transparent 1.9cqw,#000 2cqw) top/100% 51% no-repeat,radial-gradient(circle at left bottom,transparent 1.9cqw,#000 2cqw) bottom/100% 51% no-repeat}
.rp-pass .b-stub{width:19%;align-items:center;padding:3.7cqw 0 3.4cqw;border-left:1px dashed #2229;border-radius:0 var(--radius,12px) var(--radius,12px) 0;background:linear-gradient(125deg,#efece4,#dbdcf3 40%,#fbf6ec 65%,#c0e6ee);color:#161619;font-size:1.65cqw;letter-spacing:.08em}
.rp-pass .b-ink,.rp-pass .b-body:before{position:absolute;inset:0;width:100%;height:100%}
.rp-pass .b-ink{filter:hue-rotate(var(--hue));mask:linear-gradient(0deg,transparent 0%,#000 32%),linear-gradient(110deg,transparent 35%,#000 80%);mask-composite:intersect}
.rp-pass .b-body:before{content:"";background:repeating-linear-gradient(118deg,#fff1,transparent 1px,transparent 3px),radial-gradient(ellipse at var(--light-x) var(--light-y),#ffffff36,transparent 65%);opacity:var(--foil)}
.rp-pass .b-body:after,.rp-pass .b-stub:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 34%,#a6ffff38 44%,#fff5 48%,#ffbbde2a 53%,transparent 63%) var(--light-x) 50%/260% 100%;mix-blend-mode:overlay;opacity:var(--foil)}
.rp-pass .b-header,.rp-pass .b-footer{position:relative;display:flex;align-items:center;gap:1.4cqw}
.rp-pass .b-header svg{width:4.1cqw}
.rp-pass .b-footer{justify-content:space-between;font-size:1.8cqw}
.rp-pass .b-footer span:last-child{text-align:right}
.rp-pass strong{position:relative;font:600 10.2cqw/.88 "Funnel Display Variable",Arial,sans-serif;letter-spacing:-.075em;text-transform:none;max-width:72%;overflow-wrap:anywhere;text-shadow:0 .2cqw 1cqw #09091c80}
.rp-pass .b-bars{width:11cqw;height:21cqw;background:repeating-linear-gradient(#121218 0 .26cqw,transparent .26cqw .61cqw,#111 .61cqw 1.28cqw,transparent 1.28cqw 1.54cqw,#111 1.54cqw 1.69cqw,transparent 1.69cqw 2.1cqw,#111 2.1cqw 2.54cqw,transparent 2.54cqw 2.7cqw)}
.rp-pass .b-seal{width:10cqw;aspect-ratio:1;display:grid;place-items:center;border-radius:50%;font:6cqw/1 sans-serif;background:repeating-conic-gradient(from var(--hue),#97caff,#ecdcff,#fff6c4,#74f1df,#97caff 96deg);box-shadow:inset 0 0 0 .4cqw #fff7,0 0 0 1px #0004;color:#181820}
.rp-pass [data-back=true] .b-body{background:color-mix(in srgb,var(--primary,#3251d1) 46%,#101019)}
.rp-pass .b-info{position:relative;font:500 3.7cqw/1.15 system-ui,sans-serif;letter-spacing:-.035em;text-transform:none;text-wrap:balance}
`;
