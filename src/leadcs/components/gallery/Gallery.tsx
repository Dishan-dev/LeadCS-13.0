import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FLOORS, SCREENS, SCROLL, placeOf, screenOf } from '../../gallery';
import { getLenis, isFinePointer, prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import type { GalleryStage } from './GalleryStage';
import PhotoWall from './PhotoWall';
import Viewer from './Viewer';

type Box = { left: number; top: number; width: number; height: number };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const fade = (el: HTMLElement, o: number) => {
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
};

/**
 * LeadCS 12.0. All its photos together are the golden queen; scrolling lets them fly up onto the wall of a round tower,
 * and carries the visitor up through the two days. The other view lays them out flat.
 */
export default function Gallery() {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<GalleryStage | null>(null);
  const [can3d, setCan3d] = useState(() => !prefersReducedMotion());
  const [flat, setFlat] = useState(false);
  const [open, setOpen] = useState<{ n: number; from: Box | null } | null>(null);
  const [floor, setFloor] = useState(-1);
  const tower = can3d && !flat;

  useEffect(() => {
    if (!tower) return;
    const el = ref.current!;
    const canvas = el.querySelector('canvas')!;
    const words = el.querySelector<HTMLElement>('[data-words]')!;
    const rail = el.querySelector<HTMLElement>('[data-rail]')!;
    const end = el.querySelector<HTMLElement>('[data-end]')!;
    const hint = el.querySelector<HTMLElement>('[data-hint]')!;
    const dark = el.querySelector<HTMLElement>('[data-dark]')!;
    let gone = false;
    let lost = 0;
    const giveUp = () => !gone && setCan3d(false);
    const onLost = () => (lost = window.setTimeout(giveUp, 2500));
    const onBack = () => window.clearTimeout(lost);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onBack);
    import('./GalleryStage')
      .then(({ GalleryStage }) => {
        if (gone) return;
        const s = new GalleryStage(canvas, () => (canvas.style.opacity = '1'), giveUp);
        // the pointer itself says DRAG until the visitor has done it once
        s.onHot = (n) => (hot = Boolean(n));
        stage.current = s;
      })
      .catch(giveUp);
    let last = -2;
    let hot = false;
    let next = Infinity;
    const tick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0) return;
      const s = Math.max(0, -r.top / vh);
      if (stage.current) stage.current.screens = Math.min(SCREENS, s);
      const o = 1 - clamp((s - 0.1) / 0.45);
      fade(words, o);
      words.style.transform = `translateY(${((1 - o) * -60).toFixed(1)}px)`;
      const top = SCREENS - SCROLL.end;
      const up = clamp((s - SCROLL.queen - SCROLL.flight * 0.85) / 0.25) * (1 - clamp((s - top - 0.1) / 0.3));
      fade(rail, up);
      fade(hint, up);
      const st = stage.current;
      if (st) {
        const now = performance.now();
        hint.toggleAttribute('data-done', st.turned);
        const cursor = up > 0.5 && !st.turned ? 'drag' : hot ? 'link' : '';
        if (canvas.dataset.cursor !== cursor) canvas.dataset.cursor = cursor;
        // the tower swings a little by itself, and again every now and then, until somebody takes over
        if (up < 0.9 || st.turned) next = now + 700;
        else if (now > next) {
          next = now + 7500;
          gsap.timeline().to(st, { sway: 0.3, duration: 1, ease: 'sine.inOut' }).to(st, { sway: -0.22, duration: 1.3, ease: 'sine.inOut' }).to(st, { sway: 0, duration: 1, ease: 'sine.inOut' });
        }
      }
      fade(end, clamp((s - top - 0.4) / 0.35));
      fade(dark, clamp((s - SCREENS) / 0.5));
      let f = 0;
      FLOORS.forEach((x, i) => s >= screenOf(x.sign - 0.3) && (f = i));
      if (f !== last) setFloor((last = f));
    };
    gsap.ticker.add(tick);
    return () => {
      gone = true;
      window.clearTimeout(lost);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      gsap.ticker.remove(tick);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [tower]);

  const yOf = (screens: number) => ref.current!.getBoundingClientRect().top + window.scrollY + screens * window.innerHeight;
  const swap = () => {
    setFlat(!flat);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  };

  const show = (n: number, from: Box | null) => {
    setOpen({ n, from });
    if (stage.current && stage.current.morph > 0.97) stage.current.held = n;
  };
  /** Closing leaves the visitor in front of the photo they looked at last. */
  const close = () => {
    const s = stage.current;
    const n = open?.n ?? 0;
    setOpen(null);
    if (!s || !n || !s.held) return;
    s.held = 0;
    if (s.rectOf(n)) return;
    s.face(n);
    window.setTimeout(() => scrollToTarget(yOf(screenOf(placeOf(n).y))), 30); // once scrolling is allowed again
  };

  return (
    <>
      {tower ? (
        <section ref={ref} aria-label="Photos from LeadCS 12.0" className="tower" style={{ height: `${((SCREENS + 1) * 100).toFixed(0)}svh` }}>
          <div className="tower__stage">
            <canvas
              role="img"
              aria-label="A golden queen made of photos from LeadCS 12.0, which fly up onto the walls of a stone tower as you scroll"
              className="tower__canvas"
              onClick={() => {
                const s = stage.current;
                if (!s || s.lastMoved > 6) return;
                const n = s.pick();
                if (n) show(n, s.rectOf(n));
              }}
            />
            <div data-words className="tower__words">
              <h1 className="tower__title metal-gold">LeadCS 12.0</h1>
              <p>Two days in 150 photos. She is made of all of them.</p>
              <button type="button" className="stone-btn" onClick={swap}>
                See them side by side
              </button>
            </div>
            <nav data-rail aria-label="Parts of the event" className="tower__rail">
              <ul>
                {FLOORS.map((f, i) => (
                  <li key={f.chapter.label}>
                    <button type="button" aria-current={floor === i ? 'true' : undefined} onClick={() => scrollToTarget(yOf(screenOf(f.sign + 1.6)))}>
                      {f.chapter.label}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="tower__swap" onClick={swap}>
                See them side by side
              </button>
            </nav>
            <div data-hint className="tower__turn">
              <button type="button" aria-label="Turn the tower left" onClick={() => stage.current?.turn(-1)}>
                <ChevronLeft size={26} aria-hidden="true" />
              </button>
              <p>
                <b>{isFinePointer() ? 'Drag to turn the tower' : 'Swipe to turn the tower'}</b>
                <span>{isFinePointer() ? 'Click a photo to open it' : 'Tap a photo to open it'}</span>
              </p>
              <button type="button" aria-label="Turn the tower right" onClick={() => stage.current?.turn(1)}>
                <ChevronRight size={26} aria-hidden="true" />
              </button>
            </div>
            <div data-end className="tower__end">
              <p>This year, you are in the picture.</p>
            </div>
            <div data-dark aria-hidden="true" className="tower__dark" />
          </div>
        </section>
      ) : (
        <div className="flat-page">
          <header>
            <h1 className="tower__title metal-gold">LeadCS 12.0</h1>
            <p>Two days in 150 photos.</p>
            {can3d && (
              <button type="button" className="stone-btn" onClick={swap}>
                Back to the queen
              </button>
            )}
          </header>
          <PhotoWall onOpen={(n, el) => setOpen({ n, from: el.getBoundingClientRect() })} />
        </div>
      )}
      {open && (
        <Viewer
          n={open.n}
          from={open.from}
          onGo={(n) => {
            setOpen({ n, from: null });
            if (stage.current?.held) stage.current.held = n;
          }}
          onClose={close}
        />
      )}
    </>
  );
}
