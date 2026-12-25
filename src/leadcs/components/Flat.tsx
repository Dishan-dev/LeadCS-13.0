import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Aftermovie from './Aftermovie';
import Hero from './hero/Hero';
import Merch from './Merch';
import Partners from './Partners';
import PhotoSlideshow from './PhotoSlideshow';
import Safe from './Safe';
import VenueShowcase from './VenueShowcase';

/** Everything the river and the temple tell, as ordinary sections: for visitors without WebGL or with reduced motion. */
export default function Flat({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    ScrollTrigger.refresh();
    onReady();
  }, [onReady]);
  return (
    <>
      <Safe><Hero /></Safe>
      <Safe><Aftermovie /></Safe>
      <Safe><PhotoSlideshow /></Safe>
      <Safe><Partners /></Safe>
      <Safe><VenueShowcase /></Safe>
      <Safe><Merch /></Safe>
    </>
  );
}
