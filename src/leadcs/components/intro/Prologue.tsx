import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO } from '../../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { fromInside } from '../../lib/visit';
import { emit, markSceneReady, on } from '../../lib/sceneBus';
import { standStill } from '../stage/Stage';
import { canRun3D, rushWorld } from '../world/can';
import Inscription from './Inscription';
import { TombScene } from './TombScene';

/* ------------------------------------------------------------------
   The prologue: one pinned, scroll-driven 3D scene between the Enter
   gate and the hero.
     0. Behind the gate overlay, the temple stands at night (TombScene).
        Enter swings the doors open and steps to the threshold.
     1. Scrolling walks the camera down a corridor of tomb paintings;
        the three story lines appear on the way, in hieroglyphs that turn
        into English. The walk never stops for them: whoever scrolls faster
        glides past each line at a pace at which it can be read.
     2. Near the end the rest plays by itself with scrolling paused: into
        the chamber of the winged Isis, the light swells to dawn,
        "<presenter> presents" holds, then the scene dissolves. The page
        is moved to the prologue's last screen first, and the hero sits
        directly beneath it (see .hero-under-prologue).
     3. Then the prologue is taken out of the page for good.
------------------------------------------------------------------- */

/** Scroll windows [start, end] through the prologue. Tweak to change pacing. */
const T = {
  cueOut: [0, 0.035],
  /** Each line of INTRO.narration: when it comes and when it goes. The first one comes by itself after Enter. */
  lines: [
    { in: [0, 0], out: [0.2, 0.25] },
    { in: [0.25, 0.3], out: [0.5, 0.55] },
    { in: [0.55, 0.6], out: [0.8, 0.85] },
  ],
} as const;

/** Scroll progress where the corridor ends and the chamber plays by itself. */
const AUTO_FROM = 0.86;
/** Seconds it takes to read a line, from the moment it starts to turn into English. */
const READING = 2;
/** The fastest walk, in shares of the prologue per second: past a line that has not been read yet, and everywhere else. */
const PAST_A_LINE = 0.11;
const TOP_SPEED = 0.3;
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
    const reduce = prefersReducedMotion() || fromInside;
    const $ = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!;

    const stage = $('[data-stage]');
    const canvas = $<HTMLCanvasElement>('[data-tomb]');
    const dawn = $('[data-dawn]');
    const lines = [...el.querySelectorAll<HTMLElement>('[data-night-line]')];
    const cue = $('[data-night-cue]');
    const presents = $('[data-presents]');
    const skipBtn = $('[data-skip]');
    // the header and the sound button
    const navs = document.querySelectorAll<HTMLElement>('[data-site-nav]');
    // the page behind the prologue: pulled up under it by a negative margin until the prologue leaves

    const fade = (node: HTMLElement, o: number, y = 0, blur = 0) => {
      node.style.opacity = String(o);
      node.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      node.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : '';
      node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    };
    const setNav = (show: boolean) => {
      for (const nav of navs) {
        nav.style.opacity = show ? '1' : '0';
        nav.style.pointerEvents = show ? '' : 'none';
        // unseen, the keyboard must not reach it either
        nav.style.visibility = show ? '' : 'hidden';
      }
    };

    /* ---------- the 3D temple ---------- */
    let scene: TombScene | null = null;
    const offs: (() => void)[] = [];
    if (!reduce) {
      let drawn = false;
      try {
        if (!canRun3D()) throw new Error('no 3D here');
        scene = new TombScene(canvas, () => {
          drawn = true;
          canvas.style.background = ''; // the scene has drawn over its still picture
          markSceneReady();
        });
        offs.push(
          // the gate has opened without waiting any longer: the still picture stands in until the scene draws
          on('calm', () => !drawn && standStill(canvas)),
        );
        offs.push(
          on<number>('progress', (p) => scene?.setLoad(p)),
          on<boolean>('hot', (h) => scene?.setHot(!!h)),
          on('open', () => {
            scene?.open().then(() => emit('opened'));
          }),
        );
      } catch {
        // no WebGL or no real graphics chip: a still picture of the temple, and the gate carries on
        standStill(canvas);
        markSceneReady();
        offs.push(on('open', () => emit('opened')));
      }
    } else {
      // no walk for those who asked for less motion: the still temple behind the gate, then straight to the page
      if (!fromInside) standStill(canvas);
      markSceneReady();
    }

    let entered = false;
    /** Seconds since the walk began, up to ARRIVAL: the first line, the hint and the way out come up one after another. */
    const since = { t: 0 };
    const ARRIVAL = 3.2;
    const up = (i: number) => 1 - Math.pow(1 - clamp01((since.t - i * 0.6) / 2), 4);
    let lastP = 0;
    let auto: gsap.core.Timeline | null = null;
    let st: ScrollTrigger | null = null;

    const lockScroll = (locked: boolean) => {
      document.documentElement.classList.toggle('is-autoplay', locked);
      if (locked) getLenis()?.stop();
      else getLenis()?.start();
    };

    /**
     * Whoever has just walked the corridor is often still scrolling, or their wheel is still running out: that must not carry
     * them on down the river. So the page is let go when the wheel has been quiet for a moment, or soon anyway.
     */
    const letGo = () => {
      const from = performance.now();
      let quiet = 0;
      const free = () => {
        window.clearTimeout(quiet);
        window.removeEventListener('wheel', heard);
        lockScroll(false);
      };
      const heard = () => {
        window.clearTimeout(quiet);
        if (performance.now() - from > 1200) free();
        else quiet = window.setTimeout(free, 160);
      };
      lockScroll(true);
      window.addEventListener('wheel', heard, { passive: true });
      quiet = window.setTimeout(free, 160);
      offs.push(free);
    };

    /** The hero has landed: take the prologue out of the page so it can't be scrolled back to. */
    const retire = () => {
      el.style.display = 'none';
      // whatever comes first below stops hiding beneath it, also if it is only put there later
      document.documentElement.dataset.arrived = '';
      if (fromInside) window.dispatchEvent(new Event('leadcs:landed'));
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      st?.kill();
      gsap.ticker.remove(follow);
      scene?.retire();
      scene = null;
      setNav(true);
      ScrollTrigger.refresh();
      // a link from another page, such as /#contact: go on to that place
      const goal = location.hash.slice(1);
      if (!goal || !document.getElementById(goal)) letGo();
      else {
        lockScroll(false);
        scrollToTarget(`#${goal}`);
        // once: after a refresh the page must not move by itself again
        history.replaceState(history.state, '', location.pathname + location.search);
      }
    };

    /* the river may still be on its way: nobody is let out onto an empty one, but nobody waits long either */
    let river = !canRun3D();
    const waiting: (() => void)[] = [];
    const riverIsReady = () => {
      river = true;
      waiting.splice(0).forEach((go) => go());
    };
    offs.push(on<{ part: string; share: number }>('built', ({ part, share }) => part === 'river' && share >= 1 && riverIsReady()));
    const whenRiver = (go: () => void) => {
      if (river) return go();
      rushWorld();
      waiting.push(go);
      setTimeout(riverIsReady, 12000);
    };

    /** Skipped: dissolve into the hero from here, at the gate or in the corridor. */
    let skipping = false;
    const skip = () => {
      if (auto || skipping) return;
      if (reduce) return retire();
      if (!river) {
        skipping = true;
        skipBtn.textContent = 'The river is waking…';
        skipBtn.style.visibility = 'visible';
        skipBtn.style.opacity = '1';
        lockScroll(true);
        return whenRiver(() => {
          skipping = false;
          skip();
        });
      }
      lockScroll(true);
      auto = gsap.timeline({ onComplete: retire });
      const end = el.offsetTop + el.offsetHeight - stage.offsetHeight;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
      auto
        .to([...lines, cue, skipBtn], { autoAlpha: 0, duration: 0.3 }, 0)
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
      lines.forEach((l) => fade(l, 0));
      fade(cue, 0);
      fade(skipBtn, 0);
      const f = { t: 0 };
      auto
        .to(f, { t: 1, duration: FINALE_SECONDS, ease: 'sine.out', onUpdate: () => scene?.finale(f.t) })
        .to(dawn, { opacity: 1, duration: 1.3, ease: 'power2.in' }, FINALE_SECONDS * 0.55)
        .add(() => scene?.rest(), FINALE_SECONDS)
        .fromTo(presents, { autoAlpha: 0, y: 26, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.4, ease: 'power3.out' }, '+=0.2')
        .add(() => {
          if (river) return;
          auto!.pause();
          whenRiver(() => auto?.resume());
        }, `+=${PRESENTS_HOLD}`)
        .to(presents, { autoAlpha: 0, y: -30, filter: 'blur(10px)', duration: 0.9, ease: 'power2.in' })
        .to(stage, { autoAlpha: 0, duration: 1.3, ease: 'power2.inOut', onStart: () => void window.dispatchEvent(new Event('leadcs:landed')) }, '-=0.35')
        .add(() => setNav(true), '-=0.7');
    };

    /* the walk follows the scroll at its own pace */
    let goal = 0;
    let here = 0;
    let ahead = false;
    const read = lines.map(() => 0);
    let pace = PAST_A_LINE;
    const follow = (_t: number, ms: number) => {
      if (!entered || auto || skipping) return;
      const dt = Math.min(ms / 1000, 0.05);
      lines.forEach((l, i) => l.classList.contains('is-read') && (read[i] += dt));
      const reading = T.lines.some((l, i) => read[i] < READING && here >= l.in[0] && here < l.out[0]);
      // the pace changes gently, and never comes to nothing
      pace += ((reading ? PAST_A_LINE : TOP_SPEED) - pace) * (1 - Math.exp(-dt * 3.5));
      const step = (goal - here) * (1 - Math.exp(-dt * 14));
      here += goal > here ? Math.min(step, pace * dt) : step;
      if (Math.abs(here - lastP) > 0.00005) render(here);
      if (ahead && here >= AUTO_FROM - 0.005) startAuto();
    };
    /** Scrolled to the end already: the page waits there while the walk catches up. */
    const catchUp = () => {
      if (!entered || ahead || auto) return;
      ahead = true;
      goal = 1;
      lockScroll(true);
      const end = el.offsetTop + el.offsetHeight - stage.offsetHeight;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
    };
    if (!reduce) gsap.ticker.add(follow);

    const render = (p: number) => {
      if (auto) return;
      lastP = p;
      scene?.walk(p / AUTO_FROM);
      fade(cue, up(1) * (1 - win(p, T.cueOut)), 24 * (1 - up(1)));
      lines.forEach((l, i) => {
        const w = T.lines[i];
        const shown = i ? win(p, w.in) : up(0);
        const gone = win(p, w.out);
        fade(l, shown * (1 - gone), 20 * (1 - shown) - 24 * gone);
        // it stands there in hieroglyphs for a moment, then turns into English
        l.classList.toggle('is-read', i ? shown > 0.5 : since.t > 1.3);
      });
      fade(skipBtn, up(2), 24 * (1 - up(2)));
      setNav(false);
    };

    if (reduce) setNav(false);
    else render(0);
    if (!reduce) st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (ahead) return;
        goal = self.progress;
        if (self.direction > 0 && goal >= AUTO_FROM - 0.005) catchUp();
      },
      onLeave: catchUp,
    });

    const onEnter = () => {
      if (reduce) return retire();
      entered = true;
      gsap.to(since, { t: ARRIVAL, duration: ARRIVAL, ease: 'none', onUpdate: () => render(lastP) });
    };
    window.addEventListener('leadcs:enter', onEnter, { once: true });

    return () => {
      offs.forEach((o) => o());
      skipBtn.removeEventListener('click', skip);
      st?.kill();
      auto?.kill();
      gsap.killTweensOf(since);
      gsap.ticker.remove(follow);
      scene?.dispose();
      el.style.display = '';
      delete document.documentElement.dataset.arrived;
      document.documentElement.classList.remove('is-autoplay');
      window.removeEventListener('leadcs:enter', onEnter);
      for (const nav of navs) {
        nav.style.opacity = '';
        nav.style.pointerEvents = '';
        nav.style.visibility = '';
      }
    };
  }, []);

  return (
    <section id="intro" ref={root} aria-label={`${INTRO.presenter} presents`} className="prologue relative z-10">
      <div data-stage className="sticky top-0 h-[100lvh] w-full overflow-hidden bg-[#07060b]">
        <canvas data-tomb data-still="/assets/posters/gate.webp" className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {/* the light at the end: the same dawn that lies on the river as mist */}
        <div data-dawn aria-hidden="true" className="absolute inset-0 bg-(image:--dawn-mist) opacity-0" />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh] grid place-items-center px-6 text-center">
          {INTRO.narration.map((line, i) => (
            <p key={i} data-night-line={i + 1} className="night-line col-start-1 row-start-1 max-w-[22ch] opacity-0 md:max-w-[34ch]">
              <Inscription text={line} />
            </p>
          ))}
          <div data-presents className="col-start-1 row-start-1 flex flex-col items-center opacity-0">
            <p className="max-w-[18ch] font-monument text-[clamp(1.7rem,4.4vw,3.8rem)] font-semibold uppercase leading-[1.15] tracking-[0.1em] text-ink">
              {INTRO.presenter}
            </p>
            <p className="mt-4 font-monument text-[clamp(1rem,1.8vw,1.5rem)] italic tracking-[0.3em] text-[#54300b]">presents</p>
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
