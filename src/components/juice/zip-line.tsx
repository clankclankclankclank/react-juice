'use client';

import { useRef, type ComponentProps } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ZipLineProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What is under way, such as 'Uploading photos'. */
  label: string;
  /** How far along it is, from 0 to 1. Leave it out while you don't know. */
  value?: number;
  /** Size of one tooth in pixels. */
  tooth?: number;
  /** How far the open end spreads apart, in pixels. */
  spread?: number;
  /** Color of the closed teeth. */
  color?: string;
  /** Color of the open teeth. */
  track?: string;
  /** Shows the label and the percentage above. */
  showLabel?: boolean;
  /** Language for the percentage, such as 'de'. */
  locale?: string;
}

/** A progress bar that zips shut. The pull swings as it goes, and every tooth meets its partner. */
export default function ZipLine({
  label,
  value,
  tooth = 9,
  spread = 15,
  color = 'var(--primary, #4f8dff)',
  track = 'var(--muted-foreground, #888)',
  showLabel = true,
  locale = 'en',
  style,
  ...rest
}: ZipLineProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const known = value !== undefined;
  const goal = Math.min(1, Math.max(0, value ?? 0));
  const zip = useRef({ at: goal, speed: 0, swing: 0, swingSpeed: 0, time: 0 });
  const tall = tooth * 2 + spread * 2 + 26;

  useOnscreenFrame(root, (_, delta, still) => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return false;
    const z = zip.current;
    const width = surface.clientWidth;
    const dpr = Math.min(devicePixelRatio, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(tall * dpr)) surface.height = Math.round(tall * dpr);
    z.time += delta;
    // With no known end, it runs back and forth.
    const to = known ? goal : still ? 0.5 : 0.5 - 0.42 * Math.cos(z.time * 1.7);
    const before = z.at;
    if (still) Object.assign(z, { at: to, speed: 0, swing: 0, swingSpeed: 0 });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    const dt = delta / parts;
    for (let i = 0; i < parts; i++) {
      z.speed += ((to - z.at) * 90 - z.speed * 19) * dt;
      z.at += z.speed * dt;
    }
    // The pull trails behind the slider and swings when it stops.
    const pace = delta ? ((z.at - before) * width) / delta : 0;
    for (let i = 0; i < parts; i++) {
      z.swingSpeed += ((Math.max(-1.1, Math.min(1.1, pace / 260)) - z.swing) * 150 - z.swingSpeed * 7) * dt;
      z.swing += z.swingSpeed * dt;
    }

    const css = getComputedStyle(surface);
    const middle = tooth + spread;
    const inset = 15;
    const head = inset + z.at * (width - inset * 2);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, tall);
    // Behind the slider the rows are shut. Ahead of it they curve apart.
    const gape = (x: number) => {
      const far = Math.max(0, x - head - 5);
      return spread * (1 - Math.exp(-far / (spread * 2.4)));
    };
    const pitch = tooth * 1.1;
    for (const side of [-1, 1]) {
      context.fillStyle = css.outlineColor;
      context.globalAlpha = 0.28;
      context.beginPath();
      context.moveTo(0, middle + side * tooth * 0.55);
      for (let x = 0; x <= width; x += 4) context.lineTo(x, middle + side * (gape(x) + tooth * 0.55));
      for (let x = width; x >= 0; x -= 4) context.lineTo(x, middle + side * (gape(x) + tooth));
      context.fill();
      context.globalAlpha = 1;
      for (let i = 0; ; i++) {
        const x = (i + (side > 0 ? 0.75 : 0.25)) * pitch;
        if (x > width - 2) break;
        const open = gape(x);
        const lean = Math.atan((gape(x + 2) - open) / 2) * side;
        context.save();
        context.translate(x, middle + side * (open + tooth * 0.18));
        context.rotate(lean);
        context.fillStyle = x < head ? css.color : css.outlineColor;
        context.globalAlpha = x < head ? 1 : 0.75;
        context.beginPath();
        context.roundRect(-pitch * 0.21, -tooth * 0.55, pitch * 0.42, tooth * 1.1, pitch * 0.16);
        context.fill();
        context.restore();
      }
    }

    // The slider, with its pull hanging from the front.
    context.save();
    context.translate(head, middle);
    context.save();
    context.rotate(z.swing);
    context.strokeStyle = css.color;
    context.lineWidth = 3;
    context.lineJoin = 'round';
    context.beginPath();
    context.roundRect(-4.5, 5, 9, tooth + spread * 0.5 + 12, 4.5);
    context.stroke();
    context.restore();
    context.fillStyle = css.color;
    context.strokeStyle = css.columnRuleColor;
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-10, -tooth * 0.75);
    context.lineTo(8, -tooth * 1.15);
    context.quadraticCurveTo(13, 0, 8, tooth * 1.15);
    context.lineTo(-10, tooth * 0.75);
    context.quadraticCurveTo(-13, 0, -10, -tooth * 0.75);
    context.stroke();
    context.fill();
    context.fillStyle = css.columnRuleColor;
    context.beginPath();
    context.arc(0, 0, 2.6, 0, 7);
    context.fill();
    context.restore();
    return !known || Math.abs(to - z.at) > 0.0004 || Math.abs(z.swing) > 0.01 || Math.abs(z.swingSpeed) > 0.03;
  });

  // Servers and browsers can use different spaces before the percent sign, which React reports as an error.
  const percent = known ? new Intl.NumberFormat(locale, { style: 'percent' }).format(goal).replace(/\s/g, ' ') : '';
  return (
    <div {...rest} ref={root} style={{ width: '100%', textAlign: 'left', ...style }}>
      {showLabel && (
        <div aria-hidden style={{ display: 'flex', justifyContent: 'space-between', gap: 14, marginBottom: 6 }}>
          <span style={{ fontWeight: 600 }}>{label}</span>
          <span style={{ color: 'var(--muted-foreground, #777)', fontVariantNumeric: 'tabular-nums' }}>{percent}</span>
        </div>
      )}
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? Math.round(goal * 100) : undefined}>
        {/* The outline and rule colors are never seen. They let the browser resolve your colors for the canvas. */}
        <canvas ref={canvas} aria-hidden style={{ display: 'block', width: '100%', height: tall, color, outline: `0 solid ${track}`, columnRuleColor: 'var(--background, #fff)' }} />
      </div>
    </div>
  );
}
