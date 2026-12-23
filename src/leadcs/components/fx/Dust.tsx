import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/motion';

/**
 * Warm dust drifting through lamplight, the same motes that hang in the tomb corridor of the intro.
 * Fills its positioned parent. Draws only while on screen and while the tab is visible; off for reduced motion.
 */
export default function Dust({ count = 40, className = '' }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx || prefersReducedMotion()) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    resize();

    // one soft glow, drawn once and stamped for every mote: no gradients (or garbage) per frame
    const SPRITE = 64;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE;
    const sg = sprite.getContext('2d')!;
    const grad = sg.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
    grad.addColorStop(0, 'rgba(255, 226, 160, 1)');
    grad.addColorStop(0.4, 'rgba(232, 178, 67, 0.45)');
    grad.addColorStop(1, 'rgba(232, 178, 67, 0)');
    sg.fillStyle = grad;
    sg.fillRect(0, 0, SPRITE, SPRITE);

    const motes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.5 + Math.random() ** 2 * 2.2,
      vy: 0.004 + Math.random() * 0.01, // section heights per second
      sway: 6 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      speed: 0.15 + Math.random() * 0.35,
      glow: 0.25 + Math.random() * 0.55,
    }));

    let raf = 0;
    let last = performance.now();
    let onScreen = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y -= m.vy * dt;
        m.phase += m.speed * dt;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        const x = m.x * w + Math.sin(m.phase) * m.sway;
        const y = m.y * h;
        const size = m.r * 6.4;
        ctx.globalAlpha = m.glow * (0.55 + 0.45 * Math.sin(m.phase * 1.7));
        ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    io.observe(cv);
    const onVis = () => (document.hidden ? stop() : start());
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [count]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
