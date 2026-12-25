import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { MERCH, MERCH_ANNOUNCED, priceOf, shadowOf, type MerchItem } from '../data';
import { addToBag } from '../lib/bag';
import { isFinePointer, prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { clamp01 } from './world/can';
import { GoldFace } from './GoldButton';
import Portrait from './Portrait';

/**
 * The merch behind a linen curtain with a fire behind it. Scrolling walks the visitor sideways along the cloth, and all
 * there is to see of each piece is its shadow. The light follows the pointer, so the shadows lean away from it.
 * With MERCH_ANNOUNCED the pieces hang in front of the cloth instead, with their sizes and a way into the bag.
 */
export default function Shop() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
    const [stage, light, back, front, cloth] = ['.drape__stage', '.drape__light', '.drape__back', '.drape__front', '.drape__cloth'].map($);
    const pieces = Array.from(el.querySelectorAll<HTMLElement>('[data-hang]'), (node) => ({ node, x: 0, w: 0 }));
    const still = prefersReducedMotion();
    let travel = 0;
    let fold = 1;
    const measure = () => {
      travel = front.offsetWidth - stage.clientWidth;
      fold = stage.clientHeight * (2400 / 1350);
      for (const p of pieces) {
        const panel = p.node.closest<HTMLElement>('.drape__panel')!;
        p.x = panel.offsetLeft + panel.offsetWidth / 2;
        p.w = panel.offsetWidth;
      }
    };
    measure();
    window.addEventListener('resize', measure);

    const mouse = { x: 0.5, y: 0.42 };
    const at = { x: 0.5, y: 0.42 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth;
      mouse.y = e.clientY / window.innerHeight;
    };
    const hand = isFinePointer();
    if (hand) window.addEventListener('pointermove', onMove, { passive: true });

    let was = -1;
    let swing = 0;
    let speed = 0;
    const tick = (t: number, ms: number) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const dt = Math.min(ms / 1000, 0.05);
      const x = clamp01(-r.top / (r.height - stage.offsetHeight)) * travel;
      if (was < 0) was = x;
      // they hang on strings: walking past sets them swinging
      if (!still) {
        speed += (-(x - was) * 0.09 - swing * 26 - speed * 3.2) * dt * 3;
        swing = Math.max(-9, Math.min(9, swing + speed * dt * 3));
      }
      was = x;
      // without a pointer someone carries the fire up and down behind the cloth
      if (!hand && !still) mouse.x = 0.5 + 0.34 * Math.sin(t * 0.55);
      at.x += (mouse.x - at.x) * Math.min(1, dt * 5);
      at.y += (mouse.y - at.y) * Math.min(1, dt * 5);
      const wide = stage.clientWidth;
      front.style.transform = `translate3d(${-x}px, 0, 0)`;
      back.style.transform = `translate3d(${-x}px, 0, 0)`;
      cloth.style.transform = `translate3d(${-(x % fold)}px, 0, 0)`;
      // a fire is never quite still
      const fire = still ? 1 : 0.93 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 17);
      light.style.transform = `translate3d(${((at.x - 0.5) * 46).toFixed(2)}%, ${((at.y - 0.42) * 30).toFixed(2)}%, 0)`;
      light.style.opacity = fire.toFixed(3);
      for (const p of pieces) {
        const off = (p.x - x - wide / 2) / wide; // 0 in the middle of the screen
        if (Math.abs(off) > 1.1) continue;
        // further from the light's middle a shadow is larger and fainter
        const far = Math.min(1, Math.abs(off) * 1.25);
        const [sx, sy] = [(0.5 + off - at.x) * 90, (0.42 - at.y) * 46];
        p.node.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${swing.toFixed(2)}deg) scale(${(1 + far * 0.22).toFixed(3)})`;
        p.node.style.opacity = (1 - far * 0.55).toFixed(3);
      }
    };
    gsap.ticker.add(tick);
    // the Tab key walks along the cloth too
    const reach = (e: FocusEvent) => {
      const panel = (e.target as HTMLElement).closest<HTMLElement>('.drape__panel');
      stage.scrollLeft = 0;
      if (!panel || !(e.target as HTMLElement).matches(':focus-visible')) return;
      const goal = clamp01((panel.offsetLeft + panel.offsetWidth / 2 - stage.clientWidth / 2) / travel);
      scrollToTarget(window.scrollY + el.getBoundingClientRect().top + goal * (el.offsetHeight - stage.offsetHeight));
    };
    front.addEventListener('focusin', reach);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      front.removeEventListener('focusin', reach);
    };
  }, []);

  return (
    <section ref={root} className={`drape ${MERCH_ANNOUNCED ? 'drape--open' : ''}`} style={{ '--n': MERCH.length } as CSSProperties} aria-label="LeadCS 13.0 merch">
      <div className="drape__stage">
        <div aria-hidden="true" className="drape__light" />
        {/* behind the cloth */}
        <div aria-hidden="true" className="drape__track drape__back">
          <div className="drape__panel drape__panel--title">
            <span className="drape__word">{MERCH_ANNOUNCED ? 'It is here' : 'Coming soon'}</span>
          </div>
          {MERCH.map((m) => (
            <div key={m.model} className="drape__panel">
              <img data-hang src={shadowOf(m)} alt="" width={560} height={656} className="drape__shadow" />
            </div>
          ))}
          <div className="drape__panel drape__panel--title">
            <span className="drape__word drape__word--end">Wait for it</span>
          </div>
        </div>
        <div aria-hidden="true" className="drape__cloth" />
        <div aria-hidden="true" className="drape__edge" />
        {/* in front of it */}
        <div className="drape__track drape__front">
          <div className="drape__panel drape__panel--title">
            <h1 className="sr-only">LeadCS 13.0 merch{MERCH_ANNOUNCED ? '' : ': coming soon'}</h1>
            <p className="drape__say">
              {MERCH_ANNOUNCED ? 'The LeadCS 13.0 merch is out. Scroll along the cloth.' : 'The LeadCS 13.0 merch is still behind the linen. Scroll along it, and see what the light gives away.'}
            </p>
          </div>
          {MERCH.map((m) => (
            <article key={m.model} id={m.model} className="drape__panel">
              {MERCH_ANNOUNCED ? <OnSale item={m} /> : (
                <div className="drape__label">
                  <h2>{m.note}</h2>
                  <p>{m.teaser}</p>
                </div>
              )}
            </article>
          ))}
          <div className="drape__panel drape__panel--title">
            <div className="drape__say">
              <p>{MERCH_ANNOUNCED ? 'Not sure about a size? Just ask.' : 'The designs, sizes and prices will be shown on this page.'}</p>
              <button type="button" className="hero-gold hero-gold--small" onClick={() => scrollToTarget('#contact')}>
                <GoldFace>Ask about the merch</GoldFace>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** One piece, once it may be seen: front and back, sizes, and into the bag. */
function OnSale({ item }: { item: MerchItem }) {
  const [back, setBack] = useState(false);
  const [size, setSize] = useState(item.sizes.includes('M') ? 'M' : (item.sizes[0] ?? ''));
  const [added, setAdded] = useState(false);
  const art = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const add = () => {
    addToBag(item.model, size);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1900);
    if (!prefersReducedMotion()) flyToBag(art.current!, item.images[back ? 1 : 0]);
  };
  return (
    <div className="sale">
      <button ref={art} type="button" className="sale__art" data-back={back ? '' : undefined} aria-label={`${item.name}: turn to the ${back ? 'front' : 'back'}`} onClick={() => setBack((b) => !b)}>
        <span className="sale__turn">
          <Portrait src={item.images[0]} alt="" width={880} height={1040} />
          <Portrait src={item.images[1]} alt="" width={880} height={1040} />
        </span>
      </button>
      <div className="sale__copy">
        <h2>{item.name}</h2>
        <p>
          {item.note} <span>{priceOf(item)}</span>
        </p>
        {item.sizes.length > 0 && (
          <fieldset className="sale__sizes">
            <legend className="sr-only">Size</legend>
            {item.sizes.map((s) => (
              <label key={s}>
                <input type="radio" name={`${item.model}-size`} value={s} checked={size === s} onChange={() => setSize(s)} />
                <span>{s}</span>
              </label>
            ))}
          </fieldset>
        )}
        <button type="button" className="hero-gold hero-gold--small" onClick={add}>
          <GoldFace>{added ? 'In your bag' : 'Put it in my bag'}</GoldFace>
        </button>
        <span role="status" className="sr-only">
          {added ? `${item.name}${size ? `, size ${size},` : ''} is in your bag` : ''}
        </span>
      </div>
    </div>
  );
}

/** The piece itself flies up into the bag in the menu. */
function flyToBag(from: HTMLElement, src: string) {
  const a = from.getBoundingClientRect();
  const nav = document.querySelector<HTMLElement>('[data-site-nav]');
  nav?.removeAttribute('data-gone');
  const target = document.querySelector<HTMLElement>('[data-bag]');
  if (!target) return;
  const ghost = new Image();
  ghost.src = src;
  ghost.alt = '';
  ghost.className = 'sale__ghost';
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(ghost);
  // where the bag stands once the menu is back
  const b = target.getBoundingClientRect();
  const shift = nav ? Math.min(0, nav.getBoundingClientRect().top) : 0;
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top - shift + b.height / 2 - (a.top + a.height / 2);
  gsap
    .timeline({ onComplete: () => ghost.remove() })
    .to(ghost, { x, duration: 0.85, ease: 'power2.in' }, 0)
    .to(ghost, { y, duration: 0.85, ease: 'back.in(1.1)' }, 0)
    .to(ghost, { scale: 0.05, rotate: 24, duration: 0.85, ease: 'power2.in' }, 0)
    .to(ghost, { opacity: 0, duration: 0.12 }, 0.75)
    .fromTo(target, { scale: 1 }, { scale: 1.35, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.82);
}
