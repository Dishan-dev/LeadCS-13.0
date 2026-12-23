import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ABOUT_INTRO } from '../../content/about';
import { SITE } from '../../data';
import { prefersReducedMotion } from '../../lib/motion';
import { useReveal } from '../../hooks/useReveal';
import Dust from '../fx/Dust';

/** /about, section 1: "What is LeadCS?" hero + overview. */
export default function AboutHero() {
  const ref = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLElement>(null);
  useReveal(bodyRef);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
      gsap.from('[data-hero-fade]', { opacity: 0, y: 20, duration: 1.2, ease: 'power3.out', stagger: 0.12, delay: 0.5 });
      gsap.to('[data-hero-art]', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.from('[data-hero-mural]', { opacity: 0, duration: 2.6, ease: 'power2.out', delay: 0.5 });
      gsap.to('[data-hero-mural]', {
        yPercent: 7,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const words = ABOUT_INTRO.title.split(' ');
  const half = Math.ceil(words.length / 2);
  const lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];

  return (
    <>
      <section ref={ref} aria-labelledby="about-title" data-nav-tone="dark" data-torch="dark" className="relative isolate overflow-hidden bg-night text-papyrus">
        {/* Painterly backdrop: the site's watercolour, graded down to dusk */}
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img
            data-hero-art
            src={ABOUT_INTRO.heroImage}
            alt=""
            className="h-[115%] w-full object-cover object-[50%_75%] opacity-[0.38]"
            style={{ filter: 'sepia(0.35) saturate(0.85) brightness(0.62) contrast(1.08)' }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_100%,rgba(200,90,36,0.28),transparent_60%),linear-gradient(180deg,#120c08_0%,rgba(18,12,8,0.55)_35%,rgba(18,12,8,0.35)_70%,#120c08_100%)]" />
          {/* the wall the title is cut into, and the painting on it, as far as the lamp reaches */}
          <div className="temple-wall temple-wall--veil absolute inset-0" />
          <div data-hero-mural className="hero-mural">
            <img src={ABOUT_INTRO.heroMural} alt="" width={1273} height={1600} />
          </div>
          <div className="grain absolute inset-0" />
          <Dust count={36} />
        </div>

        <div className="relative mx-auto flex min-h-[92svh] max-w-[1440px] flex-col justify-end px-5 pb-16 pt-36 md:px-10 md:pb-24">
          <p data-hero-fade className="flex items-center gap-4 font-nav text-[12px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span aria-hidden="true" className="h-px w-10 bg-gold/60" />
            {ABOUT_INTRO.eyebrow}
          </p>
          <h1 id="about-title" className="mt-6 font-display text-[9.4vw] md:text-[clamp(3rem,7.3vw,7rem)] uppercase leading-[0.92] tracking-[0.02em]">
            {lines.map((l, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span data-hero-line className={`block ${i === 1 ? 'gold-leaf ml-[6vw] w-fit' : ''}`}>
                  {l}
                </span>
              </span>
            ))}
          </h1>
          <div className="mt-10 grid gap-10 md:grid-cols-12">
            <p data-hero-fade className="font-editorial text-[clamp(1.35rem,2.1vw,1.85rem)] italic leading-[1.35] text-papyrus/90 md:col-span-7">
              {ABOUT_INTRO.lead}
            </p>
            <dl data-hero-fade className="tablet grid grid-cols-2 gap-x-6 gap-y-5 self-end p-6 md:col-span-5 md:col-start-8 md:p-7 lg:col-span-4 lg:col-start-9">
              {ABOUT_INTRO.facts.map((f) => (
                <div key={f.label}>
                  <dt className="font-nav text-[10.5px] uppercase tracking-[0.24em] text-papyrus/70">{f.label}</dt>
                  <dd className="tabular mt-1.5 font-monument text-[clamp(1.1rem,1.6vw,1.45rem)] engraved font-semibold text-gold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Overview: editorial body copy on papyrus */}
      <section ref={bodyRef} aria-label={`About ${SITE.name}`} data-nav-tone="light" data-torch="light" className="stone relative bg-papyrus text-ink">
        <div aria-hidden="true" className="frieze" />
        <div className="mx-auto grid max-w-[1440px] items-center px-5 pb-24 pt-16 md:grid-cols-12 md:px-10 md:pb-36 md:pt-28">
          <figure data-reveal className="md:col-span-7 md:col-start-1 md:row-start-1">
            <div className="stone-frame">
              <div className="stone-frame__recess aspect-[5/3]">
                <img src={ABOUT_INTRO.legacyPhoto.src} alt={ABOUT_INTRO.legacyPhoto.alt} width={1920} height={1146} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </div>
            </div>
            <figcaption className="mt-4 hidden font-editorial text-[1.15rem] italic text-ink-muted md:block">{ABOUT_INTRO.legacyPhoto.caption}</figcaption>
          </figure>
          <div data-reveal className="sheet relative z-10 -mt-4 mx-2 md:col-span-6 md:col-start-7 md:row-start-1 md:mx-0 md:mt-24">
            <div className="sheet__paper space-y-6 px-6 py-14 md:px-12 md:py-16">
            <div className="flex items-center justify-between gap-4">
              <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.3em] text-terracotta">The legacy</p>
              <p aria-hidden="true" className="font-hiero text-[2.1rem] leading-none text-gold-deep/80">𓋹𓍑𓋴</p>
            </div>
            {ABOUT_INTRO.body.map((p, i) => (
              <p
                key={i}
                className={i === 0 ? 'text-[clamp(1.1rem,1.4vw,1.25rem)] leading-[1.7] text-ink first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[4.2rem] first-letter:leading-[0.8] first-letter:text-terracotta' : 'text-[17px] leading-[1.8] text-ink-muted'}
              >
                {p}
              </p>
            ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
