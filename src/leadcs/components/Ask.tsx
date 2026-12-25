import { useEffect, useRef, useState } from 'react';
import { SITE } from '../data';
import { isFinePointer } from '../lib/motion';
import ContactLead from './ContactLead';

const TOPICS = [
  { name: 'Registration', text: 'I have a question about registering for LeadCS 13.0.' },
  { name: 'Accommodation', text: 'I have a question about accommodation at LeadCS 13.0.' },
  { name: 'Transport', text: 'I have a question about transport to LeadCS 13.0.' },
  { name: 'Merch', text: 'I have a question about the LeadCS 13.0 merch.' },
  { name: 'Partnership', text: 'My company would like to partner with LeadCS 13.0.' },
  { name: 'Something else', text: 'I have a question about LeadCS 13.0.' },
];

/**
 * The two people who look after the delegates, standing over the river at night. Choose a topic and the letter between
 * them is written; there is room for the visitor's own words, and it goes to whoever they pick, on WhatsApp.
 */
export default function Ask() {
  const root = useRef<HTMLElement>(null);
  // on the merch page the question is about the merch
  const [topic, setTopic] = useState(() => (window.location.pathname.includes('merch') ? TOPICS.findIndex((t) => t.name === 'Merch') : 0));
  const [own, setOwn] = useState('');
  const message = [TOPICS[topic].text, own.trim()].filter(Boolean).join(' ');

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
          <p>Methmi and Aaqilah look after every delegate. Pick a topic and your message is ready to send.</p>
        </header>

        <div className="ask__letter">
          <p id="ask-about" className="ask__about">
            I want to ask about
          </p>
          <div role="group" aria-labelledby="ask-about" className="ask__topics">
            {TOPICS.map((t, i) => (
              <button key={t.name} type="button" aria-pressed={i === topic} onClick={() => setTopic(i)}>
                {t.name}
              </button>
            ))}
          </div>
          <textarea
            className="ask__own"
            aria-label="Your own words"
            placeholder="Add your own words here, if you like"
            rows={2}
            maxLength={400}
            value={own}
            onChange={(e) => setOwn(e.target.value)}
          />
        </div>

        {SITE.contacts.map((c, i) => (
          <ContactLead key={c.name} person={c} message={message} order={i} />
        ))}
      </div>
    </section>
  );
}
