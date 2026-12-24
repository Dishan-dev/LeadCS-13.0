import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { MERCH, PARTNERS, SITE, VENUE } from '../../data';
import Viewer from '../gallery/Viewer';
import { setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld } from '../world/can';
import { Caption, Marker, captionsIn } from '../world/route';
import type { JourneyScene } from './JourneyScene';
import { AT_CROWN, AT_CROWN_END, AT_MAP, AT_MAP_END, AT_PARTNERS, AT_PHOTO, AT_RELIC, AT_SEAL, AT_STEPS, TEMPLE, WALK } from './path';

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
      onAway: () => setRiver('temple', 0),
      onFrame: (at) => {
        showCaptions(at);
        setRiver('temple', 0.62 * clamp01((AT_SEAL + 0.4 - at) / 0.9), 1);
        const s = scene.current;
        const button = seal.current!;
        // keep the button exactly over the carved seal
        const canPress = Boolean(s) && Math.abs(at - AT_SEAL) < 0.42 && s!.opened < 0.02;
        button.style.visibility = canPress ? 'visible' : 'hidden';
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
      const over = free(e) ? (s!.photoAt(...spot(e)) >= 0 ? 'view' : s!.canTurn(...spot(e)) ? 'drag' : '') : '';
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
      const hit = free(e) ? scene.current!.photoAt(...spot(e)) : -1;
      if (hit >= 0) setPhoto(WALK[hit].n);
    };
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    st.addEventListener('click', onClick);
    return () => {
      leave();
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
          <Marker route={TEMPLE} id="partners" from={AT_PARTNERS[0]} to={AT_PARTNERS[AT_PARTNERS.length - 1]} />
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
                <p>LeadCS 12.0</p>
              </Caption>
            ))}
            <Caption from={AT_PHOTO[0]} to={AT_PHOTO[AT_PHOTO.length - 1]} className="voyage__more">
              <a href="/gallery.html" className="stone-btn">
                See all the photos
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </Caption>

            <Caption from={AT_PARTNERS[0]} to={AT_PARTNERS[AT_PARTNERS.length - 1]} className="voyage__text voyage__text--centre">
              <h2 className="section-title">Our partners</h2>
              {PARTNERS.length ? (
                <ul className="voyage__partners">
                  {PARTNERS.map((p) => (
                    <li key={p.name}>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name}</li>
                  ))}
                </ul>
              ) : (
                <p>Every partner will have a column carved for them here.</p>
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
                  <span className="metal-gold">{item.name}</span>
                </h2>
                <p>{item.note}. Sample design, the final pieces land here before pre-orders open.</p>
              </Caption>
            ))}

            <Caption from={AT_CROWN} to={AT_CROWN_END} className="voyage__text voyage__text--centre">
              <h2 className="section-title">{SITE.tagline}</h2>
              <p>Thirteen pieces, one crown.</p>
            </Caption>
          </div>

          <button
            ref={seal}
            type="button"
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
