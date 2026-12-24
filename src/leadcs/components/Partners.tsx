import { PARTNERS, PARTNER_SLOTS } from '../data';
import SectionHeading from './SectionHeading';

/** Partner names as real links, used inside the 3D hall. */
export function PartnerNames() {
  if (!PARTNERS.length) return <p className="mt-3 text-[15px] text-papyrus/85">Partners will be announced soon.</p>;
  return (
    <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
      {PARTNERS.map((p) => (
        <li key={p.name} className="font-monument text-[15px] font-semibold">
          {p.url ? (
            <a href={p.url} target="_blank" rel="noreferrer" className="pointer-events-auto underline decoration-gold/50 underline-offset-4 hover:text-gold">
              {p.name}
            </a>
          ) : (
            p.name
          )}
        </li>
      ))}
    </ul>
  );
}

/** The partners as an ordinary section, for visitors without the 3D walk. */
export default function Partners() {
  const slots = PARTNERS.length ? PARTNERS : Array.from({ length: PARTNER_SLOTS }, () => null);
  return (
    <section id="partners" className="relative py-24 text-papyrus">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading tone="light" eyebrow="LeadCS 13.0" title="Our partners" />
        <ul className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
          {slots.map((p, i) => (
            <li key={i} className={`grid min-h-32 place-items-center border p-5 text-center font-monument font-semibold ${p ? 'border-gold/50' : 'border-dashed border-papyrus/35 text-papyrus/75'}`}>
              {p ? (
                <a href={p.url || undefined} target="_blank" rel="noreferrer">
                  {p.logo ? <img src={p.logo} alt={p.name} className="max-h-20 w-auto" /> : p.name}
                </a>
              ) : (
                `Partner ${String(i + 1).padStart(2, '0')}: logo to come`
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
