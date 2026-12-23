/**
 * The band of painted reeds that crowned the walls of Egyptian tombs, used between sections the way it was used
 * there: as the top edge of a new wall. From the Met's facsimiles (public domain), mirrored so it repeats cleanly.
 */
export default function Frieze({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return <div aria-hidden="true" className={`frieze ${flip ? 'frieze--flip' : ''} ${className}`} />;
}
