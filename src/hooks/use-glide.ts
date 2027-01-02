import { useLayoutEffect, useRef, type RefObject } from 'react';

interface Place { x: number; y: number; width: number; height: number; element: HTMLElement }

/**
 * Slides everything marked `data-glide="key"` from its old place to its new one after each render.
 * New keys fade in. Removed ones leave a copy behind that fades out. `root` must be positioned.
 * Add `data-held="pointer"` to anything you are moving yourself, such as a card under the pointer.
 */
export function useGlide(root: RefObject<HTMLElement | null>, { duration = 420, stagger = 0 } = {}) {
  const last = useRef<{ width: number; places: Map<string, Place> } | null>(null);

  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const frame = box.getBoundingClientRect();
    const scale = frame.width / box.offsetWidth || 1;
    const before = last.current;
    // After a resize everything has moved, so only remember the new places.
    const moving = before?.width === box.offsetWidth && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const places = new Map<string, Place>();
    const easing = 'cubic-bezier(0.22, 1.1, 0.36, 1)';

    Array.from(box.querySelectorAll<HTMLElement>('[data-glide]'), (element, order) => {
      const key = element.dataset.glide!;
      const held = element.dataset.held === 'pointer';
      const own = element.style.transform;
      if (held) element.style.transform = 'none';
      const shown = element.getBoundingClientRect();
      if (held) element.style.transform = own;
      const running = element.getAnimations().find(animation => animation.id === 'glide');
      const shift = running ? new DOMMatrix(getComputedStyle(element).transform) : { m41: 0, m42: 0 };
      const x = (shown.left - frame.left) / scale - shift.m41;
      const y = (shown.top - frame.top) / scale - shift.m42;
      places.set(key, { x, y, width: element.offsetWidth, height: element.offsetHeight, element });
      if (!moving || held) return;
      const old = before!.places.get(key);
      const timing = { duration, easing, delay: Math.min(order * stagger, 240), fill: 'backwards' as const, id: 'glide' };
      if (!old) {
        element.animate([{ opacity: 0, transform: 'translate(0, 8px)' }, { opacity: 1, transform: 'translate(0, 0)' }], timing);
        return;
      }
      if (Math.abs(old.x - x) + Math.abs(old.y - y) < 0.5) return;
      running?.cancel();
      element.animate([{ transform: `translate(${old.x + shift.m41 - x}px, ${old.y + shift.m42 - y}px)` }, { transform: 'translate(0, 0)' }], timing);
    });

    if (moving) for (const [key, { x, y, width, height, element }] of before!.places) {
      if (places.has(key) || element.isConnected || element.tagName === 'TR') continue;
      const ghost = element.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('data-glide');
      ghost.removeAttribute('id');
      ghost.inert = true;
      Object.assign(ghost.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`, margin: '0', pointerEvents: 'none' });
      box.append(ghost);
      ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.94)' }], { duration: duration * 0.5, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => ghost.remove());
    }
    last.current = { width: box.offsetWidth, places };
  });
}
