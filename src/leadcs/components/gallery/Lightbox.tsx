import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhoto } from '../../content/gallery';
import { getLenis, prefersReducedMotion } from '../../lib/motion';

type Props = {
  photos: GalleryPhoto[];
  index: number;
  labelFor: (p: GalleryPhoto) => string;
  onIndex: (i: number) => void;
  onClose: () => void;
};

/** Full-screen viewer. ← / → to move, Esc to close, swipe on touch. Focus is trapped while open. */
export default function Lightbox({ photos, index, labelFor, onIndex, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dir = useRef(0);
  const touchX = useRef<number | null>(null);
  const photo = photos[index];
  const count = photos.length;

  const go = (step: number) => {
    if (count < 2) return;
    dir.current = step;
    onIndex((index + step + count) % count);
  };

  // Lock page scroll, focus the dialog, keyboard controls
  useEffect(() => {
    document.documentElement.classList.add('is-locked');
    getLenis()?.stop();
    closeRef.current?.focus();
    return () => {
      document.documentElement.classList.remove('is-locked');
      getLenis()?.start();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'Tab') {
        const list = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Preload the neighbours so arrowing feels instant
  useEffect(() => {
    [1, -1].forEach((s) => {
      const p = photos[(index + s + count) % count];
      if (p) new Image().src = p.src;
    });
  }, [index, photos, count]);

  if (!photo) return null;
  const reduce = prefersReducedMotion();

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[500] flex flex-col bg-[#0b0705]/95 text-papyrus backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.35 }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      data-lenis-prevent
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
        <p className="tabular font-nav text-[11px] font-semibold uppercase tracking-[0.26em] text-papyrus/70" aria-live="polite">
          {String(index + 1).padStart(2, '0')} <span className="text-papyrus/35">/ {String(count).padStart(2, '0')}</span>
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-papyrus/20 px-4 font-nav text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold"
        >
          Close <span className="hidden text-papyrus/45 sm:inline">· Esc</span>
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-24" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <AnimatePresence initial={false} mode="popLayout" custom={dir.current}>
          <motion.figure
            key={photo.src + index}
            custom={dir.current}
            className="flex max-h-full max-w-full flex-col items-center"
            initial={reduce ? false : { opacity: 0, x: dir.current * 60, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir.current * -60, scale: 0.985 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              className="max-h-[calc(100svh-11rem)] w-auto max-w-full rounded-[2px] object-contain shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]"
              style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
            />
            <figcaption className="mt-4 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-center">
              {photo.caption && <span className="font-monument text-lg font-semibold">{photo.caption}</span>}
              <span className="font-nav text-[10.5px] uppercase tracking-[0.24em] text-gold">
                {labelFor(photo)}
                {photo.edition ? ` · ${photo.edition}` : ''}
              </span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-papyrus/20 bg-night/40 backdrop-blur transition-colors hover:border-gold hover:text-gold md:left-6"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-papyrus/20 bg-night/40 backdrop-blur transition-colors hover:border-gold hover:text-gold md:right-6"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      <p className="px-4 pb-4 text-center font-body text-[12px] text-papyrus/40">← → to browse · Esc to close</p>
    </motion.div>
  );
}
