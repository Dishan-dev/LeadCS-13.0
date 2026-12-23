import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { MOMENTS, PHOTOS, type Photo } from '../data';
import { getLenis, isFinePointer, prefersReducedMotion } from '../lib/motion';
import Portrait from './Portrait';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

type Stop = { kind: 'title'; label: string; z: number } | { kind: 'photo'; photo: Photo; side: -1 | 1; lift: number; z: number };

const STEP = 760; // px of depth between one thing and the next
const FOG = 3000; // how far the light reaches down the hall

/** Everything hanging in the hall, front to back: the name of each part of the event, then its photos left and right. */
const STOPS: Stop[] = [];
let at = 500;
let turn = 0;
for (const m of MOMENTS) {
  const photos = PHOTOS.filter((p) => p.moment === m.id);
  if (!photos.length) continue;
  STOPS.push({ kind: 'title', label: m.label, z: at });
  at += STEP * 0.8;
  for (const photo of photos) {
    STOPS.push({ kind: 'photo', photo, side: turn % 2 ? 1 : -1, lift: [-5, 4, 1, -3][turn % 4], z: at });
    turn++;
    at += STEP;
  }
}
const END = at + 300;

/** Last year, hung down a dark hall: scrolling carries you through it, and every picture lights up as you come near. */
export default function PhotoSlideshow() {
  const ref = useRef<HTMLElement>(null);
  const [all, setAll] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const still = prefersReducedMotion();

  useEffect(() => {
    const open = all || photo !== null;
    if (!open) return;
    getLenis()?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (photo) setPhoto(null);
      else setAll(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      getLenis()?.start();
    };
  }, [all, photo]);

  useEffect(() => {
    if (still) return;
    const el = ref.current!;
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-stop]'));
    const hall = el.querySelector<HTMLElement>('[data-hall-space]')!;
    const stage = el.querySelector<HTMLElement>('.walk__stage')!;
    const room = el.querySelector<HTMLElement>('[data-hall-room]')!;
    const fog = el.querySelector<HTMLElement>('[data-hall-fog]')!;
    const end = el.querySelector<HTMLElement>('[data-hall-end]')!;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let cam = -1;
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const tick = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      hall.style.transform = `rotateY(${(mouse.x * 4).toFixed(2)}deg) rotateX(${(-mouse.y * 2.5).toFixed(2)}deg)`;
      const next = p * END;
      // the stone repeats every 480px, so the walls only ever need to slide by one block
      // the hall comes out of the dark and goes back into it, so it has no first or last edge
      const rise = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight)); // 0: still below the screen, 1: fills it
      stage.style.maskImage = rise < 1 ? `linear-gradient(180deg, transparent, #000 ${((1 - rise) * 60 + 8).toFixed(1)}%)` : '';
      const inRoom = Math.min(1, Math.max(0, (rise - 0.1) / 0.6), Math.max(0, (0.985 - p) / 0.07));
      room.style.opacity = fog.style.opacity = inRoom.toFixed(3);
      room.style.transform = `${hall.style.transform} translateZ(${(next % 480).toFixed(1)}px)`;
      if (Math.abs(next - cam) < 0.2) return;
      cam = next;
      items.forEach((it, i) => {
        const s = STOPS[i];
        const d = s.z - cam; // depth in front of the visitor
        const seen = d > -620 && d < FOG;
        it.style.visibility = seen ? 'visible' : 'hidden';
        if (!seen) return;
        const far = Math.max(0, Math.min(1, 1 - d / FOG));
        const near = d < 0 ? Math.max(0, 1 + d / 560) : 1;
        const light = Math.pow(far, 1.7);
        if (s.kind === 'title') {
          // names hang across the hall and open to let you through
          it.style.transform = `translate3d(-50%, -50%, ${(-d).toFixed(1)}px)`;
          it.style.opacity = String(Math.min(light * 1.5, d < 260 ? Math.max(0, (d + 60) / 320) : 1));
          it.style.letterSpacing = `${Math.max(0, (420 - d) / 420) * 0.32}em`;
        } else {
          const turnY = -s.side * (16 + 20 * (1 - Math.min(1, Math.max(0, d) / 1500)));
          it.style.transform = `translate3d(calc(-50% + ${s.side} * var(--gap)), calc(-50% + ${s.lift}vh), ${(-d).toFixed(1)}px) rotateY(${turnY.toFixed(2)}deg)`;
          it.style.opacity = near.toFixed(3);
          it.style.setProperty('--light', (0.06 + light * 0.98).toFixed(3));
          it.style.pointerEvents = d > -80 && d < 1500 ? 'auto' : 'none';
        }
      });
      const e = Math.min(1, Math.max(0, (p - 0.92) / 0.06));
      end.style.opacity = String(e);
      end.style.transform = `translateY(${((1 - e) * 40).toFixed(1)}px)`;
      end.style.pointerEvents = e > 0.5 ? 'auto' : 'none';
      end.style.visibility = e > 0 ? 'visible' : 'hidden';
    };
    gsap.ticker.add(tick);
    if (isFinePointer()) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onMove);
    };
  }, [still]);

  /** Tabbing to a picture walks the visitor up to it. */
  const walkTo = (z: number) => {
    const el = ref.current;
    if (!el || still) return;
    const y = window.scrollY + el.getBoundingClientRect().top + ((z - 420) / END) * (el.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 0.9 });
    else window.scrollTo(0, y);
  };

  return (
    <>
      <section ref={ref} id="showcase" aria-label="Photos from LeadCS 12.0" className={`walk ${still ? 'walk--still' : ''}`}>
        <div className="walk__stage">
          <div data-hall-room aria-hidden="true" className="walk__space">
            {['floor', 'roof', 'left', 'right'].map((side) => (
              <span key={side} className={`walk__wall walk__wall--${side}`} />
            ))}
          </div>
          <div data-hall-fog aria-hidden="true" className="walk__fog" />
          <div data-hall-space className="walk__space">
            {STOPS.map((s, i) =>
              s.kind === 'title' ? (
                <h2 key={i} data-stop className="walk__title metal-gold">
                  {s.label}
                </h2>
              ) : (
                <button
                  key={i}
                  type="button"
                  data-stop
                  className={`walk__photo walk__photo--${s.photo.shape}`}
                  onClick={() => setPhoto(s.photo)}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && walkTo(s.z)}
                  aria-label={`View photo: ${s.photo.caption}`}
                >
                  <Portrait stand="picture" src={s.photo.src} alt="" decoding="async" />
                </button>
              ),
            )}
          </div>
          <div data-hall-end className="walk__end">
            <p>This year, you are in the picture.</p>
            <button type="button" className="stone-btn" onClick={() => setAll(true)}>
              See every photo
            </button>
          </div>
        </div>
      </section>

      {all && <InfiniteLayersShowcase photos={PHOTOS} onClose={() => setAll(false)} onSelectPhoto={setPhoto} />}

      {photo && (
        <div className="showcase-lightbox" role="dialog" aria-modal="true" aria-label={photo.caption} onClick={() => setPhoto(null)}>
          <button type="button" autoFocus className="showcase-lightbox__close" onClick={() => setPhoto(null)} aria-label="Close photo">
            Close
          </button>
          <figure className="showcase-lightbox__figure" onClick={(e) => e.stopPropagation()}>
            <img src={photo.src} alt={photo.caption} className="showcase-lightbox__img" />
            <figcaption className="showcase-lightbox__caption">
              <strong className="font-monument text-xl text-papyrus md:text-2xl">{photo.caption}</strong>
              <span className="text-base text-gold">{photo.detail}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
