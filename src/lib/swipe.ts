import type { Action } from 'svelte/action';

interface SwipeOptions {
  onleft: () => void;
  onright: () => void;
}

/**
 * Horizontal swipe detection for touch/pen. Vertical scrolling is left to the
 * browser (pair with `touch-action: pan-y`). Mouse drags are ignored so text
 * stays selectable on desktop.
 */
export const swipe: Action<HTMLElement, SwipeOptions> = (node, initial) => {
  let opts = initial;
  let id: number | null = null;
  let x0 = 0;
  let y0 = 0;
  let t0 = 0;

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    id = e.pointerId;
    x0 = e.clientX;
    y0 = e.clientY;
    t0 = e.timeStamp;
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5 && e.timeStamp - t0 < 900) {
      (dx < 0 ? opts.onleft : opts.onright)();
    }
  };
  const cancel = () => (id = null);

  node.addEventListener('pointerdown', down);
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', cancel);

  return {
    update: (o) => (opts = o),
    destroy() {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', cancel);
    },
  };
};
