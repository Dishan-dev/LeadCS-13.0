import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLater } from './hooks/useLater';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import Cursor from './components/Cursor';
import ScrollProgress from './components/ScrollProgress';
import Embers from './components/Embers';
import Navbar from './components/Navbar';
import Team from './components/Team';
import Contact from './components/Contact';

gsap.registerPlugin(ScrollTrigger);

export default function TeamPage() {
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
      <Navbar currentPage="team" />
      <main id="main">
        <Team />
      </main>
      <div data-far="end">
        <Contact />
      </div>
    </>
  );
}
