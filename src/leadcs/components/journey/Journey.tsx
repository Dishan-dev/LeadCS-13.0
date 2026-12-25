import BecomePartner from '../BecomePartner';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { MERCH, MERCH_ANNOUNCED, PAGES, PARTNERS, SITE, VENUE } from '../../data';
import Viewer from '../gallery/Viewer';
import { setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld } from '../world/can';
import { setInside } from '../../lib/darkness';
import { setAway } from '../../lib/motion';
import { Caption, Marker, captionsIn, walkWithFocus } from '../world/route';
import type { JourneyScene } from './JourneyScene';
import { AT_CROWN, AT_CROWN_END, AT_MAP, AT_MAP_END, AT_PARTNERS, AT_PARTNERS_END, AT_PHOTO, AT_RELIC, AT_SEAL, AT_STEPS, TEMPLE, WALK } from './path';

/** The walk deeper into the temple: last year's photos, the partners, the venue and the merch as places in one 3D scene. */
export default function Journey({ onFail }: { onFail: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLButtonElement>(null);
  const scene = useRef<JourneyScene | null>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const [doorOpen, setDoorOpen] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const st = stage.current!;
    const showCaptions = captionsIn(st);
    const leave = joinWorld({
      name: 'journey',
      order: 1,
      host: host.current!,
      make: () => import('./JourneyScene').then((m) => m.JourneyScene),
      ease: 0.004,
      locate: (vh) => {
        const r = el.getBoundingClientRect();
        return { on: r.top <= 0 && r.bottom > vh, at: TEMPLE.stopAt(clamp01(-r.top / (r.height - st.offsetHeight))) };
      },
      onAway: () => {
        setRiver('temple', 0);
        showCaptions(-9);
        setAway(seal.current, true);
      },
      onFrame: (at) => {
        showCaptions(at);
        setRiver('temple', 0.62 * clamp01((AT_SEAL + 0.4 - at) / 0.9), 1);
        setInside(true);
        const s = scene.current;
        const button = seal.current!;
        // keep the button exactly over the carved seal
        const canPress = Boolean(s) && Math.abs(at - AT_SEAL) < 0.42 && s!.opened < 0.02;
        setAway(button, !canPress);
        button.tabIndex = s && s.opened >= 0.02 ? -1 : 0;
        if (canPress) {
          const p = s!.sealOnScreen();
          const r = p.r * st.clientWidth;
          button.style.width = button.style.height = `${(r * 2).toFixed(1)}px`;
          button.style.transform = `translate3d(${(p.x * st.clientWidth - r).toFixed(1)}px, ${(p.y * st.clientHeight - r).toFixed(1)}px, 0)`;
        }
        if (s) setDoorOpen(s.opened >= 0.02);
      },
      onReady: (s) => (scene.current = s as JourneyScene),
      onFail,
    });

    const spot = (e: PointerEvent | MouseEvent): [number, number] => [(e.clientX / st.clientWidth) * 2 - 1, 1 - (e.clientY / st.clientHeight) * 2];
    const free = (e: Event) => scene.current && !(e.target as Element).closest('a, button');
    let grabbed = false;
    let last = 0;
    const onMove = (e: PointerEvent) => {
      const s = scene.current;
      if (grabbed && s) {
        s.pull(e.clientX - last);
        last = e.clientX;
        return;
      }
      const over = free(e) ? (s!.photoAt(...spot(e)) ? 'view' : s!.canTurn(...spot(e)) ? 'drag' : '') : '';
      if (over) st.dataset.cursor = over;
      else delete st.dataset.cursor;
    };
    const onDown = (e: PointerEvent) => {
      if (!free(e) || !scene.current!.take(...spot(e))) return;
      grabbed = true;
      last = e.clientX;
      st.dataset.turned = '';
      if (e.pointerType === 'mouse') e.preventDefault();
    };
    const onUp = () => {
      grabbed = false;
      scene.current?.letGo();
    };
    const onClick = (e: MouseEvent) => {
      const hit = free(e) ? scene.current!.photoAt(...spot(e)) : 0;
      if (hit) setPhoto(hit);
    };
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    st.addEventListener('click', onClick);
    const unfollow = walkWithFocus(el, st, TEMPLE);
    return () => {
      leave();
      unfollow();
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      st.removeEventListener('click', onClick);
    };
  }, [onFail]);

  return (
    <>
      <section ref={root} aria-label="Through the temple: last year, our partners, the venue and the merch" className="voyage voyage--temple" style={{ height: `calc(${TEMPLE.length}svh + 100lvh)` }}>
        <div className="voyage__route">
          <Marker route={TEMPLE} id="showcase" from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} />
          <Marker route={TEMPLE} id="partners" from={AT_PARTNERS} to={AT_PARTNERS_END} />
          <Marker route={TEMPLE} id="venue" from={AT_MAP} to={AT_MAP_END} />
          <Marker route={TEMPLE} id="merch" from={AT_RELIC[0]} to={AT_RELIC[AT_RELIC.length - 1]} />
        </div>

        <div ref={stage} className="voyage__stage">
          <div ref={host} className="world" />
          <div aria-hidden="true" className="voyage__shade" />
          <div className="voyage__words">
            <Caption from={AT_STEPS} className="voyage__text voyage__text--centre">
              <h2 className="section-title">
                The temple <span className="metal-gold">goes deeper</span>
              </h2>
              <p>Those who walked here before you left their story on the walls.</p>
            </Caption>
            <Caption from={AT_SEAL} className="voyage__text voyage__text--centre">
              <h2 className="section-title">{doorOpen ? 'The way is open' : 'Press the seal'}</h2>
              <p>{doorOpen ? 'Scroll to walk in.' : 'Or keep scrolling to walk in.'}</p>
            </Caption>

            {WALK.map((p, i) => (
              <Caption key={p.label} from={AT_PHOTO[i]} className={`voyage__text ${i % 2 ? '' : 'voyage__text--right'}`}>
                <h2 className="section-title">
                  <span className="metal-gold">{p.label}</span>
                </h2>
                <p>{p.note ?? 'LeadCS 12.0'}</p>
              </Caption>
            ))}
            <Caption from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} className="voyage__more">
              <a href="/gallery.html" className="stone-btn">
                See all the photos
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </Caption>

            {/* its words go before the wall slides off a narrow screen */}
            <Caption from={AT_PARTNERS} to={AT_PARTNERS_END - 0.17} className="voyage__text voyage__text--centre voyage__wall">
              <h2 className="section-title">Our partners</h2>
              {PARTNERS.length ? (
                <ul className="voyage__partners">
                  {PARTNERS.map((p) => (
                    <li key={p.name}>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name}</li>
                  ))}
                </ul>
              ) : (
                <>
                  <p>One wall, and a place on it for everyone who helps carry LeadCS 13.0.</p>
                  <BecomePartner />
                </>
              )}
            </Caption>

            <Caption from={AT_MAP} to={AT_MAP_END} className="voyage__text voyage__text--middle">
              <h2 className="section-title">
                The venue will be <span className="metal-gold">revealed soon</span>
              </h2>
              <p>{VENUE.teaser}</p>
              <p className="voyage__dates">{VENUE.dates}</p>
            </Caption>
            {/* gone as soon as the visitor has turned something */}
            <Caption from={AT_MAP} to={AT_MAP_END} className="voyage__spin voyage__spin--map">
              <MoveHorizontal size={24} aria-hidden="true" /> Drag to turn the island
            </Caption>
            <Caption from={AT_RELIC[0]} to={AT_RELIC[AT_RELIC.length - 1]} className="voyage__spin">
              <MoveHorizontal size={24} aria-hidden="true" /> Drag to spin it
            </Caption>

            {MERCH.map((item, i) => (
              <Caption key={item.name} from={AT_RELIC[i]} className={`voyage__text ${i % 2 ? '' : 'voyage__text--right'}`}>
                <h2 className="section-title">
                  <span className="metal-gold">{MERCH_ANNOUNCED ? item.name : item.note}</span>
                </h2>
                {MERCH_ANNOUNCED ? (
                  <a href={PAGES.merch} className="stone-btn">
                    See it in the shop
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                ) : (
                  <p>Coming soon</p>
                )}
              </Caption>
            ))}

            <Caption from={AT_CROWN} to={AT_CROWN_END} className="voyage__text voyage__text--centre">
              <h2 className="section-title">{SITE.tagline}</h2>
              <p>Thirteen pieces, five stones, one crown.</p>
            </Caption>
          </div>

          <button
            ref={seal}
            type="button"
            data-at={AT_SEAL}
            data-away=""
            aria-label="Press the seal to open the temple"
            onClick={() => scene.current?.pressSeal()}
            onPointerEnter={() => scene.current?.setHeat(true)}
            onPointerLeave={() => scene.current?.setHeat(false)}
            onFocus={() => scene.current?.setHeat(true)}
            onBlur={() => scene.current?.setHeat(false)}
            className="voyage__seal"
          />
        </div>
      </section>
      {photo !== null && <Viewer n={photo} onGo={setPhoto} onClose={() => setPhoto(null)} />}
    </>
  );
}
