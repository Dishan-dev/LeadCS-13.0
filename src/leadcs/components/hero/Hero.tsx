import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import DepthPainting, { type PaintState, type View } from '../paint/DepthPainting';
import { INTRO, SITE } from '../../data';
import { prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { useMagnetic } from '../../hooks/useMagnetic';

/**
 * David Roberts, "Approach of the Simoom, Desert of Gizeh" (1849), public domain. Two scans of the lithograph,
 * aligned and merged: the colour of one, the finer drawing of the other.
 */
const SUN: [number, number, number] = [0.372, 0.6, 0.075];

/** Wide screens: title in the open sky on the left, Sphinx on the right. Tall screens: title above, Sphinx below. */
const frame = (aspect: number): View => (aspect < 0.8 ? { cx: 0.655, cy: 0.34, h: 1.02 } : aspect < 1.25 ? { cx: 0.6, cy: 0.42, h: 0.98 } : { cx: 0.5, cy: 0.525, h: 0.9 });

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  const paint = useRef<PaintState>({ night: 0, push: 0 });
  useMagnetic(cta, 0.25);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const content = el.querySelector<HTMLElement>('[data-hero-content]')!;
    const cue = el.querySelector<HTMLElement>('[data-hero-cue]')!;
    const dusk = el.querySelector<HTMLElement>('[data-hero-dusk]')!;

    /** The stage is pinned while the sun goes down: the words leave, the light drains, the stars come out. */
    const onTick = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      paint.current.push = p;
      paint.current.night = Math.min(1, Math.max(0, (p - 0.12) / 0.7));
      const out = Math.min(1, p / 0.42);
      content.style.opacity = String(1 - out);
      content.style.transform = reduce ? '' : `translate3d(0, ${(-out * 70).toFixed(1)}px, 0)`;
      content.style.visibility = out >= 1 ? 'hidden' : 'visible';
      cue.style.opacity = String(1 - Math.min(1, p / 0.12));
      dusk.style.opacity = String(Math.min(1, Math.max(0, (p - 0.45) / 0.55)));
    };
    gsap.ticker.add(onTick);
    return () => gsap.ticker.remove(onTick);
  }, []);

  return (
    <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}`} className="hero-under-prologue relative isolate z-0 h-[185svh] bg-[#0b0a12]">
      <div className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        <DepthPainting
          src="/assets/hero/gizeh.webp"
          srcSmall="/assets/hero/gizeh-1100.webp"
          depth="/assets/hero/gizeh-depth.png"
          view={frame}
          sun={SUN}
          travel={0.024}
          sand={1}
          state={paint}
        />
        <div aria-hidden="true" className="hero-shade pointer-events-none absolute inset-0" />
        <div data-hero-dusk aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(11,10,18,0)_30%,#0b0a12_96%)] opacity-0" />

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
          <span>Scroll, and the sun goes down</span>
        </div>
      </div>
    </section>
  );
}
