import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PHOTOS, type Photo } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';

// Homepage teaser: a staggered mosaic of last year's photos. The full archive is the /gallery page.
const FULL_GRID_PHOTOS = Array.from({ length: 20 }, (_, i) => PHOTOS[i % PHOTOS.length]);
const HEADLINE_TEXT = 'LEADCS 12.0';

export default function PhotoSlideshow() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const fullGridRef = useRef<HTMLDivElement>(null);

  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    const isOpen = selectedPhoto !== null;
    if (isOpen) getLenis()?.stop();
    else getLenis()?.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPhoto(null);
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhoto]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const textEl = textRef.current;
    const gridFull = fullGridRef.current;
    if (!section || !PHOTOS.length || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1. Center-outward split-character reveal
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

      // 2. Full 7-column mosaic with center-outward column stagger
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
          <a href="/gallery" className="sticky-showcase__button">
            <span>Explore the Full Gallery</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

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
