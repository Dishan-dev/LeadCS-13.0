import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SITE } from '../data';
import { SIGNS } from './signs';

export const Sign = ({ name }: { name: keyof typeof SIGNS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="0.3">
    <path d={SIGNS[name]} />
  </svg>
);

/** The frame of the page: the logo, the way back to the home page, and what happens in between. */
export function Chamber({ children, title, className = 'chamber', hidden = false }: { children: ReactNode; title: string; className?: string; /** Made ready behind another page. */ hidden?: boolean }) {
  useEffect(() => {
    if (hidden) return;
    document.title = `${title} | LEAD CS 13.0`;
  }, [title, hidden]);
  return (
    <div className={className} inert={hidden}>
      <a href="#main" className="skip">Skip to content</a>
      <header className="chamber__top">
        <a href="/" aria-label="LEAD CS 13.0 home" className="nav-home"><img src={SITE.logo.src} alt="" width={SITE.logo.width} height={SITE.logo.height} /></a>
        <a href="/" className="chamber__home">
          <ArrowLeft size={20} aria-hidden="true" />
          <span><i>Back to </i>home</span>
        </a>
      </header>
      {children}
    </div>
  );
}

/** What the gold buttons of the home page are made of. (Its own component brings a whole animation library along.) */
export const GoldLeaf = ({ children }: { children: ReactNode }) => (
  <>
    <span aria-hidden="true" className="hero-gold__rim"><span className="hero-gold__rim-light" /></span>
    <span aria-hidden="true" className="hero-gold__leaf"><span className="hero-gold__glint" /></span>
    <span className="hero-gold__label">{children}</span>
  </>
);

export const Problem = ({ children }: { children: ReactNode }) => <p role="alert" className="problem">{children}</p>;
