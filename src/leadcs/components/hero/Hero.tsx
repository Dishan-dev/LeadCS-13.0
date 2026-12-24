import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import DesertPanorama from './DesertPanorama';
import { SITE } from '../../data';
import { isFinePointer, prefersReducedMotion, scrollToTarget, seeded } from '../../lib/motion';
import { deepLinkTarget } from '../../lib/nav';
import { useMagnetic } from '../../hooks/useMagnetic';
import { Birds, FarLayer, ForegroundLayer, NearLayer, PyramidLayer, SkyLayer, SunLayer, TempleLayer } from './HeroScene';

/** Mouse-parallax strength in px at depth 1. Set to 0 for a rock-steady scene. */
const PARALLAX_PX = 16;

type LayerProps = {
  depth: number;
  scroll?: number;
  rise?: number;
  sun?: boolean;
  children: ReactNode;
};

function Layer({ depth, scroll, rise = 0, sun, children }: LayerProps) {
  return (
    <div
      className="absolute inset-0 will-change-transform"
      data-scroll-depth={scroll}
      data-rise={rise || undefined}
      data-sun={sun ? '' : undefined}
    >
      <div className="absolute -inset-x-[3%] -top-[3%] bottom-0 will-change-transform" data-depth={depth}>
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full overflow-visible" aria-hidden="true">
          {children}
        </svg>
      </div>
    </div>
  );
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.3);

  const stars = useMemo(() => {
    const r = seeded(19);
    return Array.from({ length: 42 }, () => ({
      x: r() * 100,
      y: r() * 44,
      s: 0.6 + r() * 1.1,
      tw: 2.8 + r() * 4,
      td: r() * 5,
    }));
  }, []);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const hasCustomArt = Boolean(SITE.heroBgSrc);

    // On the homepage the hero waits under the intro and makes its entrance as the tomb's light clears
    // (Prologue fires leadcs:intro-out), so it reads as stepping out of the doorway into the day.
    const waitForIntro = !reduce && !deepLinkTarget() && !!document.getElementById('intro');
    let entrance: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      if (reduce) return;
      entrance = gsap.timeline({ paused: waitForIntro });
      if (!hasCustomArt) {
        entrance.from('[data-rise]', { yPercent: (_i: number, t: HTMLElement) => Number(t.dataset.rise), duration: 2.2, ease: 'expo.out', stagger: 0.09 }, 0.1);
        entrance.from('[data-sun]', { yPercent: 18, opacity: 0, duration: 2.6, ease: 'expo.out' }, 0.2);
      } else {
        // eyes adjusting to daylight: the land eases back from close in, and the glare settles
        entrance.fromTo('[data-hero-world]', { scale: 1.12, filter: 'brightness(1.35) saturate(0.8)' }, { scale: 1, filter: 'brightness(1) saturate(1)', duration: 3, ease: 'expo.out', clearProps: 'filter' }, 0);
      }
      entrance.from('[data-hero-title]', { y: 40, opacity: 0, filter: 'blur(6px)', duration: 1.6, ease: 'expo.out', clearProps: 'filter' }, 0.35);
      entrance.from('[data-hero-fade]', { opacity: 0, y: 18, duration: 1.2, ease: 'power3.out', stagger: 0.15 }, 1.05);

      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
      if (!hasCustomArt) {
        el.querySelectorAll<HTMLElement>('[data-scroll-depth]').forEach((layer) => {
          const f = Number(layer.dataset.scrollDepth);
          tl.to(layer, { y: () => -window.innerHeight * f, ease: 'none' }, 0);
        });
        tl.to('[data-sun]', { y: () => window.innerHeight * 0.22, ease: 'none' }, 0);
      }
      tl.to('[data-hero-content]', { y: () => -window.innerHeight * 0.28, opacity: 0, ease: 'none' }, 0);
      tl.to('[data-hero-cta]', { opacity: 0, ease: 'none', duration: 0.3 }, 0);
    }, el);

    let removeParallax = () => {};
    if (!hasCustomArt && !reduce && isFinePointer() && PARALLAX_PX > 0) {
      const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-depth]'));
      let tx = 0, ty = 0, cx = 0, cy = 0;
      const onMove = (e: PointerEvent) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      const tick = () => {
        if (el.getBoundingClientRect().bottom <= 0) return;
        cx += (tx - cx) * 0.045;
        cy += (ty - cy) * 0.045;
        for (const l of layers) {
          const d = Number(l.dataset.depth);
          l.style.transform = `translate3d(${(-cx * d * PARALLAX_PX).toFixed(2)}px, ${(-cy * d * PARALLAX_PX * 0.4).toFixed(2)}px, 0)`;
        }
      };
      window.addEventListener('pointermove', onMove, { passive: true });
      gsap.ticker.add(tick);
      removeParallax = () => {
        window.removeEventListener('pointermove', onMove);
        gsap.ticker.remove(tick);
      };
    }

    const play = () => entrance?.play(0);
    if (waitForIntro) window.addEventListener('leadcs:intro-out', play, { once: true });

    return () => {
      window.removeEventListener('leadcs:intro-out', play);
      ctx.revert();
      removeParallax();
    };
  }, []);

  const onRegister = (e: React.MouseEvent) => {
    if (SITE.registerUrl.startsWith('#')) {
      e.preventDefault();
      scrollToTarget(SITE.registerUrl);
    }
  };

  return (
    <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}`} className="hero-under-prologue relative isolate z-0 h-[100svh] min-h-[620px] overflow-hidden bg-night">
      {SITE.heroBgSrc ? (
        <>
          <div data-hero-world className="absolute inset-0 origin-[50%_45%] will-change-transform">
            <DesertPanorama src={SITE.heroBgSrc} />
          </div>
          {/* Top: melts out of the intro film's doorway light (#F4E8D2, sampled from this sky).
              Bottom: #120c08 melt into the next section. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: [
                'linear-gradient(180deg, #F4E8D2 0%, rgba(244,232,210,0) 16%)',
                'linear-gradient(180deg, rgba(18,12,8,0) 74%, #120c08 100%)',
              ].join(', '),
            }}
          />
        </>
      ) : (
        <>
          <Layer depth={0.06} scroll={0.04}>
            <SkyLayer />
            <Birds />
          </Layer>
          <Layer depth={0.12} sun>
            <SunLayer />
          </Layer>
          <Layer depth={0.22} scroll={0.06} rise={6}>
            <FarLayer />
          </Layer>
          <Layer depth={0.36} scroll={0.12} rise={10}>
            <PyramidLayer />
          </Layer>
          <Layer depth={0.55} scroll={0.2} rise={14}>
            <TempleLayer />
          </Layer>
          <Layer depth={0.8} scroll={0.32} rise={18}>
            <NearLayer />
          </Layer>
          <Layer depth={1.1} scroll={0.5} rise={24}>
            <ForegroundLayer />
          </Layer>
        </>
      )}

      {/* Caesar Dressing Hero Title, matching dark ink + bronze 13.0 */}
      <div data-hero-content className="pointer-events-none absolute inset-x-0 top-[clamp(92px,14vh,165px)] z-10 flex flex-col items-center px-6 text-center">
        <h1 data-hero-title className="font-display text-[clamp(3.2rem,8.4vw,7.2rem)] font-normal uppercase leading-[0.95] tracking-[0.06em] text-ink">
          Lead CS{' '}
          <span className="text-[#8c5214]">{SITE.edition}</span>
        </h1>
        <p data-hero-fade className="mt-4 font-body text-[clamp(0.9rem,1.25vw,1.1rem)] font-semibold uppercase tracking-[0.2em] text-ink/85">
          {SITE.tagline}
        </p>
        <div data-hero-fade className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3 md:gap-4">
          <a
            ref={cta}
            href={SITE.registerUrl}
            target={!SITE.registerUrl.startsWith('#') ? '_blank' : undefined}
            rel={!SITE.registerUrl.startsWith('#') ? 'noreferrer' : undefined}
            onClick={onRegister}
            className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-night px-7 font-nav text-[13px] font-bold uppercase tracking-[0.14em] text-papyrus shadow-[0_14px_32px_-10px_rgba(18,12,8,0.55)] transition-[background-color,color,transform] duration-500 ease-[var(--ease-expo)] hover:bg-gold hover:text-night active:scale-95 md:h-[54px] md:px-8 md:text-[14px]"
          >
            Register
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold transition-colors duration-500 group-hover:bg-night" />
          </a>
          <a
            href="#merch"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget('#merch');
            }}
            className="inline-flex h-12 items-center rounded-full border border-ink/40 bg-[#FAF4E8]/70 px-7 font-nav text-[13px] font-bold uppercase tracking-[0.14em] text-ink backdrop-blur-[3px] transition-[background-color,border-color,transform] duration-500 ease-[var(--ease-expo)] hover:border-ink hover:bg-[#FAF4E8] active:scale-95 md:h-[54px] md:px-8 md:text-[14px]"
          >
            Merch
          </a>
        </div>
      </div>

      {/* Scroll to continue cue */}
      <div data-hero-cta className="absolute inset-x-0 bottom-[max(4vh,22px)] z-10 flex flex-col items-center">
        <a
          data-hero-fade
          href="#about"
          onClick={(e) => {
            e.preventDefault();
            scrollToTarget('#about');
          }}
          className="group flex flex-col items-center gap-2.5 text-center"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/85 bg-night/20 text-papyrus backdrop-blur-[2px] transition-[border-color,background-color,transform] duration-500 ease-[var(--ease-expo)] group-hover:scale-105 group-hover:border-gold group-hover:bg-gold/15">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
              <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-body text-[13px] font-medium tracking-[0.03em] text-papyrus/90 transition-colors duration-300 group-hover:text-gold">
            Scroll to continue
          </span>
        </a>
      </div>
    </section>
  );
}
