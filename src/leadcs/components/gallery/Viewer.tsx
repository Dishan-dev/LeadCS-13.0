import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { PHOTO_COUNT, chapterOf, fullSrc, loadGallery, thumbSrc } from '../../gallery';
import { coverPage, getLenis, prefersReducedMotion } from '../../lib/motion';

type Box = { left: number; top: number; width: number; height: number };
type Props = { n: number; onGo: (n: number) => void; onClose: () => void; /** Where the photo is on the page: it opens from there. */ from?: Box | null };

const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.05;

/** One photo, large, in a thin gold frame. Arrow keys, swipes and the two buttons go through all of them. */
export default function Viewer({ n, onGo, onClose, from }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(1.5);
  const [ready, setReady] = useState(0); // number of the photo whose large file is here
  const swipe = useRef<number | null>(null);
  const step = (by: number) => onGo(((n - 1 + by + PHOTO_COUNT) % PHOTO_COUNT) + 1);
  const now = useRef({ step, onClose });
  now.current = { step, onClose };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    root.current!.focus();
    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    const uncover = coverPage();
    // zoomed in with two fingers, one finger moves the photo around instead of changing it
    const eye = window.visualViewport;
    const onZoom = () => root.current?.toggleAttribute('data-zoomed', zoomed());
    eye?.addEventListener('resize', onZoom);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') now.current.onClose();
      else if (e.key === 'ArrowRight') now.current.step(1);
      else if (e.key === 'ArrowLeft') now.current.step(-1);
      else if (e.key === 'Tab') {
        // stay inside while the photo is open
        const stops = Array.from(root.current!.querySelectorAll('button'));
        const i = stops.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      eye?.removeEventListener('resize', onZoom);
      uncover();
      document.documentElement.style.overflow = '';
      getLenis()?.start();
      before?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    let on = true;
    // the files on the walls are cut above the sponsor strip, the large ones are whole
    loadGallery().then((d) => on && setRatio(d.photos[n - 1][0] * (d.photos[n - 1][0] > 1 ? 0.9 : 0.95)), () => {});
    return () => {
      on = false;
    };
  }, [n]);

  // the photos on either side, once this one is here
  useEffect(() => {
    if (ready !== n) return;
    for (const by of [1, -1]) new Image().src = fullSrc(((n - 1 + by + PHOTO_COUNT) % PHOTO_COUNT) + 1);
  }, [n, ready]);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const el = frame.current!;
    const ctx = gsap.context(() => {
      gsap.fromTo(root.current, { backgroundColor: 'rgba(8,4,3,0)' }, { backgroundColor: 'rgba(8,4,3,0.95)', duration: 0.5 });
      const r = el.getBoundingClientRect();
      if (from)
        gsap.from(el, {
          x: from.left + from.width / 2 - (r.left + r.width / 2),
          y: from.top + from.height / 2 - (r.top + r.height / 2),
          scale: from.width / r.width,
          duration: 0.75,
          ease: 'expo.out',
        });
      else gsap.from(el, { scale: 0.86, autoAlpha: 0, duration: 0.6, ease: 'expo.out' });
    });
    return () => ctx.revert();
    // only when it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = `${chapterOf(n).label}, photo ${n} of ${PHOTO_COUNT}`;
  return (
    <div
      ref={root}
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onPointerDown={(e) => (swipe.current = e.pointerType === 'mouse' || !e.isPrimary || zoomed() ? null : e.clientX)}
      onPointerCancel={() => (swipe.current = null)}
      onPointerUp={(e) => {
        const dx = swipe.current === null || zoomed() ? 0 : e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      }}
    >
      <div ref={frame} className="viewer__frame" style={{ '--ratio': ratio } as React.CSSProperties}>
        <img key={`t${n}`} src={thumbSrc(n)} alt="" className="viewer__small" draggable={false} />
        <img key={n} src={fullSrc(n)} alt={`LeadCS 12.0: ${chapterOf(n).label}`} className="viewer__full" data-here={ready === n || undefined} onLoad={() => setReady(n)} draggable={false} />
      </div>
      <p className="viewer__label" aria-live="polite">
        <strong>{chapterOf(n).label}</strong>
        <span>
          {n} of {PHOTO_COUNT}
        </span>
      </p>
      <button type="button" className="viewer__btn viewer__btn--prev" onClick={() => step(-1)} aria-label="Previous photo">
        <ArrowLeft aria-hidden="true" />
      </button>
      <button type="button" className="viewer__btn viewer__btn--next" onClick={() => step(1)} aria-label="Next photo">
        <ArrowRight aria-hidden="true" />
      </button>
      <button type="button" className="viewer__btn viewer__btn--close" onClick={onClose} aria-label="Close photo">
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
