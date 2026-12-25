import BecomePartner from './BecomePartner';
import { PARTNERS } from '../data';

/** The partners' wall of the temple as an ordinary section, for visitors without 3D. */
export default function Partners() {
  return (
    <section id="partners" className="partners" aria-labelledby="partners-title">
      <h2 id="partners-title" className="section-title">
        Our <span className="metal-gold">partners</span>
      </h2>
      {PARTNERS.length ? (
        <ul>
          {PARTNERS.map((p) => {
            const face = p.logo ? <img src={p.logo} alt={p.name} loading="lazy" /> : p.name;
            return (
              <li key={p.name}>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noreferrer">
                    {face}
                  </a>
                ) : (
                  face
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <p>There is a place here for everyone who helps carry LeadCS 13.0.</p>
          <BecomePartner />
        </>
      )}
    </section>
  );
}
