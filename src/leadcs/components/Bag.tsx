import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { MERCH, PREORDERS_OPEN, SITE, priceOf, rupees } from '../data';
import { useOverlay } from '../hooks/useOverlay';
import { MOST, setCount, setSize, useBag, type Pick } from '../lib/bag';
import { WhatsApp, whatsappLink } from './ContactLead';
import { GoldFace } from './GoldButton';
import Portrait from './Portrait';

const itemOf = (p: Pick) => MERCH.find((m) => m.model === p.model)!;

/** The bag in the menu of the shop, with how many pieces are in it. */
export default function Bag() {
  const bag = useBag();
  const [open, setOpen] = useState(false);
  const [shut] = useState(() => () => setOpen(false));
  const count = bag.reduce((n, p) => n + p.count, 0);
  return (
    <>
      <button type="button" data-bag="" className="nav-bare bag__open inline-flex justify-center" aria-haspopup="dialog" aria-label={`Your bag, ${count} ${count === 1 ? 'piece' : 'pieces'}`} onClick={() => setOpen(true)}>
        <ShoppingBag size={24} strokeWidth={1.9} aria-hidden="true" />
        {count > 0 && <span aria-hidden="true">{count}</span>}
      </button>
      {createPortal(<AnimatePresence>{open && <Drawer bag={bag} onClose={shut} />}</AnimatePresence>, document.body)}
    </>
  );
}

function Drawer({ bag, onClose }: { bag: Pick[]; onClose: () => void }) {
  const closeBtn = useOverlay(true, onClose);
  const priced = bag.length > 0 && bag.every((p) => itemOf(p).price);
  const total = bag.reduce((sum, p) => sum + (itemOf(p).price ?? 0) * p.count, 0);
  const list = bag.map((p) => `${p.count} x ${itemOf(p).name}${p.size ? ` (${p.size})` : ''}`).join(', ');
  return (
    <motion.div className="bag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        data-lenis-prevent
        className="bag__sheet"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <header>
          <h2 id="bag-title">Your bag</h2>
          <button ref={closeBtn} type="button" aria-label="Close" onClick={onClose}>
            <X size={24} aria-hidden="true" />
          </button>
        </header>

        {bag.length === 0 ? (
          <div className="bag__empty">
            <p>Nothing in here yet.</p>
            <button type="button" className="stone-btn" onClick={onClose}>
              Look at the merch
            </button>
          </div>
        ) : (
          <>
            <ul className="bag__list">
              {bag.map((p) => {
                const item = itemOf(p);
                const what = `${item.name}${p.size ? `, size ${p.size}` : ''}`;
                return (
                  <li key={`${p.model} ${p.size}`}>
                    <span className="bag__pic">
                      <Portrait src={item.images[0]} alt="" width={880} height={1040} />
                    </span>
                    <div>
                      <h3>{item.name}</h3>
                      <p>{priceOf(item)}</p>
                      <div className="bag__line">
                        {item.sizes.length > 0 && (
                          <select aria-label={`Size of ${item.name}`} value={p.size} onChange={(e) => setSize(p.model, p.size, e.target.value)}>
                            {item.sizes.map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        )}
                        <span className="bag__count">
                          <button type="button" aria-label={p.count === 1 ? `Take out ${what}` : `One less ${what}`} onClick={() => setCount(p.model, p.size, p.count - 1)}>
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <span aria-live="polite">{p.count}</span>
                          <button type="button" aria-label={`One more ${what}`} disabled={p.count >= MOST} onClick={() => setCount(p.model, p.size, p.count + 1)}>
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </span>
                      </div>
                    </div>
                    <button type="button" className="bag__out" aria-label={`Remove ${what}`} onClick={() => setCount(p.model, p.size, 0)}>
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
            <footer>
              {priced && (
                <p className="bag__total">
                  Total <span>{rupees(total)}</span>
                </p>
              )}
              {PREORDERS_OPEN ? (
                <a className="hero-gold hero-gold--small" href={SITE.merchFormUrl} target="_blank" rel="noreferrer">
                  <GoldFace>Pre-order</GoldFace>
                </a>
              ) : (
                <>
                  <p>Pre{'\u2011'}orders are not open yet. Your bag is kept on this device until they are. Questions about these pieces?</p>
                  <div className="bag__ask">
                    {SITE.contacts.map((c) => (
                      <a key={c.name} className="hero-gold hero-gold--small" target="_blank" rel="noreferrer" aria-label={`Ask ${c.name} on WhatsApp`} href={whatsappLink(c, `I have a question about the LeadCS 13.0 merch. I would like: ${list}.`)}>
                        <GoldFace>
                          <WhatsApp /> Ask {c.name}
                        </GoldFace>
                      </a>
                    ))}
                  </div>
                </>
              )}
            </footer>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
