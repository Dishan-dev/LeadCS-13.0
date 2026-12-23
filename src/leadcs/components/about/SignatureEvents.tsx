import { useRef } from 'react';
import { SIGNATURE_EVENTS, type SignatureEvent } from '../../content/about';
import { useReveal } from '../../hooks/useReveal';

function EventImage({ event, tall }: { event: SignatureEvent; tall?: boolean }) {
  return (
    <div className={`group/img relative overflow-hidden rounded-[4px] bg-papyrus-deep ${tall ? 'aspect-[4/5]' : 'aspect-[4/3]'}`}>
      <img
        src={event.image}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full scale-[1.6] object-cover transition-transform duration-[1400ms] ease-[var(--ease-expo)] group-hover/img:scale-[1.68]"
        style={{ objectPosition: event.imagePosition ?? '50% 50%', filter: 'sepia(0.15) saturate(0.95) contrast(1.04)' }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/45 via-transparent to-transparent" />
      <span aria-hidden="true" className="absolute bottom-4 left-5 font-hiero text-[2.2rem] leading-none text-papyrus/85">
        {event.glyph}
      </span>
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-papyrus/30" />
    </div>
  );
}

function Highlights({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 space-y-2.5">
      {items.map((h) => (
        <li key={h} className="flex items-baseline gap-3 text-[15px] leading-snug text-ink">
          <span aria-hidden="true" className="h-[5px] w-[5px] shrink-0 -translate-y-[2px] rotate-45 bg-gold-deep" />
          {h}
        </li>
      ))}
    </ul>
  );
}

/** /about, section 2: signature experiences. One feature, then alternating editorial rows. */
export default function SignatureEvents() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const [feature, ...rest] = SIGNATURE_EVENTS;

  return (
    <section ref={ref} id="events" aria-labelledby="events-title" data-nav-tone="light" data-torch="light" className="stone relative bg-papyrus text-ink">
      <div className="mx-auto max-w-[1440px] px-5 pb-12 md:px-10 md:pb-16">
        <header data-reveal className="flex flex-col gap-6 border-t border-ink/15 pt-12 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.3em] text-terracotta">Signature experiences</p>
            <h2 id="events-title" className="mt-3 font-display text-[clamp(2.2rem,5vw,4.4rem)] uppercase leading-[1] tracking-[0.03em]">
              Two days, many trials
            </h2>
          </div>
          <p className="max-w-md font-editorial text-[1.3rem] italic leading-snug text-ink-muted">
            Every part of LeadCS is designed to be lived together, from the first session to the last dance.
          </p>
        </header>

        {feature && (
          <article id={`event-${feature.id}`} className="mt-16 grid scroll-mt-28 items-center gap-10 md:mt-20 md:grid-cols-12 md:gap-14">
            <div data-reveal className="md:col-span-7">
              <EventImage event={feature} />
            </div>
            <div data-reveal className="md:col-span-5">
              <p className="font-nav text-[11px] font-semibold uppercase tracking-[0.26em] text-gold-deep">01 · {feature.when}</p>
              <h3 className="mt-4 font-monument text-[clamp(1.9rem,3.4vw,3rem)] font-bold leading-[1.05]">{feature.title}</h3>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-muted">{feature.summary}</p>
              <Highlights items={feature.highlights} />
            </div>
          </article>
        )}

        <ol className="mt-20 md:mt-28">
          {rest.map((ev, i) => {
            const flip = i % 2 === 1;
            return (
              <li key={ev.id} id={`event-${ev.id}`} className="scroll-mt-28 border-t border-ink/12 py-12 md:py-16">
                <article className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
                  <p data-reveal aria-hidden="true" className={`font-editorial text-[3.4rem] italic leading-none text-gold-deep/60 md:col-span-1 ${flip ? 'md:order-3' : ''}`}>
                    {String(i + 2).padStart(2, '0')}
                  </p>
                  <div data-reveal className={`md:col-span-4 ${flip ? 'md:order-2 md:col-start-8' : 'md:col-start-2'}`}>
                    <EventImage event={ev} tall />
                  </div>
                  <div data-reveal className={`md:col-span-6 ${flip ? 'md:order-1 md:col-start-1' : 'md:col-start-7'}`}>
                    <p className="font-nav text-[11px] font-semibold uppercase tracking-[0.26em] text-gold-deep">{ev.when}</p>
                    <h3 className="mt-3 font-monument text-[clamp(1.6rem,2.6vw,2.3rem)] font-bold leading-[1.08]">{ev.title}</h3>
                    <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-ink-muted">{ev.summary}</p>
                    <Highlights items={ev.highlights} />
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
