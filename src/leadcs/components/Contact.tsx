import { Suspense, lazy, useCallback, useRef, useState } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { NAV, SITE } from '../data';
import { scrollToTarget } from '../lib/motion';
import { useMagnetic } from '../hooks/useMagnetic';
import Logo from './Logo';
import SectionHeading from './SectionHeading';
import { palm, pyramid, ridge } from './hero/shapes';
import { canRun3D } from './walk';

const LanternNight = lazy(() => import('./night/LanternNight'));

/**
 * @param scenery 'own': brings its own lantern-lit river; 'shared': one is already behind it (night/Evening.tsx);
 * 'none': the painted footer
 */
export default function Contact({ scenery = 'own' }: { scenery?: 'own' | 'shared' | 'none' }) {
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.3);
  const [night, setNight] = useState(() => scenery !== 'none' && canRun3D());
  const noNight = useCallback(() => setNight(false), []);
  const [gs, gl] = pyramid(800, 392, 360, 175, 'left');
  const [ls, ll] = pyramid(560, 396, 230, 110, 'right');
  const [rs, rl] = pyramid(1040, 394, 260, 125, 'left');

  const register = (
    <a
      ref={cta}
      href={SITE.registerFormUrl}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex h-16 w-fit [text-shadow:none] shrink-0 items-center gap-3 rounded-full bg-gold px-10 font-nav text-[15px] font-bold uppercase tracking-[0.18em] text-night shadow-[0_10px_40px_-8px_rgba(232,178,67,0.5)] transition-colors hover:bg-[#f4c96b]"
    >
      Register now
      <ArrowUpRight size={20} className="transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
  const links = (
    <div className="grid gap-9 md:grid-cols-2 md:gap-12 lg:grid-cols-3">
      <div>
        <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/90">Write to us</p>
        <a href={`mailto:${SITE.email}`} className="mt-1 inline-flex min-h-11 max-w-full items-center gap-2 break-all font-monument text-[clamp(1.05rem,5vw,1.25rem)] font-bold hover:text-gold md:text-2xl">
          <Mail size={20} className="shrink-0" /> {SITE.email}
        </a>
      </div>
      <div>
        <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/90">Follow the journey</p>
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
        <p className="font-nav text-[12px] uppercase tracking-[0.24em] text-papyrus/90">Explore</p>
        <ul className="mt-1 grid grid-cols-2 gap-x-4">
          {NAV.map((n) => {
            const isTeamPage = typeof window !== 'undefined' && window.location.pathname.includes('team');
            const href = n.id === 'team' ? '/team.html' : isTeamPage ? (n.id === 'home' ? '/' : `/#${n.id}`) : `#${n.id}`;
            return (
              <li key={n.id}>
                <a
                  href={href}
                  onClick={(e) => {
                    if (n.id === 'team' || (isTeamPage && n.id !== 'contact')) return;
                    e.preventDefault();
                    scrollToTarget(`#${n.id}`);
                  }}
                  className="inline-flex min-h-11 items-center font-nav text-[14px] uppercase tracking-[0.12em] text-papyrus/90 hover:text-gold lg:min-h-9"
                >
                  {n.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
  const legal = (
    <>
      <Logo className="text-papyrus" />
      <p>© {new Date().getFullYear()} {SITE.org} · {SITE.name} {SITE.edition}</p>
    </>
  );

  // the journey ends where it began: on the river, now by lantern light
  if (night) {
    return (
      <footer id="contact" className={`relative text-papyrus ${scenery === 'own' ? '-mt-px bg-[#070b1a]' : ''}`}>
        {scenery === 'own' && (
          <>
            <Suspense fallback={<div className="h-[100lvh]" />}>
              <LanternNight onFail={noNight} />
            </Suspense>
            {/* night rises over the papyrus of the section above */}
            <svg viewBox="0 0 1600 140" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-[calc(100%-1px)] block h-[70px] w-full md:h-[120px]">
              <path d="M0 140V92C120 104 200 104 400 74S800 50 980 42S1340 96 1600 46V140Z" fill="#070b1a" />
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[24svh] bg-gradient-to-b from-[#070b1a] to-transparent" />
          </>
        )}
        <div className={`river-text pointer-events-none relative ${scenery === 'own' ? '-mt-[100lvh]' : ''}`}>
          <div className="flex min-h-[100svh] flex-col items-center px-5 pt-[max(15svh,110px)] short:pt-20 text-center [&_a]:pointer-events-auto">
            <SectionHeading tone="light" align="center" eyebrow="The journey continues" title="Claim your place in the kingdom" />
            <div className="mt-8">{register}</div>
          </div>
          <div className="bg-gradient-to-t from-[#04060f] via-[#04060f]/80 to-transparent pt-[34svh] max-lg:from-[#04060f]/95 max-lg:via-[#04060f]/80">
            <div className="pointer-events-auto mx-auto max-w-[1440px] px-5 md:px-10">{links}</div>
            <div className="mx-auto mt-14 max-md:mt-8 flex max-w-[1440px] flex-col items-center justify-between gap-3 border-t border-papyrus/15 px-5 py-6 text-[13px] text-papyrus/75 md:flex-row md:px-10">{legal}</div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer id="contact" className="relative -mt-px overflow-hidden bg-night text-papyrus">
      {/* Papyrus → dusk dune edge */}
      <svg viewBox="0 0 1600 140" preserveAspectRatio="none" aria-hidden="true" className="block h-[70px] w-full bg-papyrus md:h-[120px]">
        <path d={ridge([[-100, 120], [260, 60], [620, 100], [980, 40], [1340, 90], [1700, 50]], 160)} fill="#120c08" />
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-5 pb-10 pt-16 md:px-10 md:pt-24">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <SectionHeading tone="light" eyebrow="The journey continues" title="Claim your place in the kingdom" />
          {register}
        </div>

        <div className="mt-20">{links}</div>
      </div>

      {/* Closing sunset, mirrors the hero */}
      <div aria-hidden="true" className="relative h-[36vh] min-h-[260px]">
        <svg viewBox="0 0 1600 480" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#120c08" />
              <stop offset="0.45" stopColor="#4a1d0e" />
              <stop offset="0.78" stopColor="#a8421b" />
              <stop offset="1" stopColor="#e5873b" />
            </linearGradient>
            <radialGradient id="f-glow" cx="800" cy="350" r="340" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff7df" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff7df" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="480" fill="url(#f-sky)" />
          <circle cx="800" cy="350" r="340" fill="url(#f-glow)" />
          <circle cx="800" cy="340" r="76" fill="#fff7df" />
          <g fill="#4a1f10">
            <path d={ls} /><path d={rs} /><path d={gs} />
          </g>
          <g fill="#7a3519">
            <path d={ll} /><path d={rl} /><path d={gl} />
          </g>
          <g fill="#120c08">
            {palm(170, 445, 165, -12).map((d, i) => <path key={i} d={d} />)}
            {palm(1440, 445, 180, 14).map((d, i) => <path key={`r${i}`} d={d} />)}
            <path d={ridge([[-100, 412], [300, 402], [800, 442], [1300, 398], [1700, 412]], 560)} />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-5 pb-6 text-[13px] text-papyrus/60 max-md:bg-gradient-to-t max-md:from-night max-md:via-night/85 max-md:to-transparent max-md:pt-14 max-md:text-papyrus/85 md:flex-row md:px-10">
          {legal}
        </div>
      </div>
    </footer>
  );
}
