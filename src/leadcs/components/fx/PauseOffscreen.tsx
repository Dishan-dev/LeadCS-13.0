import { useEffect } from 'react';

/**
 * Pauses the CSS animations (twinkling stars, pulsing pins, glows...) of every section that is off screen.
 * Off-screen CSS animations still make the browser recalculate styles on every frame, site-wide;
 * paused ones cost nothing. They resume, mid-cycle, as the section scrolls back in.
 */
export default function PauseOffscreen() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute('data-offscreen');
          else e.target.setAttribute('data-offscreen', '');
        }
      },
      { rootMargin: '200px 0px' },
    );
    const watched = new Set<Element>();
    const scan = () => {
      for (const el of document.querySelectorAll('main section, footer, #intro')) {
        if (!watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      }
    };
    scan();
    const late = window.setTimeout(scan, 1500);
    window.addEventListener('load', scan);
    window.addEventListener('leadcs:enter', scan);
    return () => {
      io.disconnect();
      window.clearTimeout(late);
      window.removeEventListener('load', scan);
      window.removeEventListener('leadcs:enter', scan);
    };
  }, []);
  return null;
}
