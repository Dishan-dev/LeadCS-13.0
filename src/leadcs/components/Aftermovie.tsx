import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play } from 'lucide-react';
import { SITE } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import AftermovieModal from './AftermovieModal';

/** Last year's film, behind the temple doors: they swing open as you scroll and the light comes through. */
export default function Aftermovie() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const yt = SITE.aftermovieYoutubeId;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: ref.current, start: 'top 55%', end: 'bottom bottom', scrub: 0.6 } });
      tl.fromTo('[data-door-frame]', { scale: 0.86, y: 60 }, { scale: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0)
        .fromTo('[data-seam]', { opacity: 0, scaleX: 0.2 }, { opacity: 1, scaleX: 1, duration: 0.3 }, 0.08)
        .fromTo('[data-door="l"]', { rotateY: 0 }, { rotateY: -104, duration: 0.55, ease: 'power2.inOut' }, 0.3)
        .fromTo('[data-door="r"]', { rotateY: 0 }, { rotateY: 104, duration: 0.55, ease: 'power2.inOut' }, 0.3)
        .to('[data-seam]', { scaleX: 9, opacity: 0, duration: 0.4 }, 0.36)
        .fromTo('[data-film]', { scale: 1.28, filter: 'brightness(2.6) saturate(0.5)' }, { scale: 1, filter: 'brightness(0.82) saturate(1)', duration: 0.6 }, 0.32)
        .fromTo('[data-film-ui]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.74);
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="film" aria-label="LeadCS 12.0 aftermovie">
      <div className="film__stage">
        <div data-door-frame className="film__frame">
          <button type="button" className="film__screen" onClick={() => setOpen(true)} data-cursor="play" aria-label="Play the LeadCS 12.0 aftermovie">
            <img
              data-film
              src={yt ? `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg` : SITE.aftermoviePoster}
              alt=""
              loading="lazy"
              onError={(e) => {
                const low = `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
                if (e.currentTarget.src !== low) e.currentTarget.src = low;
              }}
            />
            <span data-film-ui className="film__ui">
              <span className="film__play" aria-hidden="true">
                <Play size={26} fill="currentColor" />
              </span>
              <span className="film__name">Watch LeadCS 12.0</span>
            </span>
          </button>
          <span data-seam aria-hidden="true" className="film__seam" />
          {(['l', 'r'] as const).map((side) => (
            <span key={side} data-door={side} aria-hidden="true" className={`film__door film__door--${side}`}>
              <i />
              <i />
              <i />
            </span>
          ))}
        </div>
      </div>
      <AftermovieModal open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
