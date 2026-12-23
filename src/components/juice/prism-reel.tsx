'use client';
import { useRef, useState } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export type ReelFrame = { src: string; title: string; subtitle?: string; alt?: string };
type Props = {
  items: readonly ReelFrame[];
  facets?: number;
  refraction?: number;
  duration?: number;
  thumbnails?: boolean;
  onIndexChange?: (index: number) => void;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const serial = (n: number) => String(n).padStart(2, '0');

// Crop each sample in source space. Only the travelling edge passes through the glass.
function paint(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, w: number, dx = 0, zoom = 1) {
  const { width, height } = ctx.canvas;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
  ctx.drawImage(
    image,
    image.naturalWidth / 2 + (x + dx - width / 2) / scale,
    (image.naturalHeight - height / scale) / 2,
    w / scale,
    height / scale,
    x,
    0,
    w,
    height
  );
}

export default function PrismReel(props: Props) {
  return props.items.length ? <Reel {...props} /> : null;
}

function Reel({ items, facets = 24, refraction = 1, duration = 850, thumbnails = true, onIndexChange }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const active = Math.max(0, Math.min(index, items.length - 1));
  const motion = useRef({ from: 0, to: 0, progress: 0, direction: 1, goal: 0 });
  const drag = useRef<{ id: number; x: number; start: number } | null>(null);
  const count = items.length;
  const wrap = (n: number) => (n + count) % count;
  const wake = useOnscreenFrame(canvas, (_, dt, still) => {
    const el = canvas.current!;
    const ctx = el.getContext('2d');
    if (!ctx) return false;
    const dpr = Math.min(devicePixelRatio, 2);
    const width = Math.round(el.clientWidth * dpr),
      height = Math.round(el.clientHeight * dpr);
    if (!width || !height) return false;
    if (el.width !== width || el.height !== height) {
      el.width = width;
      el.height = height;
    }
    const m = motion.current;
    const a = images.current[m.from],
      b = images.current[m.to];
    if (!b?.naturalWidth || !a?.naturalWidth || m.from >= count || m.to >= count) {
      const fallback = images.current[active];
      if (fallback?.naturalWidth) paint(ctx, fallback, 0, width);
      else ctx.clearRect(0, 0, width, height);
      return false;
    }
    if (!drag.current) {
      const delta = (dt * 1000) / Math.max(1, duration);
      m.progress += Math.sign(m.goal - m.progress) * Math.min(delta, Math.abs(m.goal - m.progress));
    }
    const p = still ? m.goal : m.progress;
    if (still && !drag.current) m.progress = p;
    if (p === 0 || p === 1) {
      paint(ctx, p ? b : a, 0, width);
    } else {
      // A smoothstep wave moves across discrete flutes, each cut into narrow curved samples.
      const edge = p * p * (3 - 2 * p) * 1.64 - 0.32;
      const n = Math.max(2, Math.min(80, Math.round(facets)));
      for (let i = 0; i < n; i++) {
        const x = Math.round((i * width) / n),
          w = Math.round(((i + 1) * width) / n) - x;
        const center = (i + 0.5) / n;
        const t = clamp(0.5 + (edge - (m.direction === 1 ? 1 - center : center)) / 0.64);
        if (t === 0 || t === 1) {
          paint(ctx, t ? b : a, x, w);
          continue;
        }
        const power = Math.sin(Math.PI * t);
        const bend = power * refraction;
        const samples = Math.min(24, w);
        for (let j = 0; j < samples; j++) {
          const u = (j + 0.5) / samples - 0.5;
          const left = Math.round((j * w) / samples),
            span = Math.round(((j + 1) * w) / samples) - left;
          const offset = (u * u * u * 4 + u * 0.7 + (t - 0.5) * m.direction) * bend * width * 0.065;
          paint(ctx, a, x + left, span, offset, 1 + 0.16 * bend);
          ctx.globalAlpha = clamp(2 * t - 0.5);
          paint(ctx, b, x + left, span, -offset, 1 + 0.16 * bend);
          ctx.globalAlpha = 1;
        }
        const gloss = ctx.createLinearGradient(x, 0, x + w, 0);
        gloss.addColorStop(0, 'rgba(255,255,255,.58)');
        gloss.addColorStop(0.18, 'rgba(255,255,255,.07)');
        gloss.addColorStop(1, 'rgba(0,0,0,.24)');
        ctx.globalAlpha = power;
        ctx.fillStyle = gloss;
        ctx.fillRect(x, 0, w, height);
        ctx.globalAlpha = 1;
      }
    }
    return !drag.current && m.progress !== m.goal;
  });

  function select(next: number, direction: number, resume = false) {
    if (next === active || count < 2) return;
    if (!resume) motion.current = { from: active, to: next, progress: 0, direction, goal: 1 };
    motion.current.goal = 1;
    drag.current = null;
    const thumb = images.current[next]?.parentElement;
    const strip = thumb?.parentElement;
    if (strip && thumb && strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft +=
        thumb.getBoundingClientRect().left -
        strip.getBoundingClientRect().left +
        (thumb.offsetWidth - strip.clientWidth) / 2;
    }
    setIndex(next);
    onIndexChange?.(next);
    wake();
  }
  function end(id: number, cancelled = false) {
    const start = drag.current;
    if (!start || start.id !== id) return;
    drag.current = null;
    const m = motion.current;
    if (!cancelled && (m.progress > 0.33 || (m.progress > 0.075 && performance.now() - start.start < 260)))
      select(m.to, m.direction, true);
    else {
      m.goal = 0;
      wake();
    }
  }
  const item = items[active];
  return (
    <div
      className="rp-reel"
      role="region"
      aria-label="Image gallery"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const direction = e.key === 'ArrowRight' ? 1 : -1;
        select(wrap(active + direction), direction);
      }}
    >
      <style>{css}</style>
      <canvas
        ref={canvas}
        role="img"
        aria-label={item.alt || item.title}
        onPointerDown={(e) => {
          if (count < 2 || e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, start: performance.now() };
          motion.current = { from: active, to: active, progress: 0, direction: 1, goal: 0 };
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          const dx = drag.current.x - e.clientX;
          const direction = dx >= 0 ? 1 : -1;
          motion.current = {
            from: active,
            to: wrap(active + direction),
            direction,
            goal: 0,
            progress: clamp(Math.abs(dx) / (e.currentTarget.clientWidth * 0.7))
          };
          wake();
        }}
        onPointerUp={(e) => end(e.pointerId)}
        onLostPointerCapture={(e) => end(e.pointerId, true)}
        onPointerCancel={(e) => end(e.pointerId, true)}
      />
      {failed.has(item.src) && (
        <span className="r-error" role="status">
          Image unavailable
        </span>
      )}
      <div className="r-count">
        <i />
        {serial(active + 1)} &nbsp; / &nbsp; {serial(count)}
      </div>
      <div className="r-caption" aria-live="polite" aria-atomic="true">
        <div key={active}>
          {item.subtitle && <small>{item.subtitle}</small>}
          <strong>{item.title}</strong>
        </div>
      </div>
      <div className="r-controls" hidden={count < 2}>
        <button type="button" aria-label="Previous image" onClick={() => select(wrap(active - 1), -1)}>
          <svg viewBox="0 0 24 24">
            <path d="M14 5l-7 7 7 7M7 12h15" />
          </svg>
        </button>
        <div className="r-strip" hidden={!thumbnails}>
          {items.map((frame, i) => (
            <button
              key={i}
              type="button"
              aria-label={frame.title}
              aria-pressed={active === i}
              onClick={() => select(i, Math.sign(i - active))}
            >
              <img
                alt=""
                src={frame.src}
                draggable={false}
                ref={(node) => {
                  images.current[i] = node;
                }}
                onLoad={() => {
                  if (failed.has(frame.src))
                    setFailed((old) => {
                      const next = new Set(old);
                      next.delete(frame.src);
                      return next;
                    });
                  wake();
                }}
                onError={() => {
                  setFailed((old) => new Set(old).add(frame.src));
                  wake();
                }}
              />
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next image" onClick={() => select(wrap(active + 1), 1)}>
          <svg viewBox="0 0 24 24">
            <path d="M10 5l7 7-7 7M17 12H2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

const css = `
.rp-reel{position:relative;isolation:isolate;container-type:size;width:100%;height:100%;min-height:180px;border-radius:var(--radius,14px);overflow:hidden;background:#19191b;color:white;user-select:none}
.rp-reel canvas,.rp-reel:after{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab}
.rp-reel canvas:active{cursor:grabbing}
.rp-reel .r-error{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
.rp-reel:after{content:"";z-index:1;background:linear-gradient(#0005,transparent 22%,transparent 50%,#000a);pointer-events:none}
.rp-reel .r-count,.rp-reel .r-caption,.rp-reel .r-controls{position:absolute;left:5%;z-index:2;pointer-events:none}
.rp-reel .r-count,.rp-reel small{font:500 clamp(10px,1.35cqw,14px)/1.3 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 1px 6px #0009}
.rp-reel .r-count{top:7%;display:flex;align-items:center;gap:14px}
.rp-reel .r-count i{width:10px;height:10px;border-radius:50%;background:var(--primary,#68f);box-shadow:0 0 0 3px #fff5}
.rp-reel .r-caption{bottom:8%;max-width:57%;overflow:hidden}
.rp-reel strong{display:block;font:500 min(9cqw,18cqh)/1.08 "Funnel Display Variable",system-ui,sans-serif;letter-spacing:-.065em;overflow-wrap:anywhere}
.rp-reel .r-controls:not([hidden]){display:flex;align-items:center;pointer-events:auto;gap:5px;left:auto;right:5%;bottom:9%;max-width:39%;padding:5px;border-radius:14px;background:#1414168f;backdrop-filter:blur(14px);border:1px solid #fff4}
.rp-reel button{flex:none;display:grid;place-items:center;color:white;border:none;padding:0;background:none;cursor:pointer;width:36px;height:42px;border-radius:9px}
.rp-reel button:focus-visible{outline:2px solid white;outline-offset:-2px}
.rp-reel svg{width:21px;fill:none;stroke:currentColor;stroke-width:1.6}
.rp-reel button:hover{background:#fff2}
.rp-reel .r-strip:not([hidden]){display:flex;gap:4px;overflow:auto;scrollbar-width:none;padding:3px}
.rp-reel img{width:100%;height:100%;border-radius:6px;object-fit:cover;opacity:.6;min-height:0}
.rp-reel [aria-pressed]{width:32px;overflow:hidden;display:block;border-radius:6px}
.rp-reel [aria-pressed=true]{width:54px;box-shadow:0 0 0 2px white}
.rp-reel :is([aria-pressed=true],button:hover) img{opacity:1}
@media(prefers-reduced-motion:no-preference){
.rp-reel .r-caption>div{animation:rp-reel-rise .52s cubic-bezier(.2,.7,.25,1)}
.rp-reel [aria-pressed]{transition:width .4s}
}
@keyframes rp-reel-rise{from{transform:translateY(90%);opacity:0}}
@container (width < 700px){
.rp-reel .r-caption{max-width:90%;bottom:calc(7% + 70px)}
.rp-reel strong{font-size:min(14cqw,16cqh)}
.rp-reel .r-controls:not([hidden]){max-width:90%;bottom:5%;right:auto;left:5%}
}
@container (height < 320px){
.rp-reel .r-caption{bottom:9%;max-width:63%}
.rp-reel .r-controls:not([hidden]){left:auto;right:5%;bottom:10%;gap:0;padding:0}
.rp-reel .r-strip:not([hidden]){display:none}
.rp-reel .r-count{top:10%;left:auto;right:5%}
.rp-reel strong{font-size:10cqw}
}
`;
