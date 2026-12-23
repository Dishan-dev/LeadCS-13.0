import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { MERCH, MOMENTS, SITE, VENUE, type Photo } from '../../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import InfiniteLayersShowcase from '../InfiniteLayersShowcase';
import PhotoLightbox from '../PhotoLightbox';
import { JourneyScene } from './JourneyScene';
import {
  AT_CROWN, AT_CROWN_END, AT_DOOR, AT_LIGHT, AT_MAP, AT_MAP_END, AT_PHOTO, AT_RELIC, GALLERY, WALK_LENGTH, progressAt, stopAt,
} from './path';

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function canRun3D() {
  if (prefersReducedMotion()) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** Text shown while the camera is between two stops (inclusive). */
function Caption({ from, to = from, className = '', children }: { from: number; to?: number; className?: string; children: ReactNode }) {
  return (
    <div data-from={from} data-to={to} className={`invisible absolute opacity-0 ${className}`}>
      {children}
    </div>
  );
}

/** Invisible marker so #links and the menu can find a place along the walk. */
function Marker({ id, from, to }: { id: string; from: number; to: number }) {
  const at = (stop: number) => progressAt(stop).toFixed(4);
  const style: CSSProperties = {
    top: `calc((100% - 100svh) * ${at(from)})`,
    height: `calc((100% - 100svh) * ${(progressAt(to) - progressAt(from)).toFixed(4)})`,
  };
  return <div id={id} aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={style} />;
}

const LOWER = 'bottom-[max(7vh,40px)] left-5 right-5 md:left-10 md:right-auto md:max-w-[560px]';
const EYEBROW = 'font-nav text-[12px] font-semibold uppercase tracking-[0.28em] text-gold';
const TITLE = 'font-display text-[clamp(2.4rem,6vw,5rem)] uppercase leading-[1] tracking-[0.04em] text-papyrus';

/**
 * The walk deeper into the temple: showcase, venue and merch as places in one 3D scene.
 * Without WebGL, or when the visitor prefers reduced motion, the ordinary sections are shown instead.
 */
export default function Journey({ fallback }: { fallback: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(canRun3D);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const el = root.current!;
    const st = stage.current!;
    const captions = Array.from(st.querySelectorAll<HTMLElement>('[data-from]'), (node) => ({ node, from: Number(node.dataset.from), to: Number(node.dataset.to), shown: -1 }));
    const cream = st.querySelector<HTMLElement>('[data-cream]')!;
    const seam = st.querySelector<HTMLElement>('[data-seam]')!;

    const read = () => {
      const r = el.getBoundingClientRect();
      const h = st.offsetHeight;
      return { stop: stopAt(clamp01(-r.top / (r.height - h))), enter: 1 - r.top / h };
    };
    const onFrame = (at: number) => {
      for (const c of captions) {
        const away = Math.max(c.from - at, at - c.to, 0);
        const o = clamp01((0.46 - away) / 0.2);
        if (o === c.shown) continue;
        c.shown = o;
        c.node.style.opacity = o.toFixed(3);
        c.node.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        c.node.style.transform = `translate3d(0, ${((1 - o) * (at < c.from ? 26 : -26)).toFixed(1)}px, 0)`;
      }
      const light = clamp01((at - AT_LIGHT + 0.62) / 0.55);
      cream.style.opacity = String(light * light);
      seam.style.opacity = String(1 - clamp01(at * 3));
      // the menu bar reads this to pick light or dark ink
      if (el.hasAttribute('data-dark-room') !== light < 0.7) {
        el.toggleAttribute('data-dark-room', light < 0.7);
        window.dispatchEvent(new Event('leadcs:surface'));
      }
    };

    let scene: JourneyScene | null = null;
    // build it while the visitor is still in the section above, and only draw when it is on screen
    const builder = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || scene) return;
        builder.disconnect();
        try {
          scene = new JourneyScene(canvas.current!, read, onFrame);
          viewer.observe(el);
        } catch {
          setEnabled(false);
        }
      },
      { rootMargin: '200% 0px' },
    );
    const viewer = new IntersectionObserver(([entry]) => scene?.setRunning(entry.isIntersecting), { rootMargin: '25% 0px' });
    builder.observe(el);

    const overButton = (e: Event) => Boolean((e.target as Element).closest('a, button'));
    const onMove = (e: PointerEvent) => {
      const hit = !overButton(e) && scene ? scene.photoAt(e.clientX, e.clientY) : -1;
      if (hit >= 0) canvas.current!.dataset.cursor = 'view';
      else delete canvas.current!.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => {
      const hit = !overButton(e) && scene ? scene.photoAt(e.clientX, e.clientY) : -1;
      if (hit >= 0) setPhoto(GALLERY[hit]);
    };
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('click', onClick);
    return () => {
      builder.disconnect();
      viewer.disconnect();
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('click', onClick);
      scene?.dispose();
    };
  }, [enabled]);

  const overlay = photo !== null || showAll;
  useEffect(() => {
    if (!overlay) return;
    getLenis()?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (photo) setPhoto(null);
      else setShowAll(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      getLenis()?.start();
    };
  }, [overlay, photo]);

  if (!enabled) return <>{fallback}</>;

  const reserve = (e: React.MouseEvent) => {
    if (!SITE.registerUrl.startsWith('#')) return;
    e.preventDefault();
    scrollToTarget(SITE.registerUrl);
  };

  return (
    <>
      <section ref={root} data-dark-room="" aria-label="Walk through the temple: last year, the venue and the merch" className="relative -mt-px bg-night" style={{ height: `${WALK_LENGTH + 100}svh` }}>
        <Marker id="showcase" from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} />
        <Marker id="venue" from={AT_MAP} to={AT_MAP_END} />
        <Marker id="merch" from={AT_RELIC[0]} to={AT_RELIC[AT_RELIC.length - 1]} />

        <div ref={stage} className="journey-stage sticky top-0 h-[100svh] w-full overflow-hidden bg-[#07060b] text-papyrus">
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div data-seam aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-night to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#07060b]/85 to-transparent" />

          <div className="pointer-events-none absolute inset-0">
            <Caption from={AT_DOOR} className="inset-x-5 bottom-[max(8vh,44px)] text-center">
              <p className={EYEBROW}>The temple goes deeper</p>
              <h2 className="mx-auto mt-3 max-w-[24ch] font-monument md:max-w-[44ch] text-[clamp(1.35rem,2.9vw,2.4rem)] font-medium leading-tight">
                Those who walked here before you left their story on the walls.
              </h2>
              <p className="mt-5 font-nav text-[11px] uppercase tracking-[0.36em] text-papyrus/75">Scroll to open the door</p>
            </Caption>

            {MOMENTS.map((m, g) => {
              const mine = AT_PHOTO.filter((_, i) => GALLERY[i].moment === m.id);
              if (!mine.length) return null;
              return (
                <Caption key={m.id} from={mine[0]} to={mine[mine.length - 1]} className={`${LOWER} pb-[4.5rem]`}>
                  <p className={EYEBROW}>
                    LeadCS 12.0 · {String(g + 1).padStart(2, '0')} / {String(MOMENTS.length).padStart(2, '0')}
                  </p>
                  <h3 className={`mt-3 ${TITLE}`}>{m.label}</h3>
                </Caption>
              );
            })}
            {GALLERY.map((p, i) => (
              <Caption key={i} from={AT_PHOTO[i]} className={LOWER}>
                <p className="font-monument text-lg font-semibold md:text-xl">{p.caption}</p>
                <p className="mt-1 text-[14px] text-papyrus/80">{p.detail}</p>
              </Caption>
            ))}
            <Caption from={AT_PHOTO[AT_PHOTO.length - 1]} className="bottom-[max(7vh,40px)] right-10 hidden md:block">
              <button type="button" onClick={() => setShowAll(true)} className="sticky-showcase__button pointer-events-auto">
                View full showcase <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </Caption>

            <Caption from={AT_MAP} to={AT_MAP_END} className="bottom-[max(6vh,36px)] left-5 right-5 md:bottom-auto md:left-10 md:right-auto md:top-1/2 md:w-[40%] md:max-w-[520px] md:-mt-[210px]">
              <p className={EYEBROW}>{VENUE.eyebrow}</p>
              <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.9rem)] uppercase leading-[1.02] tracking-[0.03em]">{VENUE.name}</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-papyrus/90 md:text-[17px]">{VENUE.summary}</p>
              <dl className="mt-6 hidden grid-cols-2 gap-x-6 gap-y-4 border-t border-papyrus/25 pt-5 sm:grid">
                {VENUE.highlights.map((h) => (
                  <div key={h.label}>
                    <dt className="font-nav text-[11px] uppercase tracking-[0.18em] text-gold">{h.label}</dt>
                    <dd className="mt-1 font-monument text-[15px] font-semibold">{h.value}</dd>
                  </div>
                ))}
              </dl>
            </Caption>

            <Caption from={AT_RELIC[0]} to={AT_RELIC[AT_RELIC.length - 1]} className="right-5 top-[104px] text-right md:right-10 md:top-[120px]">
              <p className={EYEBROW}>Sacred relics</p>
              <h2 className="mt-2 font-display text-[clamp(1.5rem,3vw,2.6rem)] uppercase leading-none tracking-[0.04em]">Wear the prophecy</h2>
            </Caption>
            {MERCH.map((item, i) => (
              <Caption key={item.name} from={AT_RELIC[i]} className={LOWER}>
                <p className={EYEBROW}>Pre-order · {item.price}</p>
                <h3 className={`mt-3 ${TITLE}`}>{item.name}</h3>
                <p className="mt-3 text-[15px] text-papyrus/85">{item.note.startsWith('Hover') ? 'Move past it to see the back print' : item.note}</p>
                <a
                  href={SITE.registerUrl}
                  onClick={reserve}
                  className="pointer-events-auto mt-5 inline-flex h-12 items-center rounded-full border border-gold/70 bg-night/70 px-9 font-nav text-[13px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 hover:bg-gold hover:text-night"
                >
                  Reserve
                </a>
              </Caption>
            ))}

            <Caption from={AT_CROWN} to={AT_CROWN_END} className="inset-x-5 bottom-[max(9vh,48px)] text-center">
              <p className={EYEBROW}>Thirteen pieces, one crown</p>
              <h2 className="mx-auto mt-3 max-w-[18ch] font-display text-[clamp(2rem,5vw,4.2rem)] uppercase leading-[1.02] tracking-[0.04em]">{SITE.tagline}</h2>
            </Caption>
          </div>

          {/* the daylight outside is the papyrus of the next section */}
          <div data-cream aria-hidden="true" className="pointer-events-none absolute inset-0 bg-papyrus opacity-0" />
        </div>
      </section>

      {showAll && <InfiniteLayersShowcase photos={GALLERY} onClose={() => setShowAll(false)} onSelectPhoto={setPhoto} />}
      {photo && <PhotoLightbox photo={photo} onClose={() => setPhoto(null)} />}
    </>
  );
}
