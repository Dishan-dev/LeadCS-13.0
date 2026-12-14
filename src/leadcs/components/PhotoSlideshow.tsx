import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { MOMENTS, PHOTOS, type Photo } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

// 2-column 3D scroll grid, one titled group per part of the event (2 rows each) + 5-column staggered full grid (20 items)
const PHOTOS_PER_MOMENT = 4;
const MOMENT_GROUPS = MOMENTS.map(({ id, label }) => {
  const pool = PHOTOS.filter((p) => p.moment === id);
  return { id, label, photos: pool.length ? Array.from({ length: PHOTOS_PER_MOMENT }, (_, i) => pool[i % pool.length]) : [] };
}).filter((g) => g.photos.length);
const FULL_GRID_PHOTOS = Array.from({ length: 20 }, (_, i) => PHOTOS[i % PHOTOS.length]);
const HEADLINE_TEXT = 'LEADCS 12.0';

export default function PhotoSlideshow() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const fullGridRef = useRef<HTMLDivElement>(null);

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
    const section = sectionRef.current;
    const grid = gridRef.current;
    const textEl = textRef.current;
    const gridFull = fullGridRef.current;
    if (!section || !grid || !PHOTOS.length || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1. Clip reveal: each frame wipes open from the bottom while the photo inside settles from a zoom.
      //    The right-hand photo of a row opens a beat later. Once open, the photo drifts against its frame.
      const imageWraps = Array.from(grid.querySelectorAll<HTMLElement>('.s3d-grid__imgwrap'));
      imageWraps.forEach((imageWrap, index) => {
        const imgEl = imageWrap.querySelector<HTMLElement>('.s3d-grid__img');
        const lag = index % 2 === 0 ? 0 : 7; // % of viewport

        gsap
          .timeline({
            scrollTrigger: {
              trigger: imageWrap,
              start: `top ${96 - lag}%`,
              end: `top ${52 - lag}%`,
              scrub: 0.6,
            },
          })
          .fromTo(imageWrap, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.out' }, 0)
          .fromTo(imgEl, { scale: 1.25 }, { scale: 1, ease: 'power3.out' }, 0);

        gsap.fromTo(
          imgEl,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: { trigger: imageWrap, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });

      // 2. Group headings: letters flip up from below, fanning out from the centre, then drift away above
      grid.querySelectorAll<HTMLElement>('.s3d-group').forEach((heading) => {
        const glyphs = heading.querySelectorAll<HTMLElement>('.s3d-group__glyph');
        const index = heading.querySelector<HTMLElement>('.s3d-group__index');
        gsap
          .timeline({ scrollTrigger: { trigger: heading, start: 'top bottom-=8%', end: 'center 55%', scrub: true } })
          .from(glyphs, {
            yPercent: 120,
            rotateX: -95,
            autoAlpha: 0,
            filter: 'blur(10px)',
            stagger: { each: 0.06, from: 'center' },
            ease: 'expo.out',
          })
          .from(index, { autoAlpha: 0, y: 12, ease: 'power2.out' }, 0.25);
        gsap
          .timeline({ scrollTrigger: { trigger: heading, start: 'center 28%', end: 'bottom top', scrub: true } })
          .to(glyphs, {
            yPercent: -70,
            rotateX: 70,
            autoAlpha: 0,
            filter: 'blur(8px)',
            stagger: { each: 0.04, from: 'edges' },
            ease: 'sine.in',
          })
          .to(index, { autoAlpha: 0, ease: 'none' }, 0);
      });

      // 3. Center-outward split-character reveal
      if (textEl) {
        const chars = Array.from(textEl.querySelectorAll<HTMLElement>('.s3d-char'));
        gsap
          .timeline({
            scrollTrigger: {
              trigger: textEl,
              start: 'top bottom',
              end: 'center center-=25%',
              scrub: true,
            },
          })
          .from(chars, {
            ease: 'sine',
            yPercent: 300,
            autoAlpha: 0,
            stagger: {
              each: 0.04,
              from: 'center',
            },
          });
      }

      // 4. Full 7-column mosaic with center-outward column stagger
      if (gridFull) {
        const gridFullItems = Array.from(gridFull.querySelectorAll<HTMLElement>('.s3d-full__item'));
        const colsRaw = getComputedStyle(gridFull).getPropertyValue('grid-template-columns').trim();
        const numColumns = colsRaw ? colsRaw.split(/\s+/).length : 7;
        const middleColumnIndex = Math.floor(numColumns / 2);

        const columns: HTMLElement[][] = Array.from({ length: numColumns }, () => []);
        gridFullItems.forEach((item, index) => {
          columns[index % numColumns].push(item);
        });

        columns.forEach((columnItems, columnIndex) => {
          const delayFactor = Math.abs(columnIndex - middleColumnIndex) * 0.2;
          gsap
            .timeline({
              scrollTrigger: {
                trigger: gridFull,
                start: 'top bottom',
                end: 'center center',
                scrub: true,
              },
            })
            .from(columnItems, {
              yPercent: 450,
              autoAlpha: 0,
              delay: delayFactor,
              ease: 'sine',
            })
            .from(
              columnItems.map((item) => item.querySelector('.s3d-grid__img')).filter(Boolean),
              {
                transformOrigin: '50% 0%',
                ease: 'sine',
              },
              0,
            );
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  if (!PHOTOS.length) return null;

  return (
    <>
      <section ref={sectionRef} id="showcase" aria-label="LeadCS photo showcase" className="s3d-section">
        <div className="s3d-header">
          <p className="font-nav text-[12px] uppercase tracking-[0.3em] text-gold-deep">LeadCS 12.0 · Last Year</p>
          <h2 className="mt-3 font-monument text-[clamp(1.75rem,4vw,3.2rem)] font-bold leading-tight text-ink">
            Last Year&apos;s Showcase
          </h2>
        </div>

        {/* 2-Column 3D Staggered Scroll Grid (narrow centered spine, no inline captions) */}
        <div ref={gridRef} className="s3d-grid">
          {MOMENT_GROUPS.map((group, g) => (
            <Fragment key={group.id}>
              <h3 className="s3d-group" aria-label={group.label}>
                <span className="s3d-group__index font-nav" aria-hidden="true">
                  {String(g + 1).padStart(2, '0')} / {String(MOMENT_GROUPS.length).padStart(2, '0')}
                </span>
                <span className="s3d-group__word font-monument" aria-hidden="true">
                  {group.label.split('').map((ch, i) => (
                    <span key={i} className="s3d-group__glyph">
                      {ch === ' ' ? '\u00A0' : ch}
                    </span>
                  ))}
                </span>
              </h3>
              {group.photos.map((photo, i) => (
                <figure key={i} className="s3d-grid__item" data-moment={group.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(photo)}
                    className="s3d-grid__imgwrap"
                    aria-label={`View ${photo.caption}`}
                  >
                    <div
                      className="s3d-grid__img"
                      style={{ backgroundImage: `url(${photo.src || '/assets/prophecy-crowd.jpg'})` }}
                    />
                  </button>
                </figure>
              ))}
            </Fragment>
          ))}
        </div>

        {/* Split-character scroll reveal headline */}
        <div ref={textRef} className="s3d-text font-monument text-ink" aria-label={HEADLINE_TEXT}>
          {HEADLINE_TEXT.split('').map((ch, idx) => (
            <span key={idx} className="s3d-char" aria-hidden="true">
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </div>

        {/* 5-Column Staggered Full Grid */}
        <div ref={fullGridRef} className="s3d-full">
          {FULL_GRID_PHOTOS.map((photo, i) => (
            <figure key={i} className="s3d-full__item">
              <button
                type="button"
                onClick={() => setSelectedPhoto(photo)}
                className="s3d-full__btn"
                aria-label={`View ${photo.caption}`}
              >
                <div
                  className="s3d-grid__img"
                  style={{ backgroundImage: `url(${photo.src || '/assets/prophecy-crowd.jpg'})` }}
                />
              </button>
            </figure>
          ))}
        </div>

        <div className="s3d-cta">
          <button type="button" onClick={() => setShowcaseOpen(true)} className="sticky-showcase__button">
            <span>View Full Showcase</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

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
            <img
              src={selectedPhoto.src || '/assets/prophecy-crowd.jpg'}
              alt={selectedPhoto.caption}
              className="showcase-lightbox__img"
            />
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
