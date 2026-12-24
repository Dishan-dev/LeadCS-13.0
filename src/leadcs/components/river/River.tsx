import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { AGENDA, SITE } from '../../data';
import { scrollToTarget } from '../../lib/motion';
import { fontsReady, report, turn } from '../../lib/graphics';
import { prepareRiverSound, setRiver } from '../../lib/riverSound';
import { FACTS, STATEMENT } from '../About';
import AftermovieModal from '../AftermovieModal';
import { Day } from '../Agenda';
import { Caption, EYEBROW, Marker, TITLE, canRun3D, captionsIn, clamp01, dissolver, stillFading, viewHeight, watchScreen } from '../walk';
import { RiverScene } from './RiverScene';
import { AT_ABOUT, AT_DAY, AT_OBELISK, AT_VEIL, AT_VEIL_END, AT_GATE, AT_HALL, AT_INSIDE, AT_TITLE, RIVER } from './path';

const LOW = 'bottom-[max(7vh,40px)] left-5 right-5 short:bottom-5';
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
    const dissolve = dissolver(el, st);
    const fade = (stop: number) => clamp01((stop - AT_HALL - 0.12) / 0.72);
    let onScreen = false;
    let shown = 0;
    // on the way back up this has to cover the temple in the same frame as the scroll
    const cover = () => scene && dissolve(fade(shown), fade(read()));
    window.addEventListener('scroll', cover, { passive: true });
    let scene: RiverScene | null = null;
    let arrived = false;
    let gone = false;

    const read = () => {
      const r = el.getBoundingClientRect();
      return RIVER.stopAt(clamp01(-r.top / (r.height - viewHeight(st))));
    };
    const onFrame = (at: number) => {
      showCaptions(at);
      // the temple scene is already in place underneath: dissolve into it
      shown = at;
      const gone = dissolve(fade(at), fade(read()));
      if (gone === 1 && !onScreen) scene?.setRunning(false);
      el.toggleAttribute('data-covers', gone === 0);
      const hall = clamp01((at - AT_GATE) / 0.8);
      setRiver('river', arrived && gone < 1 ? 1 - 0.38 * hall : 0, hall);
      if (el.hasAttribute('data-left') !== gone > 0.6) {
        el.toggleAttribute('data-left', gone > 0.6);
        window.dispatchEvent(new Event('leadcs:surface'));
      }
      const spot = scene?.veilOnScreen();
      const button = play.current!;
      button.style.visibility = spot ? 'visible' : 'hidden';
      if (!spot && canvas.current!.dataset.cursor) {
        delete canvas.current!.dataset.cursor;
        window.dispatchEvent(new Event('leadcs:cursor-reset'));
      }
      if (spot) button.style.transform = `translate3d(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    };

    const viewer = watchScreen((visible) => {
      onScreen = visible;
      // it already lies under the end of the intro, but only draws once that begins to fade
      scene?.setRunning(arrived && (visible || stillFading(el, st)));
      if (!visible) setRiver('river', 0);
    }, '10% 0px');
    const build = () => {
      if (scene || gone) return;
      try {
        scene = new RiverScene(canvas.current!, read, onFrame, () => st.style.visibility === 'hidden' && read() >= AT_INSIDE - 0.01, (n) => report('river', n * 0.98));
      } catch {
        report('river', 1);
        return setEnabled(false);
      }
      viewer.observe(el);
      void scene.prepared.then(() => {
        if (gone) return;
        prepareRiverSound();
        if (arrived) scene?.land();
        setReady(true);
        report('river', 1);
      });
    };
    void Promise.all([turn('river'), fontsReady]).then(build);

    const onLanded = () => {
      arrived = true;
      setLanded(true);
      scene?.land();
      scene?.setRunning(onScreen);
    };
    window.addEventListener('leadcs:landed', onLanded, { once: true });

    const overVeil = (e: PointerEvent | MouseEvent) => !(e.target as Element).closest('a, button') && Boolean(scene?.overVeil(e.clientX, e.clientY));
    const onMove = (e: PointerEvent) => {
      if (overVeil(e)) canvas.current!.dataset.cursor = 'play';
      else delete canvas.current!.dataset.cursor;
    };
    const onClick = (e: MouseEvent) => {
      if (!overVeil(e)) return;
      delete canvas.current!.dataset.cursor;
      window.dispatchEvent(new Event('leadcs:cursor-reset'));
      setFilm(true);
    };
    st.addEventListener('pointermove', onMove, { passive: true });
    st.addEventListener('click', onClick);
    return () => {
      gone = true;
      window.removeEventListener('scroll', cover);
      setRiver('river', 0);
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
      <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}: down the Nile`} data-covers="" className="river-3d hero-under-prologue pointer-events-none relative z-[2]" style={{ height: `${RIVER.length + 100}svh` }}>
        <Marker id="about" route={RIVER} from={AT_ABOUT} to={AT_VEIL_END} />

        {/* longer than the section, so the stage stays pinned while it finishes dissolving after a fast scroll */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%+200svh)]">
        <div ref={stage} className="river-stage pointer-events-auto sticky top-0 h-[100lvh] w-full overflow-hidden bg-[#07060b] text-papyrus">
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b0a10]/80 to-transparent max-md:h-[62%] max-md:from-[#0b0a10]/90 max-md:via-[#0b0a10]/55 short:h-[78%]" />
          {/* the light at the end of the corridor turns out to be mist on the river */}
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-[#F4E8D2] transition-opacity duration-[2600ms] ease-out ${landed && ready ? 'opacity-0' : ''}`} />

          <div data-view className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]">
            <Caption from={AT_TITLE} className="inset-x-5 bottom-[max(5vh,20px)] flex flex-col items-center text-center">
              {/* the giant letters say this in 3D; until they are ready, plain text does */}
              <h1 className={ready ? 'sr-only' : 'mb-4 font-display text-[clamp(3rem,8.4vw,7rem)] uppercase leading-none tracking-[0.06em] text-ink [text-shadow:none]'}>
                Lead CS {SITE.edition}
              </h1>
              <p className={`font-monument text-[clamp(1.05rem,2vw,1.7rem)] font-semibold transition-colors duration-[1600ms] ${landed && ready ? 'text-papyrus' : 'text-ink [text-shadow:none]'}`}>{SITE.tagline}</p>
              <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-3 max-[359px]:gap-2 short:mt-3">
                <a href={SITE.registerUrl} target={SITE.registerUrl.startsWith('#') ? undefined : '_blank'} rel="noreferrer" onClick={jump(SITE.registerUrl)} className="inline-flex h-[52px] items-center rounded-full bg-gold px-9 max-[359px]:px-5 short:h-11 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-night transition-colors duration-300 [text-shadow:none] hover:bg-papyrus">
                  Register
                </a>
                <a href="#merch" onClick={jump('#merch')} className="inline-flex h-[52px] items-center rounded-full border border-papyrus/60 bg-night/75 px-9 max-[359px]:px-5 short:h-11 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-papyrus transition-colors duration-300 hover:border-gold hover:text-gold">
                  Merch
                </a>
              </div>
              <p className={`mt-5 text-[14px] [@media(max-height:600px)]:hidden transition-colors duration-[1600ms] ${landed && ready ? 'text-papyrus/85' : 'text-ink/80 [text-shadow:none]'}`}>Scroll to set sail</p>
            </Caption>

            <Caption from={AT_ABOUT} className={`${LOW} md:left-10 md:right-auto md:max-w-[680px]`}>
              <h2 className={TITLE}>One Kingdom, Rising Together</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-papyrus/95 max-[359px]:text-[15px] max-[359px]:leading-normal md:text-[18px] short:mt-2 short:text-[15px] short:leading-normal">{STATEMENT}</p>
            </Caption>

            {/* the monuments show these in gold; here they are for screen readers and search engines */}
            {FACTS.map((f, i) => (
              <Caption key={f.label} from={AT_OBELISK[i]} className="sr-only">
                {f.label}: {f.value}
              </Caption>
            ))}

            {AGENDA.map((d, i) => (
              <Caption key={d.day} from={AT_DAY[i]} className={`${LOW} md:w-[460px] ${i ? 'md:left-auto md:right-16' : 'md:left-10 md:right-auto'}`}>
                <Day day={d} />
              </Caption>
            ))}

            <Caption from={AT_VEIL} to={AT_VEIL_END - 0.3} className="inset-x-5 bottom-[max(6vh,34px)] text-center short:bottom-4">
              <h2 className="font-display text-[clamp(1.7rem,3.6vw,3rem)] uppercase leading-none tracking-[0.04em]">Remember LeadCS 12.0</h2>
              <p className="mt-3 text-[15px] text-papyrus/90">Press the sun to watch the aftermovie, or sail on through the veil.</p>
            </Caption>
          </div>

          <button
            ref={play}
            type="button"
            onClick={() => setFilm(true)}
            aria-label="Play the LeadCS 12.0 aftermovie"
            className="sun-seal invisible absolute left-0 top-0 grid h-[60px] w-[60px] place-items-center rounded-full text-night md:h-[76px] md:w-[76px]"
          >
            <Play size={26} fill="currentColor" aria-hidden="true" className="translate-x-0.5" />
          </button>

        </div>
        </div>
      </section>
      <AftermovieModal open={film} onClose={closeFilm} />
    </>
  );
}
