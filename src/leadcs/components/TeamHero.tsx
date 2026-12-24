import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TEAM_HERO } from '../content/team';
import { prefersReducedMotion } from '../lib/motion';
import Dust from './fx/Dust';

/** /team, top of the page: the same lamplit temple wall as the /about hero, with its own painting. */
export default function TeamHero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const scrub = { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
      gsap.from('[data-hero-fade]', { opacity: 0, y: 20, duration: 1.2, ease: 'power3.out', stagger: 0.12, delay: 0.5 });
      gsap.from('[data-hero-mural]', { opacity: 0, duration: 2.6, ease: 'power2.out', delay: 0.5 });
      gsap.to('[data-hero-art]', { yPercent: 12, ease: 'none', scrollTrigger: scrub });
      gsap.to('[data-hero-mural]', { yPercent: 7, ease: 'none', scrollTrigger: { ...scrub } });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <header ref={ref} data-nav-tone="dark" data-torch="dark" className="relative isolate overflow-hidden bg-night text-papyrus">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <img
          data-hero-art
          src={TEAM_HERO.image}
          alt=""
          className="h-[115%] w-full object-cover object-[50%_75%] opacity-[0.38]"
          style={{ filter: 'sepia(0.35) saturate(0.85) brightness(0.62) contrast(1.08)' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_100%,rgba(200,90,36,0.28),transparent_60%),linear-gradient(180deg,#120c08_0%,rgba(18,12,8,0.55)_35%,rgba(18,12,8,0.35)_70%,#120c08_100%)]" />
        <div className="temple-wall temple-wall--veil absolute inset-0" />
        <div data-hero-mural className="hero-mural">
          <img src={TEAM_HERO.mural} alt="" width={1422} height={1600} />
        </div>
        <div className="grain absolute inset-0" />
        <Dust count={36} />
      </div>

      <div className="relative mx-auto flex min-h-[86svh] max-w-[1440px] flex-col justify-end px-5 pb-16 pt-36 md:px-10 md:pb-20">
        <p data-hero-fade className="flex items-center gap-4 font-nav text-[12px] font-semibold uppercase tracking-[0.34em] text-gold">
          <span aria-hidden="true" className="h-px w-10 bg-gold/60" />
          {TEAM_HERO.eyebrow}
        </p>
        <h1 className="mt-6 font-display text-[11vw] uppercase leading-[0.92] tracking-[0.02em] md:text-[clamp(3rem,7.3vw,7rem)]">
          {TEAM_HERO.title.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className={`block ${i === 1 ? 'gold-leaf ml-[6vw] w-fit' : ''}`}>
                {line}{' '}
              </span>
            </span>
          ))}
        </h1>
        <div className="mt-10 grid gap-10 md:grid-cols-12">
          <p data-hero-fade className="font-editorial text-[clamp(1.35rem,2.1vw,1.85rem)] italic leading-[1.35] text-papyrus/90 md:col-span-7">
            {TEAM_HERO.lead}
          </p>
          <dl data-hero-fade className="tablet grid grid-cols-2 gap-x-6 gap-y-5 self-end p-6 md:col-span-5 md:col-start-8 md:p-7 lg:col-span-4 lg:col-start-9">
            {TEAM_HERO.facts.map((f) => (
              <div key={f.label}>
                <dt className="font-nav text-[10.5px] uppercase tracking-[0.24em] text-papyrus/70">{f.label}</dt>
                <dd className="tabular mt-1.5 font-monument text-[clamp(1.1rem,1.6vw,1.45rem)] engraved font-semibold text-gold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}
