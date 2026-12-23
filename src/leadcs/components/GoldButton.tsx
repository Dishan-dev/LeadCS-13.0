import { useRef, type AnchorHTMLAttributes } from 'react';
import { useMagnetic } from '../hooks/useMagnetic';

/** Gold leaf set in a polished gold rim; a bead of light runs round the rim, a glint crosses the leaf. No href = a sign, not a link. */
export default function GoldButton({ children, href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useRef<HTMLAnchorElement>(null);
  useMagnetic(ref, 0.25);
  return (
    <a ref={ref} href={href} {...rest} className="hero-gold">
      <span aria-hidden="true" className="hero-gold__rim">
        <span className="hero-gold__rim-light" />
      </span>
      <span aria-hidden="true" className="hero-gold__leaf">
        <span className="hero-gold__glint" />
      </span>
      <span className="hero-gold__label">{children}</span>
    </a>
  );
}
