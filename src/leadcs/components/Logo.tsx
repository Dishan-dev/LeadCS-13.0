import { SITE } from '../data';

/** AIESEC in CS logo. Uses SITE.logoSrc when provided, otherwise a clean wordmark placeholder. */
export default function Logo({ className = '', onLight = false }: { className?: string; onLight?: boolean }) {
  if (SITE.logoSrc) {
    return <img src={SITE.logoSrc} alt={SITE.org} className={`h-7 w-auto md:h-8 ${className}`} />;
  }
  return (
    <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap leading-none transition-colors duration-300 ${className}`} aria-label={SITE.org}>
      <span className="font-body text-[19px] font-bold tracking-tight md:text-[21px]">aiesec</span>
      <span className={`font-nav text-[12px] uppercase tracking-[0.12em] transition-colors duration-300 max-[359px]:hidden md:tracking-[0.18em] ${onLight ? 'text-gold-deep' : 'text-gold'}`}>
        in CS
      </span>
    </span>
  );
}
