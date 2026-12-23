import { useSmoothScroll } from './hooks/useSmoothScroll';
import Cursor from './components/Cursor';
import TorchGlow from './components/fx/TorchGlow';
import PauseOffscreen from './components/fx/PauseOffscreen';
import ScrollProgress from './components/ScrollProgress';
import Navbar from './components/Navbar';
import Hero from './components/hero/Hero';
import Loader from './components/intro/Loader';
import Prologue from './components/intro/Prologue';
import About from './components/About';
import Sunrise from './components/Sunrise';
import PhotoSlideshow from './components/PhotoSlideshow';
import VenueShowcase from './components/VenueShowcase';
import Merch from './components/Merch';
import Faq from './components/Faq';
import Contact from './components/Contact';

export default function App() {
  useSmoothScroll();

  return (
    <>
      <a href="#main" className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Loader />
      <Cursor />
      <TorchGlow />
      <PauseOffscreen />
      <ScrollProgress />
      <Navbar currentPage="home" />
      <main id="main">
        <Prologue />
        <Hero />
        <About />
        <Sunrise />
        <PhotoSlideshow />
        <VenueShowcase />
        <Merch />
        <Faq />
      </main>
      <Contact page="home" />
    </>
  );
}
