import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { isFinePointer } from '../lib/motion';

type Scene = { progress: number; dispose(): void };

/**
 * Build a 3D scene for a section only once it is about a screen and a half away, and feed it how far the section has
 * scrolled. On touch devices it is torn down again when far away, to spare their memory. If WebGL is missing the canvas stays invisible and the words stand on dark stone.
 */
export function useStage(section: RefObject<HTMLElement | null>, build: (canvas: HTMLCanvasElement, onReady: () => void) => Promise<Scene>, measure: (r: DOMRect, vh: number) => number) {
  useEffect(() => {
    const el = section.current!;
    const canvas = el.querySelector('canvas')!;
    let scene: Scene | null = null;
    let gone = false;
    let near = false;
    let building = false;
    const touch = !isFinePointer();
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (!near) {
          if (!touch || !scene) return;
          scene.dispose();
          scene = null;
          canvas.style.opacity = '0';
          return;
        }
        if (scene || building) return;
        building = true;
        build(canvas, () => {
          canvas.style.opacity = '1';
          canvas.dataset.live = '';
        })
          .then(
            (s) => (gone || (touch && !near) ? s.dispose() : (scene = s)),
            () => void import('../components/stage/Stage').then((m) => m.standStill(canvas)),
          )
          .finally(() => (building = false));
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(el);
    const tick = () => {
      if (scene) scene.progress = Math.min(1, Math.max(0, measure(el.getBoundingClientRect(), window.innerHeight)));
    };
    gsap.ticker.add(tick);
    return () => {
      gone = true;
      io.disconnect();
      gsap.ticker.remove(tick);
      scene?.dispose();
    };
    // the scene is built once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
