import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS, SHOWCASE_MOSAIC, photoIndex, type GalleryPhoto } from '../content/gallery';
import { prefersReducedMotion } from '../lib/motion';
import Lightbox from './gallery/Lightbox';
import TempleShowcase from './temple/TempleShowcase';

gsap.registerPlugin(ScrollTrigger);

const HEADLINE_TEXT = 'LEADCS 12.0';
const MOSAIC = SHOWCASE_MOSAIC.map(photoIndex).filter((i) => i >= 0);
const labelFor = (p: GalleryPhoto) => GALLERY_CATEGORIES.find((c) => c.id === p.category)?.label ?? '';

/** Homepage: last year's photos. A framed slideshow of the five parts of the event, then a mosaic of the rest. */
export default function PhotoSlideshow() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const mosaicRef = useRef<HTMLDivElement>(null);
  const openedFrom = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const openPhoto = (index: number, from: HTMLElement) => {
    openedFrom.current = from;
    setOpen(index);
  };
  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => openedFrom.current?.focus({ preventScroll: true }));
  };

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const textEl = textRef.current;
    const mosaic = mosaicRef.current;
    if (!section || !textEl || !mosaic || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // the headline's letters rise from the centre outward
      gsap.from(textEl.querySelectorAll('.s3d-char'), {
        ease: 'sine',
        yPercent: 300,
        autoAlpha: 0,
        stagger: { each: 0.04, from: 'center' },
        scrollTrigger: { trigger: textEl, start: 'top bottom', end: 'center 62%', scrub: true },
      });

      if (section.querySelector('.stage__frame')) {
        gsap.from('.stage__frame', {
          y: 90,
          scale: 0.94,
          ease: 'none',
          scrollTrigger: { trigger: '.stage', start: 'top bottom', end: 'top 35%', scrub: true },
        });
      }

      // the mosaic's columns rise too, the outer ones last
      const middle = mosaic.clientWidth / 2;
      const rise = gsap.timeline({ scrollTrigger: { trigger: mosaic, start: 'top bottom', end: 'top 25%', scrub: true } });
      mosaic.querySelectorAll<HTMLElement>('.mosaic__item').forEach((item) => {
        const away = Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle) / middle;
        rise.from(item, { y: 260, autoAlpha: 0, ease: 'sine.out', duration: 1 }, away * 0.6);
      });
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <>
      <section ref={sectionRef} id="showcase" aria-label="LeadCS photo showcase" data-torch="light" className="s3d-section stone">
        <div className="s3d-header">
          <p className="font-nav text-[12px] uppercase tracking-[0.3em] text-gold-deep">LeadCS 12.0 · Last Year</p>
          <h2 className="mt-3 font-monument text-[clamp(1.75rem,4vw,3.2rem)] font-bold leading-tight text-ink">
            Last Year&apos;s Showcase
          </h2>
        </div>

        <div ref={textRef} className="s3d-text font-monument text-ink" role="img" aria-label={HEADLINE_TEXT}>
          {HEADLINE_TEXT.split('').map((ch, idx) => (
            <span key={idx} className="s3d-char carved" aria-hidden="true">
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </div>

        <TempleShowcase onOpen={openPhoto} held={open !== null} />

        <div ref={mosaicRef} className="mosaic">
          {MOSAIC.map((i) => {
            const p = GALLERY_PHOTOS[i];
            return (
              <figure key={p.src} className={`mosaic__item ${p.height > p.width ? 'mosaic__item--tall' : ''}`}>
                <button type="button" data-cursor="view" onClick={(e) => openPhoto(i, e.currentTarget)} className="mosaic__btn" aria-label={`Open photo: ${p.alt}`}>
                  <img src={p.src} alt="" width={p.width} height={p.height} loading="lazy" decoding="async" style={{ backgroundColor: p.tone }} />
                  <span aria-hidden="true" className="mosaic__label">
                    {p.caption}
                  </span>
                </button>
              </figure>
            );
          })}
        </div>

        <div className="s3d-cta">
          <a href="/gallery" className="sticky-showcase__button">
            <span>Explore the Full Gallery</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      <AnimatePresence>
        {open !== null && <Lightbox photos={GALLERY_PHOTOS} index={open} labelFor={labelFor} onIndex={setOpen} onClose={close} />}
      </AnimatePresence>
    </>
  );
}
