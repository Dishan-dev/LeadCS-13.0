import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { FACIS, OCP, OC_TEAMS, type Person } from '../data';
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

function Crowd() {
  const [wide, setWide] = useState(() => window.innerWidth >= 760);
  const [name, setName] = useState('');
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 760);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const layout = wide ? WIDE : NARROW;
  return (
    <div className="crowd" onPointerLeave={() => setName('')}>
      {layout.map((row, r) => (
        <div key={r} className="crowd__row" style={{ '--r': layout.length - 1 - r } as CSSProperties}>
          {row.map((p, i) => (
            <span key={p.name} data-crowd className={`crowd__one ${i === row.length / 2 ? 'crowd__one--after' : ''}`} onPointerEnter={() => setName(p.name)}>
              <Portrait src={p.photo} alt="" width={720} height={720} />
            </span>
          ))}
        </div>
      ))}
      <div className="crowd__row crowd__row--president">
        <span data-crowd className="crowd__one" onPointerEnter={() => setName(OCP.name)}>
          <Portrait src={OCP.photo} alt="" width={720} height={720} />
        </span>
      </div>
      <p className="crowd__name" aria-hidden="true" data-on={name ? '' : undefined}>
        {name}
      </p>
    </div>
  );
}

/** Someone standing in front of a disc of beaten gold, their head breaking over its edge. */
function Figure({ person, role, big }: { person: Person; role: string; big?: boolean }) {
  return (
    <figure data-figure className={`figure ${big ? 'figure--big' : ''}`}>
      <div className="figure__art">
        <span className="figure__disc" data-disc aria-hidden="true">
          <i />
        </span>
        <span className="figure__clip">
          <span data-person className="figure__person">
            <Portrait src={person.photo} alt={person.name} width={720} height={720} />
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
        gsap
          .timeline({ scrollTrigger: st })
          .from(f.querySelector('[data-disc]'), { scale: 0, rotate: -140, duration: 1.5, ease: 'expo.out' }, 0)
          .from(f.querySelector('[data-person]'), { yPercent: 104, duration: 1.4, ease: 'expo.out' }, 0.18)
          .from(f.querySelectorAll('[data-char]'), { yPercent: 118, rotate: 12, duration: 1, ease: 'expo.out', stagger: 0.028 }, 0.42)
          .from(f.querySelector('[data-role]'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.8, ease: 'power3.inOut' }, 0.62);
        // disc and person travel at different speeds, so the figure stands clear of the wall
        gsap.fromTo(f.querySelector('.figure__disc'), { y: 46 }, { y: -46, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      all('[data-line-up]').forEach((row) => {
        const st = { trigger: row, start: 'top 80%', toggleActions: 'play none none reverse' };
        gsap.from(row.querySelectorAll('[data-stand]'), { yPercent: 103, duration: 1.3, ease: 'expo.out', stagger: 0.09, scrollTrigger: st });
        gsap.from(row.querySelectorAll('[data-label]'), { yPercent: 60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: 0.25, scrollTrigger: st });
      });

      gsap.from('[data-faci]', { yPercent: 22, rotateY: -38, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: '[data-facis]', start: 'top 70%', toggleActions: 'play none none reverse' } });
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

      <section data-hall aria-label={OCP.role} className="hall hall--president">
        <Figure person={OCP} role={OCP.role ?? ''} big />
      </section>

      {OC_TEAMS.map((team) => (
        <section key={team.name} data-hall aria-label={team.name} className={`hall hall--${team.stone}`}>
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
          <div className="hall__leads">
            {team.vps.map((p) => (
              <Figure key={p.name} person={p} role="Vice President" />
            ))}
          </div>
          {team.members.length > 0 && (
            <ul data-line-up className="lineup">
              {team.members.map((p) => (
                <li key={p.name}>
                  <div className="lineup__clip">
                    <span data-stand className="lineup__person">
                      <Portrait src={p.photo} alt="" width={720} height={720} />
                    </span>
                  </div>
                  <div data-label className="lineup__label">
                    <h4>{p.name}</h4>
                    <p>Member</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section data-facis className="facis" aria-labelledby="facis-title">
        <h2 id="facis-title" className="facis__title">
          The Facis
        </h2>
        <p className="facis__copy">Still a secret. Until they are announced, eight faces from Roman Egypt are keeping their seats warm.</p>
        <ul className="facis__row">
          {FACIS.map((f, i) => (
            <li key={i} data-faci className="faci">
              <div className="faci__panel">
                <Portrait stand="picture" src={f.photo} alt="" width={480} height={600} loading="lazy" decoding="async" />
              </div>
              <h3>{f.name}</h3>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
