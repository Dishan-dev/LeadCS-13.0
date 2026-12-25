import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CHAPTERS, FLOORS, SCREENS, SCROLL, askTiles, loadGallery, placeOf, screenOf } from '../../gallery';
import { getLenis, isFinePointer, scrollToTarget } from '../../lib/motion';
import { canRun3D } from '../world/can';
import type { GalleryStage } from './GalleryStage';
import PhotoWall, { partId } from './PhotoWall';
import Viewer from './Viewer';
import YourPicture from './YourPicture';

// asked for at once, so it all comes in while the page itself is still being put together
if (canRun3D()) {
  import('./GalleryStage').catch(() => {});
  loadGallery().catch(() => {});
  askTiles();
}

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
  const [can3d, setCan3d] = useState(canRun3D);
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
    let isLost = false;
    const giveUp = () => !gone && setCan3d(false);
    // as in World: a hidden tab may lose the graphics chip and get it back on return
    const countDown = () => {
      window.clearTimeout(lost);
      if (isLost && !document.hidden) lost = window.setTimeout(giveUp, 2500);
    };
    const onLost = () => {
      isLost = true;
      countDown();
    };
    const onBack = () => {
      isLost = false;
      window.clearTimeout(lost);
    };
    document.addEventListener('visibilitychange', countDown);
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
        hint.toggleAttribute('data-done', st.turned);
        const cursor = up > 0.5 && !st.turned ? 'drag' : hot ? 'link' : '';
        if (canvas.dataset.cursor !== cursor) canvas.dataset.cursor = cursor;
      }
      fade(end, clamp((s - top - 0.4) / 0.35));
      fade(dark, clamp((s - SCREENS + 0.3) / 0.3)); // done before the tower moves off, so its lower edge is never seen
      let f = 0;
      FLOORS.forEach((x, i) => s >= screenOf(x.from - 1.4) && (f = i));
      if (f !== last) setFloor((last = f));
    };
    gsap.ticker.add(tick);
    return () => {
      gone = true;
      window.clearTimeout(lost);
      document.removeEventListener('visibilitychange', countDown);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      gsap.ticker.remove(tick);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [tower]);

  // on a phone the parts are one row that slides: the one you are in stays in sight
  useEffect(() => {
    const row = ref.current?.querySelector<HTMLElement>('[data-rail] ul');
    const now = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && now) row.scrollTo({ left: now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2, behavior: 'smooth' });
  }, [floor]);

  const yOf = (screens: number) => ref.current!.getBoundingClientRect().top + window.scrollY + screens * window.innerHeight;
  const swap = () => {
    // from the tower to the same part laid out flat; back to the queen always starts with her
    const part = tower && floor > 0 ? floor : 0;
    flushSync(() => setFlat(!flat));
    const lenis = getLenis();
    lenis?.resize(); // the page has another length now
    const to = part ? partId(part) : 0;
    if (lenis) lenis.scrollTo(to ? `#${to}` : 0, { immediate: true, force: true });
    else if (to) document.getElementById(to)?.scrollIntoView();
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
    if (!s && n)
      window.setTimeout(() => {
        const photo = document.getElementById(`photo-${n}`);
        const r = photo?.getBoundingClientRect();
        if (r && (r.top < 160 || r.bottom > window.innerHeight)) photo!.scrollIntoView({ block: 'center' });
        photo?.focus({ preventScroll: true });
      }, 30); // once scrolling is allowed again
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
              <p>Last year, in 150 photos. The golden queen is made of all of them.</p>
              <button type="button" className="stone-btn" onClick={swap}>
                See them side by side
              </button>
            </div>
            <nav data-rail aria-label="Parts of the event" className="tower__rail">
              <ul>
                {FLOORS.map((f, i) => (
                  <li key={f.chapter.label}>
                    <button type="button" aria-current={floor === i ? 'true' : undefined} onClick={() => (stage.current?.straighten(), scrollToTarget(yOf(screenOf(f.sign - 1.6))))}>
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
              <YourPicture far={floor < FLOORS.length - 2} />
            </div>
            <div data-dark aria-hidden="true" className="tower__dark" />
          </div>
        </section>
      ) : (
        <div className="flat-page">
          <header>
            <h1 className="tower__title metal-gold">LeadCS 12.0</h1>
            <p>Last year, in 150 photos.</p>
            {can3d && (
              <button type="button" className="stone-btn" onClick={swap}>
                Back to the 3D gallery
              </button>
            )}
          </header>
          <nav aria-label="Parts of the event" className="flat__parts">
            <ul>
              {CHAPTERS.map((c, i) => (
                <li key={c.label}>
                  <button type="button" onClick={() => scrollToTarget(`#${partId(i)}`)}>
                    {c.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <PhotoWall onOpen={(n, el) => setOpen({ n, from: el.getBoundingClientRect() })} />
          <YourPicture />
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
