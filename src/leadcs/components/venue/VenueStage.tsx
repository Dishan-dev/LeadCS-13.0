import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../lib/motion';
import VenueSealed, { VenueCaption } from '../VenueSealed';
import type { VenueIsland } from './VenueIsland';

/**
 * The venue card. The flat gold map shows at once (and stays for reduced motion or without WebGL);
 * the 3D island is fetched as the section comes near, fades in over it once its stone has loaded,
 * and only draws while the card is on screen.
 */
export default function VenueStage() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || prefersReducedMotion()) return;
    let scene: VenueIsland | null = null;
    let cancelled = false;
    let onScreen: IntersectionObserver | null = null;

    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        import('./VenueIsland')
          .then(({ VenueIsland }) => {
            if (cancelled || !canvas.current) return;
            try {
              scene = new VenueIsland(canvas.current, () => !cancelled && setReady(true));
            } catch {
              return; // no WebGL: the flat map stays
            }
            onScreen = new IntersectionObserver(([v]) => scene?.setActive(v.isIntersecting));
            onScreen.observe(el);
          })
          .catch(() => {});
      },
      { rootMargin: '600px 0px' },
    );
    near.observe(el);

    return () => {
      cancelled = true;
      near.disconnect();
      onScreen?.disconnect();
      scene?.dispose();
    };
  }, []);

  return (
    <div ref={box} className="relative">
      <div data-still={ready || undefined} className={`transition-opacity duration-1000 ${ready ? 'opacity-0' : 'opacity-100'}`}>
        <VenueSealed caption={false} />
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
      <VenueCaption />
    </div>
  );
}
