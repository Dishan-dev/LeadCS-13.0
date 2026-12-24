import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Instagram } from 'lucide-react';
import { CONTACTS, NAV, SITE, type PageId } from '../data';
import { ocMembers } from '../content/team';
import { scrollToTarget } from '../lib/motion';
import { navHref, scrollsInPlace } from '../lib/nav';
import '../hands.css';

/* PLACEHOLDER handwriting, used until each organizer's real signature is set in content/team.ts.
   `size` evens out how large each font draws. The fonts are declared in hands.css. */
const HANDS = [
  { font: 'Mrs Saint Delafield', size: 1.4 },
  { font: 'Reenie Beanie', size: 1.15 },
  { font: 'Homemade Apple', size: 0.72 },
  { font: 'Covered By Your Grace', size: 0.95 },
  { font: 'Herr Von Muellerhoff', size: 1.35 },
  { font: 'Nothing You Could Do', size: 0.8 },
  { font: 'Zeyada', size: 1.18 },
  { font: 'Rock Salt', size: 0.58 },
  { font: 'La Belle Aurore', size: 1.05 },
];
const CAPTION_FONT = 'Reenie Beanie';

/* People don't sign in rows: each one gets its own tilt, size and drop. Everyone shares one pen. */
const TILT = [-6, 4, -2, 7, -8, 2, -4, 5, -3, 8, -6];
const SCALE = [1.32, 0.86, 1.06, 1.42, 0.9, 1.16, 0.8];
const DROP = [0, 8, -6, 4, -9, 10, -3, 6];

/* The three prints, left to right: which photo, and how it lies on the wall. */
const PRINTS = [
  { photo: 1, frame: 'z-0 w-[34%] mt-8 -rotate-[6deg] hover:-rotate-[2deg]', ratio: 'aspect-[4/5]', caption: '' },
  { photo: 0, frame: 'z-10 w-[49%] -mx-[7%] rotate-[1.5deg] hover:rotate-0', ratio: 'aspect-[4/3]', caption: 'text-center' },
  { photo: 2, frame: 'z-0 w-[31%] mt-12 rotate-[6.5deg] hover:rotate-[2deg]', ratio: 'aspect-[4/5]', caption: 'text-right' },
];

const inkLink = 'underline decoration-1 underline-offset-4 decoration-ink/30 transition-colors hover:text-terracotta hover:decoration-terracotta';

/** The last wall: one screen tall on desktop, painted with craftsmen at work and signed by everyone building the conference. */
export default function Contact({ page = 'home' }: { page?: PageId }) {
  const wallRef = useRef<HTMLUListElement>(null);
  const [signed, setSigned] = useState(false);

  // The names write themselves in once, when the wall comes into view.
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSigned(true);
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(wall);
    return () => io.disconnect();
  }, []);

  return (
    <footer id="contact" data-nav-tone="light" data-torch="light" className="stone relative isolate -mt-px flex flex-col overflow-hidden bg-papyrus text-ink lg:min-h-svh">
      {SITE.footerMural && (
        <img
          src={SITE.footerMural}
          alt=""
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full select-none object-cover opacity-30 mix-blend-multiply [mask-image:radial-gradient(ellipse_60%_68%_at_50%_52%,rgba(0,0,0,0.16)_50%,#000_100%)]"
        />
      )}
      <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col justify-between px-6 pb-7 pt-14 md:px-10 lg:pb-4 lg:pt-[92px]">
        <div className="grid items-center gap-x-10 gap-y-10 lg:my-auto lg:grid-cols-[1fr_1.2fr]">
          {/* Left: tagline, register CTA, behind-the-scenes link */}
          <div>
            <h2 className="max-w-[13ch] font-display text-[clamp(2.7rem,5.4vw,6.4rem)] lg:text-[clamp(2.5rem,min(5.4vw,12.5svh-39px),6.4rem)] font-normal uppercase leading-[0.98] tracking-[0.03em]">
              {SITE.tagline}.
            </h2>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mt-[min(1.75rem,2.8svh)]">
              <a
                href={SITE.registerFormUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center rounded-full bg-terracotta px-7 font-monument text-[15px] font-bold uppercase tracking-[0.1em] text-white transition-[background-color,transform] duration-300 hover:bg-ink active:scale-[0.97]"
              >
                Register now
              </a>
              <p className="font-monument text-[17px] font-semibold">
                {SITE.name} {SITE.edition}, {SITE.dates}
              </p>
            </div>
            <a
              href={SITE.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className={`mt-6 inline-flex items-center gap-2.5 py-1 font-monument text-[17px] font-semibold lg:mt-[min(1.5rem,2.4svh)] ${inkLink}`}
            >
              <Instagram size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              Go behind the scenes on Instagram
            </a>
          </div>

          {/* Right: real candid prints, taped to the wall */}
          <div className="relative mx-auto flex w-full max-w-[560px] items-start justify-center py-4 lg:mx-0 lg:max-w-[clamp(440px,110svh-209px,900px)] lg:py-1 lg:justify-self-end">
            {PRINTS.map(({ photo, frame, ratio, caption }) => {
              const p = SITE.footerPhotos[photo];
              if (!p) return null;
              return (
                <figure
                  key={p.src}
                  className={`relative shrink-0 bg-white p-1.5 pb-1 shadow-[0_2px_4px_rgba(30,20,13,0.3),0_16px_28px_-14px_rgba(30,20,13,0.5)] transition-transform duration-300 hover:z-20 md:p-2 md:pb-1.5 ${frame}`}
                >
                  <span aria-hidden="true" className="absolute -top-2.5 left-1/2 z-10 h-5 w-[26%] -translate-x-1/2 -rotate-2 bg-[#e3cc94]/85 shadow-[0_1px_2px_rgba(30,20,13,0.2)] md:-top-3 md:h-6" />
                  <div className={`overflow-hidden ${ratio}`}>
                    <img src={p.src} alt={p.alt} loading="lazy" decoding="async" className="block h-full w-full object-cover" />
                  </div>
                  <figcaption className={`px-1 pt-1 text-[19px] leading-6 md:text-[26px] md:leading-7 ${caption}`} style={{ fontFamily: `'${CAPTION_FONT}', cursive` }}>
                    {p.caption}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>

        {/* The signature wall */}
        <div className="mt-10 lg:mt-4">
          <ul
            ref={wallRef}
            data-signed={signed}
            aria-label="Signed by the organizing committee"
            className="signature-wall mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-3 gap-y-0 md:gap-x-5 lg:gap-x-[1.5vw]"
          >
            {ocMembers.map((m, i) => {
              const hand = HANDS[i % HANDS.length];
              const scale = SCALE[i % SCALE.length];
              const place: CSSProperties = { transform: `translateY(${DROP[i % DROP.length]}px) rotate(${TILT[i % TILT.length]}deg)` };
              const delay = `${i * 70}ms`;
              return (
                <li key={m.photo} style={place} className="[--sig:22px] md:[--sig:28px] lg:[--sig:clamp(20px,min(2vw,3.2svh),38px)]">
                  {m.signature ? (
                    <img src={m.signature} alt={m.name} decoding="async" className="signature block w-auto" style={{ height: `calc(var(--sig) * ${(scale * 1.3).toFixed(2)})`, transitionDelay: delay }} />
                  ) : (
                    <span
                      className="signature block whitespace-nowrap px-0.5 leading-[1.1] text-ink"
                      style={{ fontFamily: `'${hand.font}', cursive`, fontSize: `calc(var(--sig) * ${(scale * hand.size).toFixed(2)})`, transitionDelay: delay }}
                    >
                      {m.name}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bottom contacts & links */}
        <div className="mt-8 grid gap-x-10 gap-y-5 border-t border-ink/25 pt-4 text-[15px] leading-6 lg:mt-4 lg:pt-3 lg:[@media(max-height:800px)]:mt-3 lg:[@media(max-height:800px)]:pt-2 lg:[@media(max-height:800px)]:text-[14px] lg:[@media(max-height:800px)]:leading-5 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="font-monument font-bold">Questions? Write to one of us.</p>
            <ul className="mt-0.5">
              {CONTACTS.map((c) => (
                <li key={c.email}>
                  {c.name}, <span className="text-ink-muted">{c.role}</span>{' '}
                  <a href={`mailto:${c.email}`} className={`inline-block break-all ${inkLink}`}>{c.email}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:text-right">
            <nav aria-label="Footer">
              <ul className="flex flex-wrap gap-x-5 font-monument font-semibold lg:justify-end">
                {NAV.filter((n) => n.id !== 'contact').map((n) => (
                  <li key={n.id}>
                    <a
                      href={navHref(n, page)}
                      onClick={(e) => {
                        if (!scrollsInPlace(n, page)) return;
                        e.preventDefault();
                        scrollToTarget(`#${'section' in n ? n.section : n.id}`);
                      }}
                      className={`inline-block py-1 lg:py-0 ${inkLink}`}
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <p className="mt-2 text-ink-muted">© {new Date().getFullYear()} {SITE.org} · <a href="/credits.html" className={inkLink}>Credits</a></p>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="frieze shrink-0" />
    </footer>
  );
}
