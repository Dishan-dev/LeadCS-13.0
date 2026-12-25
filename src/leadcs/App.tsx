import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReducedMotion, setLenis } from './lib/motion';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Navbar from './components/Navbar';
import Loader from './components/intro/Loader';
import Prologue from './components/intro/Prologue';
import Embers from './components/Embers';
import River from './components/river/River';
import Journey from './components/journey/Journey';
import { PARTS, canRun3D } from './components/world/can';
import { emit } from './lib/sceneBus';
import Safe from './components/Safe';
import Contact from './components/Contact';
import Evening from './components/night/Evening';

gsap.registerPlugin(ScrollTrigger);

/** The same content as ordinary sections, for visitors without 3D. Loaded only for them. */
const Flat = lazy(() => import('./components/Flat'));

/** Not even those arrived: say so, rather than leave the page blank. */
const reload = (
  <div className="grid min-h-[100svh] place-items-center px-6 text-center">
    <button type="button" className="stone-btn" onClick={() => window.location.reload()}>
      The connection is slow. Please refresh the page.
    </button>
  </div>
);

export default function App() {
  const [flat, setFlat] = useState(() => !canRun3D());
  const fail = useCallback(() => {
    // the loading screen must not go on waiting for scenes that will never come
    for (const part of Object.keys(PARTS)) emit('built', { part, share: 1 });
    setFlat(true);
  }, []);
  const ready = useCallback(() => ScrollTrigger.refresh(), []);

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    return () => window.removeEventListener('load', refresh);
  }, [flat]);

  return (
    <>
      <a href="#main" className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Loader />
      <Safe><Cursor intro /></Safe>
      <ScrollProgress />
      <Safe><Embers /></Safe>
      <Navbar />
      <main id="main">
        <Prologue />
        {flat ? (
          <Safe fallback={reload}>
            <Suspense fallback={<div className="min-h-[100svh]" />}>
              <Flat onReady={ready} />
            </Suspense>
          </Safe>
        ) : (
          <>
            <Safe><River onFail={fail} /></Safe>
            <Safe><Journey onFail={fail} /></Safe>
          </>
        )}
      </main>
      <Safe>{flat ? <Contact /> : <Evening />}</Safe>
    </>
  );
}
