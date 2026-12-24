import { useCallback, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { AGENDA, SITE } from '../../data';
import { scrollToTarget } from '../../lib/motion';
import { FACTS, STATEMENT } from '../About';
import AftermovieModal from '../AftermovieModal';
import GoldButton from '../GoldButton';
import { clamp01, joinWorld, rushWorld } from '../world/can';
import { Caption, Marker, captionsIn } from '../world/route';
import type { RiverScene } from './RiverScene';
import { AT_ABOUT, AT_DAY, AT_GAP, AT_OBELISK, AT_SAIL, AT_SAIL_END, AT_TITLE, RIVER } from './path';

/** The landing scene and the voyage down the Nile: title, About, dates, the two days and the aftermovie, in one 3D scene. */
export default function River({ onFail }: { onFail: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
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
        const spot = scene?.sailOnScreen();
        const button = play.current!;
        button.style.visibility = spot ? 'visible' : 'hidden';
        if (spot) button.style.transform = `translate3d(${(spot.x * st.clientWidth).toFixed(1)}px, ${(spot.y * st.clientHeight).toFixed(1)}px, 0) translate(-50%, -50%)`;
      },
      onReady: (s) => {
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
    window.addEventListener('leadcs:landed', onLanded, { once: true });

    const overSail = (e: PointerEvent | MouseEvent) =>
      !(e.target as Element).closest('a, button') && Boolean(scene?.overSail((e.clientX / st.clientWidth) * 2 - 1, 1 - (e.clientY / st.clientHeight) * 2));
    const onMove = (e: PointerEvent) => {
      if (overSail(e)) st.dataset.cursor = 'play';
      else delete st.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => overSail(e) && setFilm(true);
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('click', onClick);
    return () => {
      leave();
      window.removeEventListener('leadcs:landed', onLanded);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('click', onClick);
    };
  }, [onFail]);

  const jump = (target: string) => (e: React.MouseEvent) => {
    if (!target.startsWith('#')) return;
    e.preventDefault();
    scrollToTarget(target);
  };

  return (
    <>
      <section ref={root} aria-label={`${SITE.name} ${SITE.edition}: down the Nile`} className="voyage hero-under-prologue" style={{ height: `${RIVER.length + 100}svh` }}>
        <Marker id="home" route={RIVER} from={AT_TITLE} to={AT_GAP} />
        <Marker id="about" route={RIVER} from={AT_ABOUT} to={AT_SAIL_END} />

        <div ref={stage} className="voyage__stage">
          <div ref={host} className="world" />
          <div aria-hidden="true" className="voyage__shade" />
          {/* the light at the end of the corridor turns out to be mist on the river */}
          <div role="status" className="voyage__mist" data-lifted={landed && ready ? '' : undefined}>
            {landed && !ready && <p>The sun is rising</p>}
          </div>

          <div className="voyage__words">
            <Caption from={AT_TITLE} className="voyage__title">
              {/* the giant letters say this in 3D */}
              <h1 className="sr-only">Lead CS {SITE.edition}</h1>
              <p className="hero-tagline">{SITE.tagline}</p>
              <div className="hero-actions">
                <GoldButton href={SITE.registerUrl} onClick={jump(SITE.registerUrl)}>
                  Register now
                </GoldButton>
                <a href="#merch" onClick={jump('#merch')} className="hero-onyx">
                  <span aria-hidden="true" className="hero-onyx__rim" />
                  <span aria-hidden="true" className="hero-onyx__body" />
                  <span className="hero-onyx__label">Merch</span>
                </a>
              </div>
              <p className="voyage__cue">Scroll to set sail</p>
            </Caption>

            <Caption from={AT_ABOUT} className="voyage__text voyage__text--wide">
              <h2 className="section-title">
                One kingdom, <span className="metal-gold">rising together</span>
              </h2>
              <p>{STATEMENT}</p>
            </Caption>

            {FACTS.map((f, i) => (
              <Caption key={f.value} from={AT_OBELISK[i]} className="voyage__text">
                <p className="section-title">
                  <span className="metal-gold">{f.value}</span>
                </p>
                <p>{f.label}</p>
              </Caption>
            ))}

            {AGENDA.map((d, i) => (
              <Caption key={d.day} from={AT_DAY[i]} className={`voyage__text ${i ? 'voyage__text--right' : ''}`}>
                <h2 className="section-title">
                  {d.day} <span className="metal-gold">{d.date}</span>
                </h2>
                {d.sessions.length ? (
                  <ul className="voyage__sessions">
                    {d.sessions.map((s) => (
                      <li key={s.time + s.title}>
                        <span>{s.time}</span> {s.title}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>The agenda and the speakers will be revealed soon.</p>
                )}
              </Caption>
            ))}

            <Caption from={AT_SAIL} to={AT_SAIL_END} className="voyage__text voyage__text--right">
              <h2 className="section-title">
                Last year, <span className="metal-gold">this was us</span>
              </h2>
              <button type="button" className="stone-btn" onClick={() => setFilm(true)}>
                <Play size={18} fill="currentColor" aria-hidden="true" />
                Watch the film
              </button>
            </Caption>
          </div>

          <button ref={play} type="button" tabIndex={-1} onClick={() => setFilm(true)} aria-label="Play the LeadCS 12.0 aftermovie" className="voyage__play">
            <Play size={28} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      </section>
      <AftermovieModal open={film} onClose={closeFilm} />
    </>
  );
}
