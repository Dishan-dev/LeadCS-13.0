import Lenis from 'lenis';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;

/** Something fills the screen on top of the page: once it has opened, the 3D behind it stands still. Returns how to let it go on. */
export function coverPage() {
  const page = document.documentElement;
  const timer = window.setTimeout(() => page.toggleAttribute('data-covered', true), 900);
  return () => {
    window.clearTimeout(timer);
    page.removeAttribute('data-covered');
  };
}
export const isCovered = () => document.documentElement.hasAttribute('data-covered');

/** Smoothly scroll to a selector / element / y position, with or without Lenis. A selector takes the keyboard along. */
export function scrollToTarget(target: string | HTMLElement | number, offset = 0) {
  if (typeof target === 'string') {
    const el = document.querySelector<HTMLElement>(target);
    // the marks along the 3D routes are empty; the section around them is what a keyboard goes on from
    const place = el?.closest<HTMLElement>('section, .crown') ?? el;
    if (place) {
      place.tabIndex = -1;
      place.focus({ preventScroll: true });
    }
  }
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior });
  } else {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior });
  }
}

/** Goes there at once, with nothing in between. */
export function jumpTo(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: 'instant' });
}

/** Out of sight and out of the mouse's reach, but still there for the Tab key: see followFocus. */
export const setAway = (el: HTMLElement | null, away: boolean) => el?.toggleAttribute('data-away', away);

/** When the Tab key reaches something that is out of sight, the page goes to where it can be seen. */
export function followFocus(root: HTMLElement, placeOf: (el: HTMLElement) => number | null) {
  const onFocus = (e: FocusEvent) => {
    const hidden = (e.target as HTMLElement).closest<HTMLElement>('[data-away]');
    const y = hidden && placeOf(hidden);
    if (y === null) return;
    jumpTo(y);
    // the browser may scroll on its own right after
    requestAnimationFrame(() => jumpTo(y));
  };
  root.addEventListener('focusin', onFocus);
  return () => root.removeEventListener('focusin', onFocus);
}

/** Seeded RNG so vector scenes are stable between renders. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
