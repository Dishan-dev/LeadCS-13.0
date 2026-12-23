import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play } from 'lucide-react';
import { SITE } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import AftermovieModal from './AftermovieModal';
import { BurnReveal } from './stage/BurnReveal';

/** Last year's film burns in out of the dark as you scroll; the torch in your hand gives its colours back. */
export default function Aftermovie() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const el = ref.current!;
    const picture = el.querySelector<HTMLElement>('[data-film-picture]')!;
    const reduce = prefersReducedMotion();
    let fire: BurnReveal | null = null;
    el.querySelector('canvas')!.addEventListener('webglcontextlost', () => setPlain(true));
    try {
      fire = new BurnReveal(el.querySelector('canvas')!, SITE.aftermovieCover);
    } catch {
      setPlain(true); // no WebGL: the cover stands there as a picture
    }
    const tick = () => {
      if (!fire) return;
      const r = picture.getBoundingClientRect();
      const vh = window.innerHeight;
      fire.burn = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (vh * 0.56)));
    };
    gsap.ticker.add(tick);
    const ctx = gsap.context(() => {
      if (reduce) return;
      const st = { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' };
      gsap.from('[data-film-line]', { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: st });
      gsap.from('[data-film-text]', { opacity: 0, y: 26, duration: 1.1, ease: 'power3.out', delay: 0.4, scrollTrigger: st });
    }, el);
    return () => {
      gsap.ticker.remove(tick);
      ctx.revert();
      fire?.dispose();
    };
  }, []);

  return (
    <section ref={ref} className="hold" aria-label="LeadCS 12.0 aftermovie">
      <div className="hold__in film">
      <div className="film__copy">
        <h2 className="section-title">
          <span className="about__mask">
            <span data-film-line>Last year,</span>
          </span>
          <span className="about__mask">
            <span data-film-line className="metal-gold">
              this was us
            </span>
          </span>
        </h2>
        <button data-film-text type="button" className="stone-btn" onClick={() => setOpen(true)}>
          <Play size={18} fill="currentColor" aria-hidden="true" />
          Watch the film
        </button>
      </div>
      <button data-film-picture type="button" className="film__picture" onClick={() => setOpen(true)} aria-label="Play the LeadCS 12.0 aftermovie">
        {plain ? <img src={SITE.aftermovieCover} alt="" /> : <canvas aria-hidden="true" />}
      </button>
      </div>
      <AftermovieModal open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
