import type { CSSProperties, ReactNode } from 'react';
import { followFocus, setAway } from '../../lib/motion';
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
  const captions = Array.from(stage.querySelectorAll<HTMLElement>('[data-from]'), (node) => {
    // words only turn see-through, so screen readers find them all; a link out of sight is out of the mouse's reach
    const hides = node.matches('.voyage__spin');
    if (!hides) node.style.visibility = 'visible';
    setAway(node, true);
    return { node, hides, from: Number(node.dataset.from), to: Number(node.dataset.to), shown: -1 };
  });
  return (at: number) => {
    for (const c of captions) {
      const away = Math.max(c.from - at, at - c.to, 0);
      const o = clamp01((0.42 - away) / 0.11);
      if (o === c.shown) continue;
      c.shown = o;
      c.node.style.opacity = o.toFixed(3);
      setAway(c.node, o < 0.01);
      if (c.hides) c.node.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      c.node.style.transform = o ? `translate3d(0, ${((1 - o) * (at < c.from ? 26 : -26)).toFixed(1)}px, 0)` : '';
    }
  };
}

/** The Tab key walks the visitor along the route, to the stop of whatever it reaches (`data-from` of its caption, or its own `data-at`). */
export const walkWithFocus = (section: HTMLElement, stage: HTMLElement, route: { progressAt: (stop: number) => number }) =>
  followFocus(stage, (el) => {
    const at = Number(el.dataset.at ?? el.dataset.from);
    return window.scrollY + section.getBoundingClientRect().top + route.progressAt(at) * (section.offsetHeight - stage.offsetHeight) + 1;
  });

/** Invisible marker so #links and the menu can find a place along a route. */
export function Marker({ id, route, from, to }: { id: string; route: { progressAt: (stop: number) => number }; from: number; to: number }) {
  const start = route.progressAt(from);
  const style: CSSProperties = {
    top: `calc((100% - 100lvh) * ${start.toFixed(4)})`,
    height: `calc((100% - 100lvh) * ${(route.progressAt(to) - start).toFixed(4)})`,
  };
  return <div id={id} aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={style} />;
}
