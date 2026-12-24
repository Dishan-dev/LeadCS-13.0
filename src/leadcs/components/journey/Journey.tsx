import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { MERCH, MOMENTS, SITE, VENUE, type Photo } from '../../data';
import { getLenis, scrollToTarget } from '../../lib/motion';
import { setRiver } from '../../lib/riverSound';
import { on, sceneReady } from '../../lib/sceneBus';
import InfiniteLayersShowcase from '../InfiniteLayersShowcase';
import { PartnerNames } from '../Partners';
import PhotoLightbox from '../PhotoLightbox';
import { JourneyScene } from './JourneyScene';
import { Caption, EYEBROW, Marker, TITLE, canRun3D, captionsIn, clamp01, dissolver, stillFading, watchScreen } from '../walk';
import RoyalCard from './RoyalCard';
import {
  ALL_PHOTOS, AT_CROWN, AT_CROWN_END, AT_LIGHT, AT_MAP, AT_MAP_END, AT_OUT, AT_PARTNERS, AT_PHOTO, AT_RELIC, AT_SEAL, AT_STEPS, GALLERY, WALK_LENGTH, progressAt, stopAt,
} from './path';

const LOWER = 'bottom-[max(7vh,40px)] left-5 right-5 md:left-10 md:right-auto md:max-w-[560px]';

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
  const [doorOpen, setDoorOpen] = useState(false);
  const sceneRef = useRef<JourneyScene | null>(null);
  const seal = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const el = root.current!;
    const st = stage.current!;
    const showCaptions = captionsIn(st);
    const dissolve = dissolver(el, st);
    const fade = (stop: number) => clamp01((stop - AT_LIGHT - 0.06) / 0.88);
    let onScreen = false;
    let shown = 0;
    // on the way back up this has to cover the sunset in the same frame as the scroll
    const cover = () => scene && dissolve(fade(shown), fade(read().stop));
    window.addEventListener('scroll', cover, { passive: true });
    const cream = st.querySelector<HTMLElement>('[data-cream]')!;

    const read = () => {
      const r = el.getBoundingClientRect();
      const h = st.offsetHeight;
      const stop = stopAt(clamp01(-r.top / (r.height - h)));
      // under the river, or already dissolved into the sunset
      const over = st.style.visibility === 'hidden' && stop > AT_OUT - 0.01;
      // a jump past the river leaves its last state behind, so also ask whether it is still on screen
      const river = document.getElementById('home');
      const under = Boolean(river?.hasAttribute('data-covers')) && river!.getBoundingClientRect().bottom > 1;
      return { stop, hidden: over || under };
    };
    const onFrame = (at: number) => {
      showCaptions(at);
      setRiver('temple', 0.62 * clamp01((AT_SEAL + 0.4 - at) / 0.9), 1);
      // keep the button exactly over the carved seal
      const button = seal.current!;
      const near = Math.abs(at - AT_SEAL) < 0.42;
      const canPress = near && scene!.opened < 0.02;
      button.style.visibility = canPress ? 'visible' : 'hidden';
      if (canPress) {
        const s = scene!.sealOnScreen();
        button.style.width = button.style.height = `${(s.r * 2).toFixed(1)}px`;
        button.style.transform = `translate3d(${(s.x - s.r).toFixed(1)}px, ${(s.y - s.r).toFixed(1)}px, 0)`;
      }
      setDoorOpen(scene!.opened >= 0.02);
      const light = clamp01((at - AT_LIGHT + 0.62) / 0.55);
      cream.style.opacity = String(light * light);
      shown = at;
      const out = dissolve(fade(at), fade(read().stop));
      if (out === 1 && !onScreen) scene?.setRunning(false);
      if (el.hasAttribute('data-lit') !== (light >= 0.7 && out < 0.45)) {
        el.toggleAttribute('data-lit', light >= 0.7 && out < 0.45);
        window.dispatchEvent(new Event('leadcs:surface'));
      }
      // the menu bar reads this to pick light or dark ink
      if (el.hasAttribute('data-dark-room') !== light < 0.7) {
        el.toggleAttribute('data-dark-room', light < 0.7);
        window.dispatchEvent(new Event('leadcs:surface'));
      }
    };

    let scene: JourneyScene | null = null;
    let gone = false;
    const build = () => {
      if (scene || gone) return;
      builder.disconnect();
      try {
        scene = sceneRef.current = new JourneyScene(canvas.current!, read, onFrame);
        viewer.observe(el);
      } catch {
        setEnabled(false);
      }
    };
    // at the latest while the visitor is still in the section above; only drawn when it is on screen
    const builder = watchScreen((visible) => visible && build(), '200% 0px');
    const viewer = watchScreen((visible) => {
      onScreen = visible;
      scene?.setRunning(visible || stillFading(el, st));
      if (!visible) setRiver('temple', 0);
    }, '25% 0px');
    builder.observe(el);
    // computers build it earlier, while the visitor is still at the gate: building takes a moment, and
    // doing it in the middle of the voyage would make the boat stutter
    let timer = 0;
    let entered = false;
    const offOpen = on('open', () => (entered = true));
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(build, 7500);
    };
    if (!window.matchMedia('(pointer: coarse)').matches) {
      void sceneReady.then(() => (timer = window.setTimeout(() => !entered && build(), 2400)));
      window.addEventListener('leadcs:landed', later, { once: true });
    }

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
      gone = true;
      window.removeEventListener('scroll', cover);
      clearTimeout(timer);
      offOpen();
      window.removeEventListener('leadcs:landed', later);
      setRiver('temple', 0);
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
      <section ref={root} data-dark-room="" aria-label="Walk through the temple: last year, the venue and the merch" className="journey-3d pointer-events-none relative z-[1] -mt-px" style={{ height: `${WALK_LENGTH + 100}svh` }}>
        <Marker route={{ progressAt }} id="showcase" from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} />
        <Marker route={{ progressAt }} id="partners" from={AT_PARTNERS[0]} to={AT_PARTNERS[AT_PARTNERS.length - 1]} />
        <Marker route={{ progressAt }} id="venue" from={AT_MAP} to={AT_MAP_END} />
        <Marker route={{ progressAt }} id="merch" from={AT_RELIC[0]} to={AT_RELIC[AT_RELIC.length - 1]} />

        {/* longer than the section, so the stage stays pinned while it finishes dissolving after a fast scroll */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%+200svh)]">
        <div ref={stage} className="journey-stage pointer-events-auto sticky top-0 h-[100svh] w-full overflow-hidden bg-[#07060b] text-papyrus">
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#07060b]/80 to-transparent" />

          <div className="pointer-events-none absolute inset-0">
            <Caption from={AT_STEPS} className="inset-x-5 bottom-[max(8vh,44px)] text-center">
              <p className={EYEBROW}>The temple goes deeper</p>
              <h2 className="mx-auto mt-3 max-w-[24ch] font-monument md:max-w-[44ch] text-[clamp(1.35rem,2.9vw,2.4rem)] font-medium leading-tight">
                Those who walked here before you left their story on the walls.
              </h2>
              <p className="mt-5 font-nav text-[11px] uppercase tracking-[0.36em] text-papyrus/75">Scroll to climb the steps</p>
            </Caption>
            <Caption from={AT_SEAL} className="inset-x-5 bottom-[max(8vh,44px)] text-center">
              <h2 className="font-display text-[clamp(1.9rem,4.4vw,3.6rem)] uppercase leading-none tracking-[0.04em]">{doorOpen ? 'The way is open' : 'Press the seal'}</h2>
              <p className="mt-3 text-[15px] text-papyrus/90">{doorOpen ? 'Scroll to walk in.' : 'Or keep scrolling to walk in.'}</p>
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
            <Caption from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} className="right-3 top-[84px] md:bottom-[max(7vh,40px)] md:right-10 md:top-auto">
              <button type="button" onClick={() => setShowAll(true)} className="sticky-showcase__button pointer-events-auto">
                View full showcase <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </Caption>

            <Caption from={AT_PARTNERS[0]} to={AT_PARTNERS[AT_PARTNERS.length - 1]} className={LOWER}>
              <h2 className={TITLE}>Our partners</h2>
              <PartnerNames />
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
              <RoyalCard className="pointer-events-auto mt-5" />
            </Caption>
          </div>

          <button
            ref={seal}
            type="button"
            aria-label="Press the seal to open the temple"
            onClick={() => sceneRef.current?.pressSeal()}
            onPointerEnter={() => sceneRef.current?.setHeat(true)}
            onPointerLeave={() => sceneRef.current?.setHeat(false)}
            onFocus={() => sceneRef.current?.setHeat(true)}
            onBlur={() => sceneRef.current?.setHeat(false)}
            className="invisible absolute left-0 top-0 rounded-full"
          />

          {/* the daylight outside; it clears to the river at sunset */}
          <div data-cream aria-hidden="true" className="pointer-events-none absolute inset-0 bg-papyrus opacity-0" />
        </div>
        </div>
      </section>

      {showAll && <InfiniteLayersShowcase photos={ALL_PHOTOS} onClose={() => setShowAll(false)} onSelectPhoto={setPhoto} />}
      {photo && <PhotoLightbox photo={photo} onClose={() => setPhoto(null)} />}
    </>
  );
}
