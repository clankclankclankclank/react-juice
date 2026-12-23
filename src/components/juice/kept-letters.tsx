'use client';

import { useEffect, useLayoutEffect, useRef, type ComponentProps } from 'react';

export interface KeptLettersProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The text. Change it and the letters both versions share slide to their new places. */
  children: string;
  /** Length of the change in milliseconds. */
  duration?: number;
  /** Delay between one new letter and the next, in milliseconds. */
  stagger?: number;
  /** How far letters travel in and out, as a share of the font size. */
  travel?: number;
  /** New letters arrive in the primary color and cool down to the text color. */
  tint?: boolean;
}

interface Letter { char: string; x: number; node?: HTMLElement }

const segment = (text: string) =>
  typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter().segment(text), s => s.segment) : Array.from(text);

/** Pairs up the longest run of letters that appear in the same order in both versions. */
function match(before: Letter[], after: Letter[]) {
  const width = after.length + 1;
  const best = new Uint16Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      best[i * width + j] =
        before[i].char === after[j].char ? best[(i + 1) * width + j + 1] + 1 : Math.max(best[(i + 1) * width + j], best[i * width + j + 1]);
    }
  }
  const pairs = new Map<Letter, Letter>();
  for (let i = 0, j = 0; i < before.length && j < after.length; ) {
    if (before[i].char === after[j].char && best[i * width + j] === best[(i + 1) * width + j + 1] + 1) pairs.set(after[j++], before[i++]);
    else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** One line of text that changes by moving the letters it can keep and swapping only the rest. */
export default function KeptLetters({ children, duration = 620, stagger = 22, travel = 0.55, tint = true, style, ...rest }: KeptLettersProps) {
  const root = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const shown = useRef<{ letters: Letter[]; width: number; text: string } | null>(null);
  const running = useRef<Animation[]>([]);
  const options = useRef({ duration, stagger, travel, tint });

  const measure = () => {
    const node = text.current!.firstChild;
    const left = root.current!.getBoundingClientRect().left;
    const range = document.createRange();
    let at = 0;
    return segment(children).map((char): Letter => {
      if (!node) return { char, x: 0 };
      range.setStart(node, at);
      range.setEnd(node, (at += char.length));
      return { char, x: range.getBoundingClientRect().left - left };
    });
  };

  useEffect(() => {
    options.current = { duration, stagger, travel, tint };
  });

  useLayoutEffect(() => {
    const element = root.current!;
    const stage = layer.current!;
    const last = shown.current;
    if (last?.text === children) return;
    const { duration, stagger, travel, tint } = { ...options.current };

    // A change that lands mid-move picks every letter up from wherever it is right now.
    const from = element.getBoundingClientRect();
    if (last) for (const letter of last.letters) if (letter.node?.isConnected) letter.x = letter.node.getBoundingClientRect().left - from.left;
    const startWidth = running.current.length ? from.width : last?.width;
    running.current.forEach(animation => animation.cancel());
    running.current = [];
    stage.replaceChildren();

    const letters = measure();
    const width = element.getBoundingClientRect().width;
    shown.current = { letters, width, text: children };
    if (!last || !element.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const pairs = match(last.letters, letters);
    const kept = new Set(pairs.values());
    const place = (letter: Letter) => {
      const node = document.createElement('span');
      node.textContent = letter.char;
      node.style.cssText = 'position:absolute;left:0;top:0;white-space:pre;will-change:transform';
      stage.append(node);
      return node;
    };
    const play = (node: Element, frames: Keyframe[], timing: KeyframeAnimationOptions) => {
      const animation = node.animate(frames, { fill: 'both', ...timing });
      running.current.push(animation);
      return animation;
    };
    const glide = 'cubic-bezier(0.3, 1.25, 0.4, 1)';
    let fresh = 0;

    for (const letter of last.letters) {
      if (kept.has(letter)) continue;
      play(place(letter), [
        { transform: `translate(${letter.x}px, 0)`, opacity: 1, filter: 'blur(0)' },
        { transform: `translate(${letter.x}px, ${-travel}em) rotate(-6deg)`, opacity: 0, filter: 'blur(3px)' }
      ], { duration: duration * 0.45, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' });
    }
    for (const letter of letters) {
      const source = pairs.get(letter);
      letter.node = place(letter);
      if (source) {
        play(letter.node, [{ transform: `translate(${source.x}px, 0)` }, { transform: `translate(${letter.x}px, 0)` }], { duration, easing: glide });
        continue;
      }
      const delay = duration * 0.22 + Math.min(fresh++ * stagger, duration);
      play(letter.node, [
        { transform: `translate(${letter.x}px, ${travel}em) rotate(6deg)`, opacity: 0, filter: 'blur(3px)', ...(tint && { color: 'var(--primary, #4f8dff)' }) },
        { opacity: 1, filter: 'blur(0)', offset: 0.45, ...(tint && { color: 'var(--primary, #4f8dff)' }) },
        { transform: `translate(${letter.x}px, 0)`, opacity: 1, filter: 'blur(0)' }
      ], { duration: duration * 0.8, delay, easing: glide });
    }
    play(element, [{ width: `${startWidth}px` }, { width: `${width}px` }], { duration, easing: 'cubic-bezier(0.3, 1, 0.4, 1)', fill: 'none' });

    const total = duration * 1.02 + Math.min(fresh * stagger, duration);
    // The real text hides behind the moving letters and takes over again at the end.
    const cover = play(text.current!, [{ opacity: 0 }, { opacity: 0 }], { duration: total, fill: 'none' });
    cover.onfinish = () => {
      running.current = [];
      stage.replaceChildren();
    };
  }, [children]);

  useEffect(() => {
    // Late fonts and resizes move the letters, so the next change needs fresh starting points.
    const refresh = () => {
      if (!running.current.length && shown.current && root.current) shown.current = { ...shown.current, letters: measure(), width: root.current.getBoundingClientRect().width };
    };
    const resize = new ResizeObserver(refresh);
    resize.observe(root.current!);
    return () => resize.disconnect();
  }, [children]);

  return (
    <span {...rest} ref={root} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'pre', ...style }}>
      <span ref={text}>{children}</span>
      <span ref={layer} aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', userSelect: 'none' }} />
    </span>
  );
}
