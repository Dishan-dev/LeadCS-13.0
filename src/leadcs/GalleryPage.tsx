import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import PageShell from './components/PageShell';
import GalleryTile from './components/gallery/GalleryTile';
import Lightbox from './components/gallery/Lightbox';
import { GALLERY_CATEGORIES, GALLERY_PAGE_SIZE, GALLERY_PHOTOS, type GalleryCategory, type GalleryPhoto } from './content/gallery';
import { prefersReducedMotion } from './lib/motion';

type Filter = 'all' | GalleryCategory;

const TABS: { id: Filter; label: string }[] = [{ id: 'all', label: 'All' }, ...GALLERY_CATEGORIES];
const LABELS = Object.fromEntries(GALLERY_CATEGORIES.map((c) => [c.id, c.label])) as Record<GalleryCategory, string>;
const labelFor = (p: GalleryPhoto) => LABELS[p.category] ?? p.category;

/** Number of masonry columns for the current viewport width. */
function useColumns() {
  const get = () => {
    if (typeof window === 'undefined') return 3;
    const w = window.innerWidth;
    return w >= 1280 ? 4 : w >= 900 ? 3 : w >= 520 ? 2 : 1;
  };
  const [cols, setCols] = useState(get);
  useEffect(() => {
    const onResize = () => setCols(get());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
}

/**
 * Shortest-column masonry using each photo's known aspect ratio. Photos keep their column when more
 * are loaded, so "Load more" only ever adds to the bottom (no reshuffling).
 */
function distribute(photos: GalleryPhoto[], cols: number) {
  const columns: { photo: GalleryPhoto; index: number }[][] = Array.from({ length: cols }, () => []);
  const heights = new Array(cols).fill(0);
  photos.forEach((photo, index) => {
    let target = 0;
    for (let c = 1; c < cols; c++) if (heights[c] < heights[target] - 0.01) target = c;
    columns[target].push({ photo, index });
    heights[target] += photo.height / photo.width + 0.06; // + gap, in "column widths"
  });
  return columns;
}

function GalleryArchive() {
  const [filter, setFilter] = useState<Filter>('all');
  const [visible, setVisible] = useState(GALLERY_PAGE_SIZE);
  const [open, setOpen] = useState<number | null>(null);
  const cols = useColumns();
  const gridRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastTile = useRef<HTMLButtonElement | null>(null);
  const shownBefore = useRef(0);

  const filtered = useMemo(() => (filter === 'all' ? GALLERY_PHOTOS : GALLERY_PHOTOS.filter((p) => p.category === filter)), [filter]);
  const shown = filtered.slice(0, visible);
  const columns = useMemo(() => distribute(shown, cols), [shown, cols]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: GALLERY_PHOTOS.length };
    GALLERY_PHOTOS.forEach((p) => (c[p.category] = (c[p.category] ?? 0) + 1));
    return c;
  }, []);

  // Rise-in for newly added tiles (filter change or Load more)
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || prefersReducedMotion()) {
      shownBefore.current = shown.length;
      return;
    }
    const fresh = Array.from(grid.querySelectorAll<HTMLElement>('[data-tile]')).filter((el) => Number(el.dataset.tile) >= shownBefore.current);
    shownBefore.current = shown.length;
    if (!fresh.length) return;
    gsap.fromTo(fresh, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.025, from: 'start' }, clearProps: 'transform' });
  }, [shown.length, filter, cols]);

  const choose = (f: Filter) => {
    if (f === filter) return;
    shownBefore.current = 0;
    setFilter(f);
    setVisible(GALLERY_PAGE_SIZE);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const dirs: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: TABS.length - 1 - i };
    if (!(e.key in dirs)) return;
    e.preventDefault();
    const next = (i + dirs[e.key] + TABS.length) % TABS.length;
    tabRefs.current[next]?.focus();
    choose(TABS[next].id);
  };

  const openAt = useCallback((index: number, el: HTMLButtonElement) => {
    lastTile.current = el;
    setOpen(index);
  }, []);

  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => lastTile.current?.focus());
  };

  return (
    <section aria-labelledby="archive-title" data-nav-tone="light" data-torch="light" className="stone relative bg-papyrus text-ink">
      <div className="mx-auto max-w-[1600px] px-4 pb-24 pt-12 sm:px-5 md:px-10 md:pb-36 md:pt-16">
        <h2 id="archive-title" className="sr-only">
          Photo archive
        </h2>

        {/* Filter tabs */}
        <div className="sticky top-[76px] z-20 -mx-1 mb-10 overflow-x-auto px-1 pb-1 no-scrollbar md:mb-14">
          <div role="tablist" aria-label="Filter photos by category" className="flex w-fit gap-1 rounded-full border border-ink/15 bg-papyrus/85 p-1 backdrop-blur-md">
            {TABS.map((t, i) => {
              const selected = filter === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={selected}
                  aria-controls="gallery-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => choose(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-nav text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 sm:px-5 ${
                    selected ? 'bg-ink text-papyrus' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                  <span className={`tabular text-[10px] tracking-normal ${selected ? 'text-gold' : 'text-ink-muted/60'}`}>{counts[t.id] ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Masonry */}
        <div id="gallery-panel" role="tabpanel" aria-labelledby={`tab-${filter}`} tabIndex={-1}>
          {filtered.length === 0 ? (
            <p className="py-24 text-center font-editorial text-2xl italic text-ink-muted">No photos in this category yet.</p>
          ) : (
            <div ref={gridRef} className="flex items-start gap-3 md:gap-4">
              {columns.map((col, c) => (
                <ul key={c} className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4">
                  {col.map(({ photo, index }) => (
                    <li key={`${filter}-${index}`} data-tile={index}>
                      <GalleryTile photo={photo} label={labelFor(photo)} onOpen={(el) => openAt(index, el)} />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          )}
        </div>

        {/* Load more */}
        <div className="mt-14 flex flex-col items-center gap-5">
          <p className="tabular font-nav text-[11px] uppercase tracking-[0.24em] text-ink-muted" aria-live="polite">
            Showing {shown.length} of {filtered.length}
          </p>
          {shown.length < filtered.length && (
            <button
              type="button"
              onClick={() => setVisible((v) => v + GALLERY_PAGE_SIZE)}
              className="group inline-flex h-12 items-center gap-3 rounded-full border border-ink/25 px-7 font-nav text-[11.5px] font-semibold uppercase tracking-[0.24em] text-ink transition-[background-color,color,border-color] duration-300 hover:border-ink hover:bg-ink hover:text-papyrus"
            >
              Load more
              <span aria-hidden="true" className="h-[5px] w-[5px] rotate-45 bg-gold-deep transition-transform duration-500 group-hover:rotate-[225deg] group-hover:bg-gold" />
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {open !== null && <Lightbox photos={filtered} index={open} labelFor={labelFor} onIndex={setOpen} onClose={close} />}
      </AnimatePresence>
    </section>
  );
}

function GalleryHero() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
      gsap.from('[data-hero-fade]', { opacity: 0, y: 18, duration: 1.1, ease: 'power3.out', stagger: 0.1, delay: 0.45 });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} aria-labelledby="gallery-title" data-nav-tone="dark" data-torch="dark" className="relative isolate overflow-hidden bg-night text-papyrus">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <img
          src="/assets/hero-egypt-watercolor.webp"
          alt=""
          className="h-full w-full object-cover object-[85%_60%] opacity-30"
          style={{ filter: 'sepia(0.4) saturate(0.8) brightness(0.55)' }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#120c08_0%,rgba(18,12,8,0.6)_40%,#120c08_100%)]" />
        <div className="grain absolute inset-0" />
      </div>
      <div className="mx-auto grid max-w-[1600px] gap-10 px-5 pb-16 pt-36 md:grid-cols-12 md:px-10 md:pb-20 md:pt-48">
        <div className="md:col-span-8">
          <p data-hero-fade className="flex items-center gap-4 font-nav text-[12px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span aria-hidden="true" className="h-px w-10 bg-gold/60" />
            The Archive
          </p>
          <h1 id="gallery-title" className="mt-6 font-display text-[clamp(2.8rem,8.4vw,7.6rem)] uppercase leading-[0.92] tracking-[0.02em]">
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block">
                Echoes of
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block pl-[6vw] text-gold">
                past kingdoms
              </span>
            </span>
          </h1>
        </div>
        <div className="self-end md:col-span-4">
          <p data-hero-fade className="font-editorial text-[clamp(1.25rem,1.8vw,1.6rem)] italic leading-snug text-papyrus/85">
            Sessions, trials, theme nights and the quiet moments in between, from the LeadCS editions that came before.
          </p>
          <p data-hero-fade className="tabular mt-6 font-nav text-[11px] uppercase tracking-[0.26em] text-papyrus/55">
            {GALLERY_PHOTOS.length} photographs · {GALLERY_CATEGORIES.length} chapters
          </p>
        </div>
      </div>
    </section>
  );
}

export default function GalleryPage() {
  return (
    <PageShell page="gallery">
      <GalleryHero />
      <GalleryArchive />
    </PageShell>
  );
}
