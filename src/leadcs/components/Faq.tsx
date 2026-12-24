import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { CONTACTS, FAQS } from '../data';

export default function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" data-torch="light" className="stone relative -mt-px border-t border-ink/10 bg-papyrus py-24 text-ink md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-terracotta">
              Questions
            </p>
            <h2 className="mt-4 font-monument text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.08] text-ink">
              Frequently Asked
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink-muted">
              Everything you need to know before arriving for Day 01 check-in.
            </p>
          </div>

          <div className="divide-y divide-ink/12 border-y border-ink/12 lg:col-span-8">
            {FAQS.map((item, i) => {
              const isOpen = openIndex === i;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left transition-colors hover:text-terracotta"
                  >
                    <span className="font-monument text-lg font-semibold leading-snug md:text-xl">
                      {item.q}
                    </span>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 text-ink">
                      {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="pb-6 pr-12 text-[15px] leading-relaxed text-ink-muted md:text-[16px]">
                      <p>{item.a}</p>
                      {item.contacts && (
                        <ul className="mt-5 grid gap-5 sm:grid-cols-2">
                          {CONTACTS.map((c) => (
                            <li key={c.email}>
                              <p className="font-monument font-semibold text-ink">{c.name}</p>
                              <p className="text-[14px]">{c.role}</p>
                              <a href={`mailto:${c.email}`} className="break-words font-semibold text-terracotta underline-offset-4 hover:underline">
                                {c.email}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
