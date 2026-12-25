import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { FAQS } from '../data';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

/** Questions cut into one wall of stone. The torch heats the letters it passes; the one you choose opens. */
export default function Faq() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    const el = ref.current!;
    if (prefersReducedMotion()) return;
    const wall = el.querySelector<HTMLElement>('[data-faq-wall]')!;
    const onMove = (e: PointerEvent) => {
      const r = wall.getBoundingClientRect();
      wall.style.setProperty('--x', `${e.clientX - r.left}px`);
      wall.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    if (isFinePointer()) wall.addEventListener('pointermove', onMove, { passive: true });
    const ctx = gsap.context(() => {
      const st = { trigger: el, start: 'top 62%', toggleActions: 'play none none reverse' };
      gsap.from('[data-faq-line]', { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: st });
      gsap.from('[data-faq-row]', { clipPath: 'inset(0% 100% 0% 0%)', x: -30, duration: 1.1, ease: 'expo.out', stagger: 0.08, delay: 0.15, scrollTrigger: st });
    }, el);
    return () => {
      wall.removeEventListener('pointermove', onMove);
      ctx.revert();
    };
  }, []);

  return (
    <section id="faq" ref={ref} className="hold" aria-labelledby="faq-title">
      <div className="hold__in asked">
      <h2 id="faq-title" className="section-title asked__title">
        <span className="about__mask">
          <span data-faq-line>Before</span>
        </span>
        <span className="about__mask">
          <span data-faq-line className="metal-gold">
            night falls
          </span>
        </span>
      </h2>
      <div data-faq-wall className="asked__wall">
        {FAQS.map((f, i) => (
          <div key={f.q} data-faq-row className="asked__row" data-open={open === i ? '' : undefined}>
            <h3>
              <button type="button" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                {f.q}
                <span aria-hidden="true" className="asked__mark" />
              </button>
            </h3>
            <div id={`faq-${i}`} className="asked__answer" inert={open !== i}>
              <p>{f.a}</p>
            </div>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}
