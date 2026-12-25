import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { PAGES } from '../data';
import { prefersReducedMotion } from '../lib/motion';

export const STATEMENT =
  'LeadCS is the leadership conference of AIESEC in CS: two days where a new generation discovers that leadership is not about occupying a throne. It is about earning trust, taking responsibility, and rising together.';

/** Said right after the statement on the river; the plain version of the page has no room for it on one screen. */
export const WELCOME = 'Open to AIESEC in CS members and undergraduates of UoM, KDU, Horizon and SLTC.';

export const FACTS = [
  { value: 'Two days', label: 'of leading and being led' },
  { value: 'Feb 13 & 14', label: 'keep them free' },
  { value: 'TBA', label: 'the venue, for now' },
];

/** Told in front of the golden queen: it scrolls over the hero's own stage, so there is no edge between the two. */
export default function About() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-line]', {
        yPercent: 112,
        rotate: 3,
        duration: 1.4,
        ease: 'expo.out',
        stagger: 0.13,
        scrollTrigger: { trigger: '[data-about-title]', start: 'top 82%' },
      });
      // the words catch light one after another as you scroll, as if a torch were carried along the line
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.14 },
        { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '[data-statement]', start: 'top 92%', end: 'bottom 84%', scrub: 0.4 } },
      );
      gsap.from('[data-fact]', { y: 46, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '[data-about-title]', start: 'top 34%' } });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={ref} className="about">
      <div className="about__in">
      <h2 data-about-title className="about__title">
        <span className="about__mask">
          <span data-line>One kingdom,</span>
        </span>
        <span className="about__mask">
          <span data-line className="metal-gold">
            rising together
          </span>
        </span>
      </h2>
      <p data-statement className="about__statement">
        {STATEMENT.split(' ').map((w, i) => (
          <span key={i} data-word>
            {w}{' '}
          </span>
        ))}
      </p>
      <a href={PAGES.about} className="stone-btn about__more">
        More about LeadCS
      </a>
      <dl data-facts className="about__facts">
        {FACTS.map((f) => (
          <div key={f.value} data-fact>
            <dt>{f.value}</dt>
            <dd>{f.label}</dd>
          </div>
        ))}
      </dl>
      </div>
    </section>
  );
}
