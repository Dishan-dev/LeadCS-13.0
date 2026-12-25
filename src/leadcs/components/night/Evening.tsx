import { useEffect, useRef, useState } from 'react';
import Contact, { risen, tellNight } from '../Contact';
import Faq from '../Faq';
import Safe from '../Safe';
import { setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld } from '../world/can';
import FaqTablets from './FaqTablets';
import type { NightScene } from './NightScene';

/**
 * Evening on the river, the end of the journey: the questions at sunset, then lantern night.
 * One scene stays in place behind both, and the sky darkens as the visitor scrolls. The temple's light dissolves into it.
 */
export default function Evening() {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    const el = root.current!;
    const questions = el.querySelector<HTMLElement>('.tablets')!;
    const crown = el.querySelector<HTMLElement>('.crown')!;
    return joinWorld({
      name: 'night',
      order: 2,
      host: host.current!,
      make: () => import('./NightScene').then((m) => m.NightScene),
      ease: 0.01,
      locate: (vh) => {
        const top = el.getBoundingClientRect().top;
        const q = questions.getBoundingClientRect();
        // the sun goes down while the questions are read, and is gone when the last screen comes up
        return { on: top <= 0, at: clamp01((vh * 0.5 - q.top) / (q.height + vh * 0.2)) + risen(crown.getBoundingClientRect(), vh) };
      },
      onAway: () => setRiver('night', 0),
      onFrame: (_at, scene) => {
        if (scene) tellNight(scene as NightScene, crown.getBoundingClientRect(), window.innerHeight);
        setRiver('night', 0.8);
      },
      onFail: () => setFailed(true),
    });
  }, [failed]);

  if (failed) {
    return (
      <div className="evening evening--plain">
        <Safe><Faq /></Safe>
        <Contact />
      </div>
    );
  }
  return (
    <div ref={root} className="evening">
      <div className="evening__stage">
        <div ref={host} className="world" />
      </div>
      <Safe><FaqTablets /></Safe>
      <Contact shared />
    </div>
  );
}
