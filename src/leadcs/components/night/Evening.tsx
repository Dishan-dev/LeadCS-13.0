import { useEffect, useRef, useState } from 'react';
import Contact, { risen, tellNight } from '../Contact';
import { setInside } from '../../lib/darkness';
import { setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld } from '../world/can';
import type { NightScene } from './NightScene';

/**
 * Evening on the river, the end of the journey: the sunset, the two people to ask, then lantern night.
 * One scene stays in place behind both, and the sky darkens as the visitor scrolls. The temple's light dissolves into it.
 */
export default function Evening() {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    const el = root.current!;
    const sunset = el.querySelector<HTMLElement>('.sunset')!;
    const crown = el.querySelector<HTMLElement>('.crown')!;
    return joinWorld({
      name: 'night',
      order: 2,
      host: host.current!,
      make: () => import('./NightScene').then((m) => m.NightScene),
      ease: 0.01,
      locate: (vh) => {
        const top = el.getBoundingClientRect().top;
        const q = sunset.getBoundingClientRect();
        // the sun goes down on the open river, and is gone when there are words again
        return { on: top <= 0, at: clamp01((vh * 0.5 - q.top) / (q.height + vh * 0.2)) + risen(crown.getBoundingClientRect(), vh) };
      },
      onAway: () => setRiver('night', 0),
      onFrame: (_at, scene) => {
        if (scene) tellNight(scene as NightScene, crown.getBoundingClientRect(), window.innerHeight);
        setRiver('night', 0.8);
        setInside(false);
      },
      onFail: () => setFailed(true),
    });
  }, [failed]);

  if (failed) {
    return (
      <div className="evening evening--plain">
        <Contact />
      </div>
    );
  }
  return (
    <div ref={root} className="evening">
      <div className="evening__stage">
        <div ref={host} className="world" />
      </div>
      {/* the temple's light turns into the sunset; nothing to read */}
      <div aria-hidden="true" className="sunset" />
      <Contact shared />
    </div>
  );
}
