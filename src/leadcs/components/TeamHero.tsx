import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TEAM_HERO } from '../content/team';
import { prefersReducedMotion } from '../lib/motion';
import Dust from './fx/Dust';

/** /team, top of the page: a painted wall the full width of the screen, the title centered beneath it. */
export default function TeamHero() {
  const ref = useRef<HTMLElement>(null);
  const wall = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.35 });
      gsap.from('[data-hero-fade]', { opacity: 0, y: 20, duration: 1.2, ease: 'power3.out', stagger: 0.12, delay: 0.7 });
      // a lamp is carried along the wall: the painting appears from left to right
      gsap.fromTo(wall.current, { '--reveal': '0%' }, { '--reveal': '130%', duration: 2.6, ease: 'power2.inOut', delay: 0.1 });
      gsap.to('[data-hero-mural]', {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  /** The cursor's torch brings the paint under it to full color. */
  const light = (e: React.PointerEvent) => {
    const el = wall.current;
    if (!el || e.pointerType !== 'mouse') return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - box.left}px`);
    el.style.setProperty('--y', `${e.clientY - box.top}px`);
  };

  return (
    <header
      ref={ref}
      onPointerMove={light}
      data-nav-tone="dark"
      data-torch="dark"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-night text-papyrus"
    >
      <div aria-hidden="true" className="temple-wall absolute inset-0 -z-10" />
      <div ref={wall} aria-hidden="true" className="team-wall">
        <div data-hero-mural className="absolute inset-0">
          <img src={TEAM_HERO.mural} alt="" width={1600} height={527} className="team-wall__paint" />
          <img src={TEAM_HERO.mural} alt="" width={1600} height={527} className="team-wall__paint team-wall__paint--lit" />
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Dust count={30} />
      </div>

      <div className="relative mx-auto -mt-10 flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-5 pb-12 text-center md:-mt-14 md:px-10">
        <p data-hero-fade className="font-nav text-[12px] font-semibold uppercase tracking-[0.3em] text-gold">{TEAM_HERO.eyebrow}</p>
        <h1 className="mt-4 font-display text-[12vw] uppercase leading-[0.98] tracking-[0.02em] md:text-[clamp(3rem,6.2vw,6.2rem)]">
          {TEAM_HERO.title.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.06em] md:inline-block md:align-bottom">
              <span data-hero-line className={`block ${i === 1 ? 'gold-leaf mx-auto w-fit md:ml-[0.28em]' : ''}`}>
                {line}{' '}
              </span>
            </span>
          ))}
        </h1>
        <p data-hero-fade className="mt-4 max-w-2xl font-editorial text-[clamp(1.25rem,1.7vw,1.55rem)] italic leading-[1.35] text-papyrus/90">
          {TEAM_HERO.lead}
        </p>
        <dl data-hero-fade className="mt-7 grid grid-cols-2 gap-x-12 gap-y-5 sm:flex sm:gap-x-14">
          {TEAM_HERO.facts.map((f) => (
            <div key={f.label} className="flex flex-col-reverse">
              <dt className="mt-1 font-nav text-[10.5px] uppercase tracking-[0.2em] text-papyrus/70">{f.label}</dt>
              <dd className="tabular font-monument text-[1.3rem] font-semibold text-gold">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
