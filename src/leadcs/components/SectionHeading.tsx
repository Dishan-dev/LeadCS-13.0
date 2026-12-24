import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../lib/motion';

type Props = {
  eyebrow: string;
  title: string;
  intro?: string;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
};

/** Masked kinetic headline that slides up into place on scroll. */
export default function SectionHeading({ eyebrow, title, intro, tone = 'dark', align = 'left' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-line]', {
        yPercent: 110,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: ref.current, start: 'top 82%' },
      });
      gsap.from('[data-fade]', {
        opacity: 0,
        y: 18,
        duration: 1,
        ease: 'power3.out',
        delay: 0.25,
        scrollTrigger: { trigger: ref.current, start: 'top 82%' },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const fg = tone === 'dark' ? 'text-ink' : 'text-papyrus';
  const muted = tone === 'dark' ? 'text-ink-muted' : 'text-papyrus/70';
  const eyebrowColor = tone === 'dark' ? 'text-terracotta' : 'text-gold';
  const words = title.split(' ');

  return (
    <div ref={ref} className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-4xl`}>
      <p data-fade className={`mb-5 font-nav text-[13px] font-medium uppercase tracking-[0.28em] ${eyebrowColor}`}>
        {eyebrow}
      </p>
      <h2 className={`font-display text-[clamp(2.4rem,6vw,5rem)] max-[359px]:text-[2rem] short:text-[2rem] font-normal uppercase leading-[1.02] tracking-[0.04em] ${fg}`} style={{ textWrap: 'balance' }}>
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span data-line className="inline-block">
              {w}
              {i < words.length - 1 ? '\u00A0' : ''}
            </span>
          </span>
        ))}
      </h2>
      {intro && (
        <p data-fade className={`mt-6 max-w-2xl text-[17px] leading-relaxed md:text-lg ${muted} ${align === 'center' ? 'mx-auto' : ''}`}>
          {intro}
        </p>
      )}
    </div>
  );
}
