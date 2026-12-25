import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarPlus, Play } from 'lucide-react';
import { AGENDA, HIGHLIGHTS, PAGES, SITE } from '../../data';
import { setAway } from '../../lib/motion';
import { FACTS, STATEMENT, WELCOME } from '../About';
import AftermovieModal from '../AftermovieModal';
import GoldButton from '../GoldButton';
import { pluck, prepareRiverSound, setRiver } from '../../lib/riverSound';
import { clamp01, joinWorld, rushWorld } from '../world/can';
import { Caption, Marker, captionsIn, walkWithFocus } from '../world/route';
import type { RiverScene } from './RiverScene';
import { AT_ABOUT, AT_DAY, AT_GAP, AT_GATE, AT_OBELISK, AT_MAP, AT_TITLE, AT_VEIL, AT_VEIL_END, RIVER } from './path';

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

/** The CSS transform that lays a box of w by h pixels onto four corners (x, y, from the top left, clockwise), in perspective. */
function layOn(w: number, h: number, [x0, y0, x1, y1, x2, y2, x3, y3]: number[]) {
  const [dx1, dx2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [dy1, dy2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const k = (dx1 * sy - sx * dy1) / det;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((n) => n.toFixed(7)).join()})`;
}

/** The landing scene and the voyage down the Nile: title, About, dates, the clock, what is waiting and the aftermovie, in one 3D scene. */
export default function River({ onFail }: { onFail: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const laid = useRef<(HTMLDivElement | null)[]>([]);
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
      ease: 0.006,
      locate: (vh) => {
        const r = el.getBoundingClientRect();
        return { on: arrived && r.bottom > vh * 0.999, at: RIVER.stopAt(clamp01(-r.top / (r.height - st.offsetHeight))) };
      },
      onFrame: (at) => {
        showCaptions(at);
        const hall = clamp01((at - AT_GATE) / 0.8);
        setRiver('river', 1 - 0.38 * hall, hall);
        // the two buttons lie on the map, in its perspective
        const lying = scene?.buttons();
        laid.current.forEach((b, i) => {
          if (!b) return;
          setAway(b, !lying);
          if (!lying) return;
          b.style.opacity = lying.seen.toFixed(3);
          b.style.transform = layOn(b.offsetWidth, b.offsetHeight, lying.corners[i].map((c, k) => c * (k % 2 ? st.clientHeight : st.clientWidth)));
        });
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
    /** The great letters answer a hand with light, and with a note when the sound is on. */
    const onTouch = (e: PointerEvent) => {
      const n = scene?.touch((e.clientX / st.clientWidth) * 2 - 1, 1 - (e.clientY / st.clientHeight) * 2) ?? -1;
      if (n >= 0) pluck(n);
    };
    const onMove = (e: PointerEvent) => {
      onTouch(e);
      if (overVeil(e)) st.dataset.cursor = 'play';
      else delete st.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => overVeil(e) && setFilm(true);
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('pointerdown', onTouch, { passive: true });
    st.addEventListener('click', onClick);
    const unfollow = walkWithFocus(el, st, RIVER);
    return () => {
      leave();
      unfollow();
      window.removeEventListener('leadcs:landed', onLanded);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('pointerdown', onTouch);
      st.removeEventListener('click', onClick);
    };
  }, [onFail]);

  return (
    <>
      <section ref={root} aria-label={`${SITE.name} ${SITE.edition}: down the Nile`} className="voyage hero-under-prologue" style={{ height: `calc(${RIVER.length}svh + 100lvh)` }}>
        <Marker id="home" route={RIVER} from={AT_MAP} to={AT_GAP} />
        <Marker id="about" route={RIVER} from={AT_ABOUT} to={AT_VEIL_END} />

        <div ref={stage} className="voyage__stage">
          <div ref={host} className="world" />
          <div aria-hidden="true" className="voyage__shade" />
          {/* the light at the end of the corridor turns out to be mist on the river */}
          <div role="status" className="voyage__mist" data-lifted={landed && ready ? '' : undefined}>
            {landed && !ready && <p>The sun is rising</p>}
          </div>

          <div className="voyage__words">
            <Caption from={AT_MAP} className="voyage__title">
              {/* the map says this, and then the giant letters */}
              <h1 className="sr-only">Lead CS {SITE.edition}</h1>
              <p className="hero-tagline">{SITE.tagline}</p>
              <p className="voyage__what">The two-day leadership conference of {SITE.org}</p>
              <p className="voyage__cue">
                <span className="voyage__short">Leadership conference · </span>
                {SITE.dates} · Scroll to look up</p>
            </Caption>
            <Caption from={AT_TITLE} className="voyage__title voyage__title--sail">
              <p className="voyage__cue">Scroll to set sail</p>
            </Caption>

            <Caption from={AT_ABOUT} className="voyage__text voyage__text--wide">
              <h2 className="section-title">
                One kingdom, <span className="metal-gold">rising together</span>
              </h2>
              <p>
                {STATEMENT} {WELCOME}
              </p>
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
              <a href="/leadcs-13.ics" download className="stone-btn">
                <CalendarPlus size={18} aria-hidden="true" />
                Put it in my calendar
              </a>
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
              <p>Press the sun to watch the aftermovie, or sail on through the veil.</p>
            </Caption>
          </div>

          <div ref={(b) => void (laid.current[0] = b)} data-away="" className="voyage__laid">
            <GoldButton href={SITE.registerUrl} data-at={AT_MAP}>Register now</GoldButton>
          </div>
          <div ref={(b) => void (laid.current[1] = b)} data-away="" className="voyage__laid voyage__laid--merch">
            <a href={PAGES.merch} data-at={AT_MAP} className="hero-onyx">
              <span aria-hidden="true" className="hero-onyx__rim" />
              <span aria-hidden="true" className="hero-onyx__body" />
              <span className="hero-onyx__label">Merch</span>
            </a>
          </div>

          <button ref={play} type="button" data-at={AT_VEIL} data-away="" onClick={() => setFilm(true)} aria-label="Play the LeadCS 12.0 aftermovie" className="voyage__play sun-seal">
            <Play size={28} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      </section>
      <AftermovieModal open={film} onClose={closeFilm} />
    </>
  );
}
