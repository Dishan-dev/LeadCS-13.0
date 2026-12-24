import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReducedMotion, setLenis } from '../lib/motion';

gsap.registerPlugin(ScrollTrigger);

/** Lenis smooth scrolling wired to GSAP's ticker and ScrollTrigger (skipped for reduced motion). */
export function useSmoothScroll({ resetScroll = true }: { resetScroll?: boolean } = {}) {
  useEffect(() => {
    if (resetScroll) {
      // through ScrollTrigger, not history directly: it puts its own remembered value back after every refresh
      ScrollTrigger.clearScrollMemory('manual');
      window.scrollTo(0, 0);
    }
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
  }, [resetScroll]);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    return () => window.removeEventListener('load', refresh);
  }, []);
}
