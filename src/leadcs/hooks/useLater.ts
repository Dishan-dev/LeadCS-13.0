import { useEffect } from 'react';
import '../later.css';

/**
 * Whatever is marked data-far gets its pictures when the visitor is on the way down to it, not with the page itself.
 * Portraits inside it wait with loading="lazy" too: some start behind an edge, where the browser alone would ask for them only once they show.
 */
export function useLater() {
  useEffect(() => {
    const near = (el: HTMLElement) => {
      el.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
      // a phone builds the night sky over the last screen after this: on the home page the temple gate says it
      if (el.dataset.far === 'end') window.dispatchEvent(new Event('leadcs:landed'));
      el.removeAttribute('data-far');
    };
    // the last screen has the most to bring, so it starts two screens ahead and the others one
    const watch = (which: string, rootMargin: string) => {
      const io = new IntersectionObserver(
        (all) =>
          all.forEach((e) => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            near(e.target as HTMLElement);
          }),
        { rootMargin },
      );
      document.querySelectorAll(which).forEach((el) => io.observe(el));
      return () => io.disconnect();
    };
    const stop = [watch('[data-far=""]', '100% 0px'), watch('[data-far="end"]', '200% 0px')];
    return () => stop.forEach((s) => s());
  }, []);
}
