import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SITE } from './data';
import { prefersReducedMotion, setLenis } from './lib/motion';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Navbar from './components/Navbar';
import Hero from './components/hero/Hero';
import Loader from './components/intro/Loader';
import Prologue from './components/intro/Prologue';
import About from './components/About';
import Journey from './components/journey/Journey';
import RoyalCard from './components/journey/RoyalCard';
import Partners from './components/Partners';
import Agenda from './components/Agenda';
import River from './components/river/River';
import Sunrise from './components/Sunrise';
import PhotoSlideshow from './components/PhotoSlideshow';
import TempleRoom, { TempleHall } from './components/TempleRoom';
import VenueShowcase from './components/VenueShowcase';
import Merch from './components/Merch';
import Faq from './components/Faq';
import Contact from './components/Contact';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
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
  }, []);

  return (
    <>
      <a href="#main" className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Loader />
      <Cursor />
      <ScrollProgress />
      <Navbar />
      <main id="main">
        <Prologue />
        <River
          fallback={
            <>
              <Hero />
              <About />
              <Agenda />
            </>
          }
        />
        <Journey
          fallback={
            <>
              <Sunrise />
              <PhotoSlideshow />
              <TempleRoom>
                <Partners />
                <VenueShowcase />
                <TempleHall mural="/assets/tomb/mural_545140.webp" aspect={2.158} />
                <Merch />
                <div className="px-5 pb-24 text-center">
                  <p className="mx-auto mb-6 max-w-[18ch] font-display text-[clamp(2rem,5vw,4rem)] uppercase leading-[1.02] tracking-[0.04em]">{SITE.tagline}</p>
                  <RoyalCard />
                </div>
              </TempleRoom>
            </>
          }
        />
        <Faq />
      </main>
      <Contact />
    </>
  );
}
