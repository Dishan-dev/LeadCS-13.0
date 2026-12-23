import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { FACIS, OCP, OC_TEAMS, SITE, type Person } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import Frieze from './Frieze';

function Portrait({ person, role }: { person: Person; role?: string }) {
  return (
    <li className="person" data-person>
      <div className="person__frame">
        <img src={person.photo} alt={person.name} width={600} height={750} loading="lazy" decoding="async" />
      </div>
      <h3 className="person__name">{person.name}</h3>
      {role && <p className="person__role">{role}</p>}
    </li>
  );
}

/** The whole committee, laid out like a painted tomb wall: one register per team, everyone standing on its line. */
export default function Team() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.to('[data-team-mural]', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: '[data-team-head]', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.from('[data-team-title] > *', { y: 50, opacity: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out', delay: 0.15 });
      gsap.from('[data-ocp-photo]', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: '[data-ocp]', start: 'top 78%' } });
      gsap.from('[data-ocp-words] > *', { y: 40, opacity: 0, duration: 1.2, stagger: 0.12, delay: 0.35, ease: 'expo.out', scrollTrigger: { trigger: '[data-ocp]', start: 'top 78%' } });
      // each register: people step up from behind the line they stand on
      gsap.utils.toArray<HTMLElement>('[data-register]').forEach((row) => {
        const st = { trigger: row, start: 'top 80%' };
        gsap.from(row.querySelectorAll('.person__frame img'), { yPercent: 102, duration: 1.25, stagger: 0.08, ease: 'expo.out', scrollTrigger: st });
        gsap.from(row.querySelectorAll('.person__name, .person__role, [data-register-name]'), { opacity: 0, y: 14, duration: 0.9, stagger: 0.03, delay: 0.25, ease: 'power3.out', scrollTrigger: st });
      });
      gsap.from('[data-faci]', { yPercent: 18, opacity: 0, rotateY: -28, duration: 1.4, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: '[data-facis]', start: 'top 74%' } });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} id="team">
      <header data-team-head className="team-head">
        {/* "Craftsmen", tomb of Nebamun and Ipuky: a whole workshop, everyone at their own task */}
        <div className="team-head__wall" aria-hidden="true">
          <img data-team-mural src="/assets/tomb/mural_548568.webp" alt="" width={1600} height={527} />
        </div>
        <div data-team-title className="team-head__copy">
          <h1>The hands behind it</h1>
          <p>
            {SITE.name} {SITE.edition} is built the way everything great in Egypt was: by a lot of people, each holding up their part.
          </p>
        </div>
      </header>

      <section data-ocp aria-label={OCP.role} className="ocp">
        <div data-ocp-photo className="ocp__photo">
          <img src={OCP.photo} alt={OCP.name} width={960} height={1200} />
        </div>
        <div data-ocp-words className="ocp__words">
          <h2>
            {OCP.name.split(' ').map((w) => (
              <span key={w}>{w}</span>
            ))}
          </h2>
          <p>{OCP.role}</p>
        </div>
      </section>

      <div className="registers">
        {OC_TEAMS.map((team) => (
          <section key={team.name} data-register className="register" aria-label={team.name}>
            <h2 data-register-name className="register__name">
              {team.name}
            </h2>
            <ul className="register__people">
              {team.vps.map((p) => (
                <Portrait key={p.name} person={p} role="Vice President" />
              ))}
              {team.members.map((p) => (
                <Portrait key={p.name} person={p} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section data-facis className="facis" aria-labelledby="facis-title">
        <Frieze />
        <div className="facis__copy">
          <h2 id="facis-title">The Facis</h2>
          <p>Our facilitators are still a secret. Until they are announced, eight faces from Roman Egypt are keeping their seats warm.</p>
        </div>
        <ul className="facis__row">
          {FACIS.map((f, i) => (
            <li key={i} data-faci className="faci">
              <div className="faci__panel">
                <img src={f.photo} alt="" width={480} height={600} loading="lazy" decoding="async" />
              </div>
              <h3>{f.name}</h3>
              <p>{f.role ?? 'Facilitator'}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
