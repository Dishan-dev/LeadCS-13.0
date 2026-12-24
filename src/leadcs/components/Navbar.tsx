import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { NAV, SITE, type NavId, type NavItem, type PageId } from '../data';
import { isMusicOn, pauseMusic, resumeMusicIfWanted, toggleMusic } from '../lib/audio';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { navHref, scrollsInPlace } from '../lib/nav';
import { toneAt } from '../lib/surface';
import Logo from './Logo';

/** Real-time HTML5 Canvas sine wave (flat line when muted, flowing travelling wave when playing). */
function SineWave({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 24;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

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
      if (!reduce && (activeRef.current || amp > 0.01)) {
        phase += dt * 7.5;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = '#1e140d';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      const xStart = 3;
      const xEnd = 21;
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + u * (xEnd - xStart);
        const env = Math.sin(u * Math.PI);
        const y = size / 2 + Math.sin(u * Math.PI * 2.4 - phase) * env * 5.2 * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (activeRef.current || Math.abs(target - amp) > 0.005) {
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active]);

  return <canvas ref={canvasRef} className="h-6 w-6" aria-hidden="true" />;
}

/** Homepage sections that light up their nav item while they are on screen. */
const HOME_SECTIONS: NavId[] = ['venue', 'merch', 'faq', 'contact'];

/**
 * Fixed-position horizontal pill header (main branch style):
 * - Left: AIESEC in CS logo
 * - Center (lg+): Horizontal floating pill bar with spring active pill
 * - Right: Circular sine-wave audio toggle + glowing Register pill + mobile Menu pill
 */
export default function Navbar({ currentPage = 'home' }: { currentPage?: PageId }) {
  const [active, setActive] = useState<NavId>(currentPage);
  const [onLight, setOnLight] = useState(false);
  const [overHero, setOverHero] = useState(false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<NavId | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const clusterRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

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
            // The footer's end must lie past the last scroll position: a trigger that ends exactly there switches off at the bottom.
            end: id === 'contact' ? 'bottom top' : 'bottom 45%',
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
      const y = 48;
      if (currentPage !== 'home') {
        const tone = toneAt(y);
        setOnLight(tone === 'light');
        setOverHero(false);
        return;
      }
      const lightTop = document.getElementById('showcase')?.getBoundingClientRect().top ?? Infinity;
      const heroEl = document.getElementById('home');
      const heroBox = heroEl?.getBoundingClientRect();
      const lightFrom = (document.getElementById('intro') ?? heroEl)?.getBoundingClientRect().top ?? Infinity;
      const onHero = Boolean(SITE.heroBgSrc) && heroBox != null && !heroEl!.classList.contains('river-3d') && lightFrom <= y && heroBox.bottom > y;
      setOverHero(onHero);
      // light rooms: the painted hero (without 3D), the way out of the temple, the signed footer; everything 3D is dark
      const inRoom =
        !document.querySelector('[data-lit]') &&
        [...document.querySelectorAll('[data-dark-room]')].some((el) => {
          const room = el.getBoundingClientRect();
          return room.top <= y && room.bottom > y;
        });
      setOnLight(onHero || (lightTop <= y && !inRoom));
    };
    checkSurface();
    window.addEventListener('scroll', checkSurface, { passive: true });
    window.addEventListener('resize', checkSurface, { passive: true });
    window.addEventListener('leadcs:surface', checkSurface);

    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
      window.removeEventListener('scroll', checkSurface);
      window.removeEventListener('resize', checkSurface);
      window.removeEventListener('leadcs:surface', checkSurface);
    };
  }, [currentPage]);

  useEffect(() => {
    setMusicOn(isMusicOn());
    const onAudio = (e: Event) => setMusicOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('leadcs:audio', onAudio);
    const detach = currentPage === 'home' ? () => {} : resumeMusicIfWanted();
    return () => {
      window.removeEventListener('leadcs:audio', onAudio);
      detach();
    };
  }, [currentPage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (clusterRef.current && !clusterRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const go = (item: NavItem) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    setOpen(false);
    if (!scrollsInPlace(item, currentPage)) {
      pauseMusic();
      return;
    }
    e.preventDefault();
    scrollToTarget(`#${item.id}`, item.id === 'home' ? 0 : -20);
  };

  const goRegister = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!SITE.registerUrl.startsWith('#')) return;
    setOpen(false);
    if (currentPage !== 'home') {
      pauseMusic();
      return;
    }
    e.preventDefault();
    scrollToTarget(SITE.registerUrl, -20);
  };

  const homeItem = NAV[0];

  return (
    <header data-site-nav className="pointer-events-none fixed inset-x-0 top-0 z-[120] select-none transition-opacity duration-700">
      <nav aria-label="Primary" className="pointer-events-none mx-auto flex h-20 w-full max-w-[1520px] items-center justify-between gap-3 px-4 sm:px-6 md:h-[84px] md:px-8 lg:px-10">
        {/* Brand Logo (Left) */}
        <a
          href={navHref(homeItem, currentPage)}
          onClick={go(homeItem)}
          draggable={false}
          className={`pointer-events-auto shrink-0 select-none rounded-full px-3 py-2 transition-[color,background-color,box-shadow] duration-300 ${
            onLight ? 'text-ink' : 'text-white'
          } ${
            overHero
              ? 'bg-[#FAF4E8]/88 shadow-[0_10px_28px_-10px_rgba(18,12,8,0.25)] backdrop-blur-md'
              : currentPage === 'team' && onLight
                ? 'bg-[#FAF4E8]/80 shadow-[0_8px_24px_-12px_rgba(18,12,8,0.16)] backdrop-blur-md'
                : 'bg-transparent'
          }`}
        >
          <Logo onLight={onLight} />
        </a>

        {/* Horizontal Desktop Navigation Links (Center) */}
        <ul
          className={`pointer-events-auto hidden items-center gap-0.5 rounded-full border p-1 backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 lg:flex xl:gap-1 ${
            onLight
              ? 'border-ink/12 bg-[#FAF4E8]/92 text-ink shadow-[0_10px_28px_-10px_rgba(18,12,8,0.18)]'
              : 'border-gold/20 bg-night/78 text-papyrus shadow-[0_14px_34px_-10px_rgba(0,0,0,0.55)]'
          }`}
        >
          {NAV.map((item) => {
            const isActive = active === item.id;
            return (
              <li key={item.id} className="relative">
                <a
                  href={navHref(item, currentPage)}
                  onClick={go(item)}
                  draggable={false}
                  aria-current={isActive ? ('page' in item ? 'page' : 'location') : undefined}
                  className={`relative z-10 inline-flex h-10 cursor-pointer select-none items-center whitespace-nowrap rounded-full px-3 font-nav text-[11px] font-bold uppercase tracking-[0.11em] transition-colors duration-200 xl:px-4 xl:text-[11.5px] xl:tracking-[0.13em] ${
                    isActive
                      ? onLight
                        ? 'text-terracotta'
                        : 'text-gold'
                      : onLight
                        ? 'text-ink/80 hover:bg-ink/[0.06] hover:text-ink'
                        : 'text-papyrus/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className={`pointer-events-none absolute inset-0 -z-10 rounded-full ${
                        onLight ? 'bg-terracotta/12' : 'bg-gold/16'
                      }`}
                    />
                  )}
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Right Side Cluster: Audio Toggle + Register CTA + Mobile Menu */}
        <div ref={clusterRef} className="pointer-events-auto relative flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            title={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            className="hidden h-10 w-10 place-items-center rounded-full border border-ink/10 bg-[#FAF4E8]/95 text-ink shadow-[0_8px_22px_-6px_rgba(18,12,8,0.26)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 sm:grid"
          >
            <SineWave active={musicOn} />
          </button>

          {/* Compact Register CTA Pill */}
          <div className="relative inline-flex rounded-full p-[1.5px]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[2px] overflow-hidden rounded-full opacity-65 blur-[5px]"
            >
              <span
                className="register-glow-ring absolute left-1/2 top-1/2 h-[260%] w-[260%]"
                style={{
                  background:
                    'conic-gradient(from 0deg, #e8b243, #fff3cf, #c85a24, #f3b75e, #e8b243)',
                }}
              />
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            >
              <span
                className="register-glow-ring absolute left-1/2 top-1/2 h-[260%] w-[260%]"
                style={{
                  background:
                    'conic-gradient(from 0deg, #e8b243, #fff3cf, #c85a24, #f3b75e, #e8b243)',
                }}
              />
            </span>

            <a
              href={SITE.registerUrl}
              target={!SITE.registerUrl.startsWith('#') ? '_blank' : undefined}
              rel={!SITE.registerUrl.startsWith('#') ? 'noreferrer' : undefined}
              onClick={goRegister}
              draggable={false}
              className="group relative z-10 inline-flex h-10 select-none items-center overflow-hidden rounded-full bg-night px-4 font-nav text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-[background-color,color,transform] duration-500 ease-[var(--ease-expo)] hover:bg-gold hover:text-night active:scale-95 sm:px-5 xl:text-[11.5px]"
            >
              <ArrowRight
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
                className="absolute left-4 -translate-x-4 opacity-0 transition-[transform,opacity] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-0 group-hover:opacity-100"
              />
              <span className="transition-transform duration-500 ease-[var(--ease-expo)] group-hover:translate-x-2.5">
                Register
              </span>
              <span
                aria-hidden="true"
                className="ml-2 h-1.5 w-1.5 rounded-full bg-gold transition-[transform,opacity] duration-400 ease-[var(--ease-expo)] group-hover:scale-0 group-hover:opacity-0"
              />
            </a>
          </div>

          {/* Mobile / Tablet Menu Pill */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="nav-menu-drawer"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="group relative inline-flex h-10 items-center gap-2 rounded-full border border-ink/10 bg-[#FAF4E8] px-3.5 font-nav text-[11px] font-bold uppercase tracking-[0.14em] text-ink shadow-[0_8px_22px_-6px_rgba(18,12,8,0.26)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 lg:hidden"
          >
            <span className="relative block h-[1.15em] w-[3.9em] overflow-hidden text-left max-[479px]:hidden leading-[1.15]">
              <span
                className={`block transition-transform duration-500 ease-[var(--ease-expo)] ${
                  open ? '-translate-y-full' : 'translate-y-0'
                }`}
              >
                Menu
              </span>
              <span
                className={`absolute inset-x-0 top-full block transition-transform duration-500 ease-[var(--ease-expo)] ${
                  open ? '-translate-y-full' : 'translate-y-0'
                }`}
              >
                Close
              </span>
            </span>

            <span
              aria-hidden="true"
              className={`relative flex h-3.5 w-3.5 items-center justify-between transition-transform duration-500 ease-[var(--ease-expo)] ${
                open ? 'rotate-90' : 'rotate-0 group-hover:rotate-[55deg]'
              }`}
            >
              <span className="h-[4px] w-[4px] rounded-full bg-ink" />
              <span className="h-[4px] w-[4px] rounded-full bg-ink" />
            </span>
          </button>

          {/* Mobile / Tablet Dropdown Navigation Drawer */}
          <AnimatePresence>
            {open && (
              <motion.div
                id="nav-menu-drawer"
                role="dialog"
                data-lenis-prevent
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                onPointerLeave={() => setHovered(null)}
                className="absolute right-0 top-[calc(100%+12px)] w-[min(88vw,320px)] origin-top-right max-h-[calc(100dvh-88px)] overflow-x-hidden overflow-y-auto overscroll-contain rounded-[26px] border border-ink/10 bg-[#FAF4E8] p-2.5 text-ink shadow-[0_28px_70px_-12px_rgba(18,12,8,0.5)] lg:hidden"
              >
                <ul className="flex flex-col gap-0.5">
                  {NAV.map((item, idx) => {
                    const isActive = active === item.id;
                    const isHovered = hovered === item.id;
                    return (
                      <motion.li
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.03 + idx * 0.03, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <a
                          href={navHref(item, currentPage)}
                          onClick={go(item)}
                          aria-current={isActive ? ('page' in item ? 'page' : 'location') : undefined}
                          onPointerEnter={() => setHovered(item.id)}
                          onFocus={() => setHovered(item.id)}
                          className={`group/item relative flex h-11 items-center justify-between rounded-full px-4 font-nav text-[13px] font-semibold uppercase tracking-[0.1em] ${
                            isActive ? 'text-terracotta' : 'text-ink'
                          }`}
                        >
                          {(isHovered || isActive) && (
                            <motion.span
                              layoutId="nav-menu-pill"
                              className={`absolute inset-0 rounded-full ${
                                isActive && !isHovered ? 'bg-terracotta/10' : 'bg-[#EAD9B5]'
                              }`}
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}

                          <span
                            className={`relative z-10 transition-transform duration-300 ease-[var(--ease-expo)] ${
                              isHovered ? 'translate-x-1' : 'translate-x-0'
                            }`}
                          >
                            {item.label}
                          </span>

                          <span className="relative z-10 flex h-5 w-5 items-center justify-center">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full bg-terracotta transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isActive && !isHovered ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                              }`}
                            />
                            <ArrowRight
                              size={16}
                              strokeWidth={2}
                              aria-hidden="true"
                              className={`absolute text-ink transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isHovered ? 'translate-x-0 opacity-100' : '-translate-x-2.5 opacity-0'
                              }`}
                            />
                          </span>
                        </a>
                      </motion.li>
                    );
                  })}
                  {/* the round sound button does not fit next to the pills on a phone */}
                  <li className="sm:hidden">
                    <button
                      type="button"
                      onClick={toggleMusic}
                      aria-pressed={musicOn}
                      className="flex h-12 w-full items-center justify-between rounded-full border border-ink/15 px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      Sound {musicOn ? 'on' : 'off'}
                      <SineWave active={musicOn} />
                    </button>
                  </li>
                </ul>
                <div className="mt-2 flex items-center justify-between border-t border-ink/10 px-4 pt-2.5 pb-1">
                  <span className="font-nav text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    {SITE.name} {SITE.edition} · {SITE.org}
                  </span>
                  <button
                    type="button"
                    onClick={toggleMusic}
                    aria-pressed={musicOn}
                    aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
                    className="grid h-8 w-8 place-items-center rounded-full border border-ink/15 bg-white sm:hidden"
                  >
                    <SineWave active={musicOn} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
