import type { ReactNode } from 'react';
import type { PageId } from '../data';
import { useSmoothScroll } from '../hooks/useSmoothScroll';
import Cursor from './Cursor';
import TorchGlow from './fx/TorchGlow';
import PauseOffscreen from './fx/PauseOffscreen';
import ScrollProgress from './ScrollProgress';
import Navbar from './Navbar';
import Contact from './Contact';

/** Shared frame for the standalone pages (About, Gallery, Conference Team). */
export default function PageShell({
  page,
  children,
  mainClassName = '',
  showFooter = true,
}: {
  page: PageId;
  children: ReactNode;
  mainClassName?: string;
  showFooter?: boolean;
}) {
  useSmoothScroll();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Cursor />
      <TorchGlow />
      <PauseOffscreen />
      <ScrollProgress />
      <Navbar currentPage={page} />
      <main id="main" className={mainClassName}>
        {children}
      </main>
      {showFooter && <Contact page={page} />}
    </>
  );
}
