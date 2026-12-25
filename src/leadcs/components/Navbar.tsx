import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { NAV, PAGES, SITE } from '../data';
import { isMusicOn, pauseMusic, toggleMusic, welcomeMusic } from '../lib/audio';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { fromInside } from '../lib/visit';
import { GoldFace } from './GoldButton';

/** Real-time HTML5 Canvas sine wave (flat line when muted, flowing travelling wave when playing). */
function SineWave({ active }: { active: boolean }) {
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
      if (!reduce && (activeRef.current || amp > 0.01)) {
        phase += dt * 7.5;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = '#f0c463';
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
        // Smooth bell envelope so endpoints taper cleanly into the center line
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

/** The questions are left to the scroll and the footer: the menu ends in the gold button instead. */
const LINKS = NAV.filter((n) => n.id !== 'faq');

/** The card has room for one more than the open row: a company looks for the partners. */
const CARD = LINKS.flatMap((n) => (n.id === 'merch' ? [{ id: 'partners', label: 'Partners' }, n] : [n]));

/**
 * The header stands open in the sky, with only a soft shadow behind it.
 * - Left: the logo of the conference
 * - Right: the section links on a thin gold horizon. A small sun stands on it under the page you are on, and goes to the link you point at.
 *   Then the glowing gold button to register, and the sound, or a [ MENU ] button on smaller screens that opens a card with the same links.
 */
export default function Navbar({ currentPage = 'home', children }: { currentPage?: 'home' | 'team' | 'gallery' | 'merch'; /** Something of the page's own, beside the links. */ children?: ReactNode }) {
  const active: string = currentPage;
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const clusterRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  /* it steps aside on the way down, and is back as soon as the visitor scrolls up a little */
  useEffect(() => {
    const header = headerRef.current!;
    const faq = () => document.getElementById('faq') ?? document.getElementById('contact');
    let last = window.scrollY;
    /** How far the page has gone in one direction: down is positive. */
    let run = 0;
    const show = () => {
      run = 0;
      header.removeAttribute('data-gone');
    };
    const onScroll = () => {
      const y = window.scrollY;
      const step = y - last;
      last = y;
      // the first screen says the name and has the button itself; the header has both once the visitor has left it
      if (currentPage === 'home') header.toggleAttribute('data-first', y < window.innerHeight * 0.75);
      if (y < 60) show();
      else {
        run = Math.sign(step) === Math.sign(run) ? run + step : step;
        if (run < -24) header.removeAttribute('data-gone');
        else if (run > 12 && !openRef.current && !header.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)) header.setAttribute('data-gone', '');
      }
      // from the questions on there are words under it
      const words = faq();
      header.toggleAttribute('data-shade', Boolean(words && words.getBoundingClientRect().top < window.innerHeight * 0.45));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    header.addEventListener('focusin', show);
    return () => {
      window.removeEventListener('scroll', onScroll);
      header.removeEventListener('focusin', show);
    };
  }, [currentPage]);

  useEffect(() => {
    if (!open) {
      setHovered(null);
      return;
    }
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
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    setMusicOn(isMusicOn());
    const onAudio = (e: Event) => setMusicOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('leadcs:audio', onAudio);
    // on the home page the gate starts it
    const settle = currentPage === 'home' && !fromInside ? undefined : welcomeMusic();
    return () => {
      settle?.();
      window.removeEventListener('leadcs:audio', onAudio);
      pauseMusic();
    };
  }, [currentPage]);

  const hrefFor = (id: string) => {
    if (PAGES[id]) return PAGES[id];
    if (currentPage !== 'home') return id === 'home' ? '/' : `/#${id}`;
    return `#${id}`;
  };

  const go = (id: string) => (e: React.MouseEvent) => {
    setOpen(false);
    // another page: let the browser follow the link
    if (id !== currentPage && id !== 'contact' && (PAGES[id] || currentPage !== 'home')) return;
    e.preventDefault();
    requestAnimationFrame(() => scrollToTarget(id === currentPage && id !== 'home' ? 0 : `#${id}`));
  };

  return (
    <header ref={headerRef} data-site-nav data-first={currentPage === 'home' ? '' : undefined} className="pointer-events-none site-nav fixed inset-x-0 top-0 z-50 transition-opacity duration-700">
      <nav aria-label="Primary" className="relative flex h-20 w-full items-center justify-between px-3.5 sm:px-5 md:h-24 md:px-10 lg:px-12">
        <a
          href={hrefFor('home')}
          onClick={go('home')}
          className="nav-home pointer-events-auto"
        >
          <img src={SITE.logo.src} alt={SITE.logo.alt} width={SITE.logo.width} height={SITE.logo.height} />
        </a>

        <div ref={clusterRef} className="pointer-events-auto relative flex items-center gap-1.5 sm:gap-3 md:gap-3.5">
          <div className="horizon hidden lg:flex" onPointerLeave={() => setHovered(null)}>
            {LINKS.map(({ id, label }) => {
              const lit = hovered ? hovered === id : active === id;
              return (
                <a
                  key={id}
                  href={hrefFor(id)}
                  onClick={go(id)}
                  aria-current={active === id ? 'page' : undefined}
                  onPointerEnter={() => setHovered(id)}
                  onFocus={() => setHovered(id)}
                  onBlur={() => setHovered(null)}
                  data-lit={lit || undefined}
                >
                  {id === 'team' ? 'Team' : label}
                  {lit && <motion.span aria-hidden="true" layoutId="nav-sun" className="horizon__sun" transition={{ type: 'spring', stiffness: 260, damping: 28 }} />}
                </a>
              );
            })}
          </div>

          <a href={SITE.registerUrl} className="hero-gold hero-gold--small nav-join">
            <GoldFace>Register</GoldFace>
          </a>

          {children}

          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label="Sound"
            title={musicOn ? 'Turn the sound off' : 'Turn the sound on'}
            data-sound=""
            className="nav-bare hidden w-12 justify-center sm:inline-flex"
          >
            <SineWave active={musicOn} />
          </button>

          {/* MENU / CLOSE with vertical text roll & rotating 2-dot glyph */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="nav-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="nav-bare group inline-flex gap-3 font-nav text-[14px] font-bold uppercase tracking-[0.14em] lg:hidden"
          >
            <span className="relative block h-[1.15em] w-[4.2em] overflow-hidden text-left leading-[1.15]">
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
              className={`relative flex h-4 w-4 items-center justify-between transition-transform duration-500 ease-[var(--ease-expo)] ${
                open ? 'rotate-90' : 'rotate-0 group-hover:rotate-[55deg]'
              }`}
            >
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-gold" />
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-gold" />
            </span>
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                id="nav-menu"
                role="dialog"
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                onPointerLeave={() => setHovered(null)}
                className="nav-card absolute right-0 top-[calc(100%+12px)] w-[min(88vw,330px)] max-h-[calc(100svh-104px)] origin-top-right overflow-y-auto overscroll-contain rounded-[14px] p-2.5"
                data-lenis-prevent=""
              >
                <ul className="flex flex-col gap-0.5">
                  {CARD.map(({ id, label }, idx) => {
                    const isActive = active === id;
                    const isHovered = hovered === id;
                    return (
                      <motion.li
                        key={id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 + idx * 0.035, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <a
                          href={hrefFor(id)}
                          onClick={go(id)}
                          aria-current={isActive ? 'page' : undefined}
                          onPointerEnter={() => setHovered(id)}
                          onFocus={() => setHovered(id)}
                          className="group/item relative flex h-12 items-center justify-between px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em]"
                        >
                          <span
                            className={`relative z-10 transition-transform duration-300 ease-[var(--ease-expo)] ${
                              isHovered ? 'translate-x-1' : 'translate-x-0'
                            }`}
                          >
                            {label}
                          </span>

                          <span className="relative z-10 flex h-5 w-5 items-center justify-center">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full bg-gold transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isActive && !isHovered ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                              }`}
                            />
                            <ArrowRight
                              size={17}
                              strokeWidth={2}
                              aria-hidden="true"
                              className={`absolute text-gold transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isHovered ? 'translate-x-0 opacity-100' : '-translate-x-2.5 opacity-0'
                              }`}
                            />
                          </span>
                        </a>
                      </motion.li>
                    );
                  })}
                  {/* nor does the gold button */}
                  <li className="px-2 pb-2 pt-3 sm:hidden">
                    <a href={SITE.registerUrl} className="hero-gold hero-gold--small nav-join nav-join--card">
                      <GoldFace>Register now</GoldFace>
                    </a>
                  </li>
                  {/* the round sound button does not fit next to the pills on a phone */}
                  <li className="mt-1 border-t border-[#f0c463]/25 pt-1.5 sm:hidden">
                    <button
                      type="button"
                      onClick={toggleMusic}
                      aria-pressed={musicOn}
                      data-sound=""
                      className="flex h-12 w-full items-center justify-between px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em]"
                    >
                      Sound {musicOn ? 'on' : 'off'}
                      <SineWave active={musicOn} />
                    </button>
                  </li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
