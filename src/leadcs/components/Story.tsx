import { useEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ABOUT, MANAGERS, OCP, OC_TEAMS, SITE } from '../data';
import { fullSrc, thumbSrc } from '../gallery';
import { useStage } from '../hooks/useStage';
import { setInside } from '../lib/darkness';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';
import { STATEMENT } from './About';
import CalendarButton from './CalendarButton';
import GoldButton from './GoldButton';
import Inscription from './intro/Inscription';
import Portrait from './Portrait';
import { canRun3D, clamp01 } from './world/can';

const CREW = 1 + OC_TEAMS.reduce((n, t) => n + t.vps.length + t.members.length, 0);

/** The golden queen in her hall, told how far the visitor has come: she turns to profile first, then the camera rises past her. */
const hall = async (canvas: HTMLCanvasElement, onReady: () => void) => {
  if (!canRun3D()) return { progress: 0, dispose() {} }; // her still picture stays
  const { StatueStage } = await import('./stage/StatueStage');
  const stage = new StatueStage(canvas, onReady);
  return {
    get progress() {
      return stage.progress;
    },
    set progress(p: number) {
      stage.progress = clamp01(p / 0.32);
      stage.about = clamp01((p - 0.32) / 0.5);
    },
    dispose: () => stage.dispose(),
  };
};

/**
 * Everything about the conference. It is told in the hall of the golden queen; then the visitor walks through the two
 * days, each one a doorway rimmed with light that opens until its photo fills the screen; and what to bring is carved
 * in stone before a painted wall that the torch lights.
 */
export default function Story() {
  const root = useRef<HTMLDivElement>(null);
  const throne = useRef<HTMLDivElement>(null);
  useStage(throne, hall, (r, vh) => -r.top / Math.max(1, r.height - vh));

  useEffect(() => {
    const el = root.current!;
    const queen = throne.current!;
    const title = el.querySelector<HTMLElement>('.throne__title')!;
    const wall = el.querySelector<HTMLElement>('.ready')!;
    const words = el.querySelector<HTMLElement>('.throne__tagline')!;
    const arrive = window.setTimeout(() => words.classList.add('is-read'), prefersReducedMotion() ? 0 : 900);
    if (prefersReducedMotion()) return () => window.clearTimeout(arrive);

    const lit = el.querySelector<HTMLElement>('.wall__lit')!;
    const walk = el.querySelector<HTMLElement>('.days')!;
    const doors = Array.from(el.querySelectorAll<HTMLElement>('.day'));
    const [rim, note] = ['.days__rim', '.days__note'].map((c) => el.querySelector<HTMLElement>(c)!);
    const slabs = Array.from(el.querySelectorAll<HTMLElement>('.slab'));
    const hand = isFinePointer();
    const mouse = { x: 0.68, y: 0.42 };
    const at = { ...mouse };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth;
      mouse.y = e.clientY / window.innerHeight;
    };
    if (hand) window.addEventListener('pointermove', onMove, { passive: true });

    let shown = -2; // -1: between two doors
    let was = -9;
    const tick = (t: number, ms: number) => {
      const vh = window.innerHeight;
      const [q, r, top] = [queen, walk, wall].map((e) => e.getBoundingClientRect());
      // the first door opens in the hall itself, which stands still behind it for so long (see .days)
      const lead = vh * 0.8;
      const atWall = top.top < vh * 0.6 && top.bottom > vh * 0.4;
      setInside(-r.top < lead * 0.6 || atWall);
      if (q.bottom > 0) {
        const out = clamp01(-q.top / (vh * 0.6));
        title.style.opacity = (1 - out).toFixed(3);
        title.style.transform = `translate3d(0, ${(-out * 60).toFixed(1)}px, 0)`;
      }
      if (top.top < vh && top.bottom > 0) {
        // without a pointer someone else carries the torch along the wall
        if (!hand) [mouse.x, mouse.y] = [0.5 + 0.4 * Math.sin(t * 0.42), 0.45 + 0.3 * Math.sin(t * 0.67)];
        const k = Math.min(1, ms / 140);
        at.x += (mouse.x - at.x) * k;
        at.y += (mouse.y - at.y) * k;
        const [x, y] = [at.x * top.width, at.y * vh];
        lit.style.setProperty('--x', `${x.toFixed(1)}px`);
        lit.style.setProperty('--y', `${(y - top.top).toFixed(1)}px`);
        lit.style.opacity = (0.92 + 0.05 * Math.sin(t * 7.1) * Math.sin(t * 3.3)).toFixed(3);
        // the slabs lean toward the torch, and its light slides over them
        const boxes = slabs.map((e) => e.parentElement!.getBoundingClientRect());
        slabs.forEach((e, n) => {
          const b = boxes[n];
          const [dx, dy] = [(x - b.left) / b.width, (y - b.top) / b.height];
          e.style.setProperty('--lx', `${(dx * 100).toFixed(1)}%`);
          e.style.setProperty('--ly', `${(dy * 100).toFixed(1)}%`);
          if (hand) e.style.transform = `rotateX(${(Math.max(-1, Math.min(1, 0.5 - dy)) * 7).toFixed(2)}deg) rotateY(${(Math.max(-1, Math.min(1, dx - 0.5)) * 8).toFixed(2)}deg)`;
        });
      }

      if (r.top > vh || r.bottom < 0) return;
      const p = -r.top < lead ? (clamp01(-r.top / lead) - 1) * 0.62 : clamp01((-r.top - lead) / (r.height - vh - lead)) * (doors.length - 1);
      if (p === was) return;
      was = p;
      rim.style.opacity = '0';
      note.style.opacity = clamp01((p + 0.12) / 0.12).toFixed(3);
      doors.forEach((d, i) => {
        // a day stays open for a while before the next door is there
        const open = clamp01((p - i + 0.62) / 0.62);
        const gone = p > i + 1;
        d.style.visibility = open > 0 && !gone ? 'visible' : 'hidden';
        if (!open || gone) return;
        const shut = (1 - open) ** 1.6;
        const [t0, side, foot, arch] = [shut * 30, shut * 41, shut * 12, `${(shut * 24).toFixed(1)}vh`];
        d.style.clipPath = shut ? `inset(${t0.toFixed(2)}% ${side.toFixed(2)}% ${foot.toFixed(2)}% round ${arch} ${arch} 0 0)` : 'none';
        // the light that falls round the door
        rim.style.opacity = Math.min(1, shut * 6, open * 8).toFixed(3);
        rim.style.inset = `${t0.toFixed(2)}% ${side.toFixed(2)}% ${foot.toFixed(2)}%`;
        rim.style.borderRadius = `${arch} ${arch} 0 0`;
        (d.firstElementChild as HTMLElement).style.transform = `scale(${(1.16 - 0.16 * open + Math.max(0, p - i) * 0.05).toFixed(4)})`;
      });
      // the words come when the door is nearly open, and leave before the next one
      const now = doors.findIndex((_, i) => p > i - 0.09 && p < i + 0.4);
      if (now !== shown) doors.forEach((d, i) => d.toggleAttribute('data-on', i === now));
      shown = now;
    };
    gsap.ticker.add(tick);

    // the photos of the days come in once the page itself is there
    const early = () => el.querySelectorAll<HTMLImageElement>('.day img').forEach((img) => (img.loading = 'eager'));
    if (document.readyState === 'complete') early();
    else window.addEventListener('load', early, { once: true });

    const ctx = gsap.context(() => {
      gsap.fromTo('[data-word]', { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '[data-statement]', start: 'top 88%', end: 'bottom 60%', scrub: 0.4 } });
      gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((e) => gsap.from(e, { y: 44, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: e, start: 'top 88%' } }));
    }, el);
    return () => {
      window.clearTimeout(arrive);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('load', early);
      gsap.ticker.remove(tick);
      setInside(false);
      ctx.revert();
    };
  }, []);

  return (
    <div ref={root} className="story">
      <div ref={throne} className="throne">
        <div aria-hidden="true" className="throne__stage">
          <div className="poster" style={{ backgroundImage: 'url(/assets/posters/queen.webp)' }} />
          <canvas />
          <div className="throne__shade" />
        </div>
        <section className="throne__open" aria-labelledby="story-title">
          <div className="throne__title">
            <h1 id="story-title">
              About <span className="metal-gold">LeadCS {SITE.edition}</span>
            </h1>
            <p className="throne__tagline">
              <Inscription text={SITE.tagline} />
            </p>
          </div>
        </section>
        <section className="told" aria-label="What LeadCS is">
          <p data-statement className="told__statement">
            {STATEMENT.split(' ').map((w, i) => (
              <span key={i} data-word>
                {w}{' '}
              </span>
            ))}
          </p>
        <dl className="told__facts">
          {ABOUT.facts.map((f) => (
            <div key={f.label} data-rise>
              <dt>{f.label}</dt>
              <dd>
                <strong>{f.value}</strong>
                {f.note}
              </dd>
            </div>
          ))}
        </dl>
        </section>
      </div>

      <section className="days" aria-label="The two days" style={{ '--days': ABOUT.days.length } as CSSProperties}>
        <div className="days__stage">
          {ABOUT.days.map((d) => (
            <article key={d.title} className="day" style={{ '--focus': d.focus } as CSSProperties}>
              {/* the small copy stands in, so that no door ever opens onto nothing */}
              <div className="day__photo">
                <img src={thumbSrc(d.photo)} alt="" loading="lazy" decoding="async" />
                <img src={fullSrc(d.photo)} alt={d.alt} loading="lazy" decoding="async" className="day__full" />
              </div>
              <div className="day__words">
                <h2 className="section-title">{d.title}</h2>
                <p>{d.text}</p>
              </div>
            </article>
          ))}
          <div aria-hidden="true" className="days__rim" />
          <p className="days__note">Photos from LeadCS 12.0</p>
        </div>
      </section>

      <section className="ready" aria-labelledby="ready-title">
        <div aria-hidden="true" className="wall wall__dark" />
        <div aria-hidden="true" className="wall wall__lit" />
        <h2 id="ready-title" className="section-title" data-rise>
          Come <span className="metal-gold">ready</span>
        </h2>
        <div className="ready__slabs">
          {ABOUT.lists.map((l) => (
            <div key={l.title} className="ready__place" data-rise>
              <div className="slab">
                <h3>{l.title}</h3>
                <ul>
                  {l.items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                {l.note && <p>{l.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="makers" aria-labelledby="makers-title">
        <div className="makers__people">
          {[MANAGERS[0], OCP, MANAGERS[1]].map((m) => (
            <figure key={m.name} data-rise>
              <div className="medal">
                <Portrait src={m.photo} alt="" sizes="(max-width: 700px) 32vw, 320px" loading="lazy" />
              </div>
              <figcaption>
                {m.name}
                <span>{m === OCP ? OCP.role : 'Conference Manager'}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="makers__words" data-rise>
          <h2 id="makers-title" className="section-title">
            Built by <span className="metal-gold">many hands</span>
          </h2>
          <p>
            An Organizing Committee of {CREW} in {OC_TEAMS.length} teams builds the conference. The Executive Board and the elect board of {SITE.org} are your facilitators.
          </p>
          <a href="/team.html" className="stone-btn">
            Meet the team
          </a>
        </div>
      </section>

      <section className="come" aria-labelledby="come-title">
        <h2 id="come-title" className="section-title" data-rise>
          Your place is <span className="metal-gold">waiting</span>
        </h2>
        <p data-rise>Keep the two days free. We will tell you where to go as soon as the venue is announced.</p>
        <div className="come__ways" data-rise>
          <GoldButton href={SITE.registerUrl}>Register now</GoldButton>
          <CalendarButton />
        </div>
      </section>
    </div>
  );
}
