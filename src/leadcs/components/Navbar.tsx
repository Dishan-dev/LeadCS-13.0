import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { NAV, SITE, type NavId, type NavItem, type PageId } from '../data';
import { isMusicOn, pauseMusic, resumeMusicIfWanted, toggleMusic } from '../lib/audio';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { navHref, scrollsInPlace } from '../lib/nav';
import { toneAt } from '../lib/surface';
import Logo from './Logo';

/** Real-time canvas sine wave: a flat line when muted, a flowing wave while music plays. */
function SineWave({ active, color }: { active: boolean; color: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const size = 24;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = size * dpr;
    cv.height = size * dpr;

    let raf = 0;
    let phase = 0;
    let amp = activeRef.current ? 1 : 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = activeRef.current ? 1 : 0;
      const reduce = prefersReducedMotion();
      amp += (target - amp) * (reduce ? 1 : Math.min(1, dt * 10));
      if (!reduce && (activeRef.current || amp > 0.01)) phase += dt * 7.5;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = 4 + u * 16;
        const env = Math.sin(u * Math.PI);
        const y = size / 2 + Math.sin(u * Math.PI * 2.4 - phase) * env * 4.6 * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (activeRef.current || Math.abs(target - amp) > 0.005) raf = requestAnimationFrame(draw);
      else raf = 0;
    };

    raf = requestAnimationFrame(draw);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, color]);

  return <canvas ref={canvasRef} className="h-6 w-6" aria-hidden="true" />;
}

/** Homepage sections that light up their nav item while they are on screen. */
const HOME_SECTIONS: NavId[] = ['venue', 'merch', 'faq', 'contact'];

/**
 * Fixed site header.
 * - lg and up: logo · inline links · [audio] [Register], on a frosted bar once the page scrolls.
 * - below lg: logo · [audio] [Register] [menu], with a slide-over panel for the links.
 */
export default function Navbar({ currentPage = 'home' }: { currentPage?: PageId }) {
  const [active, setActive] = useState<NavId>(currentPage);
  const [onLight, setOnLight] = useState(currentPage === 'team');
  const [overHero, setOverHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /* ---------- Surface (light / dark), scrolled state, active section ---------- */
  useEffect(() => {
    let triggers: ScrollTrigger[] = [];
    const raf = requestAnimationFrame(() => {
      const ids = currentPage === 'home' ? HOME_SECTIONS : (['contact'] as NavId[]);
      triggers = ids.flatMap((id) => {
        const el = document.getElementById(id);
        if (!el) return [];
        const target = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
        return [
          ScrollTrigger.create({
            trigger: target,
            start: id === 'contact' ? 'top 70%' : 'top 45%',
            end: id === 'contact' ? 'bottom bottom' : 'bottom 45%',
            refreshPriority: -1,
            onToggle: (self) => {
              if (self.isActive) setActive(id);
              else setActive((cur) => (cur === id ? currentPage : cur));
            },
          }),
        ];
      });
      ScrollTrigger.refresh();
    });

    const checkSurface = () => {
      const y = 40;
      setScrolled(window.scrollY > 24);
      if (currentPage !== 'home') {
        const tone = toneAt(y);
        setOnLight(tone ? tone === 'light' : currentPage === 'team');
        setOverHero(false);
        return;
      }
      const contactTop = document.getElementById('contact')?.getBoundingClientRect().top ?? Infinity;
      const lightTop = document.getElementById('showcase')?.getBoundingClientRect().top ?? Infinity; // cream from the showcase through Merch
      // The "presents" page and the hero's pale papyrus sky are both cream, so the bar needs dark ink
      // from the top of the page until the hero has scrolled away.
      const heroEl = document.getElementById('home');
      const heroBox = heroEl?.getBoundingClientRect();
      const lightFrom = (document.getElementById('intro') ?? heroEl)?.getBoundingClientRect().top ?? Infinity;
      const onHero = Boolean(SITE.heroBgSrc) && heroBox != null && lightFrom <= y && heroBox.bottom > y;
      setOverHero(onHero);
      setOnLight(onHero || (lightTop <= y && contactTop > y));
    };
    checkSurface();
    window.addEventListener('scroll', checkSurface, { passive: true });
    window.addEventListener('resize', checkSurface, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
      window.removeEventListener('scroll', checkSurface);
      window.removeEventListener('resize', checkSurface);
    };
  }, [currentPage]);

  /* ---------- Music ---------- */
  useEffect(() => {
    setMusicOn(isMusicOn());
    const onAudio = (e: Event) => setMusicOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('leadcs:audio', onAudio);
    // The homepage has its own sound gate; every other page picks the music back up if it was on.
    const detach = currentPage === 'home' ? () => {} : resumeMusicIfWanted();
    return () => {
      window.removeEventListener('leadcs:audio', onAudio);
      detach();
      pauseMusic({ remember: false });
    };
  }, [currentPage]);

  /* ---------- Mobile panel: Esc, focus trap, scroll lock, close at lg ---------- */
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    const focusRaf = requestAnimationFrame(() => focusables()[0]?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMq = () => mq.matches && setOpen(false);

    document.documentElement.classList.add('is-locked');
    getLenis()?.stop();
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      cancelAnimationFrame(focusRaf);
      document.documentElement.classList.remove('is-locked');
      getLenis()?.start();
      window.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  const go = (item: NavItem) => (e: React.MouseEvent) => {
    setOpen(false);
    if (!scrollsInPlace(item, currentPage)) return; // normal page navigation
    e.preventDefault();
    const target = item.id === 'home' ? 0 : `#${'section' in item ? item.section : item.id}`;
    // Wait a frame so the closing panel releases the scroll lock first.
    requestAnimationFrame(() => scrollToTarget(target));
  };

  const goRegister = (e: React.MouseEvent) => {
    setOpen(false);
    if (!SITE.registerUrl.startsWith('#')) return;
    e.preventDefault();
    requestAnimationFrame(() => scrollToTarget(SITE.registerUrl));
  };

  const solid = scrolled && !overHero;
  const ink = onLight ? 'text-ink' : 'text-papyrus';
  const hoverInk = onLight ? 'hover:text-gold-deep' : 'hover:text-gold';

  return (
    <>
      <header data-site-nav className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-opacity duration-700">
        {/* Frosted bar: appears once the page scrolls, tinted to the surface beneath */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 border-b backdrop-blur-xl backdrop-saturate-150 transition-[opacity,background-color,border-color] duration-500 ${
            onLight ? 'border-ink/10 bg-[#f6ecd8]/75' : 'border-gold/15 bg-[#120c08]/60'
          } ${solid ? 'opacity-100' : 'opacity-0'}`}
        />

        <nav
          aria-label="Primary"
          className={`relative mx-auto flex w-full items-center gap-4 px-4 transition-[height] duration-500 ease-[var(--ease-expo)] sm:px-6 lg:gap-6 lg:px-8 xl:px-12 ${
            solid ? 'h-16 lg:h-[72px]' : 'h-[72px] lg:h-[88px]'
          }`}
        >
          {/* Brand */}
          <a
            href={navHref(NAV[0], currentPage)}
            onClick={go(NAV[0])}
            aria-label={`${SITE.name} ${SITE.edition} home`}
            className={`pointer-events-auto -ml-2 shrink-0 rounded-full px-2 py-2 transition-[color,background-color,box-shadow] duration-300 sm:-ml-3 sm:px-3 ${ink} ${
              overHero ? 'bg-[#FAF4E8]/85 shadow-[0_10px_28px_-10px_rgba(18,12,8,0.3)] backdrop-blur-[3px]' : 'bg-transparent'
            }`}
          >
            <Logo onLight={onLight} />
          </a>

          {/* Desktop links */}
          <ul className="pointer-events-auto hidden min-w-0 flex-1 items-center justify-center gap-[clamp(0.8rem,1.45vw,2rem)] lg:flex">
            {NAV.map((item) => {
              const current = active === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={navHref(item, currentPage)}
                    onClick={go(item)}
                    aria-current={current ? ('page' in item ? 'page' : 'location') : undefined}
                    className={`group relative inline-flex h-10 items-center whitespace-nowrap font-nav text-[10.5px] font-semibold uppercase tracking-[0.14em] transition-[color,opacity] duration-300 xl:text-[11.5px] xl:tracking-[0.2em] ${
                      current ? (onLight ? 'text-gold-deep' : 'text-gold') : `${ink} opacity-80 hover:opacity-100`
                    } ${hoverInk}`}
                  >
                    {/* letter-spacing leaves a gap after the last letter: pad the start by the same amount so the
                        word (and the marker under it) sits truly centred */}
                    <span className="pl-[0.14em] xl:pl-[0.2em]">{item.label}</span>
                    {/* hover: a hairline drawn out from the centre */}
                    {!current && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-1.5 h-px origin-center scale-x-0 bg-current transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-x-100"
                      />
                    )}
                    {/* current: two hairlines with a crisp diamond set between them */}
                    {current && (
                      <span aria-hidden="true" className="nav-mark absolute inset-x-0 bottom-[3px] flex h-[7px] items-center gap-[3px]">
                        <span className="h-px flex-1 bg-current" />
                        <svg viewBox="0 0 8 8" width="7" height="7" className="shrink-0" shapeRendering="geometricPrecision">
                          <path d="M4 0 8 4 4 8 0 4Z" fill="currentColor" />
                        </svg>
                        <span className="h-px flex-1 bg-current" />
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Right cluster: audio + Register (+ menu below lg) */}
          <div className="pointer-events-auto ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5 lg:ml-0">
            <button
              type="button"
              onClick={toggleMusic}
              aria-pressed={musicOn}
              aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
              title={musicOn ? 'Mute ambient music' : 'Play ambient music'}
              className={`hidden h-10 w-10 place-items-center rounded-full border backdrop-blur-md transition-[background-color,border-color,transform] duration-300 active:scale-95 sm:grid ${
                onLight ? 'border-ink/15 bg-[#FAF4E8]/80 hover:border-gold-deep/60' : 'border-gold/30 bg-[#140d08]/55 hover:border-gold/70'
              }`}
            >
              <SineWave active={musicOn} color={onLight ? '#1e140d' : '#f2e6cc'} />
            </button>

            <a href={SITE.registerUrl} onClick={goRegister} className="register-cta group">
              <span className="pl-[0.26em]">Register</span>
              <span aria-hidden="true" className="register-cta__gem" />
            </a>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label="Open menu"
              className={`grid h-10 w-10 place-items-center rounded-full border backdrop-blur-md transition-colors duration-300 lg:hidden ${
                onLight ? 'border-ink/15 bg-[#FAF4E8]/80 text-ink' : 'border-gold/30 bg-[#140d08]/55 text-papyrus'
              }`}
            >
              <span aria-hidden="true" className="flex w-[18px] flex-col items-end gap-[5px]">
                <span className="h-px w-full bg-current" />
                <span className="h-px w-3/4 bg-current" />
                <span className="h-px w-full bg-current" />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile / tablet slide-over */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-nav"
            className="fixed inset-0 z-[120] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div aria-hidden="true" onClick={() => setOpen(false)} className="absolute inset-0 bg-[#0b0705]/60 backdrop-blur-[2px]" />
            <motion.div
              ref={panelRef}
              id="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="grain absolute inset-y-0 right-0 flex w-[min(88vw,400px)] flex-col overflow-y-auto border-l border-gold/25 bg-[#140d08] px-7 pb-8 pt-6 text-papyrus shadow-[-30px_0_80px_-20px_rgba(0,0,0,0.6)]"
              data-lenis-prevent
            >
              <div className="flex items-center justify-between">
                <span className="font-nav text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/80">
                  {SITE.name} {SITE.edition}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    menuBtnRef.current?.focus();
                  }}
                  className="inline-flex h-10 items-center gap-2.5 rounded-full border border-gold/30 px-4 font-nav text-[11px] font-semibold uppercase tracking-[0.2em] text-papyrus transition-colors hover:border-gold"
                >
                  Close
                  <span aria-hidden="true" className="relative h-3 w-3">
                    <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
                    <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
                  </span>
                </button>
              </div>

              <div aria-hidden="true" className="mt-6 h-px w-full bg-gradient-to-r from-gold/50 via-gold/15 to-transparent" />

              <ul className="mt-3 flex flex-col">
                {NAV.map((item, idx) => {
                  const current = active === item.id;
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.12 + idx * 0.04, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="border-b border-papyrus/[0.08]"
                    >
                      <a
                        href={navHref(item, currentPage)}
                        onClick={go(item)}
                        aria-current={current ? ('page' in item ? 'page' : 'location') : undefined}
                        className={`group flex items-baseline gap-4 py-3.5 font-monument text-[1.3rem] font-semibold uppercase tracking-[0.06em] transition-colors ${
                          current ? 'text-gold' : 'text-papyrus hover:text-gold'
                        }`}
                      >
                        <span aria-hidden="true" className="tabular w-6 font-nav text-[11px] font-semibold tracking-[0.1em] text-gold/60">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="transition-transform duration-500 ease-[var(--ease-expo)] group-hover:translate-x-1">{item.label}</span>
                        {current && <span aria-hidden="true" className="ml-auto h-[6px] w-[6px] -translate-y-[0.3em] rotate-45 bg-gold" />}
                      </a>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-auto flex items-center gap-3 pt-10">
                <button
                  type="button"
                  onClick={toggleMusic}
                  aria-pressed={musicOn}
                  aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/30 transition-colors hover:border-gold"
                >
                  <SineWave active={musicOn} color="#f2e6cc" />
                </button>
                <a
                  href={SITE.registerUrl}
                  onClick={goRegister}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-gold/70 bg-gold/10 font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-papyrus transition-colors hover:bg-gold hover:text-night"
                >
                  Register <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
              <p className="mt-6 font-body text-[12px] uppercase tracking-[0.24em] text-papyrus/40">{SITE.org}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
