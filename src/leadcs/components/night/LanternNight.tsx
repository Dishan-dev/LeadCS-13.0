import { useEffect, useRef } from 'react';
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
    const footer = evening?.querySelector('footer') ?? area;
    let scene: NightScene | null = null;
    const read = () => {
      const r = footer.getBoundingClientRect();
      const h = window.innerHeight;
      return {
        // the sun goes down over the last screen before the footer
        dusk: evening ? clamp01((h * 1.55 - r.top) / h) : 1,
        lanterns: clamp01((h * 0.45 - r.top) / Math.max(1, r.height - h * 0.55)),
      };
    };
    const viewer = watchScreen((visible) => scene?.setRunning(visible), '10% 0px');
    const hear = () => setRiver('night', 0.8 * clamp01((window.innerHeight * 0.9 - area.getBoundingClientRect().top) / (window.innerHeight * 0.7)));
    window.addEventListener('scroll', hear, { passive: true });
    const builder = watchScreen((visible) => {
      if (!visible || scene) return;
      builder.disconnect();
      try {
        scene = new NightScene(c, read);
        viewer.observe(area);
      } catch {
        onFail();
      }
    }, '70% 0px');
    builder.observe(area);
    return () => {
      window.removeEventListener('scroll', hear);
      setRiver('night', 0);
      builder.disconnect();
      viewer.disconnect();
      scene?.dispose();
    };
  }, [onFail]);

  return <canvas ref={canvas} aria-hidden="true" className="sticky top-0 block h-[100svh] w-full" />;
}
