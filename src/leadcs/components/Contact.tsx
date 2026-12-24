import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { NAV, PAGES, SITE } from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import GoldButton from './GoldButton';
import Logo from './Logo';
import { setRiver } from '../lib/riverSound';
import { canRun3D, clamp01, joinWorld } from './world/can';

/** 0 = the river is dark, 1 = the sky is full of lanterns. */
export const risen = (r: DOMRect, vh: number) => (prefersReducedMotion() ? 1 : Math.min(1, Math.max(0, (vh * 0.1 - r.top) / (r.height - vh))));

const isSet = (href: string) => href !== '' && href !== '#';

/**
 * The last screen: the river again, at night. One lantern is lit from the boat, then the whole sky; the page ends here.
 * On the home page the evening scene lies behind it already (`shared`).
 */
export default function Contact({ shared = false }: { shared?: boolean }) {
  const crown = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(() => !canRun3D());
  const onHome = !/team|gallery/.test(window.location.pathname);
  const socials = SITE.socials.filter((s) => isSet(s.href));
  const hasMail = !SITE.email.endsWith('.example');

  useEffect(() => {
    if (still || shared) return;
    const el = crown.current!;
    let leave: (() => void) | undefined;
    const join = () =>
      (leave ??= joinWorld({
        name: 'night',
        order: 2,
        host: host.current!,
        make: () => import('./night/NightScene').then((m) => m.NightScene),
        ease: 0.01,
        locate: (vh) => {
          const r = el.getBoundingClientRect();
          return { on: r.top < vh && r.bottom > 0, at: 1 + risen(r, vh) };
        },
        onAway: () => setRiver('night', 0),
        onFrame: (at) => setRiver('night', 0.8 * clamp01((at - 1) * 4)),
        onFail: () => setStill(true),
      }));
    // built once the visitor is on the way down
    const io = new IntersectionObserver(([e]) => e.isIntersecting && join(), { rootMargin: '200% 0px' });
    io.observe(el);
    return () => {
      io.disconnect();
      leave?.();
    };
  }, [still, shared]);

  useEffect(() => {
    const scene = crown.current!;
    const ui = scene.querySelector<HTMLElement>('[data-crown-ui]')!;
    const base = scene.querySelector<HTMLElement>('[data-crown-base]')!;
    const tick = () => {
      const r = scene.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = risen(r, window.innerHeight);
      const show = (node: HTMLElement, from: number, over: number) => {
        const o = Math.min(1, Math.max(0, (p - from) / over));
        node.style.opacity = o.toFixed(3);
        node.style.transform = `translateY(${((1 - o) * 46).toFixed(1)}px)`;
        node.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      };
      show(ui, 0.5, 0.2);
      // last of all, the links rise into the foot of the same screen: the page ends here
      show(base, 0.8, 0.16);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <footer className={`ending ${shared ? 'ending--shared' : ''}`}>
      <div ref={crown} className="crown">
        <div className="crown__stage">
          {shared ? null : still ? <div aria-hidden="true" className="poster" style={{ backgroundImage: 'url(/assets/posters/night.webp)' }} /> : <div ref={host} className="world" />}
          <div aria-hidden="true" className="crown__shade" />
          <div data-crown-ui className="crown__ui">
            <h2 className="section-title">
              Claim your place <span className="metal-gold">in the crown</span>
            </h2>
            <div className="ask">
              {isSet(SITE.registerFormUrl) ? (
                <GoldButton href={SITE.registerFormUrl} target="_blank" rel="noreferrer">
                  Register now
                </GoldButton>
              ) : (
                <GoldButton>Registration opens soon</GoldButton>
              )}
              {SITE.contacts.map((c) => (
                <address key={c.email}>
                  <b>{c.name}</b>
                  <span>{c.role}</span>
                  <a href={`tel:+94${c.phone.replace(/\D/g, '').slice(1)}`}>{c.phone}</a>
                  <a href={`mailto:${c.email}`}>
                    <span>
                      {c.email.split('@')[0]}
                      <wbr />@{c.email.split('@')[1]}
                    </span>
                  </a>
                </address>
              ))}
            </div>
          </div>
          <div data-crown-base className="ending__base">
            <Logo className="text-papyrus" />
            <nav aria-label="Footer">
              <ul>
                {NAV.map((n) => (
                  <li key={n.id}>
                    <a
                      href={PAGES[n.id] ?? (onHome ? `#${n.id}` : n.id === 'home' ? '/' : `/#${n.id}`)}
                      onClick={(e) => {
                        if (PAGES[n.id] || (!onHome && n.id !== 'contact')) return;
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
        {/* every Register link lands here, where the lanterns are up */}
        <div id="contact" className="crown__anchor" />
      </div>
    </footer>
  );
}
