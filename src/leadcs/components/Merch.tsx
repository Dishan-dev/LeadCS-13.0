import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { MERCH, MERCH_ANNOUNCED, PAGES, shadowOf, type MerchItem } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import Portrait from './Portrait';

/** One piece in its lit niche: only its shadow until the merch is announced, then its front, and its back on hover (or on tap). */
function Piece({ item }: { item: MerchItem }) {
  const [back, setBack] = useState(false);
  if (!MERCH_ANNOUNCED)
    return (
      <li data-piece className="piece piece--secret">
        <span className="piece__niche">
          <span aria-hidden="true" className="piece__light" />
          <span data-garment className="piece__garment">
            <Portrait className="piece__front" src={shadowOf(item)} alt="" width={560} height={656} loading="lazy" />
          </span>
        </span>
        <h3>{item.note}</h3>
        <p>Coming soon</p>
      </li>
    );
  return (
    <li data-piece className="piece">
      <button
        type="button"
        className="piece__niche"
        data-back={back ? '' : undefined}
        aria-pressed={back}
        aria-label={`${item.name}: show the ${back ? 'front' : 'back'}`}
        onClick={() => setBack((b) => !b)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setBack(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setBack(false)}
      >
        <span aria-hidden="true" className="piece__light" />
        <span data-garment className="piece__garment">
          <Portrait className="piece__front" src={item.images[0]} alt="" width={880} height={1040} loading="lazy" />
          <Portrait className="piece__back" src={item.images[1]} alt="" width={880} height={1040} loading="lazy" />
        </span>
      </button>
      <h3>{item.name}</h3>
      <p>{item.note}</p>
    </li>
  );
}

export default function Merch() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-merch-line]', { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: ref.current, start: 'top 68%', toggleActions: 'play none none reverse' } });
      gsap.utils.toArray<HTMLElement>('[data-piece]').forEach((el, i) => {
        const st = { trigger: el, start: 'top 82%', toggleActions: 'play none none reverse' };
        // the lamp over each niche comes on, then the piece is lowered into it
        gsap.from(el.querySelector('.piece__light'), { opacity: 0, duration: 0.9, delay: i * 0.12, ease: 'power2.in', scrollTrigger: st });
        gsap.from(el.querySelector('[data-garment]'), { yPercent: -34, rotate: i % 2 ? 7 : -7, opacity: 0, duration: 1.5, delay: 0.25 + i * 0.12, ease: 'expo.out', scrollTrigger: st });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="merch" ref={ref} className="hold" aria-labelledby="merch-title">
      <div className="hold__in shop">
      <div className="shop__head">
        <h2 id="merch-title" className="section-title">
          <span className="about__mask">
            <span data-merch-line>Wear the</span>
          </span>{' '}
          <span className="about__mask">
            <span data-merch-line className="metal-gold">
              prophecy
            </span>
          </span>
        </h2>
        <a href={PAGES.merch} className="stone-btn">
          {MERCH_ANNOUNCED ? 'Open the shop' : 'See the shadows'}
        </a>
      </div>
      <ul className="shop__row">
        {MERCH.map((m) => (
          <Piece key={m.name} item={m} />
        ))}
      </ul>
      </div>
    </section>
  );
}
