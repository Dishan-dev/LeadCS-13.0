import { useEffect, useRef } from 'react';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

type Bit = { x: number; y: number; z: number; vx: number; vy: number; seed: number; leaf: boolean; spin: number };

/** One soft glowing dot, drawn once and reused for every ember. */
function dot(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  r.addColorStop(0, inner);
  r.addColorStop(0.22, outer);
  r.addColorStop(1, 'rgba(255,110,20,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 48, 48);
  return c;
}

/**
 * The air of the temple, on every page: embers climbing from the fires and flakes of gold leaf turning as they fall.
 * They lean with the scroll and part around the pointer. Flakes are cut from the real gold-leaf texture.
 */
export default function Embers() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || prefersReducedMotion()) return;
    const fine = isFinePointer();
    const ember = dot('rgba(255,236,190,1)', 'rgba(255,160,60,0.75)');
    const leafImg = new Image();
    leafImg.src = '/assets/gold-leaf.webp';
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let scroll = window.scrollY;
    let wind = 0;
    const mouse = { x: -999, y: -999 };
    const bits: Bit[] = [];

    const make = (leaf: boolean, anywhere: boolean): Bit => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : leaf ? -20 : h + 20,
      z: 0.35 + Math.random() * 0.9,
      vx: 0,
      vy: 0,
      seed: Math.random() * 100,
      leaf,
      spin: 0.6 + Math.random() * 1.8,
    });

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const embers = Math.round(Math.min(46, w / 28));
      const leaves = Math.round(Math.min(16, w / 80));
      bits.length = 0;
      for (let i = 0; i < embers; i++) bits.push(make(false, true));
      for (let i = 0; i < leaves; i++) bits.push(make(true, true));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // the intro has its own fire and dust
      const intro = document.querySelector<HTMLElement>('.prologue');
      const hidden = document.hidden || document.documentElement.hasAttribute('data-world') || (intro && intro.style.display !== 'none');
      // nothing to show: the layer leaves the screen, so it is not laid over the 3D frame after frame
      if (hidden) {
        if (canvas.style.visibility !== 'hidden') {
          ctx.clearRect(0, 0, w, h);
          canvas.style.visibility = 'hidden';
        }
        return;
      }
      canvas.style.visibility = '';

      const t = now / 1000;
      const y = window.scrollY;
      wind += ((y - scroll) * 0.9 - wind) * 0.12;
      scroll = y;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i];
        const dx = b.x - mouse.x;
        const dy = b.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 16000) {
          const f = (1 - d2 / 16000) * 260 * dt;
          const d = Math.sqrt(d2) || 1;
          b.vx += (dx / d) * f;
          b.vy += (dy / d) * f;
        }
        b.vx *= 0.94;
        b.vy *= 0.94;
        const sway = Math.sin(t * 0.7 + b.seed) * 14 * b.z;
        b.x += (sway + b.vx * 14) * dt;
        b.y += ((b.leaf ? 26 : -34) * b.z + b.vy * 14) * dt - wind * b.z * 0.32;
        if (b.y < -40 || b.y > h + 40 || b.x < -40 || b.x > w + 40) {
          const up = b.y < -40;
          bits[i] = make(b.leaf, false);
          bits[i].y = up ? h + 20 : -20;
          continue;
        }
        if (b.leaf) {
          if (!leafImg.complete) continue;
          const turn = Math.cos(t * b.spin + b.seed);
          const s = 5 + b.z * 6;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(Math.sin(t * 0.5 + b.seed) * 1.4);
          ctx.scale(1, turn);
          ctx.globalAlpha = 0.35 + 0.6 * Math.abs(turn);
          ctx.beginPath();
          ctx.moveTo(-s * 0.5, -s * 0.28);
          ctx.lineTo(s * 0.22, -s * 0.46);
          ctx.lineTo(s * 0.54, s * 0.12);
          ctx.lineTo(-s * 0.12, s * 0.44);
          ctx.clip();
          ctx.drawImage(leafImg, (b.seed * 4) % 200, (b.seed * 7) % 200, 60, 60, -s, -s, s * 2, s * 2);
          ctx.restore();
        } else {
          const s = (5 + 9 * b.z) * (0.8 + 0.2 * Math.sin(t * 6 + b.seed));
          ctx.globalAlpha = (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.1 + b.seed * 3))) * Math.min(1, b.y / (h * 0.3));
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(ember, b.x - s / 2, b.y - s / 2, s, s);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      ctx.globalAlpha = 1;
    };

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    size();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', size);
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45] h-full w-full" />;
}
