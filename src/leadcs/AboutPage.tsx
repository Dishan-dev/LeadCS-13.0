import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import PageShell from './components/PageShell';
import AboutHero from './components/about/AboutHero';
import SignatureEvents from './components/about/SignatureEvents';
import { useReveal } from './hooks/useReveal';

function NextSteps() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const links = [
    { href: '/gallery', eyebrow: 'Relive past editions', title: 'The Gallery' },
    { href: '/team', eyebrow: 'Meet the people behind it', title: 'The Conference Team' },
  ];
  return (
    <section ref={ref} aria-label="Keep exploring" data-nav-tone="light" data-torch="light" className="stone relative bg-papyrus text-ink">
      <div className="mx-auto grid max-w-[1440px] gap-x-12 px-5 pb-20 pt-2 md:grid-cols-2 md:px-10 md:pb-28 md:pt-4">
        {links.map((l) => (
          <a
            key={l.href}
            data-reveal
            href={l.href}
            className="group flex items-end justify-between gap-6 border-t border-ink/15 py-8 transition-colors md:px-2"
          >
            <span>
              <span className="block font-nav text-[11px] font-semibold uppercase tracking-[0.26em] text-terracotta">{l.eyebrow}</span>
              <span className="mt-3 block font-monument text-[clamp(1.6rem,3vw,2.5rem)] font-bold transition-colors group-hover:text-gold-deep">{l.title}</span>
            </span>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-ink/20 transition-[background-color,color,border-color,transform] duration-500 ease-[var(--ease-expo)] group-hover:rotate-45 group-hover:border-gold-deep group-hover:bg-gold-deep group-hover:text-papyrus">
              <ArrowUpRight size={18} aria-hidden="true" />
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
