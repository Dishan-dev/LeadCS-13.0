import type { CSSProperties, ReactNode } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/* Shared by the two scroll-driven 3D scenes: the river and the temple. */

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const EYEBROW = 'font-nav text-[12px] font-semibold uppercase tracking-[0.28em] text-gold max-md:tracking-[0.2em] max-md:text-[#ffd27a]';
export const TITLE = 'font-display text-[clamp(2.4rem,6vw,5rem)] uppercase leading-[1] tracking-[0.04em] text-papyrus max-[359px]:text-[2rem] short:text-[1.8rem]';

/**
 * A stage and its picture are as tall as the screen without the phone's address bar, so nothing is resized while
 * that bar slides in and out. The words sit in a [data-view] box that is always fully visible, and since the
 * sections are measured in the same unit (svh), scroll positions are counted with its height.
 */
export const viewHeight = (stage: HTMLElement) => stage.querySelector<HTMLElement>('[data-view]')!.offsetHeight;

/** The cursor, or a sideways drag on a touch screen, tilts the camera. Scrolling with a finger does not. */
export function followPointer(target: { set: (x: number, y: number) => unknown }) {
  const move = (e: PointerEvent) => target.set((e.clientX / window.innerWidth) * 2 - 1, e.pointerType === 'touch' ? 0 : -((e.clientY / window.innerHeight) * 2 - 1));
  const release = (e: PointerEvent) => e.pointerType === 'touch' && target.set(0, 0);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  return () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  };
}

let webgl: boolean | undefined;
/** False without WebGL or when the visitor prefers reduced motion: show the ordinary sections instead. */
export function canRun3D() {
  if (prefersReducedMotion()) return false;
  if (webgl === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      webgl = Boolean(gl);
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

/** Turns stops with a `scroll` cost (in % of screen height) into positions along a pinned section. */
export function makeRoute(stops: { scroll: number }[]) {
  const length = stops.reduce((sum, s) => sum + s.scroll, 0);
  let sum = 0;
  const starts = stops.map((s) => (sum += s.scroll) / length);
  return {
    /** Length of the whole route, in % of screen height. */
    length,
    /** Scroll progress (0..1) at which a stop is reached. */
    progressAt: (stop: number) => starts[stop],
    /** Scroll progress -> position in stops, e.g. 2.5 is halfway from stop 2 to 3. */
    stopAt(p: number) {
      for (let i = 1; i < starts.length; i++) {
        if (p <= starts[i]) return i - 1 + Math.max(0, p - starts[i - 1]) / (starts[i] - starts[i - 1]);
      }
      return starts.length - 1;
    },
  };
}

/** Text shown while the camera is between two stops (inclusive). */
export function Caption({ from, to = from, className = '', children }: { from: number; to?: number; className?: string; children: ReactNode }) {
  return (
    <div data-from={from} data-to={to} className={`invisible absolute opacity-0 ${className}`}>
      {children}
    </div>
  );
}

/** Finds the captions in a stage; the returned function fades them for a position along the route. */
export function captionsIn(stage: HTMLElement) {
  const captions = Array.from(stage.querySelectorAll<HTMLElement>('[data-from]'), (node) => ({ node, from: Number(node.dataset.from), to: Number(node.dataset.to), shown: -1 }));
  return (at: number) => {
    for (const c of captions) {
      const away = Math.max(c.from - at, at - c.to, 0);
      const o = clamp01((0.46 - away) / 0.2);
      if (o === c.shown) continue;
      c.shown = o;
      c.node.style.opacity = o.toFixed(3);
      c.node.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      c.node.style.transform = `translate3d(0, ${((1 - o) * (at < c.from ? 26 : -26)).toFixed(1)}px, 0)`;
    }
  };
}

/** Invisible marker so #links and the menu can find a place along a route. */
export function Marker({ id, route, from, to }: { id: string; route: { progressAt: (stop: number) => number }; from: number; to: number }) {
  const start = route.progressAt(from);
  const style: CSSProperties = {
    top: `calc((100% - 100svh) * ${start.toFixed(4)})`,
    height: `calc((100% - 100svh) * ${(route.progressAt(to) - start).toFixed(4)})`,
  };
  return <div id={id} aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={style} />;
}

/**
 * Watches one element coming on and off screen. A busy browser hands over several changes at once, oldest
 * first, so only the last one says where things stand now.
 */
export const watchScreen = (fn: (visible: boolean) => void, rootMargin: string) => new IntersectionObserver((entries) => fn(entries[entries.length - 1].isIntersecting), { rootMargin });

/**
 * Dissolves a pinned stage into the scene waiting underneath it.
 * The camera glides after the scroll, so a fast scroll leaves the section before the picture has caught up.
 * The stage then stays pinned (its track is longer than the section) and fades out in place, instead of sliding away like a sheet.
 */
export function dissolver(section: HTMLElement, stage: HTMLElement) {
  let left = 0;
  let last = performance.now();
  /** @param eased how far it has dissolved for the camera; @param scrolled the same for the scroll bar. Returns 0..1. */
  return (eased: number, scrolled: number) => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const past = viewHeight(stage) - section.getBoundingClientRect().bottom;
    left = past > 1 ? Math.min(1, left + dt / 0.55) : Math.max(0, left - dt / 0.3);
    // on the way back up the scene underneath moves away again, so this one has to cover it in time
    const gone = Math.min(Math.max(eased, left), past > 1 ? 1 : clamp01(scrolled / 0.15));
    stage.style.opacity = String(1 - gone * gone * (3 - 2 * gone));
    stage.style.visibility = gone === 1 ? 'hidden' : '';
    return gone;
  };
}

/** Has the visitor scrolled past this section while its stage is still fading out? */
export const stillFading = (section: HTMLElement, stage: HTMLElement) => stage.style.visibility !== 'hidden' && section.getBoundingClientRect().bottom <= viewHeight(stage);
