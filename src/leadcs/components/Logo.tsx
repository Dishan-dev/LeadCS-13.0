import { SITE } from '../data';

/** AIESEC in University of Moratuwa logo. Uses SITE.logoSrc when provided, otherwise a clean wordmark placeholder. */
export default function Logo({ className = '', onLight = false }: { className?: string; onLight?: boolean }) {
  if (SITE.logoSrc) {
    return <img src={SITE.logoSrc} alt={SITE.org} className={`h-7 w-auto md:h-8 ${className}`} />;
  }
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap leading-none transition-colors duration-300 ${className}`} role="img" aria-label={SITE.org}>
      <span aria-hidden="true" className="font-body text-[19px] font-bold tracking-tight md:text-[21px]">aiesec</span>
      <span
        aria-hidden="true"
        className={`flex flex-col gap-[3px] border-l pl-2 font-nav text-[7.5px] font-semibold uppercase leading-none tracking-[0.08em] transition-colors duration-300 max-[359px]:hidden sm:text-[8.5px] sm:tracking-[0.16em] md:text-[9px] ${
          onLight ? 'border-ink/20 text-gold-deep' : 'border-papyrus/25 text-gold'
        }`}
      >
        <span>in University</span>
        <span>of Moratuwa</span>
      </span>
    </span>
  );
}
