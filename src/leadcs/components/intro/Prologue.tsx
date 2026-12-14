import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO } from '../../data';
import { getLenis, prefersReducedMotion, seeded } from '../../lib/motion';

/* ------------------------------------------------------------------
   The prologue: one pinned, scroll-driven scene between the Enter gate
   and the hero.
     1. Night desert with rolling dunes; the two story lines.
     2. A sandstorm sweeps across. Under the dust the night turns to cream.
     3. As the second line fades, the rest plays by itself with scrolling
        paused: the dust clears to a blank cream page, "<presenter> presents"
        fades in and holds, then the scene dissolves. The page is moved to the
        prologue's last screen first, and the hero sits directly beneath it
        (see .hero-under-prologue), so the dissolve reveals the real hero.
     4. Then the prologue is taken out of the page for good: the hero becomes
        the top of the page and scrolling up stops there.
------------------------------------------------------------------- */

/** Every beat is a [start, end] window of scroll progress through the prologue. Tweak to change pacing. */
const T = {
  cueOut: [0, 0.035],
  line1Out: [0.06, 0.14],
  line2In: [0.19, 0.27],
  line2Out: [0.4, 0.48],
  zoom: [0, 0.7],
  storm: [0.46, 0.9],
  swap: [0.66, 0.7], // night -> cream, hidden under the storm
} as const;

/** Scroll progress where the dust covers the screen and the rest starts playing by itself. */
const AUTO_FROM = 0.44; // as the second line fades and the storm is about to roll in
/** Seconds the storm takes to blow through, from AUTO_FROM. */
const AUTO_SECONDS = 3.4;
/** Seconds "presents" holds at full strength before the scene dissolves into the hero. */
const PRESENTS_HOLD = 2.2;

/** A still for reduced motion: the cream page with the presenter's name. */
const REDUCED_FRAME = 1; // storm gone, cream page

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

type Pt = [number, number];

/** Smooth Catmull-Rom curve through points (open). */
function curve(points: Pt[]): string {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const ridge = (points: Pt[], bottom = 1600) => {
  const last = points[points.length - 1];
  return `${curve(points)} L${last[0]} ${bottom} L${points[0][0]} ${bottom} Z`;
};

/* ---------------- Night desert ---------------- */

/**
 * A wave line that repeats exactly every `len` units, so sliding it sideways by `len`
 * loops without a seam. Two harmonics keep the crests from looking machine-perfect.
 */
function wavePoints(base: number, amp: number, len: number, phase = 0): Pt[] {
  const pts: Pt[] = [];
  const step = len / 8;
  for (let x = -2 * len; x <= 1600 + 2 * len; x += step) {
    const t = (x / len) * Math.PI * 2 + phase;
    pts.push([Math.round(x), +(base + amp * Math.sin(t) + amp * 0.35 * Math.sin(2 * t + 1.3)).toFixed(1)]);
  }
  return pts;
}

/** One rolling dune band: a filled wave plus its lit crest line, drifting forever. */
function DuneWave({ base, amp, len, phase, fill, stroke, strokeWidth = 2, dur, reverse }: {
  base: number; amp: number; len: number; phase: number; fill: string; stroke?: string; strokeWidth?: number; dur: number; reverse?: boolean;
}) {
  const pts = wavePoints(base, amp, len, phase);
  return (
    <g className="dune-roll" style={{ ['--roll' as string]: `${reverse ? len : -len}px`, ['--roll-dur' as string]: `${dur}s` }}>
      <path d={ridge(pts)} fill={fill} />
      {stroke && <path d={curve(pts)} fill="none" stroke={stroke} strokeWidth={strokeWidth} opacity="0.7" />}
    </g>
  );
}

function NightScene() {
  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 130 }, () => ({ x: r() * 1600, y: r() * 560, s: 0.6 + r() * 1.6, tw: 2.5 + r() * 4, td: r() * 5 }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="n-night-sky" x1="0" y1="0" x2="0" y2="820" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0B0F22" />
          <stop offset="0.6" stopColor="#1E2445" />
          <stop offset="1" stopColor="#4A3C58" />
        </linearGradient>
        <radialGradient id="n-moon-glow">
          <stop offset="0" stopColor="#F6ECD2" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F6ECD2" stopOpacity="0" />
        </radialGradient>
        <mask id="n-moon-cut">
          <rect x="1100" y="40" width="260" height="260" fill="#fff" />
          <circle cx="1250" cy="158" r="32" fill="#000" />
        </mask>
      </defs>
      <rect x="-200" y="-200" width="2000" height="1400" fill="url(#n-night-sky)" />
      <g fill="#FFF3CF">
        {stars.map((s, i) => (
          <circle key={i} className="star" cx={s.x} cy={s.y} r={s.s} style={{ ['--tw' as string]: `${s.tw}s`, ['--td' as string]: `${s.td}s` }} />
        ))}
      </g>
      <circle cx="1230" cy="170" r="140" fill="url(#n-moon-glow)" />
      <circle cx="1230" cy="170" r="36" fill="#F6ECD2" mask="url(#n-moon-cut)" />
      {/* Rolling dunes: far bands are slower, near bands faster, alternating direction */}
      <DuneWave base={624} amp={20} len={520} phase={0.4} fill="#2B3156" stroke="#56608F" dur={38} />
      <DuneWave base={716} amp={24} len={640} phase={2.1} fill="#1D2243" stroke="#3E4677" strokeWidth={2.5} dur={30} reverse />
      <DuneWave base={818} amp={26} len={760} phase={4.0} fill="#11142A" dur={24} />
    </>
  );
}

/* ---------------- Sandstorm sweep ---------------- */

const STORM_LEN = 5200;
const STORM_COLORS = ['#F0CD8A', '#E7B265', '#D99345', '#C57434', '#E4A557', '#B85F2C', '#D2873F'];

function Sandstorm() {
  const bands = useMemo(() => {
    const r = seeded(31);
    const n = STORM_COLORS.length;
    const h = 1100 / n;
    return STORM_COLORS.map((c, i) => {
      const y0 = -100 + i * h - 30;
      const y1 = y0 + h + 60;
      const top: Pt[] = [];
      const bottom: Pt[] = [];
      const steps = 26;
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * STORM_LEN;
        top.push([x, y0 + Math.sin(s * 0.9 + i) * 26 + (r() - 0.5) * 20]);
        bottom.push([STORM_LEN - x, y1 + Math.sin(s * 0.8 + i * 2) * 26 + (r() - 0.5) * 20]);
      }
      // ragged swirl at the leading edge
      const lead = `C${-260} ${y1 - 10} ${-300} ${y0 + 30} 0 ${top[0][1]}`;
      const d = `${curve(top)} L${STORM_LEN + 200} ${(y0 + y1) / 2} ${curve(bottom).replace('M', 'L')} ${lead} Z`;
      return { d, c, delay: r() * 260 };
    });
  }, []);
  const wisps = useMemo(() => {
    const r = seeded(77);
    return Array.from({ length: 18 }, () => ({ y: -60 + r() * 1020, x: r() * STORM_LEN, w: 300 + r() * 700, c: r() > 0.5 ? '#FFF1CF' : '#8C4220' }));
  }, []);
  return (
    <>
      {bands.map((b, i) => (
        <path key={i} data-storm-band={b.delay} d={b.d} fill={b.c} />
      ))}
      <g data-storm-wisps fill="none" strokeLinecap="round" strokeWidth="5" opacity="0.6">
        {wisps.map((w, i) => (
          <path key={i} d={`M${w.x} ${w.y} q${w.w / 2} -40 ${w.w} 0`} stroke={w.c} />
        ))}
      </g>
    </>
  );
}

/* ---------------- The prologue ---------------- */

export default function Prologue() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const $ = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!;

    const stage = $('[data-stage]');
    const night = $<SVGSVGElement>('[data-night]');
    const cream = $('[data-cream]');
    const storm = $<SVGSVGElement>('[data-storm]');
    const bands = Array.from(el.querySelectorAll<SVGPathElement>('[data-storm-band]')).map((b, i) => ({ b, d: Number(b.dataset.stormBand), i }));
    const wisps = $<SVGGElement>('[data-storm-wisps]');
    const line1 = $('[data-night-line="1"]');
    const line2 = $('[data-night-line="2"]');
    const cue = $('[data-night-cue]');
    const presents = $('[data-presents]');
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');

    const fade = (node: HTMLElement, o: number, y = 0, blur = 0) => {
      node.style.opacity = String(o);
      node.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      node.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : '';
      node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    };

    let entered = reduce;
    let lastP = 0;
    let auto: gsap.core.Timeline | null = null;
    let st: ScrollTrigger | null = null;
    const hero = document.getElementById('home');

    const setNav = (show: boolean) => {
      if (!nav) return;
      nav.style.opacity = show ? '1' : '0';
      nav.style.pointerEvents = show ? '' : 'none';
    };

    const lockScroll = (locked: boolean) => {
      document.documentElement.classList.toggle('is-autoplay', locked);
      if (locked) getLenis()?.stop();
      else getLenis()?.start();
    };

    /** The hero has landed: take the prologue out of the page so it can't be scrolled back to. */
    const retire = () => {
      el.style.display = 'none';
      if (hero) hero.style.marginTop = '0px';
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      st?.kill();
      lockScroll(false);
      ScrollTrigger.refresh();
    };

    /**
     * The dust is covering the screen: pause scrolling, move the page to the prologue's last screen
     * (the hero is right beneath it), let the storm blow through to a blank cream page, then bring in
     * "presents", hold it, and dissolve the whole scene into the hero.
     */
    const startAuto = (from: number) => {
      if (auto) return;
      const end = el.offsetTop + el.offsetHeight - window.innerHeight;
      const stormEnd = T.storm[1];
      const proxy = { p: Math.min(Math.max(from, AUTO_FROM), stormEnd) };
      auto = gsap.timeline({ onComplete: retire });
      lockScroll(true);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
      auto
        .to(proxy, {
          p: stormEnd,
          duration: (AUTO_SECONDS * (stormEnd - proxy.p)) / (stormEnd - AUTO_FROM),
          ease: 'none',
          onUpdate: () => render(proxy.p, true),
          onComplete: () => render(1, true),
        })
        .fromTo(
          presents,
          { autoAlpha: 0, y: 26, filter: 'blur(8px)' },
          { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.4, ease: 'power3.out' },
          '+=0.3',
        )
        .to(presents, { autoAlpha: 0, y: -30, filter: 'blur(10px)', duration: 0.9, ease: 'power2.in' }, `+=${PRESENTS_HOLD}`)
        .to(stage, { autoAlpha: 0, duration: 1.3, ease: 'power2.inOut' }, '-=0.35')
        .add(() => setNav(true), '-=0.7');
    };

    const render = (p: number, fromAuto = false) => {
      if (auto && !fromAuto) return;
      lastP = p;

      /* story lines and cue */
      fade(cue, entered ? 1 - win(p, T.cueOut) : 0);
      fade(line1, entered ? 1 - win(p, T.line1Out) : 0, -24 * win(p, T.line1Out));
      fade(line2, win(p, T.line2In) * (1 - win(p, T.line2Out)), 18 * (1 - win(p, T.line2In)) - 24 * win(p, T.line2Out));

      /* night -> cream, swapped while the storm covers the screen */
      const swap = win(p, T.swap);
      night.style.transform = `scale(${(1 + 0.08 * win(p, T.zoom)).toFixed(4)})`;
      night.style.opacity = String(1 - swap);
      night.style.visibility = swap >= 1 ? 'hidden' : 'visible';
      cream.style.opacity = String(swap);

      /* sandstorm sweeping right to left */
      const q = win(p, T.storm);
      storm.style.display = q <= 0 || q >= 1 ? 'none' : '';
      if (q > 0 && q < 1) {
        const travel = STORM_LEN + 1900;
        for (const { b, d, i } of bands) {
          const x = 1700 + d - (travel + 2 * d) * easeInOut(q) - (i % 2 ? 40 : 0);
          b.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
        }
        wisps.setAttribute('transform', `translate(${(1600 - (STORM_LEN + 2600) * q).toFixed(1)} 0)`);
      }

      setNav(false);
    };

    if (reduce) {
      render(REDUCED_FRAME);
      fade(presents, 1);
      setNav(true);
      return;
    }

    render(0);
    st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        render(self.progress);
        if (entered && self.direction > 0 && self.progress >= AUTO_FROM - 0.01) startAuto(self.progress);
      },
      onLeave: () => {
        if (entered) startAuto(lastP);
      },
    });

    const onEnter = () => {
      entered = true;
      gsap.fromTo([line1, cue], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 2, ease: 'power3.out', stagger: 0.6, onComplete: () => render(lastP) });
    };
    window.addEventListener('leadcs:enter', onEnter, { once: true });

    return () => {
      st?.kill();
      auto?.kill();
      el.style.display = '';
      if (hero) hero.style.marginTop = '';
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
      <div data-stage className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#0B0F22]">
        <svg data-night viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full origin-[50%_66%]" aria-hidden="true">
          <NightScene />
        </svg>
        {/* cream page, revealed under the storm; same #F4E8D2 as the top of the hero's sky */}
        <div data-cream aria-hidden="true" className="absolute inset-0 bg-[#F4E8D2] opacity-0" />

        <div className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">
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

        <svg data-storm viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full" style={{ display: 'none' }} aria-hidden="true">
          <Sandstorm />
        </svg>

        <div data-night-cue className="pointer-events-none absolute inset-x-0 bottom-[max(5vh,26px)] flex flex-col items-center gap-2.5 opacity-0">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/70 text-papyrus">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
              <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-body text-[13px] font-medium tracking-[0.03em] text-papyrus/85">Scroll to begin the journey</span>
        </div>
      </div>
    </section>
  );
}
