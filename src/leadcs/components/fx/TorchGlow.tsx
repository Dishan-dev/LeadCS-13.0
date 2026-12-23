import { useEffect, useRef } from 'react';
import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

/**
 * The visitor's torch, carried out of the tomb into the rest of the site: a pool of warm, flickering light
 * that follows the pointer over any section marked `data-torch` ("light" or "dark", for the surface it falls on).
 * One fixed element for the whole page; mouse and trackpad only, off for reduced motion.
 */
export default function TorchGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !isFinePointer()) return;

    let x = -1000;
    let y = -1000;
    let tx = x;
    let ty = y;
    let alpha = 0;
    let target = 0;
    let raf = 0;
    let tone = '';

    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      alpha += (target - alpha) * 0.14;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = alpha.toFixed(3);
      const settled = Math.abs(tx - x) < 0.3 && Math.abs(ty - y) < 0.3 && Math.abs(target - alpha) < 0.005;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      tx = e.clientX;
      ty = e.clientY;
      if (alpha < 0.01) {
        // appear where the pointer is, not slide in from the last place it was lit
        x = tx;
        y = ty;
      }
      const host = (e.target as Element | null)?.closest?.<HTMLElement>('[data-torch]');
      const locked = document.documentElement.classList.contains('is-locked');
      target = host && !locked ? 1 : 0;
      const t = host?.dataset.torch === 'dark' ? 'dark' : 'light';
      if (host && t !== tone) {
        tone = t;
        el.dataset.tone = t;
      }
      wake();
    };
    const onLeave = () => {
      target = 0;
      wake();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="torch-glow pointer-events-none fixed left-0 top-0 z-[90] opacity-0 will-change-transform">
      <div className="torch-glow__light" />
    </div>
  );
}
