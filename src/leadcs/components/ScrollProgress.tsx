import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from '../lib/motion';
import { toneAt } from '../lib/surface';

/**
 * Lusion-inspired floating vertical pill scrollbar on the right edge.
 * Adapts smoothly between obsidian-on-sandstone (light sections) and gold-on-night (dark sections),
 * and supports click + drag scrubbing.
 */
export default function ScrollProgress() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [onLight, setOnLight] = useState(false);
  const lightRef = useRef(false);
  const dragging = useRef(false);

  useEffect(() => {
    const teamEl = document.getElementById('team');
    const contactEl = document.getElementById('contact');

    const sync = (progress: number) => {
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (track && thumb) {
        const travel = Math.max(0, track.clientHeight - thumb.clientHeight);
        thumb.style.transform = `translate3d(0, ${(progress * travel).toFixed(2)}px, 0)`;
      }
      const mid = window.innerHeight * 0.5;
      const teamTop = teamEl ? teamEl.getBoundingClientRect().top : Infinity;
      const contactTop = contactEl ? contactEl.getBoundingClientRect().top : Infinity;
      const tone = toneAt(mid);
      const nextLight = tone ? tone === 'light' : teamTop <= mid && contactTop > mid;
      if (nextLight !== lightRef.current) {
        lightRef.current = nextLight;
        setOnLight(nextLight);
      }
    };

    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (s) => sync(s.progress),
    });

    const onResize = () => sync(st.progress);
    window.addEventListener('resize', onResize, { passive: true });
    sync(st.progress);

    return () => {
      st.kill();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const scrubTo = (clientY: number, immediate: boolean) => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const r = track.getBoundingClientRect();
    const half = thumb.clientHeight * 0.5;
    const usable = Math.max(1, r.height - thumb.clientHeight);
    const ratio = Math.min(1, Math.max(0, (clientY - r.top - half) / usable));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = ratio * maxScroll;
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(targetY, { immediate, duration: immediate ? 0 : 0.8 });
    } else {
      window.scrollTo({ top: targetY, behavior: immediate ? 'auto' : 'smooth' });
    }
  };

  return (
    <div
      aria-hidden="true"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        scrubTo(e.clientY, false);
      }}
      onPointerMove={(e) => {
        if (dragging.current) scrubTo(e.clientY, true);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      className="fixed right-0 top-1/2 z-[60] flex h-[150px] w-3 -translate-y-1/2 pointer-coarse:pointer-events-none short:h-[110px] md:w-6 select-none items-center justify-center md:right-3 md:h-[216px]"
    >
      <div
        ref={trackRef}
        className="relative h-full w-[4px] overflow-hidden rounded-full transition-colors duration-300 md:w-[7px]"
        style={{
          backgroundColor: onLight ? 'rgba(30, 20, 13, 0.14)' : 'rgba(242, 230, 204, 0.16)',
        }}
      >
        <div
          ref={thumbRef}
          className="w-full rounded-full transition-colors duration-300 will-change-transform"
          style={{
            height: '22%',
            minHeight: '34px',
            transform: 'translate3d(0, 0, 0)',
            backgroundColor: onLight ? '#120c08' : '#e8b243',
          }}
        />
      </div>
    </div>
  );
}
