import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { FAQS, type FaqItem } from '../../data';
import { Sand } from './sand';

/** One for each question, in the order of FAQS: life, stability, folded cloth, the scarab charm, water, the watching eye. */
const SIGNS = [...'𓋹𓊽𓋴𓆣𓈖𓂀'];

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
      // never transparent: browsers only paint what can be seen, so all the tablets would be painted at once as they fade in, and stutter
      initial={{ y: 70 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 1.1, delay: (index % 3) * 0.1, ease: [0.16, 1, 0.3, 1] }}
      className={`tablet-shadow tablet--${(index % 3) + 1}`}
    >
      <div className="tablet">
        <h3>
          <button type="button" aria-expanded={open} aria-controls={`faq-answer-${index}`} onClick={press} className="tablet__question">
            <span aria-hidden="true" className="tablet__sign">{SIGNS[index % SIGNS.length]}</span>
            {item.q}
          </button>
        </h3>
        <div className="tablet__niche">
          <p id={`faq-answer-${index}`} data-open={open ? '' : undefined}>{item.a}</p>
          <canvas ref={canvas} aria-hidden="true" className="tablet__sand" />
        </div>
      </div>
    </motion.li>
  );
}

/** The questions, as tablets on the river while the sun goes down. Designed by Dishan (github.com/Dishan-dev/LeadCS-13.0). */
export default function FaqTablets() {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const list = useRef<HTMLUListElement>(null);

  // the first one is brushed clean as an example, once it is in view
  useEffect(() => {
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(() => setOpen((o) => new Set(o).add(0)), 1100);
      },
      { rootMargin: '0px 0px -40% 0px' },
    );
    io.observe(list.current!);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const toggle = (i: number) =>
    setOpen((o) => {
      const next = new Set(o);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  return (
    <section className="tablets" aria-labelledby="faq-title">
      <div id="faq" aria-hidden="true" className="tablets__anchor" />
      <div className="tablets__in">
        <h2 id="faq-title" className="section-title">
          Before <span className="metal-gold">night falls</span>
        </h2>
        <p>Press a stone to brush the sand away.</p>
        <ul ref={list}>
          {FAQS.map((item, i) => (
            <Tablet key={item.q} item={item} index={i} open={open.has(i)} onToggle={() => toggle(i)} />
          ))}
        </ul>
      </div>
    </section>
  );
}
