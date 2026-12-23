import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Play } from 'lucide-react';
import { SITE } from '../data';
import { prefersReducedMotion, seeded } from '../lib/motion';
import WebGLReelCanvas, { type ReelState } from './WebGLReelCanvas';
import AftermovieModal from './AftermovieModal';

const STATEMENT =
  'LeadCS is the leadership seminar of AIESEC in University of Moratuwa: two days where a new generation discovers that leadership is not about occupying a throne. It is about earning trust, taking responsibility, and rising together.';

const HIEROGLYPHS = [
  '𓀀', '𓁐', '𓂀', '𓃀', '𓄿', '𓅓', '𓆣', '𓇋', '𓈖', '𓉐',
  '𓊪', '𓋴', '𓌂', '𓍿', '𓎛', '𓏏', '𓐍', '𓆑', '𓇳', '𓈗',
];

const FACTS = [
  { value: '02 DAYS', label: 'Duration' },
  { value: 'FEB 13 & 14', label: 'Dates' },
  { value: 'TBA', label: 'Venue' },
];

const LEFT_TEXT = 'PLAY';
const RIGHT_TEXT = 'VIDEO';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * 5-post `+` crosshairs at rest -> 5 tiny dots `·` with 4 stationary `PLAY AFTER MOVIE` bays on hover.
 * Visibility is driven directly via `barRef` (zero React re-renders during scroll).
 */
function ReelCrosshairBar({
  hovered,
  barRef,
}: {
  hovered: boolean;
  barRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="relative my-3.5 hidden h-5 w-full select-none items-center opacity-0 transition-opacity duration-300 md:flex"
    >
      {/* 5 Structural Posts (0%, 25%, 50%, 75%, 100%) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className="relative flex h-4 w-4 items-center justify-center">
            <span
              className={`font-body text-[16px] leading-none text-papyrus/80 transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                hovered ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
              }`}
            >
              +
            </span>
            <span
              className={`absolute h-1 w-1 rounded-full bg-papyrus/70 transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                hovered ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
              }`}
            />
          </span>
        ))}
      </div>

      {/* 4 Stationary Bays between the 5 posts */}
      <div className="grid w-full grid-cols-4 px-3">
        {Array.from({ length: 4 }).map((_, bay) => (
          <div key={bay} className="flex h-5 items-center justify-center overflow-hidden">
            <span
              className={`font-nav text-[11px] font-semibold uppercase tracking-[0.22em] text-gold transition-[transform,opacity] duration-400 ease-[var(--ease-expo)] ${
                hovered ? 'translate-y-0 opacity-100' : 'translate-y-3.5 opacity-0'
              }`}
              style={{ transitionDelay: `${bay * 25}ms` }}
            >
              Play Video
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Decodes Egyptian hieroglyphs into crisp white English text once when scrolled into view. */
function DecodedStatement() {
  const pRef = useRef<HTMLParagraphElement>(null);
  const chars = useMemo(() => Array.from(STATEMENT), []);
  const [revealed, setRevealed] = useState<number>(() => (prefersReducedMotion() ? chars.length : 0));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setRevealed(chars.length);
      return;
    }

    let raf = 0;
    let interval = 0;
    let started = false;

    const runDecode = () => {
      if (started) return;
      started = true;
      const start = performance.now();
      const duration = 1650;
      interval = window.setInterval(() => setTick((t) => t + 1), 70);

      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 2.2);
        setRevealed(Math.round(eased * chars.length));
        if (p < 1) raf = requestAnimationFrame(step);
        else window.clearInterval(interval);
      };
      raf = requestAnimationFrame(step);
    };

    const st = ScrollTrigger.create({
      trigger: pRef.current,
      start: 'top 86%',
      once: true,
      onEnter: runDecode,
    });

    return () => {
      st.kill();
      cancelAnimationFrame(raf);
      window.clearInterval(interval);
    };
  }, [chars.length]);

  const decoding = revealed < chars.length;

  return (
    <p
      ref={pRef}
      data-statement
      aria-label={STATEMENT}
      className="max-w-[48ch] font-body text-[clamp(1.05rem,1.45vw,1.35rem)] font-medium leading-[1.65] text-white"
    >
      {chars.map((ch, i) => {
        if (!decoding || i < revealed || ch === ' ' || ch === ':' || ch === ',' || ch === '.') {
          return (
            <span key={i} aria-hidden="true">
              {ch}
            </span>
          );
        }
        const isEdge = i < revealed + 14;
        const glyph = HIEROGLYPHS[(i * 7 + tick) % HIEROGLYPHS.length];
        return (
          <span
            key={i}
            aria-hidden="true"
            className={isEdge ? 'text-gold' : 'text-gold/45'}
            style={{ fontFamily: '"Noto Sans Egyptian Hieroglyphs", "Segoe UI Historic", sans-serif' }}
          >
            {glyph}
          </span>
        );
      })}
    </p>
  );
}

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const expandedRef = useRef<HTMLDivElement>(null);
  const bgWrapRef = useRef<HTMLDivElement>(null);
  const ribbonRef = useRef<SVGSVGElement>(null);
  const fallbackBoxRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  const topBarRef = useRef<HTMLDivElement>(null);
  const botBarRef = useRef<HTMLDivElement>(null);
  const pillBtnRef = useRef<HTMLButtonElement>(null);
  const leftLabelRef = useRef<HTMLSpanElement>(null);
  const rightLabelRef = useRef<HTMLSpanElement>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [inView, setInView] = useState(false);
  const [settled, setSettled] = useState(false);
  const [frameHovered, setFrameHovered] = useState(false);
  const [pillHovered, setPillHovered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const settledRef = useRef(false);

  const reelState = useRef<ReelState>({
    progress: 0,
    startRect: { left: 48, top: 200, width: 560, height: 350 },
    endRect: { left: 48, top: 108, width: 1344, height: 684 },
  });

  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 45 }, () => ({
      x: r() * 100,
      y: r() * 100,
      s: 0.6 + r() * 1.4,
      tw: 3 + r() * 4,
      td: r() * 4,
    }));
  }, []);

  const handleUnsupported = useCallback(() => setWebglUnsupported(true), []);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /**
   * Normal-flow Lusion scroll morph:
   * - Measures `dockRef` & `expandedRef` viewport rects directly so both scroll naturally up/down.
   * - `p = 0` when `dockRef` is centered in viewport; `p = 1` when `expandedRef` reaches center.
   * - Zero sticky trap, zero hysteresis when scrolling up or down.
   */
  const updateReel = useCallback(() => {
    const dock = dockRef.current;
    const exp = expandedRef.current;
    if (!dock || !exp) return;

    const d = dock.getBoundingClientRect();
    const e = exp.getBoundingClientRect();

    reelState.current.startRect = { left: d.left, top: d.top, width: d.width, height: d.height };
    reelState.current.endRect = { left: e.left, top: e.top, width: e.width, height: e.height };

    const viewCenter = window.innerHeight * 0.5;
    const expTarget = window.innerHeight * 0.64;
    const dockCenter = d.top + d.height * 0.5;
    const expCenter = e.top + e.height * 0.5;
    const reduce = prefersReducedMotion();
    const p = reduce
      ? expCenter <= viewCenter * 1.25
        ? 1
        : 0
      : clamp01((viewCenter - dockCenter) / Math.max(1, (expCenter - expTarget) + (viewCenter - dockCenter)));

    reelState.current.progress = p;

    // 1. Duotone crowd backdrop fades out cleanly as video expands
    if (bgWrapRef.current) {
      bgWrapRef.current.style.opacity = String(1 - clamp01((p - 0.1) / 0.45));
    }

    // 2. Background S-curve ribbon drifts upward
    if (ribbonRef.current) {
      ribbonRef.current.style.transform = `translate3d(${(p * 110).toFixed(1)}px, ${(-p * 140).toFixed(1)}px, 0)`;
    }

    // 2b. The statement and facts step back as the film lifts off its dock, so the growing reel
    //     never sweeps over live text (it used to cover the fact labels mid-morph).
    if (copyRef.current) {
      const fade = reduce ? 0 : clamp01((p - 0.04) / 0.14);
      copyRef.current.style.opacity = (1 - fade).toFixed(3);
      copyRef.current.style.transform = fade ? `translate3d(0, ${(-fade * 28).toFixed(1)}px, 0)` : '';
    }

    // 3. Dock hit-box only clickable before expansion begins
    dock.style.pointerEvents = p < 0.3 ? 'auto' : 'none';

    // 4. Center Play Pill & static PLAY / AFTER MOVIE labels visibility (0.45 -> 0.80)
    const lockupAlpha = clamp01((p - 0.45) / 0.35);
    if (pillBtnRef.current) {
      pillBtnRef.current.style.opacity = lockupAlpha.toFixed(3);
      pillBtnRef.current.style.pointerEvents = lockupAlpha > 0.5 ? 'auto' : 'none';
    }
    if (leftLabelRef.current) leftLabelRef.current.style.opacity = lockupAlpha.toFixed(3);
    if (rightLabelRef.current) rightLabelRef.current.style.opacity = lockupAlpha.toFixed(3);

    // 5. Top & bottom 5-post `+` crosshair bars (0.76 -> 0.92)
    const barAlpha = clamp01((p - 0.76) / 0.16);
    if (topBarRef.current) topBarRef.current.style.opacity = barAlpha.toFixed(3);
    if (botBarRef.current) botBarRef.current.style.opacity = barAlpha.toFixed(3);

    // 6. CSS fallback box (only mounted when WebGL is unavailable/reduced-motion)
    if (fallbackBoxRef.current) {
      const fb = fallbackBoxRef.current;
      const sr = reelState.current.startRect;
      const er = reelState.current.endRect;
      const t = easeInOut(clamp01(p / 0.94));
      const bell = Math.sin(clamp01(p / 0.94) * Math.PI) * (1 - clamp01((p - 0.78) / 0.16));
      fb.style.transform = `translate3d(${lerp(sr.left, er.left, t)}px, ${lerp(sr.top, er.top, t)}px, 0) rotate(${(-bell * 3.5).toFixed(2)}deg)`;
      fb.style.width = `${lerp(sr.width, er.width, t)}px`;
      fb.style.height = `${lerp(sr.height, er.height, t)}px`;
      fb.style.borderRadius = `${lerp(22, 18, t)}px`;
    }

    // 7. Flip `settled` React boolean ONLY when crossing 0.84
    const nextSettled = p >= 0.84;
    if (nextSettled !== settledRef.current) {
      settledRef.current = nextSettled;
      setSettled(nextSettled);
      if (!nextSettled) {
        setFrameHovered(false);
        setPillHovered(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isDesktop) {
      copyRef.current?.style.removeProperty('opacity');
      copyRef.current?.style.removeProperty('transform');
      return;
    }
    const reduce = prefersReducedMotion();

    const ctx = gsap.context(() => {
      if (!reduce) {
        gsap.from('[data-hero-line]', {
          yPercent: 110,
          duration: 1.25,
          ease: 'expo.out',
          stagger: 0.1,
          scrollTrigger: { trigger: '[data-headline-block]', start: 'top 80%' },
        });
      }
    }, sectionRef);

    updateReel();
    window.addEventListener('scroll', updateReel, { passive: true });
    window.addEventListener('resize', updateReel, { passive: true });
    document.fonts?.ready.then(updateReel);

    return () => {
      ctx.revert();
      window.removeEventListener('scroll', updateReel);
      window.removeEventListener('resize', updateReel);
    };
  }, [isDesktop, updateReel]);

  // Ensure first frame on entering #about is immediately synchronized
  useEffect(() => {
    if (inView) updateReel();
  }, [inView, updateReel]);

  const useWebGL = isDesktop && !webglUnsupported && !prefersReducedMotion();

  const posterUrl = SITE.aftermovieYoutubeId
    ? `https://i.ytimg.com/vi/${SITE.aftermovieYoutubeId}/maxresdefault.jpg`
    : '/assets/hero-explorer.jpg';
  const fallbackPosterUrl = SITE.aftermovieYoutubeId
    ? `https://i.ytimg.com/vi/${SITE.aftermovieYoutubeId}/hqdefault.jpg`
    : undefined;
  const previewVideoUrl = SITE.aftermoviePreviewSrc || (SITE.aftermovieYoutubeId ? '' : SITE.aftermovieSrc);

  return (
    <section id="about" ref={sectionRef} data-torch="dark" className="relative -mt-px bg-night">
      <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
        <defs>
          <filter id="prophecy-duotone" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.07 0.25 0.60 0.91" />
              <feFuncG type="table" tableValues="0.047 0.15 0.37 0.70" />
              <feFuncB type="table" tableValues="0.031 0.06 0.12 0.26" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {SITE.prophecyBgSrc && (
        <div
          ref={bgWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[105svh] max-h-[960px] overflow-hidden"
        >
          <img
            src={SITE.prophecyBgSrc}
            alt=""
            loading="lazy"
            className="h-full w-full scale-105 object-cover object-[50%_45%] opacity-[0.22]"
            style={{ filter: 'url(#prophecy-duotone) contrast(1.18)' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: [
                'linear-gradient(180deg, #120c08 0%, rgba(18,12,8,0.35) 22%, rgba(18,12,8,0.18) 52%, rgba(18,12,8,0.65) 84%, #120c08 100%)',
                'linear-gradient(90deg, #120c08 0%, rgba(18,12,8,0.22) 18%, rgba(18,12,8,0.08) 50%, rgba(18,12,8,0.22) 82%, #120c08 100%)',
              ].join(', '),
            }}
          />
        </div>
      )}

      {/* Part A: Normal-Flow Editorial Headline Block */}
      <div
        data-headline-block
        data-prophecy-stage
        className="relative z-10 overflow-hidden px-5 pb-4 pt-24 md:px-10 md:pb-6 md:pt-28 lg:px-12 lg:pt-32"
      >
        <div className="relative z-10 w-full">
          <h2 className="font-monument text-[clamp(2.6rem,8.4vw,7.8rem)] font-bold uppercase leading-[0.95] tracking-[-0.025em] text-white">
            <span className="block overflow-hidden pb-[0.06em] md:pl-[14vw]">
              <span data-hero-line className="block">
                One Kingdom,
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block text-white">
                Rising Together
              </span>
            </span>
          </h2>
        </div>
      </div>

      {/* Part B: Normal-Flow Lusion Scroll Stage (No Sticky Trap) */}
      <div className="relative z-10 w-full overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {stars.map((s, i) => (
            <span
              key={i}
              className="star absolute rounded-full bg-[#FFF3CF]"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s * 2, height: s.s * 2, ['--tw' as string]: `${s.tw}s`, ['--td' as string]: `${s.td}s` }}
            />
          ))}
        </div>

        {/* Looping S-Curve Ribbon */}
        <svg
          ref={ribbonRef}
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden h-full w-full will-change-transform md:block"
        >
          <defs>
            <linearGradient id="prophecy-arc-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e8b243" stopOpacity="0.9" />
              <stop offset="0.55" stopColor="#d96b52" stopOpacity="0.8" />
              <stop offset="1" stopColor="#e8b243" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <path
            data-prophecy-arc
            d="M 240 170 C 420 120, 640 170, 860 310 C 1020 425, 1080 540, 1240 520 C 1380 500, 1410 640, 1490 880"
            fill="none"
            stroke="url(#prophecy-arc-grad)"
            strokeWidth="20"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* 2-Column Resting Grid */}
        <div className="relative z-20 grid w-full grid-cols-1 items-start gap-8 px-5 pt-4 md:grid-cols-12 md:gap-8 md:px-10 md:pt-4 lg:px-12">
          <div
            ref={dockRef}
            data-reel-dock
            onClick={() => setModalOpen(true)}
            data-cursor="play"
            role="button"
            tabIndex={0}
            aria-label="Play LeadCS 12.0 After Movie"
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setModalOpen(true)}
            className="hidden aspect-[16/10] w-full rounded-[22px] md:col-span-6 md:mt-0 md:block"
          />

          <div ref={copyRef} className="w-full pb-12 will-change-[opacity,transform] md:col-span-6 md:col-start-7 md:pt-2 md:pb-4">
            <DecodedStatement />

            <div
              data-facts
              className="mt-8 grid grid-cols-[repeat(3,auto)] justify-between gap-x-5 gap-y-6 border-t border-white/15 pt-7 md:mt-10 md:grid-cols-3 md:justify-normal md:gap-6 md:pt-8"
            >
              {FACTS.map((f) => (
                <div key={f.label} data-fact>
                  <p className="tabular whitespace-nowrap font-display text-[clamp(1.35rem,2.5vw,2.6rem)] font-normal uppercase leading-none tracking-[0.04em] text-gold">
                    {f.value}
                  </p>
                  <p className="mt-2 font-nav text-[11px] uppercase tracking-[0.22em] text-white/80 md:text-[12px]">
                    {f.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Fixed-Viewport WebGL Reel Canvas (Active only while #about is in view) */}
        {isDesktop && useWebGL && (
          <WebGLReelCanvas
            videoSrc={previewVideoUrl || undefined}
            posterSrc={posterUrl}
            fallbackPosterSrc={fallbackPosterUrl}
            stateRef={reelState}
            active={inView && !modalOpen}
            onUnsupported={handleUnsupported}
            onBeforeFrame={updateReel}
          />
        )}
        {isDesktop && !useWebGL && inView && (
          <div
            ref={fallbackBoxRef}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[15] overflow-hidden bg-black will-change-transform"
          >
            {previewVideoUrl ? (
              <video src={previewVideoUrl} muted loop autoPlay playsInline className="h-full w-full object-cover" />
            ) : (
              <img src={posterUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
        )}

        {/* Expanded 16:9 Stage in Normal Flow + Rolling-Character `PLAY [ ▶ ] AFTER MOVIE` Lockup */}
        {isDesktop && (
          <div className="relative z-20 mx-auto mt-16 flex w-full flex-col items-center px-4 pb-20 md:mt-24 md:px-6 lg:px-8 lg:pb-28">
            <div className="w-full max-w-[min(94vw,calc(82vh*16/9))]">
              <ReelCrosshairBar hovered={(frameHovered || pillHovered) && settled} barRef={topBarRef} />

              <div
                ref={expandedRef}
                data-reel-expanded
                onClick={() => settled && setModalOpen(true)}
                onPointerEnter={() => settled && setFrameHovered(true)}
                onPointerLeave={() => setFrameHovered(false)}
                className={`relative flex aspect-video w-full items-center justify-center ${
                  settled ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                }`}
              >
                {/* Dead-Center Balanced 3-Column Grid inside the 16:9 video frame */}
                <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-6 px-6 lg:gap-10">
                  {/* PLAY */}
                  <span
                    ref={leftLabelRef}
                    aria-hidden="true"
                    className="flex items-center justify-self-end whitespace-nowrap font-body text-[clamp(2rem,4vw,4.1rem)] font-semibold uppercase leading-[0.95] tracking-[0.07em] text-white opacity-0"
                  >
                    {LEFT_TEXT}
                  </span>

                  {/* Center Play Pill: Liquid Gold Fill ONLY When Hovering Play Pill */}
                  <button
                    ref={pillBtnRef}
                    type="button"
                    tabIndex={settled ? 0 : -1}
                    onPointerEnter={() => setPillHovered(true)}
                    onPointerLeave={() => setPillHovered(false)}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(':focus-visible')) setPillHovered(true);
                    }}
                    onBlur={() => setPillHovered(false)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalOpen(true);
                    }}
                    aria-label="Play LeadCS 12.0 After Movie"
                    className="relative grid h-16 w-28 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-white text-night opacity-0 shadow-[0_14px_40px_-10px_rgba(0,0,0,0.45)] transition-transform duration-500 ease-[var(--ease-expo)] lg:h-[76px] lg:w-[130px]"
                    style={{
                      transform: pillHovered && settled ? 'scale(1.07)' : 'scale(1)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-x-3 -bottom-4 -top-6 transition-transform duration-[600ms] ease-[var(--ease-expo)]"
                      style={{
                        transform:
                          pillHovered && settled
                            ? 'translate3d(0, 0%, 0) rotate(-4deg)'
                            : 'translate3d(0, 104%, 0) rotate(6deg)',
                      }}
                    >
                      <svg viewBox="0 0 200 140" preserveAspectRatio="none" className="h-full w-full">
                        <path d="M0 24 Q 50 4, 100 22 T 200 18 L 200 140 L 0 140 Z" fill="#E8B243" />
                      </svg>
                    </span>

                    <Play
                      size={24}
                      fill="currentColor"
                      className={`relative z-10 ml-0.5 transition-transform duration-500 ease-[var(--ease-expo)] ${
                        pillHovered && settled ? 'scale-110 text-night' : 'scale-100 text-night'
                      }`}
                    />
                  </button>

                  {/* AFTER MOVIE */}
                  <span
                    ref={rightLabelRef}
                    aria-hidden="true"
                    className="flex items-center justify-self-start whitespace-nowrap font-body text-[clamp(2rem,4vw,4.1rem)] font-semibold uppercase leading-[0.95] tracking-[0.07em] text-white opacity-0"
                  >
                    {RIGHT_TEXT}
                  </span>
                </div>
              </div>

              <ReelCrosshairBar hovered={(frameHovered || pillHovered) && settled} barRef={botBarRef} />
            </div>
          </div>
        )}

        {/* Mobile Card (< 768px) */}
        {!isDesktop && (
          <div className="relative z-20 px-5 pb-20">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              aria-label="Play LeadCS 12.0 After Movie"
              className="group relative aspect-video w-full overflow-hidden rounded-[20px] bg-black text-left shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]"
            >
              <img src={posterUrl} alt="LeadCS 12.0 After Movie preview" className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center gap-3 bg-night/40 px-3">
                <span className="font-monument text-lg font-bold uppercase tracking-[0.06em] text-white">Play</span>
                <span className="grid h-12 w-20 shrink-0 place-items-center rounded-full bg-gold text-night">
                  <Play size={20} fill="currentColor" className="ml-0.5" />
                </span>
                <span className="font-monument text-lg font-bold uppercase tracking-[0.06em] text-white">Video</span>
              </div>
            </button>
          </div>
        )}
      </div>

      <AftermovieModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}
