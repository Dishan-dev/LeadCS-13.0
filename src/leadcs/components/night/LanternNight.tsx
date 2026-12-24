import { useEffect, useRef } from 'react';
import { fontsReady, report, turn } from '../../lib/graphics';
import { setRiver } from '../../lib/riverSound';
import { clamp01, watchScreen } from '../walk';
import { NightScene } from './NightScene';

/** The river in the evening, behind the questions and the footer. It stays in place while their text scrolls over it. */
export default function LanternNight({ onFail }: { onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const evening = c.closest<HTMLElement>('.evening');
    const area = evening ?? c.closest('footer')!;
    const footer = evening?.querySelector('[data-night]') ?? area;
    let scene: NightScene | null = null;
    /** Is the temple still completely in front of it? */
    const covered = () => {
      const s = evening && document.querySelector<HTMLElement>('.journey-stage');
      if (!s || s.style.visibility === 'hidden' || Number(s.style.opacity || 1) < 1) return false;
      const r = s.getBoundingClientRect();
      return r.top < 1 && r.bottom > window.innerHeight - 1;
    };
    const read = () => {
      const r = footer.getBoundingClientRect();
      const h = window.innerHeight;
      return {
        // the sun goes down over the last screen before the goodbye
        dusk: evening ? clamp01((h * 1.55 - r.top) / h) : 1,
        lanterns: clamp01((h * 0.95 - r.top) / Math.max(1, r.height - h * 0.55)),
      };
    };
    const viewer = watchScreen((visible) => scene?.setRunning(visible), '10% 0px');
    const hear = () => setRiver('night', 0.8 * clamp01((window.innerHeight * 0.9 - area.getBoundingClientRect().top) / (window.innerHeight * 0.7)));
    window.addEventListener('scroll', hear, { passive: true });
    let gone = false;
    const build = () => {
      if (gone || scene) return;
      try {
        scene = new NightScene(c, read, covered, (n) => report('evening', n * 0.98));
        viewer.observe(area);
        void scene.prepared.then(() => report('evening', 1));
      } catch {
        report('evening', 1);
        onFail();
      }
    };
    // part of the journey: built in its turn; on its own (the team page): when the visitor comes near
    const near = watchScreen((visible) => visible && (near.disconnect(), build()), '70% 0px');
    if (evening) void Promise.all([turn('evening'), fontsReady]).then(build);
    else near.observe(area);
    return () => {
      window.removeEventListener('scroll', hear);
      setRiver('night', 0);
      gone = true;
      near.disconnect();
      viewer.disconnect();
      scene?.dispose();
    };
  }, [onFail]);

  return <canvas ref={canvas} aria-hidden="true" className="sticky top-0 block h-[100lvh] w-full" />;
}
