import type { CSSProperties, ReactNode } from 'react';
import { clamp01 } from './can';

/* Shared by the two scroll-driven 3D scenes: the river and the temple. */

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
