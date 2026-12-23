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

/** True when landing on `/` with a section hash (e.g. `/#about` from `/team.html`) so we jump straight to content instead of re-playing the Enter gate. */
export const shouldSkipIntro = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hash.length > 1;
};

/** Resolve a target selector/element to its unpinned document Y position (handles GSAP ScrollTrigger .pin-spacer wrappers). */
function resolveTargetY(target: string | HTMLElement, offset = 0): number | null {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return null;
  const anchor = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
  const rect = anchor.getBoundingClientRect();
  return Math.max(0, rect.top + window.scrollY + offset);
}

/** Smoothly scroll to a selector / element / y position, with or without Lenis. */
export function scrollToTarget(target: string | HTMLElement | number, offset = 0) {
  const y = typeof target === 'number' ? Math.max(0, target + offset) : resolveTargetY(target, offset);
  if (y === null) return;
  if (lenis) {
    lenis.start();
    lenis.scrollTo(y, { force: true, duration: 1.0, easing: (t) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  window.scrollTo({ top: y, behavior });
}

/** Seeded RNG so vector scenes are stable between renders. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
