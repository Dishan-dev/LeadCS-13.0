import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { INTRO, SITE } from '../../data';
import { playMusic, resumeMusicIfWanted } from '../../lib/audio';
import { getLenis, prefersReducedMotion } from '../../lib/motion';
import { deepLinkTarget } from '../../lib/nav';
import { emit, on, sceneReady } from '../../lib/sceneBus';

const HIEROGLYPHS = { fontFamily: '"Noto Sans Egyptian Hieroglyphs", serif' };

/**
 * The ENTER gate: the words and the button, laid over the 3D temple that the prologue renders behind it
 * (see TombScene). The cursor's torch lights the stone there; here it only sheds embers. While the site loads,
 * light grows in the seam of the doors; Enter swings them open and walks the camera to the threshold.
 */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const embersRef = useRef<HTMLCanvasElement>(null);
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);

  // lock scrolling until the visitor enters. Deep links (/#venue from another page) skip the gate.
  useEffect(() => {
    if (deepLinkTarget()) {
      setGone(true);
      const raf = requestAnimationFrame(() => window.dispatchEvent(new Event('leadcs:enter')));
      const detach = resumeMusicIfWanted();
      return () => {
        cancelAnimationFrame(raf);
        detach();
      };
    }
    document.documentElement.classList.add('is-locked');
    const raf = requestAnimationFrame(() => getLenis()?.stop());
    return () => cancelAnimationFrame(raf);
  }, []);

  // The temple behind the gate is the top of the page. After a reload the browser can still jump to the old
  // scroll position once the page is tall enough, so hold the page at the top until the gate is gone.
  useEffect(() => {
    if (gone || deepLinkTarget()) return;
    const hold = () => {
      if (window.scrollY > 0) window.scrollTo(0, 0);
    };
    hold();
    window.addEventListener('scroll', hold, { passive: true });
    return () => window.removeEventListener('scroll', hold);
  }, [gone]);

  // arrival: the words rise out of the dark
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-gate-rise]', { opacity: 0, y: 22, duration: 1.3, stagger: 0.14, ease: 'power3.out', delay: 0.4 });
    }, root.current);
    return () => ctx.revert();
  }, []);

  // embers shed by the torch as it moves
  // (the loop runs only while embers are alive, and stops for good once the gate is gone)
  useEffect(() => {
    const canvas = embersRef.current;
    if (gone || !canvas || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // one pre-rendered ember, drawn with globalAlpha (no gradient objects per ember per frame)
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext('2d')!;
    const sg = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sg.addColorStop(0, 'rgba(255,226,160,0.95)');
    sg.addColorStop(0.35, 'rgba(244,150,60,0.55)');
    sg.addColorStop(1, 'rgba(200,80,30,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    size();
    window.addEventListener('resize', size);

    type Ember = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number };
    const embers: Ember[] = [];
    let last = { x: 0, y: 0 };
    const move = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      last = { x: e.clientX, y: e.clientY };
      const n = Math.min(3, Math.floor(dist / 14) + (Math.random() < 0.35 ? 1 : 0));
      for (let i = 0; i < n && embers.length < 140; i++) {
        embers.push({
          x: e.clientX + (Math.random() - 0.5) * 10,
          y: e.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -0.4 - Math.random() * 1.1,
          life: 0,
          max: 50 + Math.random() * 60,
          r: 0.8 + Math.random() * 1.8,
        });
      }
      if (embers.length && !raf) raf = requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', move, { passive: true });

    let raf = 0;
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = embers.length - 1; i >= 0; i--) {
        const p = embers[i];
        p.life++;
        p.vx += (Math.random() - 0.5) * 0.08;
        p.vy *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        const t = p.life / p.max;
        if (t >= 1) {
          embers.splice(i, 1);
          continue;
        }
        const a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
        const r = p.r * 4;
        ctx.globalAlpha = a;
        ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      raf = embers.length ? requestAnimationFrame(draw) : 0;
    };
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('resize', size);
    };
  }, [gone]);

  // progress: the page, the fonts and the temple's textures, smoothed so it never jumps
  useEffect(() => {
    let loaded = false;
    const pageLoaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
    // never hang on the scene: if it can't load (no WebGL), carry on after a while
    const scene = Promise.race([sceneReady, new Promise((r) => setTimeout(r, 12000))]);
    Promise.all([pageLoaded, document.fonts?.ready ?? Promise.resolve(), scene]).then(() => (loaded = true));
    const t0 = performance.now();
    const minMs = prefersReducedMotion() ? 200 : 2400;
    let v = 0;
    let raf = 0;
    let last = t0;
    const tick = () => {
      // timed by the clock, not by frames, so a slow device never stalls it
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      const time = Math.min(1, (now - t0) / minMs);
      const target = loaded ? 100 * time : Math.min(90, 100 * time);
      v += (target - v) * (1 - Math.exp(-dt * 6));
      if (loaded && time >= 1 && v > 99.4) v = 100;
      const p = Math.round(v);
      setPct(p);
      emit('progress', p);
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
    if (!ready) return;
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
    // the words lift away while the doors swing open behind them; hand over once the camera is at the threshold
    let handedOver = false;
    const handOver = () => {
      if (handedOver) return;
      handedOver = true;
      gsap.to(el, { opacity: 0, duration: 0.5, ease: 'power2.out', onComplete: finish });
    };
    const off = on('opened', () => {
      off();
      handOver();
    });
    setTimeout(handOver, 4000); // in case the scene never answers
    gsap.to(el.querySelectorAll('[data-gate-rise]'), { opacity: 0, y: -18, duration: 0.6, ease: 'power2.in', stagger: 0.05 });
    emit('hot', false);
    emit('open');
  };

  /** Straight to the site: no doors, no walk through the temple, no music. Works even while the torches are still being lit. */
  const skip = () => {
    window.scrollTo(0, 0);
    document.documentElement.classList.remove('is-locked');
    getLenis()?.start();
    setGone(true);
    window.dispatchEvent(new Event('leadcs:enter'));
    window.dispatchEvent(new Event('leadcs:skip-intro'));
  };

  if (gone) return null;

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`${SITE.name} ${SITE.edition}: intro`}
      className="fixed inset-0 z-[400] overflow-hidden text-papyrus"
    >
      <canvas ref={embersRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* night over the tower tops, so the words read */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[40vh] bg-gradient-to-b from-[#07060b]/90 via-[#07060b]/50 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-[9vh] flex flex-col items-center px-6 text-center max-md:top-[8vh]">
        <p data-gate-rise className="font-monument text-[11px] font-semibold uppercase tracking-[0.42em] text-gold/90 md:text-[13px]">
          <span className="pl-[0.42em]">{INTRO.presenter}</span>
        </p>
        <p
          data-gate-rise
          className="mt-3 whitespace-nowrap font-display text-[clamp(2.8rem,9vw,7.5rem)] uppercase leading-[0.9] tracking-[0.05em] text-[#f7e7c4] [text-shadow:0_2px_0_rgba(0,0,0,0.35),0_0_50px_rgba(240,170,80,0.28)]"
        >
          {SITE.name} <span className="text-gold">{SITE.edition}</span>
        </p>

        <div data-gate-rise className="pointer-events-auto mt-8 flex h-[56px] items-center">
          {ready ? (
            <button
              type="button"
              onClick={() => enter(true)}
              onPointerEnter={() => emit('hot', true)}
              onPointerLeave={() => emit('hot', false)}
              className="gate-btn group relative flex items-center gap-4 whitespace-nowrap rounded-full py-3 pl-7 pr-8 font-monument text-[11px] font-bold uppercase tracking-[0.34em] text-gold focus:outline-none md:text-xs"
            >
              {/* molten gold rising up through the cartouche */}
              <span aria-hidden="true" className="gate-btn__fill" />
              {/* a band of light passing over the gold */}
              <span aria-hidden="true" className="gate-btn__sheen" />
              <span aria-hidden="true" className="gate-btn__glyph gate-btn__glyph--l" style={HIEROGLYPHS}>
                𓋹
              </span>
              <span className="gate-btn__label relative pl-[0.34em]">Enter the temple</span>
              <span aria-hidden="true" className="gate-btn__glyph gate-btn__glyph--r" style={HIEROGLYPHS}>
                𓂀
              </span>
              {/* the bar that closes a cartouche */}
              <span aria-hidden="true" className="gate-btn__bar" />
            </button>
          ) : (
            <div className="flex flex-col items-center gap-3" aria-live="polite">
              <span className="font-monument text-xs uppercase tracking-[0.4em] text-papyrus/60">The torches are being lit</span>
              <span className="relative h-px w-48 overflow-hidden bg-papyrus/15">
                <span className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-200" style={{ width: `${pct}%` }} />
              </span>
            </div>
          )}
        </div>

        {/* the quieter ways in */}
        <div data-gate-rise className="pointer-events-auto mt-4 flex items-center gap-1 font-nav text-[11px] font-semibold uppercase tracking-[0.22em] text-papyrus/70 md:text-[12px]">
          {ready && (
            <>
              <button type="button" onClick={() => enter(false)} className="gate-alt">
                <span className="pl-[0.22em]">Enter without sound</span>
              </button>
              <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-gold/60" />
            </>
          )}
          <button type="button" onClick={skip} className="gate-alt">
            <span className="pl-[0.22em]">Skip intro</span>
          </button>
        </div>
      </div>
    </div>
  );
}
