import { useRef, type ReactNode } from 'react';
import { ArrowUpRight, Instagram } from 'lucide-react';
import { CONTACTS, NAV, SITE, type PageId } from '../data';
import { scrollToTarget } from '../lib/motion';
import { navHref, scrollsInPlace } from '../lib/nav';
import { useMagnetic } from '../hooks/useMagnetic';
import Logo from './Logo';
import Dust from './fx/Dust';
import FooterHorizon from './FooterHorizon';

/** Column title with a short gold rule under it. */
function ColumnTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="font-nav text-[13px] font-semibold uppercase tracking-[0.2em] text-gold after:mt-3 after:block after:h-px after:w-9 after:bg-gold/60">
      {children}
    </h3>
  );
}

export default function Contact({ page = 'home' }: { page?: PageId }) {
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.3);

  return (
    <footer id="contact" data-nav-tone="dark" data-torch="dark" className="relative -mt-px overflow-hidden bg-night text-papyrus">
      <div aria-hidden="true" className="frieze" />

      <div className="stone stone--dark relative">
        <Dust count={30} />

        <div className="relative mx-auto max-w-[1440px] px-5 pt-16 md:px-10 md:pt-24">
          <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.95fr_1.25fr_1.15fr] xl:gap-x-16">
            <div>
              <Logo className="text-papyrus" />
              <p className="mt-6 max-w-[18rem] font-editorial text-[1.4rem] italic leading-[1.3] text-papyrus/90">{SITE.tagline}.</p>
              <p className="mt-4 text-[15px] text-papyrus/75">
                {SITE.name} {SITE.edition} · {SITE.dates}
              </p>
              <a
                href={SITE.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex min-h-11 items-center gap-3 text-[15px] font-semibold transition-colors hover:text-gold"
              >
                <Instagram size={20} aria-hidden="true" /> Instagram
              </a>
            </div>

            <nav aria-label="Footer">
              <ColumnTitle>Explore</ColumnTitle>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-1">
                {NAV.map((n) => (
                  <li key={n.id}>
                    <a
                      href={navHref(n, page)}
                      onClick={(e) => {
                        if (!scrollsInPlace(n, page)) return;
                        e.preventDefault();
                        scrollToTarget(`#${'section' in n ? n.section : n.id}`);
                      }}
                      className="inline-block py-1.5 text-[15px] text-papyrus/85 transition-colors hover:text-gold"
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <ColumnTitle>Contact us</ColumnTitle>
              <ul className="mt-5 space-y-5">
                {CONTACTS.map((c) => (
                  <li key={c.email} className="text-[15px] leading-snug">
                    <p className="font-monument text-[16px] font-semibold">{c.name}</p>
                    <p className="mt-0.5 text-[14px] text-papyrus/70">{c.role}</p>
                    <a href={`mailto:${c.email}`} className="mt-1 inline-block break-all py-0.5 text-papyrus/90 underline decoration-gold/50 underline-offset-4 transition-colors hover:text-gold">
                      {c.email}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <ColumnTitle>Registration</ColumnTitle>
              <h2 className="mt-5 font-display text-[clamp(2rem,2.6vw,2.6rem)] uppercase leading-[1.05] tracking-[0.03em]">Claim your place in the kingdom</h2>
              <a
                ref={cta}
                href={SITE.registerFormUrl}
                target="_blank"
                rel="noreferrer"
                className="group mt-7 inline-flex h-14 w-fit items-center gap-3 whitespace-nowrap rounded-full bg-gold px-7 font-nav text-[14px] font-bold uppercase tracking-[0.14em] text-night transition-colors hover:bg-[#f4c96b]"
              >
                Register now
                <ArrowUpRight size={19} aria-hidden="true" className="transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          <p className="mt-14 border-t border-papyrus/15 pt-6 text-center text-[13px] text-papyrus/70">
            © {new Date().getFullYear()} {SITE.org} · {SITE.name} {SITE.edition}
          </p>
        </div>

        <FooterHorizon />
      </div>
    </footer>
  );
}
