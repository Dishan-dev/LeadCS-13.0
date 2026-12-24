import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

type Mode = '' | 'link' | 'play' | 'pause' | 'view' | 'drag';

/**
 * A burning torch pointer that straightens and flares over links; a filled gold disc with a label appears on
 * data-cursor="play|pause|view|drag".
 * Torch art: "Animated pixel torch" by XLIVE99, OpenGameArt.org, CC0 (https://opengameart.org/content/animated-pixel-torch).
 * Eye of Horus: Openclipart 285220 (public domain), tinted to gold.
 */
export default function Cursor() {
  const wrap = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => isFinePointer());
  const [mode, setMode] = useState<Mode>('');
  const [visible, setVisible] = useState(false);
  const modeRef = useRef<Mode>('');
  /** A torch while the visitor is inside the dark temple; the golden eye once the title page appears. */
  const [inTemple, setInTemple] = useState(true);

  useEffect(() => {
    // pages without the temple intro (the team page) start in daylight
    if (!document.getElementById('intro')) setInTemple(false);
    const out = () => setInTemple(false);
    window.addEventListener('leadcs:daylight', out);
    return () => window.removeEventListener('leadcs:daylight', out);
  }, []);

  useEffect(() => {
    if (!enabled || !wrap.current || !dot.current) return;
    const reduce = prefersReducedMotion();
    const w = wrap.current;
    const d = dot.current;
    const dur = reduce ? 0.01 : 0.42;
    const xTo = gsap.quickTo(w, 'x', { duration: dur, ease: 'power3' });
    const yTo = gsap.quickTo(w, 'y', { duration: dur, ease: 'power3' });
    const dxTo = gsap.quickTo(d, 'x', { duration: 0.06, ease: 'power2' });
    const dyTo = gsap.quickTo(d, 'y', { duration: 0.06, ease: 'power2' });
    let moved = false;

    const onMove = (e: PointerEvent) => {
      if (!moved) {
        moved = true;
        document.documentElement.classList.add('has-custom-cursor');
        gsap.set([w, d], { x: e.clientX, y: e.clientY });
        setVisible(true);
      } else {
        xTo(e.clientX);
        yTo(e.clientY);
        dxTo(e.clientX);
        dyTo(e.clientY);
      }
      const t = e.target as Element | null;
      const tagged = t?.closest?.('[data-cursor]');
      let next: Mode = '';
      if (tagged) next = (tagged.getAttribute('data-cursor') as Mode) || '';
      else if (t?.closest?.('a, button, [role="button"], [role="slider"], label')) next = 'link';
      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };
    // the thing under the pointer has moved away
    const onScroll = () => {
      if (!modeRef.current) return;
      modeRef.current = '';
      setMode('');
    };
    const onLeave = () => setVisible(false);
    const onEnter = () => {
      if (moved) setVisible(true);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.documentElement.addEventListener('pointerenter', onEnter);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.documentElement.removeEventListener('pointerenter', onEnter);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;
  const labelled = mode === 'play' || mode === 'pause' || mode === 'view' || mode === 'drag';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[400]" style={{ opacity: visible ? 1 : 0, transition: 'opacity .25s' }}>
      <div ref={wrap} className="absolute left-0 top-0 will-change-transform">
        <div className="-translate-x-1/2 -translate-y-1/2">
          {/* gold disc that carries a label (play / pause / view / drag) */}
          <div
            className="relative h-10 w-10 rounded-full bg-gold shadow-[0_6px_22px_rgba(18,12,8,0.45)] transition-[transform,opacity] duration-500 ease-[var(--ease-expo)]"
            style={{ transform: labelled ? 'scale(2.2)' : 'scale(0.4)', opacity: labelled ? 1 : 0 }}
          />
          <span
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-nav text-[11px] font-bold uppercase tracking-[0.18em] text-night transition-opacity duration-300"
            style={{ opacity: labelled ? 1 : 0 }}
          >
            {mode}
          </span>
        </div>
      </div>
      <div ref={dot} className="absolute left-0 top-0 will-change-transform">
        {inTemple ? (
          /* a burning torch, held at a tilt; the tip of the flame is the hotspot */
          <img
            src="/assets/cursor-torch.webp"
            alt=""
            width={23}
            height={48}
            draggable={false}
            className="block h-[48px] w-[23px] max-w-none select-none [image-rendering:pixelated] transition-[transform,opacity,filter] duration-300 ease-out"
            style={{
              translate: '-9px -1px',
              transformOrigin: '9px 1px',
              transform: mode === 'link' ? 'rotate(4deg) scale(1.12)' : 'rotate(20deg)',
              opacity: labelled ? 0 : 1,
              filter:
                mode === 'link'
                  ? 'drop-shadow(0 0 8px rgba(255,170,70,0.95)) drop-shadow(0 2px 3px rgba(0,0,0,0.6))'
                  : 'drop-shadow(0 0 5px rgba(255,170,70,0.6)) drop-shadow(0 2px 3px rgba(0,0,0,0.6))',
            }}
          />
        ) : (
          /* the Eye of Horus in gold, its pupil on the pointer; over anything clickable it grows, brightens and blinks */
          <div
            className="relative h-[28px] w-[44px] transition-[transform,opacity] duration-300 ease-out"
            style={{
              translate: '-22px -9px',
              transformOrigin: '22px 9px',
              transform: mode === 'link' ? 'scale(1.3)' : 'scale(1)',
              opacity: labelled ? 0 : 1,
              filter: mode === 'link' ? 'brightness(1.35) drop-shadow(0 0 10px rgba(255,190,90,0.95))' : 'brightness(1.12) drop-shadow(0 0 5px rgba(255,170,70,0.55)) drop-shadow(0 2px 3px rgba(0,0,0,0.7))',
            }}
          >
            <div key={mode === 'link' ? 'lit' : 'rest'} className={`absolute inset-0 ${mode === 'link' ? 'cursor-blink' : ''}`}>
              <img src="/assets/cursor-eye-gold.png" alt="" width={44} height={28} draggable={false} className="absolute inset-0 h-full w-full max-w-none select-none" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
