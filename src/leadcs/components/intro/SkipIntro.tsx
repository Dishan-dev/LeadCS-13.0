/** Asks the gate and the prologue to step aside; both listen for this event. */
export const SKIP_INTRO = 'leadcs:skip-intro';

/** Small way out of the intro, straight to the page itself. */
export default function SkipIntro({ inert = false }: { inert?: boolean }) {
  return (
    <button
      type="button"
      inert={inert}
      onClick={() => window.dispatchEvent(new Event(SKIP_INTRO))}
      className="pointer-events-auto fixed right-3 top-3 z-20 inline-flex h-11 items-center rounded-full border border-gold/45 bg-[#0e0906]/75 px-5 font-nav text-[11px] font-semibold uppercase tracking-[0.2em] text-papyrus/90 transition-colors duration-300 hover:border-gold hover:text-gold md:bottom-6 md:right-8 md:top-auto"
    >
      Skip intro
    </button>
  );
}
