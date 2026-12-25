import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SITE } from '../data';
import { useOverlay } from '../hooks/useOverlay';
import ContactLead from './ContactLead';
import { GoldFace } from './GoldButton';

/** "Become a partner": opens the two people who look after the partners. */
export default function BecomePartner({ children, className = 'hero-gold hero-gold--small' }: { children?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {children ?? <GoldFace>Become a partner</GoldFace>}
      </button>
      {createPortal(<AnimatePresence>{open && <Pact onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)}
    </>
  );
}

function Pact({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [shut] = useState(() => () => close.current());
  const closeBtn = useOverlay(true, shut);
  useEffect(() => {
    // one frame in the dark first, so the two can rise
    const id = requestAnimationFrame(() => requestAnimationFrame(() => box.current?.setAttribute('data-in', '')));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pact-title"
      data-lenis-prevent
      className="ask pact"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={(e) => (e.target as HTMLElement).closest('a, button, figure, header') || shut()}
    >
      <button ref={closeBtn} type="button" className="pact__close" aria-label="Close" onClick={shut}>
        <X size={24} aria-hidden="true" />
      </button>
      <div className="ask__stage pact__stage">
        <header className="ask__head">
          <h2 id="pact-title" className="section-title">
            Take your place <span className="metal-gold">on the wall</span>
          </h2>
          <p>Aamilah and Desandu look after our partners. Your first message is ready to send.</p>
        </header>
        {SITE.partnerContacts.map((c, i) => (
          <ContactLead key={c.name} person={c} message="My company would like to partner with LeadCS 13.0." order={i} />
        ))}
      </div>
    </motion.div>
  );
}
