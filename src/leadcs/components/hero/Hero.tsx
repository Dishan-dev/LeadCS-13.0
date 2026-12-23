import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import About from '../About';
import { StatueStage } from '../stage/StatueStage';
import { INTRO, SITE } from '../../data';
import { prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { useMagnetic } from '../../hooks/useMagnetic';

/**
 * The throne room: one pinned 3D stage behind both the title and the About text, so the page reads as a single room.
 */
export default function Hero() {
  const root = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.25);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const content = el.querySelector<HTMLElement>('[data-hero-content]')!;
    const cue = el.querySelector<HTMLElement>('[data-hero-cue]')!;
    const dusk = el.querySelector<HTMLElement>('[data-hero-dusk]')!;

    const canvas = el.querySelector('canvas')!;
    let stage: StatueStage | null = null;
    try {
      stage = new StatueStage(canvas, () => (canvas.style.opacity = '1'));
    } catch {
      // no WebGL: the title stands on dark stone
    }

    const home = el.querySelector<HTMLElement>('#home')!;

    /** She turns to profile while the title leaves, stays beside the About text, then the hall goes dark. */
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
      dusk.style.opacity = String(Math.min(1, Math.max(0, 1 - left / 0.75)));
    };
    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
      stage?.dispose();
    };
  }, []);

  return (
    <div ref={root} className="hero-under-prologue relative isolate z-0 bg-night">
      <div aria-hidden="true" className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        <canvas className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />
        <div className="hero-shade pointer-events-none absolute inset-0" />
        <div data-hero-dusk className="pointer-events-none absolute inset-0 bg-night opacity-0" />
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
          <div className="hero-actions pointer-events-auto">
            {/* Register: gold leaf set in a polished gold rim; a bead of light runs round the rim, a glint crosses the leaf */}
            <a
              ref={cta}
              href={SITE.registerUrl}
              onClick={(e) => {
                if (!SITE.registerUrl.startsWith('#')) return;
                e.preventDefault();
                scrollToTarget(SITE.registerUrl);
              }}
              className="hero-gold"
            >
              <span aria-hidden="true" className="hero-gold__rim">
                <span className="hero-gold__rim-light" />
              </span>
              <span aria-hidden="true" className="hero-gold__leaf">
                <span className="hero-gold__glint" />
              </span>
              <span className="hero-gold__label">Register now</span>
            </a>
            {/* Merch: obsidian set in the same gold rim, gold lettering */}
            <a
              href="#merch"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget('#merch');
              }}
              className="hero-onyx"
            >
              <span aria-hidden="true" className="hero-onyx__rim" />
              <span aria-hidden="true" className="hero-onyx__body" />
              <span className="hero-onyx__label">Merch</span>
            </a>
          </div>
        </div>

        <div data-hero-cue className="pointer-events-none absolute inset-x-0 bottom-[max(3.4vh,20px)] z-10 flex justify-center gap-3 font-body text-[13px] font-semibold text-papyrus/90">
          <span>{SITE.dates}</span>
          <span aria-hidden="true" className="text-gold">
            ·
          </span>
          <span>Scroll to meet the queen</span>
        </div>
        </div>
      </section>
      <About />
    </div>
  );
}
