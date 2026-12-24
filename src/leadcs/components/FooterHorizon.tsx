import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../lib/motion';
import { obelisk, palm, pylon, pyramid, ridge, type Pt } from './hero/shapes';

const PYRAMIDS = [
  pyramid(560, 306, 300, 150, 'right'),
  pyramid(1050, 306, 340, 172, 'left'),
  pyramid(800, 308, 450, 236, 'left'),
];
const TEMPLES = [pylon(270, 308, 210, 112), pylon(1350, 308, 210, 112)];
const OBELISKS = [obelisk(142, 308, 15, 134), obelisk(400, 308, 15, 134), obelisk(1222, 308, 15, 134), obelisk(1480, 308, 15, 134)];
const PALMS = [palm(52, 318, 120, -10), palm(92, 320, 84, 10), palm(462, 318, 88, -8), palm(1168, 318, 92, 8), palm(1530, 320, 88, -10), palm(1572, 318, 124, 12)];

const FAR: Pt[] = [[-100, 312], [200, 303], [520, 309], [800, 301], [1120, 309], [1400, 302], [1700, 312]];
const NEAR: Pt[] = [[-100, 372], [240, 350], [600, 376], [960, 352], [1320, 378], [1700, 350]];

/** Short engraved strokes that follow the wind across the sand. */
const RIPPLES = Array.from({ length: 150 }, (_, i) => {
  const x = (i * 397) % 1600;
  const y = 322 + ((i * 53) % 96);
  const w = 16 + ((i * 29) % 46);
  return `M${x} ${y} q${w / 2} ${-3 - (i % 3)} ${w} 0`;
}).join(' ');

/** One camel facing right, feet at y = 0, about 100 wide. */
function Camel({ x, y, scale, rider = false }: { x: number; y: number; scale: number; rider?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M10-42C12-54 24-56 32-56C36-72 48-72 52-56C60-54 64-50 68-46C74-42 78-50 80-62C81-70 84-76 90-76L100-72C101-69 98-67 94-67L89-66C87-56 84-38 72-32C60-27 30-27 20-30C12-32 9-36 10-42Z" />
      <path
        d="M18-34L14-18L17 0M26-32L27-16L23 0M62-32L60-16L64 0M69-34L73-17L70 0M11-44Q5-36 7-26"
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {rider && (
        <>
          <path d="M31-60Q34-84 42-88Q52-84 55-58Z" />
          <circle cx={43} cy={-92} r={5.5} />
        </>
      )}
    </g>
  );
}

/** The closing view: the kingdom at dusk, with a caravan that walks as the page scrolls. */
export default function FooterHorizon() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-caravan]', {
        x: -190,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom bottom', scrub: 1 },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <svg ref={ref} viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="block h-[clamp(260px,26.25vw,560px)] w-full">
      <defs>
        <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a1d0e" stopOpacity="0" />
          <stop offset="0.3" stopColor="#4a1d0e" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#a8421b" />
          <stop offset="0.75" stopColor="#e5873b" />
        </linearGradient>
        <radialGradient id="f-glow" cx="930" cy="150" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff7df" stopOpacity="0.6" />
          <stop offset="0.4" stopColor="#f3b75e" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f3b75e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="f-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dcae6e" />
          <stop offset="1" stopColor="#b9793d" />
        </linearGradient>
        <pattern id="f-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <path d="M0 3.5H7" stroke="#2a1109" strokeWidth="1.5" />
        </pattern>
        <pattern id="f-courses" width="40" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 8.5H40" stroke="#7a3519" strokeWidth="1" strokeOpacity="0.5" />
        </pattern>
      </defs>

      <rect width="1600" height="420" fill="url(#f-sky)" />
      <circle cx="930" cy="150" r="150" fill="url(#f-glow)" />
      <circle cx="930" cy="150" r="42" fill="#fff0c9" />

      {PYRAMIDS.map(([shade, lit]) => (
        <g key={shade}>
          <path d={shade} fill="#6b2a14" />
          <path d={shade} fill="url(#f-hatch)" />
          <path d={lit} fill="#dc9d56" />
          <path d={lit} fill="url(#f-courses)" />
        </g>
      ))}

      {TEMPLES.map((t) => (
        <g key={t.door.x}>
          {t.paths.map((d) => <path key={d} d={d} fill="#8a4220" />)}
          {t.paths.map((d) => <path key={`h${d}`} d={d} fill="url(#f-hatch)" opacity="0.55" />)}
          <rect x={t.door.x} y={t.door.y} width={t.door.w} height={t.door.h} fill="#ffd98a" />
        </g>
      ))}
      <g fill="#4a1f10">{OBELISKS.map((d) => <path key={d} d={d} />)}</g>
      <g fill="#22100a">{PALMS.flat().map((d) => <path key={d} d={d} />)}</g>

      <path d={ridge(FAR, 440)} fill="url(#f-sand)" />
      <path d={ridge(NEAR, 440)} fill="#a9672f" fillOpacity="0.55" />
      <path d={RIPPLES} fill="none" stroke="#5a2a12" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.55" />

      <g data-caravan fill="#22100a" className="text-[#22100a]">
        <Camel x={640} y={366} scale={0.66} />
        <Camel x={728} y={369} scale={0.7} />
        <Camel x={824} y={371} scale={0.8} rider />
      </g>
    </svg>
  );
}
