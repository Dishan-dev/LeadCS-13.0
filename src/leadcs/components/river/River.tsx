import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import { AGENDA, HIGHLIGHTS, PAGES, SITE } from '../../data';
import { setInside } from '../../lib/darkness';
import { setAway } from '../../lib/motion';
import { FACTS, STATEMENT, WELCOME } from '../About';
import AftermovieModal from '../AftermovieModal';
import CalendarButton from '../CalendarButton';
import GoldButton, { GoldFace } from '../GoldButton';
import { prepareRiverSound, setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld, rushWorld } from '../world/can';
import { Caption, Marker, captionsIn, walkWithFocus } from '../world/route';
import type { RiverScene } from './RiverScene';
import { AT_ABOUT, AT_DAY, AT_GATE, AT_MAP, AT_OBELISK, AT_VEIL, AT_VEIL_END, RIVER } from './path';

/** One day's agenda once it is known, and until then a line of text. */
function Sessions({ of: day, children }: { of: (typeof AGENDA)[number]; children: ReactNode }) {
  if (!day.sessions.length) return <p>{children}</p>;
  return (
    <ul aria-label={day.day} className="voyage__sessions">
      {day.sessions.map((s) => (
        <li key={s.time + s.title}>
          <span>{s.time}</span> {s.title}
        </li>
      ))}
    </ul>
  );
}

/** The landing scene and the voyage down the Nile: the map, About, dates, the clock, what is waiting and the aftermovie, in one 3D scene. */
export default function River({ onFail }: { onFail: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const [film, setFilm] = useState(false);
  const closeFilm = useCallback(() => setFilm(false), []);

  useEffect(() => {
    const el = root.current!;
    const st = stage.current!;
    const showCaptions = captionsIn(st);
    let scene: RiverScene | null = null;
    let arrived = false;
    const leave = joinWorld({
      name: 'river',
      order: 0,
      host: host.current!,
      make: () => import('./RiverScene').then((m) => m.RiverScene),
      packs: ['nature', 'letters', 'bastet', 'hands'],
      ease: 0.006,
      locate: (vh) => {
        const r = el.getBoundingClientRect();
        return { on: arrived && r.bottom > vh * 0.999, at: RIVER.stopAt(clamp01(-r.top / (r.height - st.offsetHeight))) };
      },
      onFrame: (at) => {
        showCaptions(at);
        // words lie on it later; the map must not go dark
        shade.current!.style.opacity = (0.3 + 0.7 * clamp01(at * 1.6)).toFixed(2);
        const hall = clamp01((at - AT_GATE) / 0.8);
        setRiver('river', 1 - 0.38 * hall, hall);
        setInside(hall > 0.3);
        const spot = scene?.veilOnScreen();
        const button = play.current!;
        setAway(button, !spot);
        if (spot) button.style.transform = `translate3d(${(spot.x * st.clientWidth).toFixed(1)}px, ${(spot.y * st.clientHeight).toFixed(1)}px, 0) translate(-50%, -50%)`;
      },
      onAway: () => {
        setRiver('river', 0);
        showCaptions(-9);
        setAway(play.current, true);
      },
      onReady: (s) => {
        prepareRiverSound();
        scene = s as RiverScene;
        if (arrived) scene.land();
        setReady(true);
      },
      onFail,
    });

    const onLanded = () => {
      arrived = true;
      setLanded(true);
      rushWorld();
      scene?.land();
    };
    // the intro says so only once; a river that is put together again later must not wait for it
    if (document.documentElement.dataset.arrived !== undefined) onLanded();
    else window.addEventListener('leadcs:landed', onLanded, { once: true });

    const overVeil = (e: PointerEvent | MouseEvent) =>
      !(e.target as Element).closest('a, button') && Boolean(scene?.overVeil((e.clientX / st.clientWidth) * 2 - 1, 1 - (e.clientY / st.clientHeight) * 2));
    const onMove = (e: PointerEvent) => {
      if (overVeil(e)) st.dataset.cursor = 'link';
      else delete st.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => overVeil(e) && setFilm(true);
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('click', onClick);
    const unfollow = walkWithFocus(el, st, RIVER);
    return () => {
      leave();
      unfollow();
      window.removeEventListener('leadcs:landed', onLanded);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('click', onClick);
    };
  }, [onFail]);

  return (
    <>
      <section ref={root} aria-label={`${SITE.name} ${SITE.edition}: down the Nile`} className="voyage hero-under-prologue" style={{ height: `calc(${RIVER.length}svh + 100lvh)` }}>
        <Marker id="home" route={RIVER} from={AT_MAP} to={AT_MAP + 0.4} />
        <Marker id="about" route={RIVER} from={AT_ABOUT} to={AT_VEIL_END} />

        <div ref={stage} className="voyage__stage">
          <div ref={host} className="world" />
          <div ref={shade} aria-hidden="true" className="voyage__shade" />
          {/* the light at the end of the corridor turns out to be mist on the river */}
          <div role="status" className="voyage__mist" data-lifted={landed && ready ? '' : undefined}>
            {landed && !ready && <p>The sun is rising</p>}
          </div>

          <div className="voyage__words">
            <Caption from={AT_MAP} className="opening">
              <h1 className="opening__name">
                <span className="sr-only">Lead CS {SITE.edition}</span>
              </h1>
              <p className="opening__tagline">{SITE.tagline}</p>
              <p className="opening__dates">13&ndash;14 February 2027</p>
              <p className="sr-only">The two-day leadership conference of {SITE.org}.</p>
              <div className="opening__action">
                <GoldButton href={SITE.registerUrl} data-at={AT_MAP}>Register now</GoldButton>
              </div>
              <p className="opening__cue">
                Scroll to set sail
                <ChevronDown size={20} aria-hidden="true" />
              </p>
            </Caption>

            <Caption from={AT_ABOUT} className="voyage__text voyage__text--wide">
              <h2 className="section-title">
                One kingdom, <span className="metal-gold">rising together</span>
              </h2>
              <p>
                {STATEMENT} {WELCOME}
              </p>
              <a href={PAGES.about} data-at={AT_ABOUT} className="stone-btn">
                More about LeadCS
              </a>
            </Caption>

            {/* the monuments show these in gold; here they are for screen readers and search engines */}
            {FACTS.map((f, i) => (
              <Caption key={f.value} from={AT_OBELISK[i]} className="sr-only">
                {f.label}: {f.value}
              </Caption>
            ))}

            {/* beside the running clock */}
            <Caption from={AT_DAY[0]} className="voyage__text">
              <h2 className="section-title">
                Save <span className="metal-gold">the dates</span>
              </h2>
              <Sessions of={AGENDA[0]}>February 13 &amp; 14, with check-in at 8:00 AM.</Sessions>
              <CalendarButton />
            </Caption>
            {/* beside the board with what is waiting */}
            <Caption from={AT_DAY[1]} className="voyage__text voyage__text--right">
              <h2 className="section-title">
                What is <span className="metal-gold">waiting</span>
              </h2>
              <p className="sr-only">{HIGHLIGHTS.join(', ')}.</p>
              <Sessions of={AGENDA[1]}>Bring swimwear for the games and an outfit for the party. Your stay and meals are covered.</Sessions>
            </Caption>

            <Caption from={AT_VEIL} to={AT_VEIL_END - 0.3} className="voyage__veil">
              <h2 className="section-title">
                Remember <span className="metal-gold">LeadCS 12.0</span>
              </h2>
              <p>Watch the aftermovie, or keep scrolling.</p>
            </Caption>
          </div>

          <button ref={play} type="button" data-at={AT_VEIL} data-away="" onClick={() => setFilm(true)} aria-label="Play the LeadCS 12.0 aftermovie" className="voyage__play hero-gold">
            <GoldFace>
              <Play size={30} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
            </GoldFace>
          </button>
        </div>
      </section>
      <AftermovieModal open={film} onClose={closeFilm} />
    </>
  );
}
