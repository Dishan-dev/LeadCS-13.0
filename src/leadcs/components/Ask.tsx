import { useEffect, useRef, useState } from 'react';
import { SITE } from '../data';
import { isFinePointer } from '../lib/motion';
import ContactLead from './ContactLead';

const TOPICS = [
  { name: 'Registration', text: 'I have a question about registering for LeadCS 13.0.' },
  { name: 'Accommodation', text: 'I have a question about accommodation at LeadCS 13.0.' },
  { name: 'Transport', text: 'I have a question about transport to LeadCS 13.0.' },
  { name: 'Merch', text: 'I have a question about the LeadCS 13.0 merch.' },
];

/**
 * The two people who look after the delegates, under a quiet night sky. Choose a topic, and the message to whoever the
 * visitor picks is written already; WhatsApp has room for their own words.
 */
export default function Ask() {
  const root = useRef<HTMLElement>(null);
  // on the merch page the question is about the merch
  const [topic, setTopic] = useState(() => (window.location.pathname.includes('merch') ? TOPICS.findIndex((t) => t.name === 'Merch') : 0));
  const message = TOPICS[topic].text;

  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-in', e.isIntersecting), { rootMargin: '0px 0px -35% 0px' });
    io.observe(el);
    // light and depth follow the pointer, as on the team page
    const onMove = (e: PointerEvent) => {
      el.style.setProperty('--mx', (e.clientX / window.innerWidth).toFixed(3));
      el.style.setProperty('--my', (e.clientY / window.innerHeight).toFixed(3));
    };
    if (isFinePointer()) el.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      el.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <section ref={root} id="contact" className="ask" aria-labelledby="ask-title">
      <div className="ask__stage">
        <header className="ask__head">
          <h2 id="ask-title" className="section-title">
            Ask them <span className="metal-gold">anything</span>
          </h2>
          <p id="ask-about">Pick a topic, and your message is ready to send.</p>
        </header>

        <div className="ask__letter">
          <div role="group" aria-labelledby="ask-about" className="ask__topics">
            {TOPICS.map((t, i) => (
              <button key={t.name} type="button" aria-pressed={i === topic} onClick={() => setTopic(i)}>
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {SITE.contacts.map((c, i) => (
          <ContactLead key={c.name} person={c} message={message} order={i} />
        ))}
      </div>
    </section>
  );
}
