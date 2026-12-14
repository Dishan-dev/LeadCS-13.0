import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { INTRO, SITE } from '../../data';
import { playMusic } from '../../lib/audio';
import { getLenis, prefersReducedMotion } from '../../lib/motion';

const PETALS = 28;
const R = 86;

/** A lotus-petal ring that fills while assets load, then becomes the ENTER gate. */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);

  // lock scrolling until the visitor enters
  useEffect(() => {
    document.documentElement.classList.add('is-locked');
    const raf = requestAnimationFrame(() => getLenis()?.stop());
    return () => cancelAnimationFrame(raf);
  }, []);

  // progress: real load signals, smoothed so it never jumps
  useEffect(() => {
    let loaded = false;
    const done = () => (loaded = true);
    const pageLoaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
    Promise.all([pageLoaded, document.fonts?.ready ?? Promise.resolve()]).then(done);
    const t0 = performance.now();
    const minMs = prefersReducedMotion() ? 200 : 1800;
    let v = 0;
    let raf = 0;
    const tick = () => {
      const time = Math.min(1, (performance.now() - t0) / minMs);
      const target = loaded ? 100 * time : Math.min(90, 100 * time);
      v += (target - v) * 0.08;
      if (loaded && time >= 1 && v > 99.4) v = 100;
      setPct(Math.round(v));
      if (v >= 100) {
        setReady(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const enter = (withSound: boolean) => {
    if (withSound) void playMusic();
    window.scrollTo(0, 0);
    const finish = () => {
      document.documentElement.classList.remove('is-locked');
      getLenis()?.start();
      setGone(true);
      window.dispatchEvent(new Event('leadcs:enter'));
    };
    if (prefersReducedMotion()) return finish();
    const el = root.current!;
    gsap
      .timeline({ onComplete: finish })
      .to(el.querySelector('[data-ring]'), { scale: 1.35, opacity: 0, duration: 0.9, ease: 'power2.in' }, 0)
      .to(el.querySelectorAll('[data-loader-fade]'), { opacity: 0, y: 10, duration: 0.5, ease: 'power2.in' }, 0)
      .to(el, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 0.45);
  };

  if (gone) return null;

  const circ = 2 * Math.PI * (R - 14);
  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={`${SITE.name} ${SITE.edition} — intro`} className="fixed inset-0 z-[400] flex flex-col items-center justify-center bg-[#120C08] text-papyrus">
      <div data-loader-fade className="absolute left-6 top-6 font-monument text-sm font-semibold uppercase tracking-[0.3em] text-papyrus/70 md:left-10 md:top-8">
        {SITE.name} {SITE.edition}
      </div>

      <div data-ring className="relative h-[220px] w-[220px]">
        <svg viewBox="-110 -110 220 220" className={`absolute inset-0 h-full w-full ${ready ? 'loader-ring--ready' : ''}`} aria-hidden="true">
          <g className="loader-petals" fill="none" stroke="#E8B243" strokeWidth="1.4">
            {Array.from({ length: PETALS }, (_, i) => (
              <path key={i} transform={`rotate(${(360 / PETALS) * i})`} d={`M0 ${-R + 14} C 9 ${-R + 6} 9 ${-R - 4} 0 ${-R - 12} C -9 ${-R - 4} -9 ${-R + 6} 0 ${-R + 14} Z`} opacity={i / PETALS < pct / 100 ? 1 : 0.25} />
            ))}
          </g>
          <circle r={R - 14} fill="none" stroke="#E8B243" strokeOpacity="0.2" strokeWidth="1" />
          <circle r={R - 14} fill="none" stroke="#E8B243" strokeWidth="1.6" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)} transform="rotate(-90)" strokeLinecap="round" />
        </svg>
        {ready ? (
          <button
            type="button"
            autoFocus
            onClick={() => enter(true)}
            className="absolute inset-[34px] grid place-items-center rounded-full font-monument text-lg font-semibold uppercase tracking-[0.32em] text-papyrus transition-colors duration-300 hover:bg-gold/15 hover:text-gold focus:outline-none focus-visible:bg-gold/15 focus-visible:text-gold"
          >
            <span className="pl-[0.32em]">Enter</span>
          </button>
        ) : (
          <div className="absolute inset-0 grid place-items-center font-monument text-3xl font-semibold text-gold" aria-live="polite">
            {pct}
          </div>
        )}
      </div>

      <div data-loader-fade className={`mt-10 flex flex-col items-center gap-3 text-center transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
        <p className="font-body text-sm text-papyrus/70">Best experienced with sound on</p>
        <button type="button" onClick={() => enter(false)} disabled={!ready} className="font-body text-xs uppercase tracking-[0.2em] text-papyrus/50 underline-offset-4 hover:text-gold hover:underline">
          Enter without sound
        </button>
      </div>

      <p data-loader-fade className="absolute bottom-8 px-6 text-center font-body text-xs uppercase tracking-[0.3em] text-papyrus/40">
        {INTRO.presenter}
      </p>
    </div>
  );
}
