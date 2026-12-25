import { useEffect, useRef, useState } from 'react';
import { canRun3D, joinWorld } from '../components/world/can';
import { isFinePointer } from '../lib/motion';
import type { RiverDusk } from './RiverDusk';

/** Pictures of the same river, taken in RiverDusk: sunset, dusk, first stars, night. */
const HOURS = [1, 2, 3, 4];

/**
 * The living river is for computers. A phone, or a very slow or costly connection, keeps the pictures: nothing more to download.
 * The browser only guesses the speed, and says "3g" of a good line on a busy day, so that does not count.
 */
function wantsLive() {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return isFinePointer() && window.innerWidth >= 1000 && !line?.saveData && !/2g/.test(line?.effectiveType ?? '') && canRun3D();
}

/** Once the page has loaded and the browser has nothing better to do. */
function whenIdle(go: () => void) {
  let timer = 0;
  const soon = () => (timer = window.setTimeout(go, 350));
  if (document.readyState === 'complete') soon();
  else window.addEventListener('load', soon, { once: true });
  return () => {
    clearTimeout(timer);
    window.removeEventListener('load', soon);
  };
}

/**
 * The evening behind the questions. `way`: 0 = the first question, 1 = the last. `lit`: how many lanterns burn, 0..1.
 * A picture is there at once; the 3D river takes its place when it is ready, and gives it back if it cannot keep up.
 */
export default function River({ way, lit }: { way: number; lit: number }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ way, lit });
  now.current = { way, lit };
  const [live, setLive] = useState(false);

  useEffect(() => {
    let leave: (() => void) | undefined;
    let last = 0;
    let late = 0;
    const giveUp = () => {
      setLive(false);
      leave?.();
    };
    const cancel = whenIdle(() => {
      // asked only now: waking the graphics chip can hold up the page
      if (!wantsLive()) return;
      leave = joinWorld({
        name: 'dusk',
        order: 0,
        host: host.current!,
        make: () => import('./RiverDusk').then((m) => m.RiverDusk),
        // the sun takes its time
        ease: 0.3,
        locate: () => ({ on: true, at: now.current.way }),
        onFrame: (_at, scene) => {
          if (!scene) return;
          (scene as RiverDusk).lit = now.current.lit;
          const t = performance.now();
          const took = t - last;
          last = t;
          // a second or more of very slow frames: this computer is better off with the picture
          if (took < 500) late = took > 75 ? late + took : Math.max(0, late - took);
          if (late > 2500) giveUp();
        },
        onReady: () => setLive(true),
        onFail: () => setLive(false),
      });
    });
    return () => {
      cancel();
      leave?.();
    };
  }, []);

  const hour = Math.round(way * (HOURS.length - 1));
  return (
    <div className="sky" aria-hidden="true" data-live={live || undefined}>
      {/* fetched one hour ahead, so the next sky is there when it is needed */}
      {HOURS.slice(0, live ? 1 : hour + (way ? 2 : 1)).map((n, i) => (
        <picture key={n} data-here={i <= hour || undefined}>
          <source media="(max-aspect-ratio: 4/5)" srcSet={`/assets/register/tall-${n}.webp`} />
          <img src={`/assets/register/wide-${n}.webp`} alt="" />
        </picture>
      ))}
      <div ref={host} className="sky__live" />
    </div>
  );
}
