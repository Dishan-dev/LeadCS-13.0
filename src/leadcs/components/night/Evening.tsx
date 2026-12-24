import { Suspense, lazy, useCallback, useState } from 'react';
import Contact from '../Contact';
import Faq from '../Faq';
import { canRun3D } from '../walk';
import FaqTablets from './FaqTablets';

const load = () => import('./LanternNight');
const LanternNight = lazy(load);
if (canRun3D()) void load();

/**
 * Evening on the river, the end of the journey: the questions at sunset, then lantern night.
 * One scene stays in place behind both, and the sky darkens as the visitor scrolls.
 * With the 3D temple before it, the temple's light dissolves into this (see .evening in leadcs.css).
 */
export default function Evening() {
  const [scene, setScene] = useState(canRun3D);
  const fail = useCallback(() => setScene(false), []);

  if (!scene) {
    return (
      <>
        <Faq />
        <Contact scenery="none" />
      </>
    );
  }
  return (
    <div data-dark-room="" className="evening relative bg-[#3a1522]">
      <Suspense fallback={<div className="h-[100svh]" />}>
        <LanternNight onFail={fail} />
      </Suspense>
      <div className="relative -mt-[100svh]">
        <FaqTablets />
        <Contact scenery="shared" />
      </div>
    </div>
  );
}
