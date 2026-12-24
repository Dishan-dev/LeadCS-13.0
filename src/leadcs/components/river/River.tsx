import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { AGENDA, SITE } from '../../data';
import { scrollToTarget } from '../../lib/motion';
import { sceneReady } from '../../lib/sceneBus';
import { FACTS, STATEMENT } from '../About';
import AftermovieModal from '../AftermovieModal';
import { Day } from '../Agenda';
import { Caption, EYEBROW, Marker, TITLE, canRun3D, captionsIn, clamp01 } from '../walk';
import { RiverScene } from './RiverScene';
import { AT_ABOUT, AT_DAY, AT_OBELISK, AT_SAIL, AT_SAIL_END, AT_HALL, AT_INSIDE, AT_TITLE, RIVER } from './path';

const LOW = 'bottom-[max(7vh,40px)] left-5 right-5';
const LOWER = `${LOW} md:left-10 md:right-auto md:max-w-[560px]`;

/**
 * The landing scene and the voyage down the Nile: title, About, dates, agenda and aftermovie in one 3D scene.
 * Without WebGL, or when the visitor prefers reduced motion, the painted hero and About section are shown instead.
 */
export default function River({ fallback }: { fallback: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const [enabled, setEnabled] = useState(canRun3D);
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const [film, setFilm] = useState(false);
  const closeFilm = useCallback(() => setFilm(false), []);

  useEffect(() => {
    if (!enabled) return;
    const el = root.current!;
    const st = stage.current!;
    const showCaptions = captionsIn(st);
    let scene: RiverScene | null = null;
    let arrived = false;
    let gone = false;

    const read = () => {
      const r = el.getBoundingClientRect();
      return RIVER.stopAt(clamp01(-r.top / (r.height - st.offsetHeight)));
    };
    const onFrame = (at: number) => {
      showCaptions(at);
      // the temple scene is already in place underneath: dissolve into it
      const gone = clamp01((at - AT_HALL - 0.12) / 0.72);
      st.style.opacity = String(1 - gone * gone * (3 - 2 * gone));
      st.style.visibility = gone === 1 ? 'hidden' : '';
      el.toggleAttribute('data-covers', gone === 0);
      if (el.hasAttribute('data-left') !== gone > 0.6) {
        el.toggleAttribute('data-left', gone > 0.6);
        window.dispatchEvent(new Event('leadcs:surface'));
      }
      const spot = scene?.sailOnScreen();
      const button = play.current!;
      button.style.visibility = spot ? 'visible' : 'hidden';
      if (!spot && canvas.current!.dataset.cursor) {
        delete canvas.current!.dataset.cursor;
        window.dispatchEvent(new Event('leadcs:cursor-reset'));
      }
      if (spot) button.style.transform = `translate3d(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    };

    const viewer = new IntersectionObserver(([entry]) => scene?.setRunning(entry.isIntersecting), { rootMargin: '10% 0px' });
    const build = () => {
      if (scene || gone) return;
      try {
        scene = new RiverScene(canvas.current!, read, onFrame, () => st.style.visibility === 'hidden' && read() >= AT_INSIDE - 0.01);
      } catch {
        return setEnabled(false);
      }
      viewer.observe(el);
      if (arrived) scene.land();
      setReady(true);
    };
    // built while the visitor is still at the gate, after the gate itself has loaded
    let timer = 0;
    void sceneReady.then(() => document.fonts.ready).then(() => (timer = window.setTimeout(build, 900)));

    const onLanded = () => {
      arrived = true;
      setLanded(true);
      build();
      scene?.land();
    };
    window.addEventListener('leadcs:landed', onLanded, { once: true });

    const overSail = (e: PointerEvent | MouseEvent) => !(e.target as Element).closest('a, button') && Boolean(scene?.overSail(e.clientX, e.clientY));
    const onMove = (e: PointerEvent) => {
      if (overSail(e)) canvas.current!.dataset.cursor = 'play';
      else delete canvas.current!.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => overSail(e) && setFilm(true);
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('click', onClick);
    return () => {
      gone = true;
      clearTimeout(timer);
      viewer.disconnect();
      window.removeEventListener('leadcs:landed', onLanded);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('click', onClick);
      scene?.dispose();
    };
  }, [enabled]);

  if (!enabled) return <>{fallback}</>;

  const jump = (target: string) => (e: React.MouseEvent) => {
    if (!target.startsWith('#')) return;
    e.preventDefault();
    scrollToTarget(target);
  };

  return (
    <>
      <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}: down the Nile`} data-covers="" className="river-3d hero-under-prologue pointer-events-none relative z-[1]" style={{ height: `${RIVER.length + 100}svh` }}>
        <Marker id="about" route={RIVER} from={AT_ABOUT} to={AT_SAIL_END} />

        <div ref={stage} className="river-stage pointer-events-auto sticky top-0 h-[100svh] w-full overflow-hidden bg-[#07060b] text-papyrus">
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b0a10]/80 to-transparent" />
          {/* the light at the end of the corridor turns out to be mist on the river */}
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-[#F4E8D2] transition-opacity duration-[2600ms] ease-out ${landed && ready ? 'opacity-0' : ''}`} />

          <div className="pointer-events-none absolute inset-0">
            <Caption from={AT_TITLE} className="inset-x-5 bottom-[max(5vh,20px)] flex flex-col items-center text-center">
              {/* the giant letters say this in 3D; until they are ready, plain text does */}
              <h1 className={ready ? 'sr-only' : 'mb-4 font-display text-[clamp(3rem,8.4vw,7rem)] uppercase leading-none tracking-[0.06em] text-ink [text-shadow:none]'}>
                Lead CS {SITE.edition}
              </h1>
              <p className={`font-monument text-[clamp(1.05rem,2vw,1.7rem)] font-semibold transition-colors duration-[1600ms] ${landed && ready ? 'text-papyrus' : 'text-ink [text-shadow:none]'}`}>{SITE.tagline}</p>
              <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-3">
                <a href={SITE.registerUrl} onClick={jump(SITE.registerUrl)} className="inline-flex h-[52px] items-center rounded-full bg-gold px-9 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-night transition-colors duration-300 [text-shadow:none] hover:bg-papyrus">
                  Register
                </a>
                <a href="#merch" onClick={jump('#merch')} className="inline-flex h-[52px] items-center rounded-full border border-papyrus/60 bg-night/75 px-9 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-papyrus transition-colors duration-300 hover:border-gold hover:text-gold">
                  Merch
                </a>
              </div>
              <p className={`mt-5 text-[14px] [@media(max-height:480px)]:hidden transition-colors duration-[1600ms] ${landed && ready ? 'text-papyrus/85' : 'text-ink/80 [text-shadow:none]'}`}>Scroll to set sail</p>
            </Caption>

            <Caption from={AT_ABOUT} className={`${LOW} md:left-10 md:right-auto md:max-w-[680px]`}>
              <h2 className={TITLE}>One Kingdom, Rising Together</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-papyrus/95 md:text-[18px]">{STATEMENT}</p>
            </Caption>

            {FACTS.map((f, i) => (
              <Caption key={f.label} from={AT_OBELISK[i]} className={LOWER}>
                <p className={EYEBROW}>{f.label}</p>
                <p className={`mt-3 ${TITLE}`}>{f.value}</p>
              </Caption>
            ))}

            {AGENDA.map((d, i) => (
              <Caption key={d.day} from={AT_DAY[i]} className={`${LOW} md:w-[460px] ${i ? 'md:left-auto md:right-16' : 'md:left-10 md:right-auto'}`}>
                <Day day={d} />
              </Caption>
            ))}

            <Caption from={AT_SAIL} to={AT_SAIL_END} className={LOWER}>
              <h2 className="font-display text-[clamp(1.8rem,4vw,3.4rem)] uppercase leading-none tracking-[0.04em]">LeadCS 12.0 aftermovie</h2>
              <p className="mt-3 text-[15px] text-papyrus/90">Press play on the sail to watch last year.</p>
            </Caption>
          </div>

          <button
            ref={play}
            type="button"
            onClick={() => setFilm(true)}
            aria-label="Play the LeadCS 12.0 aftermovie"
            className="invisible absolute left-0 top-0 grid h-[72px] w-[72px] place-items-center rounded-full bg-gold text-night shadow-[0_8px_30px_rgba(0,0,0,0.5)] transition-colors duration-300 hover:bg-papyrus"
          >
            <Play size={28} fill="currentColor" aria-hidden="true" className="translate-x-0.5" />
          </button>

        </div>
      </section>
      <AftermovieModal open={film} onClose={closeFilm} />
    </>
  );
}
