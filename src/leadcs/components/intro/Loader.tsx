import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { INTRO, SITE } from '../../data';
import { GoldFace } from '../GoldButton';
import { PARTS, canRun3D } from '../world/can';
import { playMusic, soundWanted } from '../../lib/audio';
import { fromInside } from '../../lib/visit';
import { getLenis, prefersReducedMotion } from '../../lib/motion';
import { emit, on, sceneReady } from '../../lib/sceneBus';

/** A phone opens the gate as soon as the gate itself is there, a computer waits for the river too. The rest is built while the visitor walks (see joinWorld). */
const phone = window.matchMedia('(pointer: coarse)').matches;
const NEEDED = Object.entries(PARTS).filter(([name]) => name === 'river' && (!phone || fromInside));
const WORTH = NEEDED.reduce((sum, [, worth]) => sum + worth, 0);
/** If nothing new has arrived for this long, open the gate with what there is. */
const STALLED_MS = 12000;
/** A slow connection: once the temple itself is there, let people in after this long; the rest follows while they walk. */
const PATIENCE_MS = fromInside ? 22000 : 9000;

/**
 * The ENTER gate: the words and the button, laid over the 3D temple that the prologue renders behind it
 * (see TombScene). The cursor's torch lights the stone there; here it only sheds embers. The
 * loading screen (#boot in index.html) covers it until everything has arrived. Enter swings them open and walks the camera to the threshold.
 */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const embersRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);

  // lock scrolling until the visitor enters, pinned to the very top where the temple is
  useEffect(() => {
    if (gone) return; // from then on nothing may throw the visitor back to the top
    document.documentElement.classList.add('is-locked');
    const toTop = () => {
      window.scrollTo(0, 0);
      getLenis()?.scrollTo(0, { immediate: true, force: true });
    };
    toTop();
    const raf = requestAnimationFrame(() => {
      toTop();
      getLenis()?.stop();
    });
    // a browser may still restore the old position after load, or when the page comes back from its cache
    window.addEventListener('load', toTop, { once: true });
    window.addEventListener('pageshow', toTop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('load', toTop);
      window.removeEventListener('pageshow', toTop);
    };
  }, [gone]);

  // arrival: the words rise out of the dark once the loading screen opens
  useLayoutEffect(() => {
    if (!ready || prefersReducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-gate-rise]', { opacity: 0, y: 22, duration: 1.3, stagger: 0.14, ease: 'power3.out', delay: 0.85 });
      // it comes from the loading screen, see below
      if (document.getElementById('boot')) gsap.set('.gate__logo', { opacity: 0 });
    }, root.current);
    return () => ctx.revert();
  }, [ready]);

  // embers shed by the torch as it moves, as long as the gate is there
  useEffect(() => {
    const canvas = embersRef.current;
    if (gone || !canvas || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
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
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,226,160,${0.95 * a})`);
        g.addColorStop(0.35, `rgba(244,150,60,${0.55 * a})`);
        g.addColorStop(1, 'rgba(200,80,30,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('resize', size);
    };
  }, [gone]);

  // the loading screen: how much has really arrived, smoothed so it never jumps
  useEffect(() => {
    const boot = document.getElementById('boot');
    (window as { __leadcs?: boolean }).__leadcs = true;
    let temple = fromInside ? 1 : 0;
    let gate = false;
    let loaded = false;
    const began = performance.now();
    let beat = began;
    const off = on<number>('loaded', (f) => {
      temple = Math.max(temple, f);
      beat = performance.now();
    });
    // everything further down is built and drawn once in here too, so that nothing stutters later
    const parts: Record<string, number> = {};
    const world = canRun3D();
    const offWorld = on<{ part: string; share: number }>('built', ({ part, share }) => {
      parts[part] = Math.max(parts[part] ?? 0, share);
      beat = performance.now();
    });
    const built = () => (world && WORTH ? NEEDED.reduce((sum, [name, worth]) => sum + (parts[name] ?? 0) * worth, 0) / WORTH : 1);
    void Promise.all([sceneReady, document.fonts?.ready]).then(() => {
      gate = true;
      beat = performance.now();
    });

    let v = 0;
    let raf = 0;
    let last = beat;
    const open = () => {
      setReady(true);
      if (boot) boot.dataset.open = '';
      emit('calm');
      if (fromInside) {
        // straight to the river, behind the loading screen
        document.documentElement.classList.remove('is-locked');
        getLenis()?.start();
        flushSync(() => setGone(true));
        emit('skip');
      }
      if (!boot) return;
      if (prefersReducedMotion()) return boot.remove();
      const logo = boot.querySelector('b')!;
      const place = root.current?.querySelector('.gate__logo')?.getBoundingClientRect();
      const from = logo.getBoundingClientRect();
      const tl = gsap.timeline({ onComplete: () => boot.remove() }).to(boot.querySelector('p'), { opacity: 0, duration: 0.25 });
      if (fromInside || !place?.width) {
        tl.to(logo, { scale: 1.08, duration: 0.8, ease: 'power2.in' }, 0).to(boot, { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, 0.2);
        return;
      }
      // the night lifts, and the logo goes to its place over the gate
      const goal = { x: place.x + place.width / 2 - from.x - from.width / 2, y: place.y + place.height / 2 - from.y - from.height / 2, scale: place.width / from.width };
      tl.to(logo, { ...goal, duration: 1.15, ease: 'power3.inOut' }, 0.1)
        .to(boot, { '--dark': 0, duration: 0.95, ease: 'power1.inOut' }, 0.2)
        .fromTo('.gate__logo', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 1.05)
        .to(boot, { opacity: 0, duration: 0.4, ease: 'none' }, 1.15);
    };
    const tick = () => {
      // timed by the clock, not by frames, so a slow device never stalls it
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      loaded ||= (gate && (built() > 0.999 || now - began > PATIENCE_MS)) || now - beat > STALLED_MS;
      const target = loaded ? 1 : (world && WORTH ? temple * 0.35 + built() * 0.65 : temple) * 0.98;
      v += (target - v) * (1 - Math.exp(-dt * (loaded ? 16 : 5))); // once all is there, nobody waits for the number
      if (loaded && v > 0.992) v = 1;
      const pct = Math.round(v * 100);
      emit('progress', pct);
      if (boot) {
        boot.style.setProperty('--p', v.toFixed(3));
        boot.setAttribute('aria-valuenow', String(pct));
        boot.querySelector('p')!.textContent = `${pct}%`;
      }
      if (v >= 1) return open();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      off();
      offWorld();
    };
  }, []);

  // while the gate is up, the keyboard and screen readers stay at the gate
  useEffect(() => {
    if (gone) return;
    const behind = document.querySelectorAll<HTMLElement>('#main, .evening, .ending, [data-site-nav], #root > a[href="#main"]');
    behind.forEach((el) => (el.inert = true));
    return () => behind.forEach((el) => (el.inert = false));
  }, [gone]);

  const enter = () => {
    if (!ready) return;
    if (soundWanted()) void playMusic();
    window.scrollTo(0, 0);
    const finish = () => {
      document.documentElement.classList.remove('is-locked');
      getLenis()?.start();
      flushSync(() => setGone(true)); // the page is free before anything is shown or focused on it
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
    gsap.to(el.querySelectorAll('[data-gate-rise], .gate__logo'), { opacity: 0, y: -18, duration: 0.6, ease: 'power2.in', stagger: 0.05 });
    emit('hot', false);
    emit('open');
  };

  /** Straight to the river: the prologue dissolves from wherever it is (see there), and the words with it. */
  const skip = () => {
    if (!ready) return;
    if (prefersReducedMotion()) return enter(); // there is no walk to skip
    if (soundWanted()) void playMusic();
    document.documentElement.classList.remove('is-locked');
    emit('hot', false);
    emit('skip');
    gsap.to(root.current, { opacity: 0, duration: 0.6, ease: 'power2.out', onComplete: () => setGone(true) });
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
        <img
          src={SITE.logoLarge}
          srcSet={`${SITE.logoLarge.replace('.webp', '-phone.webp')} 912w, ${SITE.logoLarge} 1464w`}
          sizes="(max-width: 700px) 76vw, 640px"
          alt={SITE.logo.alt}
          width={SITE.logo.width}
          height={SITE.logo.height}
          fetchPriority="high"
          className="gate__logo"
        />

        <div data-gate-rise className="pointer-events-auto mt-8">
          <button
            type="button"
            disabled={!ready}
            onClick={enter}
            onPointerEnter={() => emit('hot', true)}
            onPointerLeave={() => emit('hot', false)}
            className="hero-gold gate__enter"
          >
            <GoldFace>Enter the temple</GoldFace>
          </button>
        </div>
      </div>

      <button type="button" data-gate-rise disabled={!ready} onClick={skip} className="skip skip--corner">
        Skip the intro
      </button>
    </div>
  );
}
