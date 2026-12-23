import { VENUE } from '../data';
import VenueStage from './venue/VenueStage';

export default function VenueShowcase() {
  return (
    <section id="venue" data-torch="light" className="stone relative -mt-px bg-papyrus py-24 text-ink md:py-36">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Architectural / Venue Visual */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] bg-papyrus-deep shadow-[0_24px_60px_-20px_rgba(30,20,13,0.22)]">
              {/* Venue not announced yet: the sealed island (3D, over the flat map). Swap back to the photo
                  (<img src={VENUE.imageSrc} .../>) once the venue is revealed. */}
              <VenueStage />
            </div>
          </div>

          {/* Right: Editorial Details & Spaces */}
          <div className="lg:col-span-5">
            <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-terracotta">
              {VENUE.eyebrow}
            </p>
            <h2 className="mt-4 font-monument text-[clamp(2rem,3.8vw,3.1rem)] font-bold leading-[1.08] text-ink">
              {VENUE.name}
            </h2>
            <p className="mt-5 text-[16px] leading-relaxed text-ink-muted md:text-[17px]">
              {VENUE.summary}
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-ink/12 py-6">
              {VENUE.highlights.map((h) => (
                <div key={h.label}>
                  <dt className="font-nav text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                    {h.label}
                  </dt>
                  <dd className="mt-1 font-monument text-[15px] font-semibold text-ink">
                    {h.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
