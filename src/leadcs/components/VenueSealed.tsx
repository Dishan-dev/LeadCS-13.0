import { SRI_LANKA_PATH } from './sriLankaPath';

/**
 * Illustrated "venue yet to be revealed" card: a gold map of Sri Lanka with the
 * seal pin hopping between places, so it reads as "somewhere on the island".
 * Used until the real venue is announced.
 */

/** Places on the island, in the 800x500 viewBox (before the map is shifted right). */
const SPOTS = {
  jaffna: [320.5, 67.4],
  trinco: [444.3, 177],
  anuradhapura: [360, 205.6],
  sigiriya: [396.6, 241.5],
  kandy: [384.4, 310.1],
  colombo: [305.2, 347],
  nuwara: [398.6, 342.9],
  galle: [341.8, 439.2],
} as const;

/** Where the pin stops, in order. */
const HOPS = [SPOTS.sigiriya, SPOTS.kandy, SPOTS.galle, SPOTS.colombo, SPOTS.trinco, SPOTS.jaffna];

const STARS: [number, number, number][] = [
  [64, 70, 1.1], [150, 40, 0.8], [220, 120, 0.9], [96, 210, 0.7], [610, 54, 1.2],
  [700, 120, 0.8], [742, 260, 0.9], [668, 380, 0.7], [150, 420, 0.8], [250, 300, 0.7],
];

const MAP_SHIFT = 90; // nudge the island right so the caption has room on the left

const hopKeyframes = (() => {
  const step = 100 / HOPS.length;
  return HOPS.map(([x, y], i) => {
    const at = `transform: translate(${x + MAP_SHIFT}px, ${y}px)`;
    const a = (i * step).toFixed(2);
    const b = (i * step + step * 0.7).toFixed(2);
    return `${a}% { ${at} } ${b}% { ${at} }`;
  }).join(' ') + ` 100% { transform: translate(${HOPS[0][0] + MAP_SHIFT}px, ${HOPS[0][1]}px) }`;
})();

/** "Somewhere in Sri Lanka": shared by the flat map and the 3D island laid over it. */
export function VenueCaption() {
  return (
    <div className="pointer-events-none absolute bottom-6 left-6 md:bottom-8 md:left-8">
      <p className="font-nav text-[10px] uppercase tracking-[0.28em] text-gold/70 md:text-[11px]">Somewhere in</p>
      <p className="mt-1 font-monument text-[clamp(1.25rem,2.2vw,1.9rem)] font-bold leading-none text-papyrus">Sri Lanka</p>
      <p className="mt-2 font-nav text-[10px] uppercase tracking-[0.28em] text-gold/60 tabular md:text-[11px]">??° N · ??° E</p>
    </div>
  );
}

export default function VenueSealed({ caption = true }: { caption?: boolean }) {
  return (
    <div
      role="img"
      aria-label="The venue is yet to be revealed: a gold map of Sri Lanka with a pin moving between places on the island"
      className="venue-sealed relative aspect-[16/10] w-full overflow-hidden bg-night"
    >
      <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="vs-sky" cx="60%" cy="52%" r="70%">
            <stop offset="0%" stopColor="#33200f" />
            <stop offset="55%" stopColor="#1b1109" />
            <stop offset="100%" stopColor="#120c08" />
          </radialGradient>
          <radialGradient id="vs-glow" cx="61%" cy="52%" r="34%">
            <stop offset="0%" stopColor="#f3b75e" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#e8b243" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#e8b243" stopOpacity="0" />
          </radialGradient>
          <pattern id="vs-dots" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="4.5" cy="4.5" r="1" fill="#e8b243" fillOpacity="0.35" />
          </pattern>
          <linearGradient id="vs-land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b1a0e" />
            <stop offset="100%" stopColor="#1f130b" />
          </linearGradient>
        </defs>

        <rect width="800" height="500" fill="url(#vs-sky)" />

        {/* latitude / longitude grid */}
        <g stroke="#e8b243" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="2 6">
          {[90, 170, 250, 330, 410].map((y) => (
            <path key={`h${y}`} d={`M0 ${y} H800`} />
          ))}
          {[120, 240, 360, 480, 600, 720].map((x) => (
            <path key={`v${x}`} d={`M${x} 0 V500`} />
          ))}
        </g>

        <g fill="#f2e6cc">
          {STARS.map(([cx, cy, r], i) => (
            <circle key={i} className="vs-star" cx={cx} cy={cy} r={r} style={{ animationDelay: `${(i % 5) * 0.9}s` }} />
          ))}
        </g>

        <rect width="800" height="500" fill="url(#vs-glow)" className="vs-glow" />

        {/* the island */}
        <g transform={`translate(${MAP_SHIFT} 0)`}>
          <path d={SRI_LANKA_PATH} fill="url(#vs-land)" />
          <path d={SRI_LANKA_PATH} fill="url(#vs-dots)" />
          <path
            d={SRI_LANKA_PATH}
            pathLength={1}
            fill="none"
            stroke="#e8b243"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="vs-coast"
          />
          {/* faint outer coastline echo */}
          <path d={SRI_LANKA_PATH} fill="none" stroke="#e8b243" strokeOpacity="0.14" strokeWidth="7" strokeLinejoin="round" />

          {/* candidate places */}
          {Object.values(SPOTS).map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="9" fill="none" stroke="#e8b243" strokeWidth="1" className="vs-ping" style={{ animationDelay: `${i * 0.55}s` }} />
              <circle r="2.2" fill="#e8b243" fillOpacity="0.85" />
            </g>
          ))}
        </g>

        {/* the seal pin, hopping between places */}
        <g className="vs-pin">
          <path d="M0 0 L0 -18" stroke="#e8b243" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="3.2" fill="#fff3cf" />
          <g transform="translate(0 -36)">
            <circle r="18" fill="#120c08" stroke="#e8b243" strokeWidth="1.6" />
            <circle r="12.5" fill="none" stroke="#e8b243" strokeOpacity="0.45" />
            <path d="M0 -7.5 L7.5 0 L0 7.5 L-7.5 0 Z" fill="#e8b243" />
          </g>
        </g>

        {/* compass */}
        <g transform="translate(728 430)" stroke="#e8b243" fill="none" strokeOpacity="0.6">
          <circle r="20" strokeOpacity="0.3" />
          <path d="M0 -26 L5 0 L0 26 L-5 0 Z" fill="#e8b243" fillOpacity="0.25" />
          <text y="-31" textAnchor="middle" fill="#e8b243" stroke="none" fontSize="10" letterSpacing="2" style={{ fontFamily: 'inherit' }}>
            N
          </text>
        </g>
      </svg>

      {caption && <VenueCaption />}

      <style>{`
        .venue-sealed .vs-coast { stroke-dasharray: 1; stroke-dashoffset: 1; animation: vs-draw 3.2s ease-out .2s forwards; }
        .venue-sealed .vs-glow { animation: vs-breathe 4.5s ease-in-out infinite; }
        .venue-sealed .vs-star { animation: vs-twinkle 4.5s ease-in-out infinite; }
        .venue-sealed .vs-ping { transform-box: fill-box; transform-origin: center; opacity: 0; animation: vs-ping 4.4s ease-out infinite; }
        .venue-sealed .vs-pin { animation: vs-hop 15s cubic-bezier(.65,0,.35,1) infinite; filter: drop-shadow(0 0 8px rgba(243,183,94,.45)); }
        @keyframes vs-draw { to { stroke-dashoffset: 0 } }
        @keyframes vs-breathe { 0%,100% { opacity: .75 } 50% { opacity: 1 } }
        @keyframes vs-twinkle { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
        @keyframes vs-ping { 0% { opacity: .8; transform: scale(.3) } 70%,100% { opacity: 0; transform: scale(1.9) } }
        @keyframes vs-hop { ${hopKeyframes} }
        @media (prefers-reduced-motion: reduce) {
          .venue-sealed * { animation: none !important; }
          .venue-sealed .vs-coast { stroke-dashoffset: 0; }
          .venue-sealed .vs-pin { transform: translate(${SPOTS.sigiriya[0] + MAP_SHIFT}px, ${SPOTS.sigiriya[1]}px); }
        }
      `}</style>
    </div>
  );
}
