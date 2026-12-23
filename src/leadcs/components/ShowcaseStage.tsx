import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { GALLERY_PHOTOS, SHOWCASE, photoIndex } from '../content/gallery';
import { prefersReducedMotion } from '../lib/motion';

const SLIDES = SHOWCASE.map((c) => ({ ...c, index: photoIndex(c.photo) })).filter((s) => s.index >= 0);

type Props = {
  /** Open a photo full screen (index in GALLERY_PHOTOS). */
  onOpen: (index: number, from: HTMLElement) => void;
  /** Hold the slideshow, e.g. while a photo is open full screen. */
  held: boolean;
};

/**
 * The homepage slideshow: one large photo per part of the event, set in a carved stone frame.
 * The line filling under the current chapter is the clock: when its CSS animation ends, the next slide comes in.
 * So pausing that animation (button, hover, focus, or off screen via PauseOffscreen) pauses the slideshow.
 */
export default function ShowcaseStage({ onOpen, held }: Props) {
  const [{ now, before }, setSlide] = useState<{ now: number; before: number | null }>({ now: 0, before: null });
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [resting, setResting] = useState(false); // pointer or keyboard focus is on the photo
  const [near, setNear] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set<number>());
  const touchX = useRef<number | null>(null);
  const count = SLIDES.length;

  const go = (to: number) => setSlide((s) => (to === s.now ? s : { now: (to + count) % count, before: s.now }));

  // photos load only once the slideshow is close
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: '900px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // on phones the chapter row scrolls sideways: keep the current one in view
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.children[now] as HTMLElement | undefined;
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.clientWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [now]);

  if (!count) return null;
  if (near) [now, (now + 1) % count].forEach((i) => seen.current.add(i));
  const current = SLIDES[now];

  return (
    <div ref={rootRef} role="region" aria-roledescription="carousel" aria-label="LeadCS 12.0 in five chapters" className="stage">
      <div
        className="stage__frame"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setResting(true)}
        onPointerLeave={() => setResting(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setResting(true)}
        onBlur={() => setResting(false)}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 45) go(now + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="stage__window">
          {SLIDES.map((s, i) => {
            const photo = GALLERY_PHOTOS[s.index];
            const state = i === now ? (before === null ? 'first' : 'in') : i === before ? 'out' : 'idle';
            return (
              <div key={s.photo} data-state={state} className="stage__slide" aria-hidden={i !== now} style={{ backgroundColor: photo.tone }}>
                {seen.current.has(i) && (
                  <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} decoding="async" draggable={false} style={{ objectPosition: s.focus }} />
                )}
              </div>
            );
          })}
          {before !== null && <span key={now} aria-hidden="true" className="stage__sweep" />}
          <div aria-hidden="true" className="stage__shade" />

          <button
            type="button"
            data-cursor="view"
            aria-label={`Open photo: ${GALLERY_PHOTOS[current.index].alt}`}
            className="absolute inset-0 z-[4] cursor-pointer"
            onClick={(e) => onOpen(current.index, e.currentTarget)}
          />

          <div key={current.photo} className="stage__caption" aria-live={playing ? 'off' : 'polite'}>
            <p className="tabular font-nav text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
              {String(now + 1).padStart(2, '0')} <span className="text-papyrus/60">/ {String(count).padStart(2, '0')}</span>
            </p>
            <h3 className="mt-2 flex items-center gap-[0.35em] font-display text-[clamp(2.1rem,6.4vw,5.6rem)] uppercase leading-[0.95] tracking-[0.02em] text-papyrus">
              {current.title}
              <span aria-hidden="true" className="font-hiero text-[0.62em] leading-none text-gold/90">
                {current.glyph}
              </span>
            </h3>
            <p className="mt-2 font-editorial text-[clamp(1.1rem,1.7vw,1.5rem)] italic leading-snug text-papyrus/90">{current.line}</p>
          </div>

          <div className="stage__controls">
            <button type="button" aria-label="Previous slide" onClick={() => go(now - 1)}>
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button type="button" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Next slide" onClick={() => go(now + 1)}>
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div ref={tabsRef} className="stage__tabs no-scrollbar" role="group" aria-label="Choose a chapter">
        {SLIDES.map((s, i) => (
          <button key={s.photo} type="button" aria-current={i === now} onClick={() => go(i)} className="stage__tab">
            <span aria-hidden="true" className="stage__line">
              {i === now && (
                <span
                  key={`${now}-${playing}`}
                  className={playing ? 'stage__clock' : 'stage__clock stage__clock--full'}
                  style={{ animationPlayState: resting || held || !near ? 'paused' : 'running' }}
                  onAnimationEnd={() => go(now + 1)}
                />
              )}
            </span>
            <span className="flex items-baseline gap-2.5">
              <span aria-hidden="true" className="font-hiero text-[1.15rem] leading-none">
                {s.glyph}
              </span>
              {s.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
