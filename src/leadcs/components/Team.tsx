import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { FACIS, MANAGERS, OCP, OC_TEAMS, type Person } from '../data';
import Portrait from './Portrait';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

const EVERYONE: Person[] = OC_TEAMS.flatMap((t) => [...t.vps, ...t.members]);

/** The whole committee as one group portrait: rows of an even number, so the president stands exactly in the middle. */
function rows(perRow: number[]) {
  const people = [...EVERYONE];
  return perRow.map((n) => people.splice(0, n));
}
const WIDE = rows([10, 8, 6]);
const NARROW = rows([6, 6, 6, 4, 2]);
/** Upright tablets have the height for it too. */
const isWide = () => window.innerWidth >= 760 && window.innerWidth > window.innerHeight;

function Crowd() {
  const [wide, setWide] = useState(isWide);
  useEffect(() => {
    const on = () => setWide(isWide());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const layout = wide ? WIDE : NARROW;
  return (
    <div className="crowd">
      {layout.map((row, r) => (
        <div key={r} className="crowd__row" style={{ '--r': layout.length - 1 - r } as CSSProperties}>
          {row.map((p, i) => (
            <span key={p.name} data-crowd className={`crowd__one ${i === row.length / 2 ? 'crowd__one--after' : ''}`}>
              <Portrait src={p.photo} alt="" width={720} height={720} sizes="(max-width: 760px) 33vw, (max-aspect-ratio: 1/1) 33vw, 19vw" />
            </span>
          ))}
        </div>
      ))}
      <div className="crowd__row crowd__row--president">
        <span data-crowd className="crowd__one">
          <Portrait src={OCP.photo} alt="" width={720} height={720} sizes="(max-width: 760px) 160px, (max-aspect-ratio: 1/1) 43vw, 24vw" />
        </span>
      </div>
    </div>
  );
}

// `sizes` below: on phones a round number, so that all of them take the same small copy, about three times what is shown

/** One person. Whoever leads stands in front of a disc of beaten gold, their head breaking over its edge. */
function Figure({ person, role, big }: { person: Person; role: string; big?: boolean }) {
  return (
    <figure data-figure className={`figure ${big ? 'figure--big' : ''} ${role === 'Member' ? 'figure--member' : ''}`}>
      <div className="figure__art">
        {role !== 'Member' && (
          <span className="figure__disc" data-disc aria-hidden="true">
            <i />
          </span>
        )}
        <span className="figure__clip">
          <span data-person className="figure__person">
            <Portrait src={person.photo} alt={person.name} width={720} height={720} loading="lazy" sizes={big ? '(max-width: 760px) 86vw, 44vw' : '(max-width: 760px) 160px, (max-width: 860px) 45vw, 20vw'} />
          </span>
        </span>
      </div>
      <figcaption>
        <h3 className="figure__name" aria-label={person.name}>
          {person.name.split(' ').map((word, w) => (
            <span key={w} aria-hidden="true" className="figure__word">
              {Array.from(word).map((c, i) => (
                <span key={i} className="figure__mask">
                  <span data-char>{c}</span>
                </span>
              ))}
            </span>
          ))}
        </h3>
        <p className="figure__role">
          <span data-role>{role}</span>
        </p>
      </figcaption>
    </figure>
  );
}

/**
 * Five teams, five stones. Each hall is cut from the jewel its team brings to the crown; the stones melt into the dark
 * between halls, so the page is one long walk rather than a stack of panels.
 */
export default function Team() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const all = gsap.utils.toArray<HTMLElement>;

      // the group portrait fills up from the middle outwards
      gsap.from('[data-crowd]', { yPercent: 70, opacity: 0, duration: 1.5, ease: 'expo.out', delay: 0.1, stagger: { each: 0.035, from: 'center' } });
      gsap.from('[data-title-line]', { yPercent: 115, rotate: 3, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.55 });
      gsap.from('[data-title-sub]', { opacity: 0, y: 24, duration: 1.2, delay: 1 });
      all('.crowd__row').forEach((row, i) =>
        gsap.to(row, { yPercent: 10 + i * 12, ease: 'none', scrollTrigger: { trigger: '[data-team-head]', start: 'top top', end: 'bottom top', scrub: true } }),
      );

      all('[data-hall]').forEach((hall) => {
        gsap.fromTo(hall.querySelector('[data-stone]'), { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: hall, start: 'top bottom', end: 'bottom top', scrub: true } });
        const title = hall.querySelector('[data-hall-title]');
        if (title) gsap.from(title.querySelectorAll('span'), { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: title, start: 'top 86%', toggleActions: 'play none none reverse' } });
      });

      all('[data-figure]').forEach((f) => {
        const st = { trigger: f, start: 'top 72%', toggleActions: 'play none none reverse' };
        const disc = f.querySelector('[data-disc]');
        const place = Array.from(f.parentElement!.children).indexOf(f);
        const tl = gsap
          .timeline({ scrollTrigger: st, delay: place * 0.08 })
          .from(f.querySelector('[data-person]'), { yPercent: 104, duration: 1.4, ease: 'expo.out' }, 0.18)
          .from(f.querySelectorAll('[data-char]'), { yPercent: 118, rotate: 12, duration: 1, ease: 'expo.out', stagger: 0.028 }, 0.42)
          .from(f.querySelector('[data-role]'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.8, ease: 'power3.inOut' }, 0.62);
        if (!disc) return;
        // the glow comes up with the disc: no empty suns before that
        tl.fromTo(f, { '--glow': 0 }, { '--glow': 1, duration: 1.1, ease: 'power2.out' }, 0.1);
        tl.from(disc, { scale: 0, rotate: -140, duration: 1.5, ease: 'expo.out' }, 0);
        // disc and person travel at different speeds, so the figure stands clear of the wall
        gsap.fromTo(disc, { y: () => f.offsetWidth * 0.08 }, { y: () => f.offsetWidth * -0.08, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      root.querySelectorAll('[data-facis]').forEach((board) =>
        gsap.from(board.querySelectorAll('[data-faci]'), { yPercent: 22, rotateY: -38, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: board, start: 'top 70%', toggleActions: 'play none none reverse' } }),
      );
    }, root);

    // the pointer is a lamp: light and depth follow it everywhere on the page
    let raf = 0;
    const at = { x: 0.5, y: 0.35 };
    const to = { x: 0.5, y: 0.35 };
    const step = () => {
      at.x += (to.x - at.x) * 0.09;
      at.y += (to.y - at.y) * 0.09;
      root.style.setProperty('--mx', at.x.toFixed(4));
      root.style.setProperty('--my', at.y.toFixed(4));
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    const onMove = (e: PointerEvent) => {
      to.x = e.clientX / window.innerWidth;
      to.y = e.clientY / window.innerHeight;
      if (!raf) raf = requestAnimationFrame(step);
    };
    if (isFinePointer()) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      ctx.revert();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div ref={ref} id="team" className="council">
      <div aria-hidden="true" className="council__lamp" />
      <header data-team-head className="council__head">
        <Crowd />
        <div className="council__copy">
          <h1 className="council__title">
            <span className="about__mask">
              <span data-title-line>The hands</span>
            </span>
            <span className="about__mask">
              <span data-title-line className="metal-gold">
                behind it
              </span>
            </span>
          </h1>
          <p data-title-sub>Five teams, five stones. Set together, they make the crown.</p>
        </div>
      </header>

      <section data-hall data-far="" aria-label={OCP.role} className="hall hall--president">
        <Figure person={OCP} role={OCP.role ?? ''} big />
      </section>

      {OC_TEAMS.map((team) => (
        <section key={team.name} data-hall data-far="" aria-label={team.name} className={`hall hall--${team.stone}`}>
          <div aria-hidden="true" className="hall__wall">
            <div data-stone className="hall__stone" style={{ backgroundImage: `url(/assets/stones/${team.stone}.webp)` }} />
          </div>
          <h2 data-hall-title className="hall__title">
            {team.name.split(' ').map((w) => (
              <span key={w} className="about__mask">
                <span>{w}</span>
              </span>
            ))}
          </h2>
          <div className="hall__people">
            <div className="hall__row hall__row--lead">
              {team.vps.map((p) => (
                <Figure key={p.name} person={p} role="Vice President" />
              ))}
            </div>
            {team.members.length > 0 && (
              <div className="hall__row">
                {team.members.map((p) => (
                  <Figure key={p.name} person={p} role="Member" />
                ))}
              </div>
            )}
          </div>
        </section>
      ))}

      <section data-hall data-far="" aria-label="Conference Managers" className="hall hall--managers">
        <h2 data-hall-title className="hall__title">
          {['Conference', 'Managers'].map((w) => (
            <span key={w} className="about__mask">
              <span>{w}</span>
            </span>
          ))}
        </h2>
        <div className="hall__people">
          <div className="hall__row hall__row--lead">
            {MANAGERS.map((p) => (
              <Figure key={p.name} person={p} role="Conference Manager" />
            ))}
          </div>
        </div>
      </section>

      {FACIS.map((board, b) => (
        <section key={board.title} data-facis data-far="" className="facis" aria-labelledby={`facis-${b}`}>
          <h2 id={`facis-${b}`} className="facis__title">
            {board.title}
          </h2>
          <p className="facis__copy">{board.copy}</p>
          <ul className="facis__row" style={{ '--per': Math.ceil(board.people.length / 2) } as CSSProperties}>
            {board.people.map((f) => (
              <li key={f.name} data-faci className={`faci ${board.people.length % 3 === 1 ? 'faci--odd' : ''}`}>
                <div className="faci__panel">
                  <Portrait src={f.photo} alt={f.name} width={640} height={640} loading="lazy" decoding="async" sizes="(max-width: 760px) 130px, 18vw" />
                </div>
                <h3>{f.name}</h3>
                <p className="faci__role">{f.role}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
