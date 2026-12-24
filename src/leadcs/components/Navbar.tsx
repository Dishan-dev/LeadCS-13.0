import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { NAV, SITE } from '../data';
import { isMusicOn, pauseMusic, toggleMusic } from '../lib/audio';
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
 * - Left: AIESEC in CS logo (adapts contrast on light papyrus vs dark night)
 * - Right: Fixed [ Sine-Wave Audio ] + [ REGISTER • ] + [ MENU •• ] pills
 * - Dropdown: Floating rounded menu card with sliding hover pill, right arrow reveal, and active dot.
 */
export default function Navbar({ currentPage = 'home' }: { currentPage?: 'home' | 'team' }) {
  const [active, setActive] = useState<string>(currentPage === 'team' ? 'team' : 'home');
  const [onLight, setOnLight] = useState(currentPage === 'team');
  const [overHero, setOverHero] = useState(false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const clusterRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let triggers: ScrollTrigger[] = [];
    const raf = requestAnimationFrame(() => {
      if (currentPage === 'team') {
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          triggers = [
            ScrollTrigger.create({
              trigger: contactEl,
              start: 'top 70%',
              end: 'bottom bottom',
              refreshPriority: -1,
              onToggle: (self) => setActive(self.isActive ? 'contact' : 'team'),
            }),
          ];
        }
        ScrollTrigger.refresh();
        return;
      }
      triggers = NAV.filter(({ id }) => id !== 'team').map(({ id }) => {
        const el = document.getElementById(id);
        const target = el?.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
        return ScrollTrigger.create({
          trigger: target ?? `#${id}`,
          start: id === 'contact' ? 'top 70%' : 'top 45%',
          end: id === 'contact' ? 'bottom bottom' : 'bottom 45%',
          refreshPriority: -1,
          // About is part of the river, which is Home
          onToggle: (self) => (self.isActive ? setActive(id) : id === 'about' && self.direction < 0 && setActive('home')),
        });
      });
      ScrollTrigger.refresh();
    });

    const checkSurface = () => {
      const contactEl = document.getElementById('contact');
      const y = 48;
      const contactTop = contactEl ? contactEl.getBoundingClientRect().top : Infinity;
      if (currentPage === 'team') {
        setOnLight(contactTop > y);
        return;
      }
      const lightEl = document.getElementById('showcase'); // cream from the showcase to the footer...
      const lightTop = lightEl ? lightEl.getBoundingClientRect().top : Infinity;
      // The "presents" page and the hero's pale papyrus sky are both cream, so the logo needs dark ink
      // from the top of the page until the hero has scrolled away.
      const heroEl = document.getElementById('home');
      const heroBox = heroEl?.getBoundingClientRect();
      const lightFrom = (document.getElementById('intro') ?? heroEl)?.getBoundingClientRect().top ?? Infinity;
      const onHero = Boolean(SITE.heroBgSrc) && heroBox != null && !heroEl!.hasAttribute('data-left') && lightFrom <= y && heroBox.bottom > y;
      setOverHero(onHero);
      // ...except inside the torch-lit temple room or on the 3D walk
      const inRoom =
        !document.querySelector('[data-lit]') &&
        [...document.querySelectorAll('[data-dark-room]')].some((el) => {
          const room = el.getBoundingClientRect();
          return room.top <= y && room.bottom > y;
        });
      setOnLight(onHero || (lightTop <= y && contactTop > y && !inRoom));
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
    return () => {
      window.removeEventListener('leadcs:audio', onAudio);
      pauseMusic();
    };
  }, []);

  const hrefFor = (id: string) => {
    if (id === 'team') return '/team.html';
    if (currentPage === 'team') return id === 'home' ? '/' : `/#${id}`;
    return `#${id}`;
  };

  const go = (id: string) => (e: React.MouseEvent) => {
    if (id === 'team' && currentPage !== 'team') {
      setOpen(false);
      return; // normal navigation to /team.html
    }
    if (currentPage === 'team' && id !== 'team' && id !== 'contact') {
      setOpen(false);
      return; // normal navigation back to /leadcs.html#id
    }
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToTarget(`#${id}`));
  };

  return (
    <header data-site-nav className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-opacity duration-700">
      <nav aria-label="Primary" className="flex h-20 w-full items-center justify-between px-3.5 sm:px-5 md:h-24 md:px-10 short:h-[72px] lg:px-12">
        {/* Brand Logo */}
        <a
          href={hrefFor('home')}
          onClick={go('home')}
          className={`pointer-events-auto -ml-3 rounded-full px-3 py-2.5 sm:-ml-4 sm:px-4 transition-[color,background-color,box-shadow] duration-300 ${onLight ? 'text-ink' : 'text-white'} ${overHero ? 'bg-[#FAF4E8]/85 shadow-[0_10px_28px_-10px_rgba(18,12,8,0.3)] backdrop-blur-[3px]' : 'bg-transparent'}`}
        >
          <Logo onLight={onLight} />
        </a>

        {/* Fixed-position Lusion Pill Cluster + Floating Menu Card */}
        <div ref={clusterRef} className="pointer-events-auto relative flex items-center gap-1.5 sm:gap-3 md:gap-3.5">
          {/* Lusion-style circular music toggle button (real-time Canvas sine wave) */}
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            title={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            className="hidden h-12 w-12 place-items-center rounded-full border sm:grid border-ink/10 bg-[#FAF4E8] text-ink shadow-[0_10px_28px_-6px_rgba(18,12,8,0.28)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 md:h-[52px] md:w-[52px]"
          >
            <SineWave active={musicOn} />
          </button>

          {/* REGISTER Pill with YouTube-style rotating outline glow */}
          <div className="relative inline-flex rounded-full p-[2px]">
            {/* Soft outer ambient glow */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[3px] overflow-hidden rounded-full opacity-75 blur-[6px]"
            >
              <span
                className="register-glow-ring absolute left-1/2 top-1/2 h-[260%] w-[260%]"
                style={{
                  background:
                    'conic-gradient(from 0deg, #e8b243, #fff3cf, #c85a24, #f3b75e, #e8b243)',
                }}
              />
            </span>
            {/* Crisp 2px rotating outline */}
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
              onClick={SITE.registerUrl.startsWith('#') ? go(SITE.registerUrl.slice(1)) : undefined}
              className="group relative z-10 inline-flex h-12 items-center overflow-hidden rounded-full bg-night px-3.5 sm:px-6 font-nav text-[13px] font-bold uppercase tracking-[0.14em] text-white transition-[background-color,color,transform] duration-500 ease-[var(--ease-expo)] hover:bg-gold hover:text-night active:scale-95 md:h-[52px] md:px-7 md:text-[14px]"
            >
              <ArrowRight
                size={16}
                strokeWidth={2.4}
                aria-hidden="true"
                className="absolute left-5 -translate-x-5 opacity-0 transition-[transform,opacity] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-0 group-hover:opacity-100 md:left-6"
              />
              <span className="transition-transform duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3">
                Register
              </span>
              <span
                aria-hidden="true"
                className="ml-3 max-[374px]:hidden h-1.5 w-1.5 rounded-full bg-gold transition-[transform,opacity] duration-400 ease-[var(--ease-expo)] group-hover:scale-0 group-hover:opacity-0"
              />
            </a>
          </div>

          {/* MENU / CLOSE Pill with vertical text roll & rotating 2-dot glyph */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="lusion-nav-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="group relative inline-flex h-12 items-center gap-2.5 sm:gap-3.5 rounded-full border border-ink/10 bg-[#FAF4E8] px-3.5 sm:px-6 font-nav text-[13px] font-bold uppercase tracking-[0.14em] text-ink shadow-[0_10px_28px_-6px_rgba(18,12,8,0.28)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 md:h-[52px] md:px-7 md:text-[14px]"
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
              className={`relative flex max-[374px]:hidden h-4 w-4 items-center justify-between transition-transform duration-500 ease-[var(--ease-expo)] ${
                open ? 'rotate-90' : 'rotate-0 group-hover:rotate-[55deg]'
              }`}
            >
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-ink" />
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-ink" />
            </span>
          </button>

          {/* Floating Lusion Dropdown Menu Card */}
          <AnimatePresence>
            {open && (
              <motion.div
                id="lusion-nav-menu"
                role="dialog"
                data-lenis-prevent
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                onPointerLeave={() => setHovered(null)}
                className="absolute right-0 top-[calc(100%+12px)] max-h-[calc(100dvh-88px)] w-[min(88vw,330px)] origin-top-right overflow-x-hidden overflow-y-auto overscroll-contain rounded-[28px] short:w-[min(88vw,520px)] border border-ink/10 bg-[#FAF4E8] p-2.5 text-ink shadow-[0_28px_70px_-12px_rgba(18,12,8,0.5)]"
              >
                <ul className="flex flex-col gap-0.5 short:grid short:grid-cols-2">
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
                          className="group/item relative flex h-12 items-center justify-between rounded-full px-5 font-nav text-[15px] font-semibold uppercase tracking-[0.08em] text-ink"
                        >
                          {isHovered && (
                            <motion.span
                              layoutId="lusion-menu-pill"
                              className="absolute inset-0 rounded-full bg-[#EAD9B5]"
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
                              className={`h-2 w-2 rounded-full bg-ink transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isActive && !isHovered ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                              }`}
                            />
                            <ArrowRight
                              size={17}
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
