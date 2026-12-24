import { useEffect, useRef } from 'react';
import { clamp01 } from '../walk';
import { NightScene } from './NightScene';

/** The lantern-lit river behind the footer. It stays in place while the footer's text scrolls over it. */
export default function LanternNight({ onFail }: { onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const footer = c.closest('footer')!;
    let scene: NightScene | null = null;
    const read = () => {
      const r = footer.getBoundingClientRect();
      return clamp01((window.innerHeight * 0.45 - r.top) / Math.max(1, r.height - window.innerHeight * 0.55));
    };
    const viewer = new IntersectionObserver(([entry]) => scene?.setRunning(entry.isIntersecting), { rootMargin: '10% 0px' });
    const builder = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || scene) return;
        builder.disconnect();
        try {
          scene = new NightScene(c, read);
          viewer.observe(footer);
        } catch {
          onFail();
        }
      },
      { rootMargin: '150% 0px' },
    );
    builder.observe(footer);
    return () => {
      builder.disconnect();
      viewer.disconnect();
      scene?.dispose();
    };
  }, [onFail]);

  return <canvas ref={canvas} aria-hidden="true" className="sticky top-0 block h-[100svh] w-full" />;
}
