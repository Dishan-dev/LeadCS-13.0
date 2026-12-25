import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLater } from './hooks/useLater';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Embers from './components/Embers';
import Navbar from './components/Navbar';
import Gallery from './components/gallery/Gallery';
import Contact from './components/Contact';
import Safe from './components/Safe';

gsap.registerPlugin(ScrollTrigger);

export default function GalleryPage() {
  useSmoothScroll();
  useLater();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Safe><Cursor /></Safe>
      <ScrollProgress />
      <Safe><Embers /></Safe>
      <Navbar currentPage="gallery" />
      <main id="main">
        <Gallery />
      </main>
      <div data-far="end">
        <Safe><Contact /></Safe>
      </div>
    </>
  );
}
