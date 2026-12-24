import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Hero from './hero/Hero';
import About from './About';
import Agenda from './Agenda';
import Sunrise from './Sunrise';
import PhotoSlideshow from './PhotoSlideshow';
import VenueShowcase from './VenueShowcase';
import Merch from './Merch';

/** These sections arrive after the rest of the page, so everything below them has to be measured again. */
const useRemeasure = () =>
  useEffect(() => {
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(raf);
  }, []);

/** The river's content without 3D. */
export function FlatStart() {
  useRemeasure();
  return (
    <>
      <Hero />
      <About />
      <Agenda />
    </>
  );
}

/** The temple's content without 3D. */
export function FlatRest() {
  useRemeasure();
  return (
    <>
      <Sunrise />
      <PhotoSlideshow />
      <VenueShowcase />
      <Merch />
    </>
  );
}
