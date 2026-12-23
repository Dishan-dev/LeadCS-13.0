import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import PageShell from './components/PageShell';
import AboutHero from './components/about/AboutHero';
import SignatureEvents from './components/about/SignatureEvents';
import { useReveal } from './hooks/useReveal';

/** Two doorways out of the page, each with a photo in the dark behind it. */
function NextSteps() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const links = [
    { href: '/gallery', eyebrow: 'Relive past editions', title: 'The Gallery', image: '/assets/leadcs-12/party-gallery.webp', position: '40% 50%' },
    { href: '/team', eyebrow: 'Meet the people behind it', title: 'The Conference Team', image: '/assets/leadcs-12/opening-marquee.webp', position: '50% 60%' },
  ];
  return (
    <section ref={ref} aria-label="Keep exploring" data-nav-tone="light" data-torch="light" className="stone relative bg-papyrus text-papyrus">
      <div aria-hidden="true" className="frieze" />
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 pb-12 pt-16 md:grid-cols-2 md:gap-12 md:px-10 md:pb-20 md:pt-24">
        {links.map((l) => (
          <a key={l.href} data-reveal href={l.href} className="stone-frame group block">
            <span className="stone-frame__recess block aspect-[4/3] md:aspect-[3/2]">
              <img
                src={l.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-expo)] group-hover:scale-[1.05]"
                style={{ objectPosition: l.position }}
              />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night via-night/45 to-night/10" />
              <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-6 md:inset-x-8 md:bottom-7">
                <span>
                  <span className="block font-nav text-[11px] font-semibold uppercase tracking-[0.26em] text-gold">{l.eyebrow}</span>
                  <span className="mt-2 block font-monument text-[clamp(1.5rem,2.8vw,2.4rem)] font-bold leading-tight">{l.title}</span>
                </span>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-papyrus/40 transition-[background-color,color,border-color,transform] duration-500 ease-[var(--ease-expo)] group-hover:rotate-45 group-hover:border-gold group-hover:bg-gold group-hover:text-night">
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              </span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <PageShell page="about">
      <AboutHero />
      <SignatureEvents />
      <NextSteps />
    </PageShell>
  );
}
