import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { CONTACTS, FAQS, type FaqItem } from '../../data';
import { rehearse } from '../../lib/graphics';
import SectionHeading from '../SectionHeading';
import { watchScreen } from '../walk';
import { Sand } from './sand';

const SIGNS = [...'𓋹𓊽𓆣𓂀𓇳𓅓'];

/** A stone tablet: the question is carved on it, the answer lies under sand until it is brushed away. */
function Tablet({ item, index, open, onToggle }: { item: FaqItem; index: number; open: boolean; onToggle: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sand = useRef<Sand | null>(null);
  const pressed = useRef<{ x: number; y: number } | undefined>(undefined);

  useEffect(() => {
    const s = (sand.current = new Sand(canvas.current!, 'Brush the sand away', index + 1));
    return () => s.dispose();
  }, [index]);
  useEffect(() => {
    sand.current?.set(open, pressed.current);
    pressed.current = undefined;
  }, [open]);

  const press = (e: MouseEvent) => {
    // a key press has no position; the sand then starts from one side
    if (e.detail) {
      const r = canvas.current!.getBoundingClientRect();
      pressed.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    onToggle();
  };

  return (
    <motion.li
      initial={{ opacity: 0, y: 90, rotate: index % 2 ? 1.6 : -1.6 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 1.2, delay: (index % 2) * 0.12, ease: [0.16, 1, 0.3, 1] }}
      className="tablet-shadow flex"
    >
      <div className={`faq-slab tablet--${(index % 3) + 1} relative flex w-full flex-col`}>
        <h3 className="flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`faq-answer-${index}`}
            onClick={press}
            className="tablet__question flex h-full w-full items-center gap-4 px-5 pb-4 pt-6 text-left md:px-8 md:pt-8"
          >
            <span aria-hidden="true" className="tablet__sign">{SIGNS[index % SIGNS.length]}</span>
            <span className="font-monument text-[19px] font-bold leading-snug md:text-[22px]">{item.q}</span>
          </button>
        </h3>
        <div className="tablet__niche relative mx-4 mb-5 grid min-h-[124px] md:min-h-[150px] items-center md:mx-6 md:mb-6">
          <div id={`faq-answer-${index}`} className={`px-5 py-5 text-[16px] font-semibold leading-relaxed md:px-6 ${open ? 'visible' : 'invisible transition-[visibility] delay-1000'}`}>
            <p>{item.a}</p>
            {item.contacts && (
              <ul className="mt-3 space-y-1.5 text-[15px] leading-snug">
                {CONTACTS.map((c) => (
                  <li key={c.email}>
                    {c.name}, {c.role}{' '}
                    <a href={`mailto:${c.email}`} className="inline-block break-all underline underline-offset-4">
                      {c.email}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <canvas ref={canvas} aria-hidden="true" className="tablet__sand pointer-events-none absolute -inset-[7px] h-[calc(100%+14px)] w-[calc(100%+14px)] font-monument" />
        </div>
      </div>
    </motion.li>
  );
}

/** The questions, as tablets on the river at sunset. */
export default function FaqTablets() {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const list = useRef<HTMLUListElement>(null);

  // the first one is brushed clean as an example, once it is in view
  useEffect(() => {
    let timer = 0;
    const io = watchScreen((visible) => {
      if (!visible) return;
      io.disconnect();
      timer = window.setTimeout(() => setOpen((o) => new Set(o).add(0)), 1100);
    }, '0px 0px -40% 0px');
    io.observe(list.current!);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => void rehearse([...list.current!.children].slice(0, 3), 'evening-questions river-text'), []);

  const toggle = (i: number) =>
    setOpen((o) => {
      const next = new Set(o);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  return (
    <section id="faq" className="evening-questions river-text relative px-5 pb-[70svh] pt-[max(20svh,130px)] short:pt-24 text-papyrus md:px-10">
      <SectionHeading tone="light" align="center" eyebrow="Questions" title="Frequently Asked" />
      <p className="mx-auto mt-5 max-w-[46ch] text-center text-[17px] leading-relaxed text-papyrus">
        Everything you need to know before arriving for Day 01 check-in. Press a tablet to brush the sand away.
      </p>
      <ul ref={list} className="mx-auto mt-[max(9svh,56px)] grid max-w-[1180px] gap-7 md:grid-cols-2 md:gap-9">
        {FAQS.map((item, i) => (
          <Tablet key={item.q} item={item} index={i} open={open.has(i)} onToggle={() => toggle(i)} />
        ))}
      </ul>
    </section>
  );
}
