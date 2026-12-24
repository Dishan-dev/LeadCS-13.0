import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { NAV, PAGES } from '../data';
import { isMusicOn, pauseMusic, toggleMusic, welcomeMusic } from '../lib/audio';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import Logo from './Logo';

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

/**
 * Lusion-inspired fixed-position floating header:
 * - Left: AIESEC in CS logo
 * - Everything is cut from one material: dark polished stone with a hairline of gold (.nav-stone)
 * - Right: [ Sine-Wave Audio ] + the section links laid out in a bar (desktop) or a [ MENU •• ] pill (smaller screens)
 * - Dropdown: Floating rounded menu card with sliding hover pill, right arrow reveal, and active dot.
 */
export default function Navbar({ currentPage = 'home' }: { currentPage?: 'home' | 'team' | 'gallery' }) {
  const [active, setActive] = useState<string>(currentPage);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const clusterRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let triggers: ScrollTrigger[] = [];
    const raf = requestAnimationFrame(() => {
      if (currentPage !== 'home') {
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          triggers = [
            ScrollTrigger.create({
              trigger: contactEl,
              start: 'top 70%',
              end: 'bottom top',
              refreshPriority: -1,
              onToggle: (self) => setActive(self.isActive ? 'contact' : currentPage),
            }),
          ];
        }
        ScrollTrigger.refresh();
        return;
      }
      triggers = NAV.filter(({ id }) => !PAGES[id]).map(({ id }) => {
        const el = document.getElementById(id);
        // a pinned section's spacer, and the whole coin scene for #contact (whose id marks only its last screen)
        const target = el?.closest('.pin-spacer, .crown') ?? el;
        return ScrollTrigger.create({
          trigger: target ?? `#${id}`,
          start: id === 'contact' ? 'top 70%' : 'top 45%',
          end: id === 'contact' ? 'bottom top' : 'bottom 45%',
          refreshPriority: -1,
          onToggle: (self) => self.isActive && setActive(id),
        });
      });
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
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
    const settle = currentPage === 'home' ? undefined : welcomeMusic();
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
    <header data-site-nav className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-opacity duration-700">
      <nav aria-label="Primary" className="flex h-20 w-full items-center justify-between px-3.5 sm:px-5 md:h-24 md:px-10 lg:px-12">
        {/* Brand Logo */}
        <a
          href={hrefFor('home')}
          onClick={go('home')}
          className="nav-stone pointer-events-auto inline-flex h-12 items-center rounded-full px-5 md:h-[52px]"
        >
          <Logo />
        </a>

        {/* Fixed-position Lusion Pill Cluster + Floating Menu Card */}
        <div ref={clusterRef} className="pointer-events-auto relative flex items-center gap-1.5 sm:gap-3 md:gap-3.5">
          {/* Lusion-style circular music toggle button (real-time Canvas sine wave) */}
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label="Sound"
            title={musicOn ? 'Turn the sound off' : 'Turn the sound on'}
            data-sound=""
            className="nav-stone hidden h-12 w-12 place-items-center rounded-full sm:grid active:scale-95 md:h-[52px] md:w-[52px]"
          >
            <SineWave active={musicOn} />
          </button>

          {/* Desktop: every section laid out in the bar, a pill sliding to the hovered link and resting on the current one */}
          <div
            className="nav-stone hidden items-center rounded-full p-1.5 lg:flex"
            onPointerLeave={() => setHovered(null)}
          >
            {NAV.map(({ id, label }) => {
              const lit = hovered ? hovered === id : active === id;
              return (
                <a
                  key={id}
                  href={hrefFor(id)}
                  onClick={go(id)}
                  aria-current={active === id ? 'true' : undefined}
                  onPointerEnter={() => setHovered(id)}
                  onFocus={() => setHovered(id)}
                  onBlur={() => setHovered(null)}
                  className="relative inline-flex h-10 items-center rounded-full px-4 font-nav text-[12.5px] font-bold uppercase tracking-[0.12em] outline-none xl:px-5 xl:text-[13px]"
                  data-lit={lit || undefined}
                >
                  {lit && (
                    <motion.span
                      layoutId="nav-bar-pill"
                      className="nav-stone__lit absolute inset-0 rounded-full"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{id === 'team' ? 'Team' : label}</span>
                </a>
              );
            })}
          </div>

          {/* MENU / CLOSE Pill with vertical text roll & rotating 2-dot glyph */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="lusion-nav-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="nav-stone group relative inline-flex h-12 items-center gap-2.5 rounded-full px-4 font-nav text-[13px] font-bold uppercase tracking-[0.14em] active:scale-95 sm:gap-3.5 sm:px-6 md:h-[52px] md:px-7 md:text-[14px] lg:hidden"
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

          {/* Floating Lusion Dropdown Menu Card */}
          <AnimatePresence>
            {open && (
              <motion.div
                id="lusion-nav-menu"
                role="dialog"
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                onPointerLeave={() => setHovered(null)}
                className="nav-stone nav-stone--menu absolute right-0 top-[calc(100%+12px)] w-[min(88vw,330px)] max-h-[calc(100svh-104px)] origin-top-right overflow-y-auto overscroll-contain rounded-[26px] p-2.5"
                data-lenis-prevent=""
              >
                <ul className="flex flex-col gap-0.5">
                  {NAV.map(({ id, label }, idx) => {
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
                          aria-current={isActive ? 'true' : undefined}
                          onPointerEnter={() => setHovered(id)}
                          onFocus={() => setHovered(id)}
                          className="group/item relative flex h-12 items-center justify-between rounded-full px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em]"
                        >
                          {isHovered && (
                            <motion.span
                              layoutId="lusion-menu-pill"
                              className="nav-stone__lit absolute inset-0 rounded-full"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}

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
                  {/* the round sound button does not fit next to the pills on a phone */}
                  <li className="mt-1 border-t border-[#f0c463]/25 pt-1.5 sm:hidden">
                    <button
                      type="button"
                      onClick={toggleMusic}
                      aria-pressed={musicOn}
                      data-sound=""
                      className="flex h-12 w-full items-center justify-between rounded-full px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em]"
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
