import { Suspense, lazy } from 'react';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Navbar from './components/Navbar';
import Loader from './components/intro/Loader';
import Prologue from './components/intro/Prologue';
import River from './components/river/River';
import Journey from './components/journey/Journey';
import Evening from './components/night/Evening';
import Contact from './components/Contact';

/* The same content as ordinary sections, for visitors without WebGL or with reduced motion. Only loaded for them. */
const FlatStart = lazy(() => import('./components/Flat').then((m) => ({ default: m.FlatStart })));
const FlatRest = lazy(() => import('./components/Flat').then((m) => ({ default: m.FlatRest })));
const waiting = <div className="min-h-svh" />;

export default function App() {
  useSmoothScroll();

  return (
    <>
      <a href="#main" className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Loader />
      <Cursor />
      <ScrollProgress />
      <Navbar currentPage="home" />
      <main id="main">
        <Prologue />
        <River fallback={<Suspense fallback={waiting}><FlatStart /></Suspense>} />
        <Journey fallback={<Suspense fallback={waiting}><FlatRest /></Suspense>} />
      </main>
      <Evening />
      <Contact page="home" />
    </>
  );
}
