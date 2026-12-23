import { useRef } from 'react';
import { SCHEDULE, SCHEDULE_NOTE, SIGNATURE_EVENTS } from '../../content/about';
import { useReveal } from '../../hooks/useReveal';
import { scrollToTarget } from '../../lib/motion';
import Dust from '../fx/Dust';

const eventTitle = (id?: string) => SIGNATURE_EVENTS.find((e) => e.id === id)?.title;

/** /about, section 3: rough day-by-day agenda as two hairline timelines. */
export default function Schedule() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  return (
    <section ref={ref} id="schedule" aria-labelledby="schedule-title" data-nav-tone="dark" data-torch="dark" className="stone stone--dark relative overflow-hidden bg-night text-papyrus">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_0%,rgba(232,178,67,0.10),transparent_70%),radial-gradient(50%_40%_at_0%_100%,rgba(182,59,36,0.12),transparent_70%)]" />
      <Dust count={34} />
      <div className="relative mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
        <header data-reveal className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.3em] text-gold">The rough schedule</p>
            <h2 id="schedule-title" className="mt-3 font-display text-[clamp(2.2rem,5vw,4.4rem)] uppercase leading-[1] tracking-[0.03em]">
              The journey, hour by hour
            </h2>
          </div>
          <p className="self-end font-editorial text-[1.25rem] italic leading-snug text-papyrus/70 md:col-span-4 md:col-start-9">{SCHEDULE_NOTE}</p>
        </header>

        <div className="mt-16 grid gap-16 lg:mt-20 lg:grid-cols-2 lg:gap-20">
          {SCHEDULE.map((day) => (
            <div key={day.id} data-reveal aria-labelledby={`${day.id}-label`} role="group">
              <div className="flex items-baseline justify-between gap-4 border-b border-gold/25 pb-5">
                <div>
                  <h3 id={`${day.id}-label`} className="font-monument text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold text-gold">
                    {day.label}
                  </h3>
                  <p className="mt-1 font-editorial text-[1.2rem] italic text-papyrus/75">{day.theme}</p>
                </div>
                <p className="font-nav text-[11px] uppercase tracking-[0.24em] text-papyrus/60">{day.date}</p>
              </div>

              <ol className="relative mt-2">
                <span aria-hidden="true" className="absolute bottom-6 left-[7.5rem] top-6 hidden w-px bg-gradient-to-b from-gold/40 via-gold/15 to-transparent sm:block" />
                {day.items.map((item, i) => {
                  const linked = eventTitle(item.event);
                  return (
                    <li key={i} className="grid grid-cols-1 gap-1 border-b border-papyrus/[0.07] py-5 sm:grid-cols-[7.5rem_1fr] sm:gap-0">
                      <p className="tabular pr-6 pt-0.5 font-nav text-[11px] font-semibold uppercase tracking-[0.18em] text-papyrus/55">{item.time}</p>
                      <div className="relative sm:pl-8">
                        <span aria-hidden="true" className={`absolute left-[-3.5px] top-[0.55rem] hidden h-[7px] w-[7px] rotate-45 sm:block ${linked ? 'bg-gold' : 'border border-gold/50 bg-night'}`} />
                        <p className={`font-monument text-[1.08rem] font-semibold ${linked ? 'text-papyrus' : 'text-papyrus/85'}`}>{item.title}</p>
                        {item.detail && <p className="mt-1 text-[15px] leading-snug text-papyrus/60">{item.detail}</p>}
                        {linked && (
                          <a
                            href={`#event-${item.event}`}
                            onClick={(e) => {
                              e.preventDefault();
                              scrollToTarget(`#event-${item.event}`, -100);
                            }}
                            className="mt-2 inline-flex items-center gap-2 font-nav text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold/85 underline-offset-4 hover:text-gold hover:underline"
                          >
                            Signature experience
                            <span aria-hidden="true">↑</span>
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
