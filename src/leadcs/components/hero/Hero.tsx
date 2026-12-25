import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import About from '../About';
import { StatueStage } from '../stage/StatueStage';
import { guard } from '../stage/Stage';
import { INTRO, PAGES, REGISTRATION_OPEN, SITE } from '../../data';
import { prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { sceneReady } from '../../lib/sceneBus';
import GoldButton from '../GoldButton';

/**
 * The throne room: one pinned 3D stage behind both the title and the About text, so the page reads as a single room.
 */
export default function Hero() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const content = el.querySelector<HTMLElement>('[data-hero-content]')!;
    const cue = el.querySelector<HTMLElement>('[data-hero-cue]')!;
    const dusk = el.querySelector<HTMLElement>('[data-hero-dusk]')!;

    const canvas = el.querySelector('canvas')!;
    let stage: StatueStage | null = null;
    let gone = false;
    // after the temple, not beside it: two big scenes at once would freeze a small laptop
    void sceneReady
      .then(() => new Promise((r) => setTimeout(r, reduce ? 0 : 2200)))
      .then(() => {
        if (gone) return;
        guard(canvas);
        stage = new StatueStage(canvas, () => (canvas.style.opacity = '1'));
      })
      .catch(() => undefined); // no WebGL: a still picture of the hall stands there (.poster)

    const home = el.querySelector<HTMLElement>('#home')!;

    /** She turns to profile while the title leaves, stays beside the About text, then the foot of the hall sinks into the dark, so it has no lower edge. */
    const onTick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = Math.min(1, Math.max(0, -r.top / home.offsetHeight));
      const left = (r.bottom - vh) / vh; // screens left before the stage lets go
      if (stage) {
        stage.progress = p;
        stage.about = Math.min(1, Math.max(0, (-r.top - home.offsetHeight) / Math.max(1, r.height - home.offsetHeight - vh)));
      }
      const out = Math.min(1, p / 0.5);
      content.style.opacity = String(1 - out);
      content.style.transform = reduce ? '' : `translate3d(0, ${(-out * 70).toFixed(1)}px, 0)`;
      content.style.visibility = out >= 1 ? 'hidden' : 'visible';
      cue.style.opacity = String(1 - Math.min(1, p / 0.15));
      dusk.style.opacity = String(Math.min(1, Math.max(0, 1 - left / 0.4)));
    };
    gsap.ticker.add(onTick);
    return () => {
      gone = true;
      gsap.ticker.remove(onTick);
      stage?.dispose();
    };
  }, []);

  return (
    <div ref={root} className="hero-under-prologue relative isolate z-0 bg-night">
      <div aria-hidden="true" className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        <div className="poster" style={{ backgroundImage: "url(/assets/posters/queen.webp)" }} />
        <canvas className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />
        <div className="hero-shade pointer-events-none absolute inset-0" />
        <div data-hero-dusk className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,var(--color-night)_4%,transparent_52%)] opacity-0" />
      </div>
      <section id="home" aria-label={`${SITE.name} ${SITE.edition}`} className="relative z-10 -mt-[max(100svh,560px)] h-[150svh]">
        <div className="sticky top-0 h-[100svh] min-h-[560px]">
        <div data-hero-content className="hero-copy pointer-events-none absolute z-10">
          <p className="hero-eyebrow">{INTRO.presenter} presents</p>
          <h1 className="hero-title">
            <span className="hero-title__lift">
              <span className="hero-title__ivory">Lead CS</span>
            </span>{' '}
            <span className="hero-title__lift hero-title__lift--gold">
              <span className="hero-title__gold">{SITE.edition}</span>
            </span>
          </h1>
          <p className="hero-tagline">{SITE.tagline}</p>
          <p className="hero-what">
            The two-day leadership conference of {SITE.org}, <span>{SITE.dates}</span>
          </p>
          <div className="hero-actions pointer-events-auto">
            <GoldButton
              href={SITE.registerUrl}
              data-long={REGISTRATION_OPEN ? undefined : ''}
              onClick={(e) => {
                if (!SITE.registerUrl.startsWith('#')) return;
                e.preventDefault();
                scrollToTarget(SITE.registerUrl);
              }}
            >
              {REGISTRATION_OPEN ? 'Register now' : 'Registration opens soon'}
            </GoldButton>
            {/* Merch: obsidian set in the same gold rim, gold lettering */}
            <a
              href={PAGES.merch}
              className="hero-onyx"
            >
              <span aria-hidden="true" className="hero-onyx__rim" />
              <span aria-hidden="true" className="hero-onyx__body" />
              <span className="hero-onyx__label">Merch</span>
            </a>
          </div>
        </div>

        <div data-hero-cue className="pointer-events-none absolute inset-x-0 bottom-[max(3.4vh,20px)] z-10 flex justify-center gap-3 font-body text-[13px] font-semibold text-papyrus/90">
          <span>Scroll to meet the queen</span>
        </div>
        </div>
      </section>
      <About />
    </div>
  );
}
