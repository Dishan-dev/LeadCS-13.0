import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MERCH_ANNOUNCED } from './data';
import { useLater } from './hooks/useLater';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Embers from './components/Embers';
import Navbar from './components/Navbar';
import Shop from './components/Shop';
import Bag from './components/Bag';
import Contact from './components/Contact';

gsap.registerPlugin(ScrollTrigger);

export default function MerchPage() {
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
      <Cursor />
      <ScrollProgress />
      <Embers />
      <Navbar currentPage="merch">
        {MERCH_ANNOUNCED && <Bag />}
      </Navbar>
      <main id="main">
        <Shop />
      </main>
      <div data-far="end">
        <Contact />
      </div>
    </>
  );
}
