import { SITE } from '../data';

/** The AIESEC logo and the AIESEC in CS logo, a straight line between them. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`logos ${className}`}>
      {SITE.logos.map((l) => (
        <img key={l.src} src={l.src} alt={l.alt} width={l.width} height={l.height} style={{ '--tall': l.tall } as React.CSSProperties} />
      ))}
    </span>
  );
}
