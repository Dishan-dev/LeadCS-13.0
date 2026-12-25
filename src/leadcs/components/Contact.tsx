import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { NAV, PAGES, SITE } from '../data';
import { followFocus, prefersReducedMotion, scrollToTarget, setAway } from '../lib/motion';
import Ask from './Ask';
import BecomePartner from './BecomePartner';
import { CALENDAR } from './CalendarButton';
import GoldButton, { GoldFace } from './GoldButton';
import Logo from './Logo';
import { setRiver } from '../lib/riverSound';
import { canRun3D, clamp01, joinWorld } from './world/can';
import type { NightScene } from './night/NightScene';

/** 0 = the river is dark, 1 = the sky is full of lanterns. */
export const risen = (r: DOMRect, vh: number) => (prefersReducedMotion() ? 1 : Math.min(1, Math.max(0, (vh * 0.1 - r.top) / (r.height - vh))));

/** The visitor has pressed "Light it". */
let struck = false;

/** Tells the night where the visitor is: their lantern is lit by them, or once they scroll on without it. */
export const tellNight = (night: NightScene, r: DOMRect, vh: number) => {
  // back at the sunset the lantern is blank again
  if (r.top > vh * 1.4) struck = false;
  else if (risen(r, vh) > LIT_BY) struck = true;
  night.present = clamp01((vh * 0.6 - r.top) / (vh * 0.35));
  // behind the contacts the sky is quiet; the lanterns come back with the last screen
  night.called = struck && night.present > 0.35;
};
const LIT_BY = 0.34;

const isSet = (href: string) => href !== '' && href !== '#';

/**
 * The last screen: the river again, at night. The visitor lights the one lantern on the boat, then the whole sky follows; the page ends here.
 * On the home page the evening scene lies behind it already (`shared`).
 */
export default function Contact({ shared = false }: { shared?: boolean }) {
  const crown = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(() => !canRun3D());
  const onHome = !/team|gallery|merch/.test(window.location.pathname);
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
        onFrame: (at, scene) => {
          if (scene) tellNight(scene as NightScene, el.getBoundingClientRect(), window.innerHeight);
          setRiver('night', 0.8 * clamp01((at - 1) * 4));
        },
        onFail: () => setStill(true),
      }));
    // built once the visitor is on the way down
    const io = new IntersectionObserver(([e]) => e.isIntersecting && join(), { rootMargin: '400% 0px' });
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
    const blank = scene.querySelector<HTMLElement>('[data-crown-blank]');
    const light = blank?.querySelector('button');
    for (const node of [blank, ui, base]) if (node) setAway(node, true);
    let here = 0;
    /** How far the sound button has to step up. */
    let lifted = '';
    const tick = () => {
      const r = scene.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = risen(r, window.innerHeight);
      const show = (node: HTMLElement, from: number, over: number) => {
        const o = Math.min(1, Math.max(0, (p - from) / over));
        node.style.opacity = o.toFixed(3);
        node.style.transform = `translateY(${((1 - o) * 46).toFixed(1)}px)`;
        setAway(node, o < 0.01);
        return o;
      };
      if (blank) {
        const on = !struck && p < LIT_BY && r.top < window.innerHeight * 0.06;
        here += ((on ? 1 : 0) - here) * 0.09;
        blank.style.opacity = here.toFixed(3);
        setAway(blank, !on);
        light!.tabIndex = struck ? -1 : 0;
      }
      show(ui, 0.5, 0.2);
      // last of all, the links rise into the foot of the same screen: the page ends here
      const foot = `${Math.round(show(base, 0.8, 0.16) * base.offsetHeight)}px`;
      if (foot !== lifted) document.documentElement.style.setProperty('--foot', (lifted = foot));
    };
    gsap.ticker.add(tick);
    const unfollow = followFocus(scene, (el) => (el === blank ? window.scrollY + scene.getBoundingClientRect().top + 2 : document.documentElement.scrollHeight));
    return () => {
      gsap.ticker.remove(tick);
      unfollow();
    };
  }, []);

  return (
    <footer className={`ending ${shared ? 'ending--shared' : ''}`}>
      <Ask />
      <div ref={crown} className="crown">
        <div className="crown__stage">
          {shared ? null : still ? <div aria-hidden="true" className="poster poster--night" /> : <div ref={host} className="world" />}
          <div aria-hidden="true" className="crown__shade" />
          {!still && (
            <div data-crown-blank className="crown__blank">
              <p>This lantern is blank. It is yours.</p>
              <button type="button" className="hero-gold hero-gold--small" onClick={() => (struck = true)}>
                <GoldFace>Light it</GoldFace>
              </button>
            </div>
          )}
          <div data-crown-ui className="crown__ui">
            <h2 className="section-title">
              Claim your place <span className="metal-gold">in the crown</span>
            </h2>
            <GoldButton href={SITE.registerUrl}>Register now</GoldButton>
            <p className="crown__ask">
              {CALENDAR && (
                <>
                  <a {...CALENDAR}>Put {SITE.dates} in your calendar</a>
                  <br />
                </>
              )}
              Want to know more?{' '}
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#contact');
                }}
              >
                Ask Methmi or Aaqilah
              </a>
              , or <BecomePartner className="crown__link">become a partner</BecomePartner>
            </p>
          </div>
          <div data-crown-base className="ending__base">
            <Logo className="text-papyrus" />
            <nav aria-label="Footer">
              <ul>
                {[...NAV, { id: 'partners', label: 'Partners' }].map((n) => (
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
            {hasMail && (
              <p>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </p>
            )}
            {/* one line, so that the foot stays low enough on a phone */}
            <p>
              © {SITE.orgFull}
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="ml-4">
                  {s.label}
                </a>
              ))}
              <a href="/credits.html" className="ml-4">
                Credits
              </a>
            </p>
          </div>
        </div>
        {/* every Register link lands here, where the lanterns are up */}
        <div id="register" className="crown__anchor" />
      </div>
    </footer>
  );
}
