import { useRef } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { NAV, SITE, type PageId } from '../data';
import { scrollToTarget } from '../lib/motion';
import { navHref, scrollsInPlace } from '../lib/nav';
import { useMagnetic } from '../hooks/useMagnetic';
import Logo from './Logo';
import Dust from './fx/Dust';
import SectionHeading from './SectionHeading';
import { palm, pyramid, ridge } from './hero/shapes';

export default function Contact({ page = 'home' }: { page?: PageId }) {
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.3);
  const [gs, gl] = pyramid(800, 412, 360, 175, 'left');
  const [ls, ll] = pyramid(560, 414, 230, 110, 'right');
  const [rs, rl] = pyramid(1040, 413, 260, 125, 'left');

  return (
    <footer id="contact" data-nav-tone="dark" data-torch="dark" className="relative -mt-px overflow-hidden bg-night text-papyrus">
      {/* Papyrus → dusk dune edge */}
      <svg viewBox="0 0 1600 140" preserveAspectRatio="none" aria-hidden="true" className="stone block h-[70px] w-full bg-papyrus md:h-[120px]">
        <path d={ridge([[-100, 120], [260, 60], [620, 100], [980, 40], [1340, 90], [1700, 50]], 160)} fill="#120c08" />
      </svg>

      <div className="stone stone--dark relative">
        <Dust count={30} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-night" />
      <div className="relative mx-auto max-w-[1440px] px-5 pb-10 pt-16 md:px-10 md:pt-24">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <SectionHeading tone="light" eyebrow="The journey continues" title="Claim your place in the kingdom" />
          <a
            ref={cta}
            href={SITE.registerFormUrl}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex h-16 w-fit shrink-0 items-center gap-3 rounded-full bg-gold px-10 font-nav text-[15px] font-bold uppercase tracking-[0.18em] text-night shadow-[0_10px_40px_-8px_rgba(232,178,67,0.5)] transition-colors hover:bg-[#f4c96b]"
          >
            Register now
            <ArrowUpRight size={20} className="transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <div className="mt-20 grid gap-12 md:grid-cols-3">
          <div>
            <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/50">Write to us</p>
            <a href={`mailto:${SITE.email}`} className="mt-3 inline-flex items-center gap-2 font-monument text-xl font-bold hover:text-gold md:text-2xl">
              <Mail size={20} /> {SITE.email}
            </a>
          </div>
          <div>
            <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/50">Follow the journey</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {SITE.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full border border-papyrus/15 px-5 text-[14px] font-semibold transition-colors hover:border-gold hover:bg-gold hover:text-night">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Footer">
            <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/50">Explore</p>
            <ul className="mt-3 grid grid-cols-2 gap-y-2">
              {NAV.map((n) => (
                <li key={n.id}>
                  <a
                    href={navHref(n, page)}
                    onClick={(e) => {
                      if (!scrollsInPlace(n, page)) return;
                      e.preventDefault();
                      scrollToTarget(n.id === 'home' ? 0 : `#${'section' in n ? n.section : n.id}`);
                    }}
                    className="font-nav text-[14px] uppercase tracking-[0.12em] text-papyrus/80 hover:text-gold"
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      </div>

      {/* Closing sunset, mirrors the hero */}
      <div className="relative">
      <div aria-hidden="true" className="relative h-[36vh] min-h-[260px]">
        <svg viewBox="0 0 1600 480" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#120c08" />
              <stop offset="0.45" stopColor="#4a1d0e" />
              <stop offset="0.78" stopColor="#a8421b" />
              <stop offset="1" stopColor="#e5873b" />
            </linearGradient>
            <radialGradient id="f-glow" cx="800" cy="290" r="340" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff7df" stopOpacity="0.85" />
              <stop offset="0.35" stopColor="#fff7df" stopOpacity="0.32" />
              <stop offset="0.7" stopColor="#fff7df" stopOpacity="0.07" />
              <stop offset="1" stopColor="#fff7df" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="480" fill="url(#f-sky)" />
          <circle cx="800" cy="290" r="340" fill="url(#f-glow)" />
          <circle cx="800" cy="262" r="70" fill="#fff7df" />
          <g fill="#4a1f10">
            <path d={ls} /><path d={rs} /><path d={gs} />
          </g>
          <g fill="#7a3519">
            <path d={ll} /><path d={rl} /><path d={gl} />
          </g>
          <g fill="#120c08">
            {palm(170, 445, 165, -12).map((d, i) => <path key={i} d={d} />)}
            {palm(1440, 445, 180, 14).map((d, i) => <path key={`r${i}`} d={d} />)}
            <path d={ridge([[-100, 428], [250, 412], [560, 403], [800, 399], [1040, 402], [1350, 411], [1700, 424]], 560)} />
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-night to-transparent" />
      </div>
        <div className="relative mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 bg-night px-5 pb-8 pt-2 text-center text-[13px] text-papyrus/60 md:absolute md:inset-x-0 md:bottom-0 md:flex-row md:bg-transparent md:px-10 md:pb-6 md:pt-0 md:text-left">
          <Logo className="text-papyrus" />
          <p>© {new Date().getFullYear()} {SITE.org} · {SITE.name} {SITE.edition}</p>
        </div>
      </div>
    </footer>
  );
}
