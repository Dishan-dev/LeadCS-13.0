import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { NAV, SITE } from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import GoldButton from './GoldButton';
import Logo from './Logo';
import { useStage } from '../hooks/useStage';

/** 0 = loose coins, 1 = the queen stands. */
const gathered = (r: DOMRect, vh: number) => (prefersReducedMotion() ? 1 : Math.min(1, Math.max(0, (vh * 0.25 - r.top) / (r.height - vh * 0.85))));

const isSet = (href: string) => href !== '' && href !== '#';

/** The last scene: loose gold on the floor gathers into the queen, and the visitor is asked to be one of the coins. */
export default function Contact() {
  const crown = useRef<HTMLDivElement>(null);
  useStage(crown, async (canvas, ready) => new (await import('./stage/CrownStage')).CrownStage(canvas, ready), gathered);
  const onTeamPage = typeof window !== 'undefined' && window.location.pathname.includes('team');
  const socials = SITE.socials.filter((s) => isSet(s.href));
  const hasMail = !SITE.email.endsWith('.example');

  useEffect(() => {
    const scene = crown.current!;
    const ui = scene.querySelector<HTMLElement>('[data-crown-ui]')!;
    const base = scene.querySelector<HTMLElement>('[data-crown-base]')!;
    const tick = () => {
      const r = scene.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = gathered(r, window.innerHeight);
      const show = (node: HTMLElement, from: number, over: number) => {
        const o = Math.min(1, Math.max(0, (p - from) / over));
        node.style.opacity = o.toFixed(3);
        node.style.transform = `translateY(${((1 - o) * 46).toFixed(1)}px)`;
        node.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      };
      show(ui, 0.62, 0.22);
      // last of all, the links rise into the foot of the same screen: the page ends here
      show(base, 0.9, 0.1);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <footer className="ending">
      <div ref={crown} className="crown">
        <div className="crown__stage">
          <canvas data-still="/assets/posters/crown.webp" aria-hidden="true" className="crown__canvas" />
          <div aria-hidden="true" className="crown__shade" />
          <div data-crown-ui className="crown__ui">
            <h2 className="section-title">
              Claim your place <span className="metal-gold">in the crown</span>
            </h2>
            {isSet(SITE.registerFormUrl) ? (
              <GoldButton href={SITE.registerFormUrl} target="_blank" rel="noreferrer">
                Register now
              </GoldButton>
            ) : (
              <GoldButton>Registration opens soon</GoldButton>
            )}
          </div>
          <div data-crown-base className="ending__base">
            <Logo className="text-papyrus" />
            <nav aria-label="Footer">
              <ul>
                {NAV.map((n) => (
                  <li key={n.id}>
                    <a
                      href={n.id === 'team' ? '/team.html' : onTeamPage ? (n.id === 'home' ? '/' : `/#${n.id}`) : `#${n.id}`}
                      onClick={(e) => {
                        if (n.id === 'team' || (onTeamPage && n.id !== 'contact')) return;
                        e.preventDefault();
                        scrollToTarget(`#${n.id}`);
                      }}
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            {(hasMail || socials.length > 0) && (
              <ul>
                {hasMail && (
                  <li>
                    <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                  </li>
                )}
                {socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p>
              © {new Date().getFullYear()} {SITE.org} <a href="/credits.html" className="ml-4">Credits</a>
            </p>
          </div>
        </div>
        {/* every Register link lands here, where the queen is complete */}
        <div id="contact" className="crown__anchor" />
      </div>
    </footer>
  );
}
