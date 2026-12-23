'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface ConcertinaItem {
  title: string;
  body: ReactNode;
}

export interface ConcertinaProps extends Omit<ComponentProps<'div'>, 'onToggle'> {
  items: readonly ConcertinaItem[];
  /** Positions of the open items from 0, when you control them. */
  open?: readonly number[];
  /** Open at the start, when you don't. */
  defaultOpen?: readonly number[];
  onOpenChange?: (open: number[]) => void;
  /** Lets more than one stay open. */
  multiple?: boolean;
  /** How many times each answer is folded. */
  folds?: number;
  /** How dark the creases get, from 0 to 1. */
  shade?: number;
  /** How springy the paper is, from 0 to 1. */
  spring?: number;
  /** Heading level of each title. */
  level?: 2 | 3 | 4;
}

/** Questions whose answers unfold like a creased sheet of paper. */
export default function Concertina({ items, open, defaultOpen = [], onOpenChange, multiple = false, folds = 4, shade = 0.5, spring = 0.35, level = 3, style, ...rest }: ConcertinaProps) {
  const [inner, setInner] = useState<readonly number[]>(defaultOpen);
  const opened = open ?? inner;
  const toggle = (i: number) => {
    const others = multiple ? opened.filter(n => n !== i) : [];
    const next = opened.includes(i) ? others : [...others, i];
    setInner(next);
    onOpenChange?.(next);
  };
  return (
    <div {...rest} style={{ display: 'grid', gap: 8, width: '100%', textAlign: 'left', ...style }}>
      {items.map((item, i) => <Leaf key={i} item={item} open={opened.includes(i)} onToggle={() => toggle(i)} folds={Math.max(1, Math.round(folds))} shade={shade} spring={spring} level={level} />)}
    </div>
  );
}

function Leaf({ item, open, onToggle, folds, shade, spring, level }: { item: ConcertinaItem; open: boolean; onToggle: () => void; folds: number; shade: number; spring: number; level: 2 | 3 | 4 }) {
  const id = useId();
  const Heading = `h${level}` as const;
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const mark = useRef<SVGPathElement>(null);
  // The frame below owns these styles, so React only ever sets the first ones.
  const [start] = useState(open);
  const fold = useRef({ at: open ? 1 : 0, speed: 0 });

  useOnscreenFrame(root, (_, delta, still) => {
    const f = fold.current;
    const goal = open ? 1 : 0;
    const box = panel.current!;
    const sheet = paper.current!;
    if (still) Object.assign(f, { at: goal, speed: 0 });
    const parts = Math.max(1, Math.ceil(delta / 0.008));
    for (let i = 0; i < parts; i++) {
      f.speed += ((goal - f.at) * 150 - f.speed * 24.5 * (1 - spring * 0.6)) * (delta / parts);
      f.at += f.speed * (delta / parts);
    }
    const busy = Math.abs(goal - f.at) > 0.002 || Math.abs(f.speed) > 0.02;
    mark.current!.setAttribute('d', `M2 ${7 - 3 * (1 - f.at)}L7 ${7 + 3 * (1 - f.at)}L12 ${7 - 3 * (1 - f.at)}`);

    if (!busy) {
      f.at = goal;
      sheet.replaceChildren();
      Object.assign(box.style, { height: open ? 'auto' : '0px', visibility: open ? 'visible' : 'hidden' });
      answer.current!.style.opacity = '1';
      return false;
    }

    box.style.visibility = 'visible';
    answer.current!.style.opacity = '0';
    const tall = answer.current!.offsetHeight;
    if (sheet.childElementCount !== folds) {
      // Each strip shows its own slice of a copy of the answer. The real one stays in place for screen readers.
      sheet.replaceChildren(...Array.from({ length: folds }, () => {
        const strip = document.createElement('div');
        const copy = answer.current!.cloneNode(true) as HTMLElement;
        const dark = document.createElement('div');
        copy.style.opacity = '1';
        copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
        strip.style.cssText = 'position:absolute;left:0;right:0;overflow:hidden;background:var(--card, #f4f4f5)';
        dark.style.cssText = 'position:absolute;inset:0;background:#000';
        strip.append(copy, dark);
        return strip;
      }));
    }
    const strip = tall / folds;
    // Past flat the paper bends the other way a touch, which is where the bounce shows.
    const angle = (1 - f.at) * (Math.PI / 2);
    const depth = 900 / (900 + strip * Math.abs(Math.sin(angle)));
    const step = Math.max(0, strip * Math.cos(angle) * depth);
    box.style.height = `${step * folds}px`;
    [...sheet.children].forEach((child, i) => {
      const { style } = child as HTMLElement;
      const even = i % 2 === 0;
      style.height = `${strip + 0.6}px`;
      style.top = `${even ? i * step : (i + 1) * step - strip}px`;
      style.transformOrigin = even ? '50% 0' : '50% 100%';
      style.transform = `perspective(900px) rotateX(${(even ? -1 : 1) * Math.abs(angle)}rad)`;
      (child.firstElementChild as HTMLElement).style.transform = `translateY(${-i * strip}px)`;
      (child.lastElementChild as HTMLElement).style.opacity = String(Math.min(1, Math.abs(Math.sin(angle)) * shade * (even ? 1 : 0.35)));
    });
    return true;
  });

  return (
    <div ref={root} style={{ borderRadius: 'var(--radius, 10px)', background: 'var(--card, #f4f4f5)', color: 'var(--card-foreground, inherit)', overflow: 'hidden' }}>
      <Heading style={{ margin: 0, font: 'inherit' }}>
        <button
          type="button"
          id={`${id}t`}
          aria-expanded={open}
          aria-controls={`${id}p`}
          onClick={onToggle}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, width: '100%', padding: '16px 20px', border: 0, borderRadius: 'inherit', outlineOffset: -3, background: 'none', color: 'inherit', font: 'inherit', fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}
        >
          {item.title}
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--primary, #4f8dff)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path ref={mark} d={start ? 'M2 7L7 7L12 7' : 'M2 4L7 10L12 4'} /></svg>
        </button>
      </Heading>
      <div ref={panel} id={`${id}p`} role="region" aria-labelledby={`${id}t`} style={{ position: 'relative', height: start ? 'auto' : 0, visibility: start ? 'visible' : 'hidden', overflow: 'hidden' }}>
        <div ref={answer} style={{ padding: '2px 20px 20px', lineHeight: 1.6, color: 'var(--muted-foreground, #666)' }}>{item.body}</div>
        <div ref={paper} aria-hidden inert style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
      </div>
    </div>
  );
}
