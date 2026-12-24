import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { TEAM_HERO, ocMembers } from '../content/team';
import { prefersReducedMotion } from '../lib/motion';

const RANK = { ocp: 0, ocvp: 1, member: 2 };

/** The committee as courses of a stepped pyramid, capstone first: 1, 3, 5, 7, 9... (25 people make five full courses). */
const COURSES = (() => {
  const people = [...ocMembers].sort((a, b) => RANK[a.tier] - RANK[b.tier]);
  const rows: (typeof people)[] = [];
  for (let size = 1; people.length; size += 2) rows.push(people.splice(0, size));
  return rows;
})();
const WIDEST = COURSES.length * 2 - 1;

/** /team, top of the page: a pyramid in daylight whose every block is one of the organizers. */
export default function TeamHero() {
  const ref = useRef<HTMLElement>(null);
  const [named, setNamed] = useState<(typeof ocMembers)[number] | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
      gsap.from('[data-hero-fade]', { opacity: 0, y: 20, duration: 1.2, ease: 'power3.out', stagger: 0.12, delay: 0.5 });
      // built from the ground up: the widest course is laid first, the capstone last
      const build = gsap.timeline({ delay: 0.35 });
      gsap.utils
        .toArray<HTMLElement>('[data-course]')
        .reverse()
        .forEach((row, i) => {
          build.from(row.children, { y: -70, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: { each: 0.035, from: 'center' } }, i * 0.24);
        });
      gsap.from('[data-hero-sun]', { yPercent: 45, opacity: 0, duration: 2.6, ease: 'power2.out', delay: 0.4 });
      gsap.to('[data-hero-sky]', {
        yPercent: 22,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <header ref={ref} data-nav-tone="light" data-torch="light" className="team-hero relative isolate overflow-hidden text-ink">
      <div className="relative mx-auto grid max-w-[1440px] gap-x-10 gap-y-12 px-5 pt-32 md:px-10 lg:min-h-[88svh] lg:grid-cols-12 lg:pt-36">
        <div className="self-center lg:col-span-6 lg:pb-24">
          <p data-hero-fade className="font-nav text-[12px] font-semibold uppercase tracking-[0.34em] text-terracotta">{TEAM_HERO.eyebrow}</p>
          <h1 className="mt-5 font-display text-[11vw] uppercase leading-[0.95] tracking-[0.02em] lg:text-[clamp(3rem,5.4vw,5.4rem)]">
            {TEAM_HERO.title.map((line) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <span data-hero-line className="block">
                  {line}{' '}
                </span>
              </span>
            ))}
          </h1>
          <p data-hero-fade className="mt-7 max-w-xl font-editorial text-[clamp(1.3rem,1.9vw,1.7rem)] italic leading-[1.35] text-ink">
            {TEAM_HERO.lead}
          </p>
          <dl data-hero-fade className="mt-9 flex flex-wrap gap-x-9 gap-y-5">
            {TEAM_HERO.facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse">
                <dt className="mt-1 font-nav text-[10.5px] font-semibold uppercase tracking-[0.2em] text-ink-muted">{f.label}</dt>
                <dd className="tabular font-monument text-[1.4rem] font-bold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative self-end lg:col-span-6">
          <div data-hero-sky aria-hidden="true" className="absolute inset-0 -z-10">
            <div data-hero-sun className="team-hero__sun" />
          </div>
          {/* Everyone here has a named card further down, so the pyramid is a picture to screen readers. */}
          <p aria-hidden="true" className="mb-4 h-6 text-center font-nav text-[12px] font-semibold uppercase tracking-[0.16em] text-ink">
            {named ? `${named.name} · ${named.tier === 'ocp' ? 'OCP' : named.role}` : ''}
          </p>
          <div
            role="img"
            aria-label={`The ${ocMembers.length} organizers as the blocks of a stepped pyramid`}
            className="mx-auto w-full max-w-[680px]"
            onPointerLeave={() => setNamed(null)}
          >
            {COURSES.map((row, r) => (
              <div key={r} data-course className="flex justify-center">
                {row.map((m) => (
                  <div
                    key={m.photo}
                    onPointerEnter={() => setNamed(m)}
                    style={{ width: `${100 / WIDEST}%` }}
                    className={`pyramid-block ${m.tier === 'ocp' ? 'pyramid-block--cap' : ''}`}
                  >
                    <span>
                      <img src={m.photo} alt="" width={600} height={800} decoding="async" />
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="team-hero__sand" />
    </header>
  );
}
