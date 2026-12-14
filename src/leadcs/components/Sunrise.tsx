import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../lib/motion';
import { palm, pyramid, ridge } from './hero/shapes';

/** Night → dawn bridge: the sun rises behind papyrus dunes that become the next section's canvas. */
export default function Sunrise() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const st = { trigger: ref.current, start: 'top bottom', end: 'bottom 60%', scrub: true };
      gsap.fromTo('[data-dawn-sun]', { yPercent: 38 }, { yPercent: -6, ease: 'none', scrollTrigger: st });
      gsap.fromTo('[data-dawn-back]', { yPercent: 6 }, { yPercent: 0, ease: 'none', scrollTrigger: st });
      gsap.fromTo('[data-dawn-text]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { ...st, end: 'center 55%' } });
    }, ref);
    return () => ctx.revert();
  }, []);

  const [ps, pl] = pyramid(1180, 784, 370, 244, 'left');
  const [ps2, pl2] = pyramid(1390, 764, 235, 158, 'left');
  return (
    <div
      ref={ref}
      className="relative -mt-px h-[85svh] min-h-[480px] overflow-hidden"
      style={{ background: 'linear-gradient(180deg,#120c08 0%,#34160b 18%,#7a3115 40%,#c45924 60%,#e5903f 75%,#f3c474 88%,#f2e6cc 100%)' }}
    >
      <div data-dawn-text className="absolute inset-x-0 top-[18%] z-10 px-6 text-center">
        <p className="mx-auto max-w-xl font-monument text-[clamp(1.5rem,3.1vw,2.4rem)] font-semibold leading-tight text-papyrus">
          A new generation of leaders rises.
        </p>
      </div>
      <div aria-hidden="true" data-dawn-sun className="absolute inset-0">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
          <defs>
            <radialGradient id="d-glow" cx="800" cy="700" r="520" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#FFF7DF" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#F9C971" stopOpacity="0.4" />
              <stop offset="1" stopColor="#F9C971" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="800" cy="700" r="520" fill="url(#d-glow)" />
          <circle cx="800" cy="700" r="130" fill="#FFF7DF" />
        </svg>
      </div>
      <div aria-hidden="true" data-dawn-back className="absolute inset-0">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full overflow-visible">
          <g className="dawn-pyramids">
            <path d={ps2} fill="#DFBD8C" />
            <path d={pl2} fill="#EED6B0" />
            <path d={ps} fill="#DFBD8C" />
            <path d={pl} fill="#EED6B0" />
          </g>
          <g className="dawn-palms" fill="#DFBD8C">
            {palm(300, 765, 173, -10).map((d, i) => (
              <path key={i} d={d} />
            ))}
            {palm(380, 772, 134, 8).map((d, i) => (
              <path key={`b${i}`} d={d} />
            ))}
          </g>
          <path d={ridge([[-200, 760], [200, 738], [600, 770], [900, 748], [1300, 700], [1800, 720]])} fill="#DFBD8C" />
          <path d={ridge([[-200, 820], [260, 800], [700, 846], [1100, 818], [1500, 790], [1800, 810]])} fill="#F2E6CC" />
        </svg>
      </div>
    </div>
  );
}
