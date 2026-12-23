import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { MOMENTS, PHOTOS, type Photo } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

gsap.registerPlugin(ScrollTrigger);

/*
  Last year's showcase, "through the doorway".
  One pinned scene. Each part of the event (Opening, Sessions, ...) waits behind an arched temple door.
  Scrolling walks you through it: the door grows past the edges of the screen, the photos around it rush
  past, and the door's photo becomes the whole view. Then the next door opens inside that photo.
*/

const FALLBACK_SRC = '/assets/prophecy-crowd.jpg';
const HEADLINE = 'LeadCS 12.0';
const SATS_PER_DOOR = 6;

/** The photos around each door: centre x / y as % of the scene, width in vmin, aspect ratio. */
const SAT_SLOTS = [
  { x: 15, y: 31, w: 19, ratio: 1.4 },
  { x: 85, y: 28, w: 15, ratio: 0.78 },
  { x: 9, y: 70, w: 14, ratio: 0.8 },
  { x: 88, y: 69, w: 20, ratio: 1.35 },
  { x: 27, y: 90, w: 13, ratio: 1.3 },
  { x: 72, y: 91, w: 12, ratio: 0.85 },
] as const;

type Chapter = { id: string; label: string; door: Photo; sats: Photo[] };

/** One chapter per part of the event: its first photo is the door, the rest of the photos surround it. */
const CHAPTERS: Chapter[] = MOMENTS.flatMap(({ id, label }, k) => {
  const own = PHOTOS.filter((p) => p.moment === id);
  if (!own.length) return [];
  const door = own[0];
  const others = PHOTOS.filter((p) => p.moment !== id);
  const shift = others.length ? k % others.length : 0;
  const pool = [...own.slice(1), ...others.slice(shift), ...others.slice(0, shift)];
  const sats = pool.length ? Array.from({ length: SATS_PER_DOOR }, (_, i) => pool[i % pool.length]) : [];
  return [{ id, label, door, sats }];
});

const srcOf = (p: Photo) => p.src || FALLBACK_SRC;
/** Door photos fill the screen, so ask sized image hosts (Unsplash, imgix) for a wider copy. */
const wideSrcOf = (p: Photo) => srcOf(p).replace(/([?&]w=)\d+/, '$11920');
const pad2 = (n: number) => String(n).padStart(2, '0');

type Geom = { aw: number; ah: number; cx: number; cy: number; full: number };

/** Resting doorway size and position for a w x h scene, plus the scale at which it covers the whole scene. */
function measure(w: number, h: number): Geom {
  const aw = Math.min(w * (w < 700 ? 0.52 : 0.34), h * 0.4);
  const ah = aw * 1.38;
  const cx = w / 2;
  const cy = h * 0.58;
  const covers = (s: number) => {
    const r = (aw * s) / 2;
    const top = cy - (ah * s) / 2;
    if (r <= w / 2 || cy + (ah * s) / 2 < h) return false;
    // the top corners of the scene must sit below the arch's curve
    return top + r - Math.sqrt(r * r - (w * w) / 4) <= 0;
  };
  let full = 1;
  while (!covers(full) && full < 400) full *= 1.04;
  return { aw, ah, cx, cy, full: full * 1.06 };
}

/** The doorway outline at scale s about its resting centre, as a clip-path. */
function archClip(g: Geom, s: number) {
  const r = (g.aw * s) / 2;
  const top = g.cy - (g.ah * s) / 2;
  const bottom = g.cy + (g.ah * s) / 2;
  const left = g.cx - r;
  const right = g.cx + r;
  const f = (n: number) => n.toFixed(1);
  return `path("M${f(left)} ${f(bottom)}L${f(left)} ${f(top + r)}A${f(r)} ${f(r)} 0 0 1 ${f(right)} ${f(top + r)}L${f(right)} ${f(bottom)}Z")`;
}

/** Whether the doorway at scale s covers the point (x, y) of the scene. */
function archCovers(g: Geom, s: number, x: number, y: number) {
  const r = (g.aw * s) / 2;
  const curveCy = g.cy - (g.ah * s) / 2 + r;
  if (y > g.cy + (g.ah * s) / 2 || Math.abs(x - g.cx) > r) return false;
  return y >= curveCy || (x - g.cx) ** 2 + (y - curveCy) ** 2 <= r * r;
}

/**
 * A door's progress t: 0 = shut (a point), 1 = resting arch, 2 = walked through (covers the scene).
 * Past 1 the scale grows exponentially, so the push forward feels steady instead of speeding up.
 */
const doorScale = (g: Geom, t: number) => (t <= 1 ? t : Math.pow(g.full, t - 1));

/** Where the navbar logo sits; once the first photo covers it, the navbar switches to its light-on-dark look. */
const LOGO_POINT = { x: 48, y: 48 };

export default function PhotoSlideshow() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [reduced] = useState(prefersReducedMotion);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    const isOpen = showcaseOpen || selectedPhoto !== null;
    if (isOpen) getLenis()?.stop();
    else getLenis()?.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPhoto) setSelectedPhoto(null);
        else if (showcaseOpen) setShowcaseOpen(false);
      }
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showcaseOpen, selectedPhoto]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (reduced || !stage || !CHAPTERS.length) return;

    const q = gsap.utils.selector(stage);
    const doorEls = q('.dw-door') as HTMLElement[];
    const frameEls = q('.dw-frame') as HTMLElement[];
    const imgEls = q('.dw-door__img') as HTMLElement[];
    const shadeEls = q('.dw-door__shade') as HTMLElement[];
    const captionEls = q('.dw-caption') as HTMLElement[];
    const satGroups = CHAPTERS.map((_, k) => q(`.dw-sats[data-k="${k}"] .dw-sat`) as HTMLElement[]);

    let geom = measure(stage.clientWidth, stage.clientHeight);
    const doors = CHAPTERS.map((_, k) => ({ t: k === 0 ? 1 : 0 }));

    // The gold frame is drawn at the resting size and scaled with its door.
    const placeFrames = () => {
      const pad = Math.max(8, geom.aw * 0.04);
      const r = geom.aw / 2 + pad;
      frameEls.forEach((fr) => {
        Object.assign(fr.style, {
          left: `${geom.cx - r}px`,
          top: `${geom.cy - geom.ah / 2 - pad}px`,
          width: `${r * 2}px`,
          height: `${geom.ah + pad}px`,
          borderRadius: `${r}px ${r}px 0 0`,
        });
      });
    };

    // The scene is cream until the first photo fills it, then dark to the end. The navbar reads this flag.
    const section = stage.closest('section');
    let dark = false;
    const setDark = (next: boolean) => {
      if (next === dark || !section) return;
      dark = next;
      section.dataset.surface = next ? 'dark' : 'light';
      window.dispatchEvent(new Event('leadcs:surface'));
    };

    const render = () => {
      doors.forEach((d, k) => {
        const s = doorScale(geom, d.t);
        const door = doorEls[k];
        door.style.visibility = s < 0.002 ? 'hidden' : 'visible';
        door.style.clipPath = archClip(geom, s);
        const fr = frameEls[k];
        fr.style.transform = `scale(${s})`;
        fr.style.opacity = String(d.t <= 1 ? d.t : Math.max(0, 1 - (d.t - 1) * 2.5));
      });
      setDark(archCovers(geom, doorScale(geom, doors[0].t), LOGO_POINT.x, LOGO_POINT.y));
    };

    const remeasure = () => {
      geom = measure(stage.clientWidth, stage.clientHeight);
      placeFrames();
      render();
    };

    // Photos around a door: where they fly to when you walk through, and where they rise from when it opens.
    const w = () => stage.clientWidth;
    const h = () => stage.clientHeight;
    const slot = (i: number) => SAT_SLOTS[i % SAT_SLOTS.length];
    const outX = (i: number) => (slot(i).x / 100 - 0.5) * w() * 1.5;
    const outY = (i: number) => (slot(i).y / 100 - 0.58) * h() * 1.5;
    const inX = (i: number) => -(slot(i).x / 100 - 0.5) * w() * 0.8;
    const inY = (i: number) => -(slot(i).y / 100 - 0.58) * h() * 0.8;

    const ctx = gsap.context(() => {
      gsap.set(q('.dw-sat'), { xPercent: -50, yPercent: -50 });
      gsap.set(imgEls, { scale: 1.3 });
      gsap.set(captionEls, { autoAlpha: 0 });
      remeasure();

      const last = CHAPTERS.length - 1;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: render,
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: () => `+=${window.innerHeight * (CHAPTERS.length * 1.3 + 0.8)}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: remeasure,
        },
      });

      let at = 0;
      CHAPTERS.forEach((_, k) => {
        // Walk through door k
        if (k === 0) tl.to(q('.dw-intro'), { autoAlpha: 0, y: -60, duration: 0.45, ease: 'power1.in' }, at);
        tl.to(doors[k], { t: 2, duration: 1, ease: 'power1.inOut' }, at);
        tl.fromTo(imgEls[k], { scale: 1.3 }, { scale: 1, duration: 1, ease: 'power2.out', immediateRender: false }, at);
        tl.fromTo(
          satGroups[k],
          { x: 0, y: 0, scale: 1, autoAlpha: 1 },
          { x: outX, y: outY, scale: 2.4, autoAlpha: 0, duration: 0.75, ease: 'power2.in', stagger: 0.025, immediateRender: false },
          at,
        );
        if (k > 0) tl.to(imgEls[k - 1], { scale: 1.15, duration: 1, ease: 'power1.in' }, at);
        at += 1;

        // Arrive: the chapter's name settles in
        tl.fromTo(captionEls[k], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out', immediateRender: false }, at);
        at += 0.55;

        // The next door opens inside this photo
        if (k < last) {
          tl.to(captionEls[k], { autoAlpha: 0, y: -18, duration: 0.25, ease: 'power1.in' }, at);
          tl.to(shadeEls[k], { opacity: 0.6, duration: 0.6 }, at);
          tl.to(doors[k + 1], { t: 1, duration: 0.6, ease: 'power2.out' }, at + 0.1);
          tl.fromTo(
            satGroups[k + 1],
            { x: inX, y: inY, scale: 0.35, autoAlpha: 0 },
            { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: 'power2.out', stagger: 0.04 },
            at + 0.1,
          );
          at += 0.75;
        }
      });

      // Last photo dims behind the closing title and the full showcase button
      tl.to(captionEls[last], { autoAlpha: 0, y: -18, duration: 0.25, ease: 'power1.in' }, at);
      tl.to(shadeEls[last], { opacity: 0.62, duration: 0.6 }, at);
      tl.fromTo(
        q('.dw-outro__char'),
        { yPercent: 110, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: { each: 0.03, from: 'center' } },
        at + 0.15,
      );
      tl.fromTo(q('.dw-outro__bit'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', stagger: 0.08 }, at + 0.4);
      tl.to({}, { duration: 0.35 });
    }, stage);

    return () => {
      ctx.revert();
      setDark(false);
    };
  }, [reduced]);

  if (!CHAPTERS.length) return null;

  const intro = (
    <>
      <p className="font-nav text-[12px] uppercase tracking-[0.3em] text-gold-deep">LeadCS 12.0 · Last Year</p>
      <h2 className="mt-3 font-monument text-[clamp(1.75rem,4vw,3.2rem)] font-bold leading-tight text-ink">Last Year&apos;s Showcase</h2>
    </>
  );

  const showcaseButton = (
    <button type="button" onClick={() => setShowcaseOpen(true)} className="sticky-showcase__button">
      <span>View Full Showcase</span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </button>
  );

  return (
    <>
      {reduced ? (
        <section id="showcase" aria-label="LeadCS photo showcase" className="dw-static">
          <div className="text-center">{intro}</div>
          <div className="dw-static__grid">
            {PHOTOS.map((photo, i) => (
              <button key={i} type="button" className="dw-static__item" onClick={() => setSelectedPhoto(photo)} aria-label={`View ${photo.caption}`}>
                <span className="dw-static__frame">
                  <img src={srcOf(photo)} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="mt-3 block font-monument text-lg text-ink">{photo.caption}</span>
                <span className="mt-1 block font-nav text-[11px] uppercase tracking-[0.2em] text-gold-deep">{photo.detail}</span>
              </button>
            ))}
          </div>
          <div className="mt-12 flex justify-center">{showcaseButton}</div>
        </section>
      ) : (
        <section id="showcase" aria-label="LeadCS photo showcase" className="dw-section">
          <div ref={stageRef} className="dw-stage">
            <div className="dw-intro">
              {intro}
              <p className="mt-4 font-nav text-[11px] uppercase tracking-[0.3em] text-ink-muted">Scroll to step through</p>
            </div>

            {CHAPTERS.map((ch, k) => (
              <div key={ch.id} className="dw-chapter">
                <button
                  type="button"
                  className="dw-door"
                  data-cursor="view"
                  onClick={() => setSelectedPhoto(ch.door)}
                  aria-label={`View ${ch.door.caption}`}
                >
                  <img className="dw-door__img" src={wideSrcOf(ch.door)} alt="" loading="lazy" decoding="async" draggable={false} />
                  <span className="dw-door__scrim" aria-hidden="true" />
                  <span className="dw-door__shade" aria-hidden="true" />
                </button>
                <span className="dw-frame" aria-hidden="true" />

                <div className="dw-sats" data-k={k}>
                  {ch.sats.map((photo, i) => {
                    const s = SAT_SLOTS[i % SAT_SLOTS.length];
                    return (
                      <button
                        key={i}
                        type="button"
                        className="dw-sat"
                        data-cursor="view"
                        style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}vmin`, aspectRatio: s.ratio }}
                        onClick={() => setSelectedPhoto(photo)}
                        aria-label={`View ${photo.caption}`}
                      >
                        <img src={srcOf(photo)} alt="" loading="lazy" decoding="async" draggable={false} />
                      </button>
                    );
                  })}
                </div>

                <div className="dw-caption">
                  <p className="font-nav text-[12px] uppercase tracking-[0.3em] text-gold">
                    Chapter {pad2(k + 1)} / {pad2(CHAPTERS.length)}
                  </p>
                  <h3 className="dw-caption__title font-monument">{ch.label}</h3>
                  <p className="dw-caption__sub">
                    {ch.door.caption} · {ch.door.detail}
                  </p>
                </div>
              </div>
            ))}

            <div className="dw-outro">
              <p className="dw-outro__bit font-nav text-[12px] uppercase tracking-[0.3em] text-gold">Every moment from last year</p>
              <div className="dw-outro__title font-monument" aria-label={HEADLINE}>
                {HEADLINE.split('').map((ch, i) => (
                  <span key={i} className="dw-outro__char" aria-hidden="true">
                    {ch === ' ' ? ' ' : ch}
                  </span>
                ))}
              </div>
              <div className="dw-outro__bit">{showcaseButton}</div>
            </div>
          </div>
        </section>
      )}

      {showcaseOpen && (
        <InfiniteLayersShowcase
          photos={PHOTOS}
          onClose={() => setShowcaseOpen(false)}
          onSelectPhoto={(photo) => setSelectedPhoto(photo)}
        />
      )}

      {selectedPhoto && (
        <div
          className="showcase-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.caption}
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            className="showcase-lightbox__close"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(null);
            }}
            aria-label="Close photo"
          >
            Close · Esc
          </button>
          <figure className="showcase-lightbox__figure" onClick={(e) => e.stopPropagation()}>
            <img src={srcOf(selectedPhoto)} alt={selectedPhoto.caption} className="showcase-lightbox__img" />
            <figcaption className="showcase-lightbox__caption">
              <strong className="font-monument text-xl text-papyrus md:text-2xl">{selectedPhoto.caption}</strong>
              <span className="font-nav text-xs uppercase tracking-[0.2em] text-gold">{selectedPhoto.detail}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
