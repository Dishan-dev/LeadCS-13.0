import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SITE } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import { fadeInAfterVideo, fadeOutForVideo } from '../lib/audio';

type Props = { open: boolean; onClose: () => void };

/** Fullscreen modal playing the LeadCS 12.0 Aftermovie (YouTube or MP4) with audio & controls. */
export default function AftermovieModal({ open, onClose }: Props) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const ytId = SITE.aftermovieYoutubeId;
  const reduce = prefersReducedMotion();

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    getLenis()?.stop();
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      getLenis()?.start();
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  // Kept apart from the effect above: `onClose` changes on every parent render,
  // and re-running the fades each time would bring the music back mid-video.
  useEffect(() => {
    if (!open) return;
    fadeOutForVideo();
    return () => fadeInAfterVideo();
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="LeadCS 12.0 Aftermovie"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10"
          onClick={onClose}
        >
          <motion.div
            aria-hidden="true"
            className="fixed inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(74,33,12,0.94),rgba(10,7,8,0.98)_70%)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />

          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close aftermovie player"
            className="fixed right-5 top-5 z-20 grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-night/80 text-white transition-colors hover:border-gold hover:bg-gold hover:text-night md:right-8 md:top-8"
          >
            <X size={22} />
          </button>

          {/* the painted linen comes alive: the picture opens from the middle, inside a gold frame */}
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? { opacity: 0 } : { opacity: 0, clipPath: 'inset(0% 50% 0% 50%)', scale: 0.94 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, clipPath: 'inset(-20% -20% -20% -20%)', scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="film-frame relative z-10 aspect-video w-full max-w-[min(1200px,calc((100svh-120px)*16/9))] bg-black"
          >
            {ytId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                title="LeadCS 12.0 Aftermovie"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="block h-full w-full border-0"
              />
            ) : (
              <video src={SITE.aftermovieSrc} controls autoPlay playsInline className="h-full w-full object-cover" />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
