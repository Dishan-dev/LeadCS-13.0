import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SITE } from '../data';
import { SIGNS } from './signs';

export const Sign = ({ name }: { name: keyof typeof SIGNS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="0.3">
    <path d={SIGNS[name]} />
  </svg>
);

/** The dark sandstone wall the page is set in, lit by one torch. */
export function Chamber({ children, aside, title }: { children: ReactNode; aside?: ReactNode; title: string }) {
  useEffect(() => {
    document.title = `${title} | LEAD CS 13.0`;
  }, [title]);
  return (
    <div className="chamber">
      <a href="#main" className="skip">Skip to content</a>
      <header className="chamber__top">
        <a href="/" aria-label="LEAD CS 13.0 home" className="nav-home"><img src={SITE.logo.src} alt="" width={SITE.logo.width} height={SITE.logo.height} /></a>
        <a href="/" className="chamber__home">
          <ArrowLeft size={20} aria-hidden="true" />
          <span><i>Back to </i>home</span>
        </a>
      </header>
      <div className={aside ? 'chamber__split' : ''}>
        {aside}
        <main id="main" className="chamber__main">{children}</main>
      </div>
    </div>
  );
}

/** The winged goddess Maat from the tomb of Nefertari, by torchlight. */
export const Maat = () => <div className="maat" aria-hidden="true" />;

export const Problem = ({ children }: { children: ReactNode }) => <p role="alert" className="problem">{children}</p>;
