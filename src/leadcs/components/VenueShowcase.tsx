import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { VENUE } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import { useStage } from '../hooks/useStage';

/** Nobody knows the venue yet: the whole island lies in gold on a black sea, and a light goes on searching it. */
export default function VenueShowcase() {
  const ref = useRef<HTMLElement>(null);
  useStage(
    ref,
    async (canvas, ready) => new (await import('./stage/MapStage')).MapStage(canvas, ready),
    (r, vh) => (vh - r.top) / vh,
  );

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const st = { trigger: '[data-venue-copy]', start: 'top 78%', toggleActions: 'play none none reverse' };
      gsap.from('[data-venue-line]', { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: st });
      gsap.from('[data-venue-text]', { opacity: 0, y: 26, duration: 1.2, ease: 'power3.out', delay: 0.35, stagger: 0.12, scrollTrigger: st });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="venue" ref={ref} className="hold hold--long" aria-labelledby="venue-title">
      <div className="hold__in island">
      <div aria-hidden="true" className="poster" style={{ backgroundImage: 'url(/assets/posters/island.webp)' }} />
      <canvas aria-hidden="true" className="island__canvas" />
      <div aria-hidden="true" className="island__edge" />
      <div data-venue-copy className="island__copy">
        <h2 id="venue-title" className="section-title">
          <span className="about__mask">
            <span data-venue-line>The venue</span>
          </span>
          <span className="about__mask">
            <span data-venue-line>will be</span>
          </span>
          <span className="about__mask">
            <span data-venue-line className="metal-gold">
              revealed soon
            </span>
          </span>
        </h2>
        <p data-venue-text>{VENUE.teaser}</p>
        <p data-venue-text className="island__dates">
          {VENUE.dates}
        </p>
        <p data-venue-text className="island__hint">
          Drag the island to turn it.
        </p>
      </div>
      </div>
    </section>
  );
}
