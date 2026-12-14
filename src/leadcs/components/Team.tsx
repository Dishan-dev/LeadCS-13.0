import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TEAM } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import SectionHeading from './SectionHeading';
import { AvatarArt } from './Placeholders';

const PYLON = 'polygon(9% 0, 91% 0, 100% 100%, 0 100%)';

function LinkedInIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05C21.1 9.05 22 11.4 22 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21h-4z" />
    </svg>
  );
}

export default function Team() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-member]', {
        y: 70,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: { each: 0.06 },
        scrollTrigger: { trigger: '[data-team-grid]', start: 'top 82%' },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="team" ref={ref} className="grain relative -mt-px bg-papyrus pb-28 pt-10 text-ink md:pb-40">
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          eyebrow="Keepers of the kingdom"
          title="The Conference Team"
          intro="No single pharaoh, but a collective of builders, dreamers and doers crafting every moment of your journey."
        />

        <ul data-team-grid className="mt-16 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-20 md:grid-cols-3 md:gap-x-8 lg:grid-cols-4">
          {TEAM.map((m, i) => (
            <li key={i} data-member className="group">
              <div className="relative">
                <div className="relative aspect-[3/4] overflow-hidden" style={{ clipPath: PYLON }}>
                  <div className="absolute inset-0 transition-transform duration-[900ms] ease-[var(--ease-expo)] group-hover:scale-[1.06]">
                    {m.photo ? <img src={m.photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <AvatarArt seed={i} />}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 hidden translate-y-full flex-col gap-3 bg-gradient-to-t from-night/90 via-night/60 to-transparent px-[12%] pb-6 pt-16 transition-transform duration-700 ease-[var(--ease-expo)] group-focus-within:translate-y-0 group-hover:translate-y-0 md:flex">
                    <p className="font-nav text-[13px] uppercase leading-snug tracking-[0.14em] text-gold">{m.role}</p>
                    <a
                      href={m.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-fit items-center gap-2 rounded-full bg-papyrus/10 px-3 py-2 text-[13px] font-semibold text-papyrus backdrop-blur-sm transition-colors hover:bg-gold hover:text-night"
                      aria-label={`${m.name} on LinkedIn`}
                    >
                      <LinkedInIcon /> LinkedIn
                    </a>
                  </div>
                </div>
                {/* Gold pylon outline that draws on hover */}
                <svg viewBox="0 0 100 133" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                  <polygon
                    points="9,0 91,0 100,133 0,133"
                    fill="none"
                    stroke="#b88224"
                    strokeWidth="1.2"
                    vectorEffect="non-scaling-stroke"
                    pathLength={1}
                    strokeDasharray="1"
                    className="[stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[1100ms] ease-[var(--ease-expo)] group-hover:[stroke-dashoffset:0]"
                    transform="translate(0 0)"
                  />
                </svg>
              </div>
              <h3 className="mt-4 font-monument text-[clamp(1rem,1.4vw,1.2rem)] font-bold tracking-[0.02em]">{m.name}</h3>
              <p className="mt-1 text-[14px] leading-snug text-ink-muted md:hidden">{m.role}</p>
              <a href={m.linkedin} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-terracotta md:hidden" aria-label={`${m.name} on LinkedIn`}>
                <LinkedInIcon /> LinkedIn
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
