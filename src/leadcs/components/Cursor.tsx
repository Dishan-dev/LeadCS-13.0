import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { onInside } from '../lib/darkness';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

type Mode = '' | 'link' | 'play' | 'pause' | 'view' | 'drag';

/** The golden pointer on the screen: its size, and where its point is. */
const ARROW = { w: 18.5, h: 28, x: 2, y: 2 };

/**
 * The pointer. In the dark of the intro and of the temple it is a burning torch; under the open sky, and on every other page,
 * the ordinary pointer in gold leaf. Both light up on a link; a filled gold disc with a label appears on data-cursor="play|pause|view|drag".
 * Torch: "Animated pixel torch" by XLIVE99, OpenGameArt.org, CC0 (https://opengameart.org/content/animated-pixel-torch).
 */
export default function Cursor({ intro = false }: { /** This page begins with the walk through the dark. */ intro?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => isFinePointer());
  const [mode, setMode] = useState<Mode>('');
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  /** Still at the gate or in the corridor of the intro. */
  const [atGate, setAtGate] = useState(() => intro && document.documentElement.dataset.arrived === undefined);
  /** Inside the temple, on the way through the page. */
  const [inside, setInside] = useState(false);
  const dark = atGate || inside;
  const modeRef = useRef<Mode>('');

  useEffect(() => {
    if (!enabled || !wrap.current || !dot.current) return;
    const reduce = prefersReducedMotion();
    const w = wrap.current;
    const d = dot.current;
    const dur = reduce ? 0.01 : 0.42;
    const xTo = gsap.quickTo(w, 'x', { duration: dur, ease: 'power3' });
    const yTo = gsap.quickTo(w, 'y', { duration: dur, ease: 'power3' });
    // the point is exactly where the hand is: any delay feels wrong
    const dxTo = gsap.quickSetter(d, 'x', 'px');
    const dyTo = gsap.quickSetter(d, 'y', 'px');
    let moved = false;

    /** What the pointer should look like over this element. */
    const read = (t: Element | null) => {
      const tagged = t?.closest?.('[data-cursor]');
      let next: Mode = '';
      if (tagged) next = (tagged.getAttribute('data-cursor') as Mode) || '';
      else if (t?.closest?.('a, button, [role="button"], [role="slider"], label')) next = 'link';
      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };
    // a click may have put something else under a pointer that lies still
    let after = 0;
    const onClick = (e: MouseEvent) => {
      window.clearTimeout(after);
      after = window.setTimeout(() => read(document.elementFromPoint(e.clientX, e.clientY)), 80);
    };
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
      read(e.target as Element | null);
    };
    // the thing under the pointer has moved away
    const onScroll = () => {
      if (!modeRef.current) return;
      modeRef.current = '';
      setMode('');
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLanded = () => setAtGate(false);
    const offInside = onInside(setInside);
    const onLeave = () => {
      setVisible(false);
      setPressed(false);
    };
    const onEnter = () => {
      if (moved) setVisible(true);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('dragend', onUp);
    window.addEventListener('leadcs:landed', onLanded);
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.documentElement.addEventListener('pointerenter', onEnter);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('click', onClick);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('dragend', onUp);
      window.removeEventListener('leadcs:landed', onLanded);
      offInside();
      window.clearTimeout(after);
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
            className="cursor-coin relative h-10 w-10 rounded-full transition-[transform,opacity] duration-500 ease-[var(--ease-expo)]"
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
        {/* the light of the flame on whatever is near it */}
        <div className="torch-light" style={{ opacity: inside && !labelled ? 1 : 0 }} />
        {/* a burning torch, held at a tilt; the tip of the flame is the hotspot */}
        <img
          src="/assets/cursor-torch.webp"
          alt=""
          width={23}
          height={48}
          draggable={false}
          className="block h-[48px] w-[23px] max-w-none select-none [image-rendering:pixelated] transition-[transform,translate,opacity,filter] duration-300 ease-out"
          style={{
            // beside a word it points at, not on top of it
            translate: mode === 'link' ? '1px 9px' : '-9px -1px',
            transformOrigin: '9px 1px',
            transform: mode === 'link' ? 'rotate(-14deg) scale(0.7)' : 'rotate(20deg)',
            opacity: labelled || !dark ? 0 : 1,
            filter:
              mode === 'link'
                ? 'drop-shadow(0 0 8px rgba(255,170,70,0.95)) drop-shadow(0 2px 3px rgba(0,0,0,0.6))'
                : 'drop-shadow(0 0 5px rgba(255,170,70,0.6)) drop-shadow(0 2px 3px rgba(0,0,0,0.6))',
          }}
        />
        {/* the golden pointer; its point is the hotspot, and stays where it is whatever the rest does */}
        <img
          src="/assets/cursor-arrow.webp"
          alt=""
          width={ARROW.w}
          height={ARROW.h}
          draggable={false}
          className="absolute left-0 top-0 max-w-none select-none transition-[transform,opacity,filter] duration-200 ease-out"
          style={{
            width: ARROW.w,
            height: ARROW.h,
            left: -ARROW.x,
            top: -ARROW.y,
            transformOrigin: `${ARROW.x}px ${ARROW.y}px`,
            transform: pressed ? 'scale(0.86)' : mode === 'link' ? 'scale(1.1)' : 'none',
            opacity: labelled || dark ? 0 : 1,
            filter:
              mode === 'link'
                ? 'brightness(1.08) drop-shadow(0 0 5px rgba(255,206,110,1)) drop-shadow(0 0 12px rgba(255,172,60,0.85))'
                : 'drop-shadow(0 0 5px rgba(255,190,90,0.85))',
          }}
        />
      </div>
    </div>
  );
}
