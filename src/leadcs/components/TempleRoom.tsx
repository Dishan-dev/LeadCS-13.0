import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

/* ------------------------------------------------------------------
   A torch-lit temple room that wraps one or more page sections.

   Back to front:
     wall    sandstone with the murals painted on it
     dark    near-black sheet with a soft hole in it; the hole follows the torch
             (only a transform moves, so nothing is repainted)
     sconces a second copy of the wall, masked to a pool of light per sconce
     content the sections themselves, always readable without the torch
     glow    faint warm light the torch throws over the content

   Sections decide where things go: leave a <MuralSlot> or <Sconce> in the
   layout and the room measures it and paints the wall behind it.
------------------------------------------------------------------- */

/** Largest radius of the pool of light around a sconce, in px (smaller on narrow screens). */
const SCONCE_RADIUS = 300;
/** How quickly the light catches up with the torch (0..1 per 60fps frame). */
const FOLLOW = 0.16;

type Rect = { x: number; y: number; w: number; h: number };
type Painted = Rect & { src: string };
type Layout = { width: number; murals: Painted[]; sconces: Rect[] };

/** Reserves space for a tomb painting on the wall. */
export function MuralSlot({ src, className = '', style }: { src: string; className?: string; style?: CSSProperties }) {
  return <div data-mural={src} aria-hidden="true" className={className} style={style} />;
}

/** A burning bronze bowl on the wall. */
export function Sconce({ className = '' }: { className?: string }) {
  return (
    <div data-sconce aria-hidden="true" className={`sconce ${className}`}>
      <span className="sconce__flame" />
      <span className="sconce__flame sconce__flame--core" />
      <svg viewBox="0 0 60 50" className="sconce__bowl">
        <defs>
          <linearGradient id="sconce-bronze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c98a3c" />
            <stop offset="0.35" stopColor="#6b3d18" />
            <stop offset="1" stopColor="#1d110a" />
          </linearGradient>
        </defs>
        <path d="M2 4 H58 L50 24 Q46 32 36 33 L33 48 H27 L24 33 Q14 32 10 24 Z" fill="url(#sconce-bronze)" />
        <path d="M2 4 H58 L56.8 8 H3.2 Z" fill="#f3b75e" />
      </svg>
    </div>
  );
}

function Wall({ murals }: { murals: Painted[] }) {
  return (
    <>
      <div className="temple-wall__stone" />
      {murals.map((m) => (
        <div
          key={m.src}
          className="temple-wall__mural"
          style={{ left: m.x, top: m.y, width: m.w, height: m.h, backgroundImage: `url(${m.src})` }}
        />
      ))}
    </>
  );
}

export default function TempleRoom({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout>({ width: 0, murals: [], sconces: [] });

  // Find where the sections left room for murals and sconces.
  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => {
      const o = el.getBoundingClientRect();
      const rects = (sel: string) =>
        Array.from(el.querySelectorAll<HTMLElement>(sel), (node) => {
          const r = node.getBoundingClientRect();
          return { node, x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
        }).filter((r) => r.w > 0 && r.h > 0);
      setLayout({
        width: o.width,
        murals: rects('[data-mural]').map(({ node, ...r }) => ({ ...r, src: node.dataset.mural! })),
        sconces: rects('[data-sconce]').map(({ node: _node, ...r }) => r),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Carry the light: with the cursor on desktop, along the walls as you scroll on touch screens.
  useEffect(() => {
    const el = root.current!;
    const fine = isFinePointer();
    const reduce = prefersReducedMotion();
    const pointer = { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
    const pos = { ...pointer };
    let running = false;

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const tick = (_t: number, dt: number) => {
      const top = view.current!.getBoundingClientRect().top;
      if (!fine && !reduce) {
        const travelled = -el.getBoundingClientRect().top / window.innerHeight;
        pointer.x = window.innerWidth * (0.5 + 0.3 * Math.sin(travelled * 2.4));
        pointer.y = window.innerHeight * (0.48 + 0.1 * Math.cos(travelled * 1.7));
      }
      const k = reduce ? 1 : 1 - Math.pow(1 - FOLLOW, dt / 16.7);
      pos.x += (pointer.x - pos.x) * k;
      pos.y += (pointer.y - pos.y) * k;
      const at = `translate3d(${pos.x.toFixed(1)}px, ${(pos.y - top).toFixed(1)}px, 0)`;
      dark.current!.style.transform = at;
      glow.current!.style.transform = at;
    };

    const setRunning = (on: boolean) => {
      if (on === running) return;
      running = on;
      el.classList.toggle('is-lit', on); // flames only burn while on screen
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };
    const io = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting), { rootMargin: '10% 0px' });
    io.observe(el);
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      setRunning(false);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  const radius = Math.min(SCONCE_RADIUS, Math.round(layout.width * 0.42));
  const sconceMask = layout.sconces
    .map((s) => `radial-gradient(circle ${radius}px at ${s.x + s.w / 2}px ${s.y + s.h * 0.3}px, #000 0%, rgba(0,0,0,.6) 35%, rgba(0,0,0,.18) 68%, transparent 100%)`)
    .join(', ');

  return (
    <div data-dark-room="" ref={root} className="temple-room">
      <div aria-hidden="true" className="temple-wall">
        <Wall murals={layout.murals} />
      </div>
      <div aria-hidden="true" className="temple-light">
        <div ref={view} className="temple-light__view">
          <div ref={dark} className="temple-light__at">
            <div className="temple-light__dark" />
          </div>
        </div>
      </div>
      {sconceMask && (
        <div aria-hidden="true" className="temple-wall temple-wall--sconces" style={{ maskImage: sconceMask, WebkitMaskImage: sconceMask }}>
          <Wall murals={layout.murals} />
        </div>
      )}

      <div aria-hidden="true" className="temple-cornice" />
      <div className="relative">{children}</div>
      <div aria-hidden="true" className="temple-sill" />

      <div aria-hidden="true" className="temple-light">
        <div className="temple-light__view">
          <div ref={glow} className="temple-light__at">
            <div className="temple-light__glow" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The stretch of wall between two sections: a painting between two sconces. */
export function TempleHall({ mural, aspect }: { mural: string; aspect: number }) {
  return (
    <div aria-hidden="true" className="mx-auto flex max-w-[1180px] items-center justify-between gap-5 px-5 md:gap-14 md:px-10">
      <Sconce />
      <MuralSlot src={mural} className="min-w-0 max-w-[780px] flex-1" style={{ aspectRatio: aspect }} />
      <Sconce />
    </div>
  );
}
