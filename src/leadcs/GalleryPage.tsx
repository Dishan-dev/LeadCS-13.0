import { useCallback, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import PageShell from './components/PageShell';
import InfiniteGalleryGrid from './components/gallery/InfiniteGalleryGrid';
import Lightbox from './components/gallery/Lightbox';
import { GALLERY_CATEGORIES, ALL_GALLERY_PHOTOS, type GalleryCategory, type GalleryPhoto } from './content/gallery';

const LABELS = Object.fromEntries(GALLERY_CATEGORIES.map((c) => [c.id, c.label])) as Record<GalleryCategory, string>;
const labelFor = (p: GalleryPhoto) => p.label ?? LABELS[p.category] ?? p.category;

function GalleryArchive() {
  const [open, setOpen] = useState<number | null>(null);
  const lastTile = useRef<HTMLElement | null>(null);

  const openAt = useCallback((index: number, el: HTMLElement) => {
    lastTile.current = el;
    setOpen(index);
  }, []);

  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => lastTile.current?.focus());
  };

  return (
    <section
      aria-label="LeadCS photo archive"
      data-nav-tone="light"
      data-torch="light"
      className="stone relative h-svh w-screen overflow-hidden bg-papyrus text-ink"
    >
      <h1 className="sr-only">LeadCS Gallery</h1>

      <InfiniteGalleryGrid photos={ALL_GALLERY_PHOTOS} labelFor={labelFor} onSelect={openAt} captureVerticalWheel />

      <AnimatePresence>
        {open !== null && <Lightbox photos={ALL_GALLERY_PHOTOS} index={open} labelFor={labelFor} onIndex={setOpen} onClose={close} />}
      </AnimatePresence>
    </section>
  );
}

export default function GalleryPage() {
  return (
    <PageShell page="gallery" showFooter={false}>
      <GalleryArchive />
    </PageShell>
  );
}
