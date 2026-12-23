import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RefreshCw } from 'lucide-react';
import { MERCH, SITE, type MerchItem, type MerchKind } from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import SectionHeading from './SectionHeading';
import { MuralSlot } from './TempleRoom';

function Emblem({ x, y, s = 1, ink = '#1e140d' }: { x: number; y: number; s?: number; ink?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="-6" r="16" fill="#e8b243" />
      <path d="M-22 14 L0 -14 L22 14 Z" fill={ink} />
      <path d="M0 -14 L22 14 L4 14 Z" fill="#b63b24" />
    </g>
  );
}

function BackPrint({ y, ink }: { y: number; ink: string }) {
  return (
    <g transform={`translate(200 ${y})`}>
      <circle cx="0" cy="-10" r="46" fill="#e8b243" />
      <path d="M-78 40 L-20 -36 L38 40 Z" fill="#b63b24" />
      <path d="M-10 40 L36 -22 L82 40 Z" fill="#f3b75e" />
      <rect x="-86" y="40" width="172" height="4" fill="#e8b243" />
      <text x="0" y="74" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontWeight="400" fontSize="24" fill={ink === '#d4b483' ? '#1e140d' : '#f2e6cc'} letterSpacing="2">
        LEADCS 13.0
      </text>
    </g>
  );
}

function MerchArt({ kind, side, color }: { kind: MerchKind; side: 'front' | 'back'; color: string }) {
  const dark = ['#1e140d', '#1c4e63', '#b63b24'].includes(color);
  const ink = '#1e140d';
  const shade = 'rgba(0,0,0,0.14)';
  return (
    <svg viewBox={kind === 'cap' ? '0 -86 400 400' : '0 0 400 400'} className="h-full w-full" aria-hidden="true">
      <ellipse cx="200" cy="368" rx="130" ry="10" fill="rgba(30,20,13,0.14)" />
      {kind === 'tee' && (
        <>
          <path d="M130 62 L170 48 Q200 74 230 48 L270 62 L342 112 L310 164 L282 148 L282 352 L118 352 L118 148 L90 164 L58 112 Z" fill={color} />
          <path d="M170 48 Q200 80 230 48" fill="none" stroke={shade} strokeWidth="6" />
          {side === 'front' ? <Emblem x={238} y={128} s={0.8} ink={dark ? '#f2e6cc' : ink} /> : <BackPrint y={200} ink={color} />}
        </>
      )}
      {kind === 'hoodie' && (
        <>
          <path d="M138 74 Q200 22 262 74 L332 112 L348 332 L304 338 L296 172 L292 354 L108 354 L104 172 L96 338 L52 332 L68 112 Z" fill={color} />
          {side === 'front' ? (
            <>
              <path d="M162 78 Q200 116 238 78 Q200 48 162 78 Z" fill={shade} />
              <path d="M140 270 L260 270 L250 320 L150 320 Z" fill={shade} />
              <line x1="188" y1="96" x2="186" y2="150" stroke="#f2e6cc" strokeWidth="3" strokeLinecap="round" />
              <line x1="212" y1="96" x2="214" y2="150" stroke="#f2e6cc" strokeWidth="3" strokeLinecap="round" />
              <Emblem x={200} y={210} s={1} ink="#f2e6cc" />
            </>
          ) : (
            <>
              <path d="M150 76 Q200 40 250 76 Q240 120 200 126 Q160 120 150 76 Z" fill={shade} />
              <BackPrint y={230} ink={color} />
            </>
          )}
        </>
      )}
      {kind === 'tote' && (
        <>
          <path d="M150 140 Q150 70 200 70 Q250 70 250 140" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
          <path d="M150 140 Q150 70 200 70 Q250 70 250 140" fill="none" stroke={shade} strokeWidth="12" strokeLinecap="round" />
          <path d="M104 138 L296 138 L312 354 L88 354 Z" fill={color} />
          <g transform="translate(0 30)">
            <rect x="148" y="170" width="104" height="120" rx="52" fill="none" stroke={side === 'front' ? '#1e140d' : '#f2e6cc'} strokeWidth="5" />
            <Emblem x={200} y={226} s={1.1} ink={side === 'front' ? '#1e140d' : '#f2e6cc'} />
          </g>
        </>
      )}
      {kind === 'cap' && (
        <>
          <path d="M98 238 Q104 128 200 122 Q296 128 302 238 Z" fill={color} />
          <path d="M200 122 L200 238" stroke={shade} strokeWidth="4" />
          <path d="M78 240 Q200 214 336 248 Q306 268 200 260 Q118 258 78 248 Z" fill={color} />
          <path d="M78 240 Q200 214 336 248 Q306 268 200 260 Q118 258 78 248 Z" fill={shade} />
          <circle cx="200" cy="124" r="7" fill={shade} />
          {side === 'front' && <Emblem x={200} y={190} s={1} ink={color === '#1e140d' ? '#f2e6cc' : '#1e140d'} />}
          {side === 'back' && (
            <text x="200" y="196" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontWeight="400" fontSize="34" fill={color === '#1e140d' ? '#e8b243' : '#1e140d'}>
              13.0
            </text>
          )}
        </>
      )}
    </svg>
  );
}

function MerchCard({ item }: { item: MerchItem }) {
  const [flipped, setFlipped] = useState(false);
  const backColor = item.altColor;
  return (
    <li data-merch className="group flex flex-col">
      <div className="stone-frame">
      <div className="relic-niche">
        <div aria-hidden="true" className="relic-plinth" />
        <div className={`absolute inset-x-[8%] bottom-[8%] aspect-square transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] ${flipped ? 'scale-95 opacity-0' : 'opacity-100 md:group-hover:scale-95 md:group-hover:opacity-0'}`}>
          {item.images ? <img src={item.images[0]} alt="" className="h-full w-full object-contain" /> : <MerchArt kind={item.kind} side="front" color={item.color} />}
        </div>
        <div className={`absolute inset-x-[8%] bottom-[8%] aspect-square transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] ${flipped ? 'scale-100 opacity-100' : 'scale-105 opacity-0 md:group-hover:scale-100 md:group-hover:opacity-100'}`}>
          {item.images ? <img src={item.images[1]} alt="" className="h-full w-full object-contain" /> : <MerchArt kind={item.kind} side="back" color={backColor} />}
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-night px-3 py-1.5 font-nav text-[11px] uppercase tracking-[0.18em] text-gold">Pre-order</span>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-pressed={flipped}
          aria-label={`Show ${flipped ? 'front' : 'other side'} of ${item.name}`}
          className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-papyrus/80 text-ink backdrop-blur transition-colors hover:bg-gold md:hidden"
        >
          <RefreshCw size={18} />
        </button>
      </div>
      </div>
      <div className="mt-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-monument text-xl font-bold text-papyrus">{item.name}</h3>
          <p className="mt-1 text-[14px] text-papyrus/80">{item.note}</p>
        </div>
        <p className="tabular shrink-0 font-nav text-[15px] tracking-[0.06em] text-gold">{item.price}</p>
      </div>
      <a
        href={SITE.registerUrl}
        onClick={(e) => {
          if (SITE.registerUrl.startsWith('#')) {
            e.preventDefault();
            scrollToTarget(SITE.registerUrl);
          }
        }}
        className="mt-4 inline-flex h-12 items-center justify-center rounded-full border border-gold/60 bg-night/60 font-nav text-[13px] font-semibold uppercase tracking-[0.18em] text-papyrus transition-colors duration-300 hover:border-gold hover:bg-gold hover:text-night"
      >
        Reserve
      </a>
    </li>
  );
}

export default function Merch() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-merch]', {
        y: 80,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '[data-merch-grid]', start: 'top 85%' },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="merch" ref={ref} className="relative py-24 text-papyrus md:py-32">
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="flex items-end justify-between gap-12">
          <SectionHeading tone="light" eyebrow="Sacred relics" title="Wear the prophecy" intro="Limited LeadCS 13.0 pieces, crafted for the collective. Reserve yours before the sands run out." />
          <MuralSlot src="/assets/tomb/mural_566408.webp" className="hidden aspect-[0.796] w-[280px] shrink-0 lg:block" />
        </div>
        <ul data-merch-grid className="mt-16 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
          {MERCH.map((m) => (
            <MerchCard key={m.name} item={m} />
          ))}
        </ul>
      </div>
    </section>
  );
}
