import { Suspense, lazy, useCallback, useState } from 'react';
import { SITE } from '../../data';
import Faq from '../Faq';
import { canRun3D } from '../walk';
import FaqTablets from './FaqTablets';

const load = () => import('./LanternNight');
const LanternNight = lazy(load);
if (canRun3D()) void load();

/**
 * Evening on the river, the end of the journey: the questions at sunset, then lantern night.
 * One scene stays in place behind both, and the sky darkens as the visitor scrolls.
 * With the 3D temple before it, the temple's light dissolves into this (see .evening in nile.css).
 */
export default function Evening() {
  const [scene, setScene] = useState(canRun3D);
  const fail = useCallback(() => setScene(false), []);

  if (!scene) return <Faq />;
  return (
    <div data-dark-room="" className="evening relative bg-[#3a1522]">
      <Suspense fallback={<div className="h-[100lvh]" />}>
        <LanternNight onFail={fail} />
      </Suspense>
      <div className="relative -mt-[100lvh]">
        <FaqTablets />
        <section data-night aria-label="Register" className="river-text relative h-[190svh] text-papyrus">
          <div className="sticky top-0 flex h-svh flex-col items-center justify-end px-5 pb-[max(9svh,48px)] text-center">
            <h2 className="max-w-[20ch] font-display text-[clamp(2.1rem,5vw,4.4rem)] uppercase leading-[1.02] tracking-[0.04em]">Claim your place in the kingdom</h2>
            <a
              href={SITE.registerFormUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex h-14 items-center rounded-full bg-gold px-10 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-night transition-colors duration-300 [text-shadow:none] hover:bg-papyrus"
            >
              Register now
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
