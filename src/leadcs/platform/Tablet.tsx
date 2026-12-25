import { useEffect, useRef, type CSSProperties } from 'react';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';
import { TABLET, carve, type Stone } from './carve';

/** The eye of Horus first, the ankh (life) last. */
const SIGNS = [...'𓂀𓄿𓈖𓃭𓉐𓅓𓇋𓆑𓅱𓎡𓋴𓏏𓋹'];

/** Two columns of signs, one for every question. Cut in the black stone, and burning gold once it has been answered. */
const Signs = ({ lit, of }: { lit: number; of: number }) => (
  <svg viewBox="0 0 840 1400" className="tablet__signs" aria-hidden="true">
    <defs>
      <linearGradient id="fire" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6cc" />
        <stop offset="0.45" stopColor="#ffcb4e" />
        <stop offset="1" stopColor="#e88a1c" />
      </linearGradient>
    </defs>
    {Array.from({ length: of }, (_, i) => {
      const sign = SIGNS[i === of - 1 ? SIGNS.length - 1 : i];
      const y = 428 + (i * 880) / (of - 1);
      return [112, 728].map((x) => (
        <g key={x} data-lit={i < lit || undefined}>
          <text x={x} y={y} className="tablet__cut">{sign}</text>
          <text x={x} y={y} className="tablet__fire">{sign}</text>
        </g>
      ));
    })}
  </svg>
);

type Grain = { x: number; y: number; vx: number; vy: number; r: number; life: number };

/** Stone dust that falls from the chisel. It only runs while there is any. */
function duster(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!;
  let grains: Grain[] = [];
  let raf = 0;
  let last = 0;
  const fall = (now: number) => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    grains = grains.filter((d) => (d.life -= dt) > 0);
    for (const d of grains) {
      d.vy += 620 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      g.fillStyle = `rgba(255, 206, 96, ${Math.min(1, d.life * 2.2)})`;
      g.fillRect(d.x, d.y, d.r, d.r);
    }
    raf = grains.length ? requestAnimationFrame(fall) : 0;
  };
  return {
    burst(x: number, y: number) {
      for (let i = 0; i < 13; i++) grains.push({ x: x * canvas.width - Math.random() * 26, y: y * canvas.height + (Math.random() - 0.4) * 34, vx: (Math.random() - 0.5) * 130, vy: -Math.random() * 90, r: 1 + Math.random() * 2.6, life: 0.5 + Math.random() * 0.6 });
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(fall);
    },
    stop: () => cancelAnimationFrame(raf),
  };
}

/**
 * The visitor's own stone, afloat over the river: their name is laid into it in gold as they write it, and with every
 * answer one more sign lights up on either side. `lit` of `signs` burn; `gold`: they are registered, and all of it does.
 */
export default function Tablet({ name, stone, lit = 0, signs = 13, gold = false }: { name: string; stone: Stone; lit?: number; signs?: number; gold?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const cut = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const dust = useRef<ReturnType<typeof duster>>(undefined);
  const before = useRef(name);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const d = (dust.current = duster(air.current!));
    return () => {
      d.stop();
      dust.current = undefined;
    };
  }, []);

  useEffect(() => {
    let current = true;
    void carve(cut.current!, name, stone, () => current).then((end) => {
      if (end && name.trim().length > before.current.trim().length) dust.current?.burst(end.x, end.y);
      if (end) before.current = name;
    });
    return () => {
      current = false;
    };
  }, [name, stone]);

  // the slab turns a little toward the pointer, and the light slides over it
  useEffect(() => {
    if (!isFinePointer() || prefersReducedMotion()) return;
    const el = root.current!;
    const onMove = (e: PointerEvent) => {
      el.style.setProperty('--x', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      el.style.setProperty('--y', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const size = { width: Math.round(stone.w * 0.75), height: Math.round(stone.h * 0.75) };
  return (
    <div ref={root} className="tablet" data-gold={gold || undefined} style={{ '--lit': gold ? 1 : lit / signs } as CSSProperties} role="img" aria-label={name.trim() ? `A stone tablet with the name ${name.trim()} carved into it` : 'A stone tablet, waiting for your name'}>
      <div className="tablet__float">
        <div className="tablet__stone" style={{ aspectRatio: `${stone.w} / ${stone.h}` }}>
          {stone === TABLET && <><span className="tablet__side" /><span className="tablet__top" /></>}
          <img src={stone.src} alt="" width={stone.w} height={stone.h} />
          <canvas ref={cut} {...size} />
          {stone === TABLET && <Signs lit={gold ? signs : lit} of={signs} />}
          <span className="tablet__sun" />
          <span className="tablet__light" />
          <canvas ref={air} {...size} />
        </div>
      </div>
    </div>
  );
}
