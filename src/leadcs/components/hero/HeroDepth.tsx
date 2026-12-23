import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

/**
 * The hero painting, cut into depth layers (sky and desert, pyramids, gold brushwork, the colonnade and obelisk,
 * the temple, the lotus and palms) and set in a perspective stage. The cursor tilts the whole scene a little and
 * slides each layer by its depth, near things more than far ones; scrolling pulls the layers apart the same way.
 * Every layer is the full painting's size, so they line up exactly when still.
 */
const LAYERS = [
  { src: '/assets/hero-layers/plate.webp', depth: 0.1 },
  { src: '/assets/hero-layers/pyramids.webp', depth: 0.28 },
  { src: '/assets/hero-layers/brush.webp', depth: 0.5 },
  { src: '/assets/hero-layers/right.webp', depth: 0.72 },
  { src: '/assets/hero-layers/temple.webp', depth: 0.78 },
  { src: '/assets/hero-layers/foliage.webp', depth: 1 },
];

/** Pixels a depth-1 layer travels at the screen's edge. */
const SHIFT_X = 24;
const SHIFT_Y = 12;
/** Degrees the whole scene turns toward the cursor. */
const TILT = 2.4;
/** Pixels a depth-1 layer rises as the hero scrolls away. */
const SCROLL_RISE = 160;

export default function HeroDepth() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current!;
    if (prefersReducedMotion()) return;
    const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-layer-depth]')).map((node) => ({
      node,
      depth: Number(node.dataset.layerDepth),
    }));

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let scroll = 0;
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const fine = isFinePointer();
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => (scroll = self.progress),
    });

    const tick = () => {
      if (el.getBoundingClientRect().bottom <= 0) return;
      // with no mouse (touch screens) the scene drifts gently on its own
      if (!fine) {
        const t = performance.now() / 1000;
        tx = Math.sin(t * 0.35) * 0.5;
        ty = Math.sin(t * 0.23) * 0.3;
      }
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      el.style.transform = `rotateY(${(cx * TILT).toFixed(3)}deg) rotateX(${(-cy * TILT * 0.55).toFixed(3)}deg)`;
      for (const { node, depth } of layers) {
        const x = -cx * depth * SHIFT_X;
        const y = -cy * depth * SHIFT_Y - scroll * depth * SCROLL_RISE;
        node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${(depth * 28).toFixed(1)}px)`;
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onMove);
      trigger.kill();
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ perspective: '1400px' }} aria-hidden="true">
      <div ref={stage} className="absolute -inset-[3%] will-change-transform" style={{ transformStyle: 'preserve-3d' }}>
        {LAYERS.map(({ src, depth }) => (
          <img
            key={src}
            src={src}
            alt=""
            data-layer-depth={depth}
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-cover object-bottom will-change-transform"
          />
        ))}
      </div>
    </div>
  );
}
