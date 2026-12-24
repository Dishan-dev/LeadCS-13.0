import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO } from '../../data';
import { getLenis, prefersReducedMotion } from '../../lib/motion';
import { emit, markSceneReady, on } from '../../lib/sceneBus';
import { standStill } from '../stage/Stage';
import { TombScene } from './TombScene';

/* ------------------------------------------------------------------
   The prologue: one pinned, scroll-driven 3D scene between the Enter
   gate and the hero.
     0. Behind the gate overlay, the temple stands at night (TombScene).
        Enter swings the doors open and steps to the threshold.
     1. Scrolling walks the camera down a corridor of tomb paintings;
        the two story lines appear on the way.
     2. Near the end the rest plays by itself with scrolling paused: into
        the chamber of the winged Isis, the light swells to cream,
        "<presenter> presents" holds, then the scene dissolves. The page
        is moved to the prologue's last screen first, and the hero sits
        directly beneath it (see .hero-under-prologue).
     3. Then the prologue is taken out of the page for good.
------------------------------------------------------------------- */

/** Scroll windows [start, end] through the prologue. Tweak to change pacing. */
const T = {
  cueOut: [0, 0.035],
  line1Out: [0.2, 0.28],
  line2In: [0.36, 0.44],
  line2Out: [0.62, 0.7],
} as const;

/** Scroll progress where the corridor ends and the chamber plays by itself. */
const AUTO_FROM = 0.86;
/** Seconds to glide into the chamber and let the light swell. */
const FINALE_SECONDS = 3.2;
/** Seconds "presents" holds before the scene dissolves into the hero. */
const PRESENTS_HOLD = 2.2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));

export default function Prologue() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const $ = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!;

    const stage = $('[data-stage]');
    const canvas = $<HTMLCanvasElement>('[data-tomb]');
    const cream = $('[data-cream]');
    const line1 = $('[data-night-line="1"]');
    const line2 = $('[data-night-line="2"]');
    const cue = $('[data-night-cue]');
    const presents = $('[data-presents]');
    const skipBtn = $('[data-skip]');
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');
    // the page behind the prologue: pulled up under it by a negative margin until the prologue leaves

    const fade = (node: HTMLElement, o: number, y = 0, blur = 0) => {
      node.style.opacity = String(o);
      node.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      node.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : '';
      node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    };
    const setNav = (show: boolean) => {
      if (!nav) return;
      nav.style.opacity = show ? '1' : '0';
      nav.style.pointerEvents = show ? '' : 'none';
    };

    /* ---------- the 3D temple ---------- */
    let scene: TombScene | null = null;
    const offs: (() => void)[] = [];
    if (!reduce) {
      try {
        scene = new TombScene(canvas, markSceneReady);
        offs.push(
          on<number>('progress', (p) => scene?.setLoad(p)),
          on<boolean>('hot', (h) => scene?.setHot(!!h)),
          on('open', () => {
            scene?.open().then(() => emit('opened'));
          }),
        );
      } catch {
        // no WebGL: a still picture of the temple, and the gate carries on
        standStill(canvas);
        markSceneReady();
        offs.push(on('open', () => emit('opened')));
      }
    } else {
      markSceneReady();
    }

    let entered = reduce;
    let lastP = 0;
    let auto: gsap.core.Timeline | null = null;
    let st: ScrollTrigger | null = null;

    const lockScroll = (locked: boolean) => {
      document.documentElement.classList.toggle('is-autoplay', locked);
      if (locked) getLenis()?.stop();
      else getLenis()?.start();
    };

    /** The hero has landed: take the prologue out of the page so it can't be scrolled back to. */
    const retire = () => {
      el.style.display = 'none';
      // whatever comes first below stops hiding beneath it, also if it is only put there later
      document.documentElement.dataset.arrived = '';
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      st?.kill();
      lockScroll(false);
      scene?.retire();
      scene = null;
      window.dispatchEvent(new Event('leadcs:daylight'));
      ScrollTrigger.refresh();
    };

    /** Skipped: dissolve into the hero from here, at the gate or in the corridor. */
    const skip = () => {
      if (auto) return;
      if (reduce) return retire();
      lockScroll(true);
      auto = gsap.timeline({ onComplete: retire });
      const end = el.offsetTop + el.offsetHeight - stage.offsetHeight;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
      auto
        .to([line1, line2, cue, skipBtn], { autoAlpha: 0, duration: 0.3 }, 0)
        .to(stage, { autoAlpha: 0, duration: 1.3, ease: 'power2.inOut', onStart: () => void window.dispatchEvent(new Event('leadcs:landed')) }, 0.1)
        .add(() => setNav(true), 0.7);
    };
    offs.push(on('skip', skip));
    skipBtn.addEventListener('click', skip);

    /** The corridor is done: pause scrolling, glide into the chamber, let the light swell, then "presents", then the hero. */
    const startAuto = () => {
      if (auto) return;
      const end = el.offsetTop + el.offsetHeight - stage.offsetHeight;
      auto = gsap.timeline({ onComplete: retire });
      lockScroll(true);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
      fade(line1, 0);
      fade(line2, 0);
      fade(cue, 0);
      fade(skipBtn, 0);
      const f = { t: 0 };
      auto
        .to(f, { t: 1, duration: FINALE_SECONDS, ease: 'power2.inOut', onUpdate: () => scene?.finale(f.t) })
        .to(cream, { opacity: 1, duration: 1.3, ease: 'power2.in' }, FINALE_SECONDS * 0.55)
        .add(() => scene?.rest(), FINALE_SECONDS)
        .fromTo(presents, { autoAlpha: 0, y: 26, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.4, ease: 'power3.out' }, '+=0.2')
        .to(presents, { autoAlpha: 0, y: -30, filter: 'blur(10px)', duration: 0.9, ease: 'power2.in' }, `+=${PRESENTS_HOLD}`)
        .to(stage, { autoAlpha: 0, duration: 1.3, ease: 'power2.inOut', onStart: () => void window.dispatchEvent(new Event('leadcs:landed')) }, '-=0.35')
        .add(() => setNav(true), '-=0.7');
    };

    const render = (p: number) => {
      if (auto) return;
      lastP = p;
      scene?.walk(p / AUTO_FROM);
      fade(cue, entered ? 1 - win(p, T.cueOut) : 0);
      fade(line1, entered ? 1 - win(p, T.line1Out) : 0, -24 * win(p, T.line1Out));
      fade(line2, win(p, T.line2In) * (1 - win(p, T.line2Out)), 18 * (1 - win(p, T.line2In)) - 24 * win(p, T.line2Out));
      fade(skipBtn, entered ? 1 : 0);
      setNav(false);
    };

    if (reduce) {
      window.dispatchEvent(new Event('leadcs:daylight'));
      cream.style.opacity = '1';
      fade(presents, 1);
      setNav(true);
      return () => offs.forEach((o) => o());
    }

    render(0);
    st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        render(self.progress);
        if (entered && self.direction > 0 && self.progress >= AUTO_FROM - 0.005) startAuto();
      },
      onLeave: () => {
        if (entered) startAuto();
      },
    });

    const onEnter = () => {
      entered = true;
      gsap.fromTo([line1, cue, skipBtn], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 2, ease: 'power3.out', stagger: 0.6, onComplete: () => render(lastP) });
    };
    window.addEventListener('leadcs:enter', onEnter, { once: true });

    return () => {
      offs.forEach((o) => o());
      skipBtn.removeEventListener('click', skip);
      st?.kill();
      auto?.kill();
      scene?.dispose();
      el.style.display = '';
      delete document.documentElement.dataset.arrived;
      document.documentElement.classList.remove('is-autoplay');
      window.removeEventListener('leadcs:enter', onEnter);
      if (nav) {
        nav.style.opacity = '';
        nav.style.pointerEvents = '';
      }
    };
  }, []);

  return (
    <section id="intro" ref={root} aria-label={`${INTRO.presenter} presents`} className="prologue relative z-10">
      <div data-stage className="sticky top-0 h-[100lvh] w-full overflow-hidden bg-[#07060b]">
        <canvas data-tomb data-still="/assets/posters/gate.webp" className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {/* the light at the end, same #F4E8D2 as the top of the hero's sky */}
        <div data-cream aria-hidden="true" className="absolute inset-0 bg-[#F4E8D2] opacity-0" />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh] grid place-items-center px-6 text-center">
          {INTRO.narration.map((line, i) => (
            <p key={i} data-night-line={i + 1} className="night-line col-start-1 row-start-1 max-w-[22ch] opacity-0 md:max-w-[34ch]">
              {line}
            </p>
          ))}
          <div data-presents className="col-start-1 row-start-1 flex flex-col items-center opacity-0">
            <p className="max-w-[18ch] font-monument text-[clamp(1.7rem,4.4vw,3.8rem)] font-semibold uppercase leading-[1.15] tracking-[0.1em] text-ink">
              {INTRO.presenter}
            </p>
            <p className="mt-4 font-monument text-[clamp(1rem,1.8vw,1.5rem)] italic tracking-[0.3em] text-[#8c5214]">presents</p>
          </div>
        </div>

        <button type="button" data-skip className="skip skip--corner opacity-0">
          Skip the intro
        </button>

        <div data-night-cue className="pointer-events-none absolute inset-x-0 bottom-[calc(100lvh-100svh+max(5svh,26px))] flex flex-col items-center gap-2.5 opacity-0">
          <span className="font-monument text-[11px] uppercase tracking-[0.4em] text-papyrus/80">Scroll to walk in</span>
          <span className="h-10 w-px overflow-hidden bg-papyrus/20">
            <span className="block h-1/2 w-full animate-[cue-drop_1.8s_ease-in-out_infinite] bg-gold" />
          </span>
        </div>
      </div>
    </section>
  );
}
