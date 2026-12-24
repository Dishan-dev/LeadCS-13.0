import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { RefreshCw } from 'lucide-react';
import { MERCH, MERCH_KIT, SITE, type MerchItem, type MerchKind } from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import SectionHeading from './SectionHeading';

/* ---------------------------------------------------------------- Illustrations
   Stand-ins in the site's style until real product photos are added (MerchItem.images / MERCH_KIT.images). */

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

const SHADE = 'rgba(0,0,0,0.14)';
const STITCH = 'rgba(30,20,13,0.28)';

function TeeArt({ side, color }: { side: 'front' | 'back'; color: string }) {
  const dark = ['#1e140d', '#1c4e63', '#b63b24'].includes(color);
  return (
    <>
      <path d="M130 62 L170 48 Q200 74 230 48 L270 62 L342 112 L310 164 L282 148 L282 352 L118 352 L118 148 L90 164 L58 112 Z" fill={color} />
      <path d="M170 48 Q200 80 230 48" fill="none" stroke={SHADE} strokeWidth="6" />
      {side === 'front' ? <Emblem x={238} y={128} s={0.8} ink={dark ? '#f2e6cc' : '#1e140d'} /> : <BackPrint y={200} ink={color} />}
    </>
  );
}

function BucketArt({ side, color }: { side: 'front' | 'back'; color: string }) {
  const dark = ['#1e140d', '#1c4e63', '#b63b24'].includes(color);
  const stitch = dark ? 'rgba(242,230,204,0.35)' : STITCH;
  return (
    <>
      {/* brim, then the crown standing on it */}
      <path d="M52 262 Q200 214 348 262 Q358 306 200 322 Q42 306 52 262 Z" fill={color} />
      <path d="M52 262 Q200 214 348 262 Q358 306 200 322 Q42 306 52 262 Z" fill={SHADE} />
      <path d="M72 270 Q200 232 328 270" fill="none" stroke={stitch} strokeWidth="2" strokeDasharray="5 6" />
      <path d="M80 286 Q200 252 320 286" fill="none" stroke={stitch} strokeWidth="2" strokeDasharray="5 6" />
      <path d="M116 262 L136 146 Q200 118 264 146 L284 262 Q200 284 116 262 Z" fill={color} />
      <ellipse cx="200" cy="146" rx="64" ry="15" fill="rgba(255,255,255,0.12)" />
      <path d="M122 238 Q200 258 278 238" fill="none" stroke={stitch} strokeWidth="2" strokeDasharray="5 6" />
      <path d="M128 206 Q200 224 272 206" fill="none" stroke={stitch} strokeWidth="2" strokeDasharray="5 6" />
      {side === 'front' ? (
        <Emblem x={200} y={186} s={0.95} ink={dark ? '#f2e6cc' : '#1e140d'} />
      ) : (
        <text x="200" y="196" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontSize="30" fill={dark ? '#e8b243' : '#1e140d'}>
          13.0
        </text>
      )}
    </>
  );
}

/** A die-cut sticker: the shape twice, a white border under the colour. */
function Cut({ children, border = 8 }: { children: ReactNode; border?: number }) {
  return (
    <>
      <g stroke="#fffdf6" strokeWidth={border} strokeLinejoin="round" fill="#fffdf6">
        {children}
      </g>
      <g>{children}</g>
    </>
  );
}

function StickersArt({ side }: { side: 'front' | 'back' }) {
  if (side === 'back') {
    return (
      <g transform="rotate(-4 200 200)">
        <rect x="74" y="52" width="252" height="300" rx="14" fill="#eadcbd" />
        <g stroke="rgba(30,20,13,0.16)" strokeWidth="1.5" strokeDasharray="6 6">
          <path d="M74 152 H326 M74 252 H326 M200 52 V352" />
        </g>
        <text x="200" y="210" textAnchor="middle" fontFamily="Cinzel, serif" fontSize="15" letterSpacing="4" fill="rgba(30,20,13,0.55)">
          LEADCS 13.0
        </text>
        <text x="200" y="232" textAnchor="middle" fontFamily="Cinzel, serif" fontSize="11" letterSpacing="5" fill="rgba(30,20,13,0.45)">
          STICKER PACK
        </text>
      </g>
    );
  }
  return (
    <g transform="rotate(-4 200 200)">
      <rect x="74" y="52" width="252" height="300" rx="14" fill="#fbf5e8" />
      <rect x="74" y="52" width="252" height="300" rx="14" fill="none" stroke="rgba(30,20,13,0.08)" strokeWidth="2" />
      {/* emblem roundel */}
      <Cut>
        <circle cx="140" cy="116" r="40" fill="#1e140d" />
      </Cut>
      <Emblem x={140} y={120} s={1.05} ink="#f2e6cc" />
      {/* 13.0 cartouche */}
      <Cut>
        <rect x="200" y="86" width="104" height="58" rx="29" fill="#e8b243" />
      </Cut>
      <text x="252" y="126" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontSize="30" fill="#1e140d">
        13.0
      </text>
      {/* sun over pyramids */}
      <Cut>
        <path d="M96 246 L140 178 L184 246 Z" fill="#b63b24" />
      </Cut>
      <circle cx="140" cy="178" r="14" fill="#e8b243" />
      {/* ankh */}
      <g transform="translate(252 206)">
        <g stroke="#fffdf6" strokeWidth="18" fill="none" strokeLinecap="round">
          <ellipse cx="0" cy="-18" rx="13" ry="18" />
          <path d="M-24 6 H24 M0 6 V44" />
        </g>
        <g stroke="#b63b24" strokeWidth="9" fill="none" strokeLinecap="round">
          <ellipse cx="0" cy="-18" rx="13" ry="18" />
          <path d="M-24 6 H24 M0 6 V44" />
        </g>
      </g>
      {/* wordmark */}
      <Cut>
        <rect x="104" y="276" width="192" height="50" rx="10" fill="#1c4e63" />
      </Cut>
      <text x="200" y="310" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontSize="26" letterSpacing="3" fill="#f2e6cc">
        LEADCS
      </text>
    </g>
  );
}

function MerchArt({ kind, side, color }: { kind: MerchKind; side: 'front' | 'back'; color: string }) {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
      <ellipse cx="200" cy="368" rx="130" ry="10" fill="rgba(30,20,13,0.14)" />
      {kind === 'tee' && <TeeArt side={side} color={color} />}
      {kind === 'bucket' && <BucketArt side={side} color={color} />}
      {kind === 'stickers' && <StickersArt side={side} />}
    </svg>
  );
}

const byKind = (k: MerchKind) => MERCH.find((m) => m.kind === k)!;

/** One face of an item: its photo if there is one, otherwise the illustration. */
function ItemFace({ item, side }: { item: MerchItem; side: 'front' | 'back' }) {
  if (item.images) return <img src={item.images[side === 'front' ? 0 : 1]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />;
  return <MerchArt kind={item.kind} side={side} color={side === 'front' ? item.color : item.altColor} />;
}

/** The kit: the three pieces laid out together on one tablet. */
function KitFace({ side }: { side: 'front' | 'back' }) {
  if (MERCH_KIT.images) return <img src={MERCH_KIT.images[side === 'front' ? 0 : 1]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />;
  const tee = byKind('tee');
  const hat = byKind('bucket');
  const stickers = byKind('stickers');
  const art = (item: MerchItem) => <MerchArt kind={item.kind} side={side} color={side === 'front' ? item.color : item.altColor} />;
  return (
    <div className="relative h-full w-full">
      <div className="absolute left-[2%] top-[6%] h-[88%] w-[48%]">{art(tee)}</div>
      <div className="absolute right-[4%] top-[2%] h-[52%] w-[38%]">{art(hat)}</div>
      <div className="absolute bottom-[2%] right-[10%] h-[50%] w-[32%] rotate-[6deg]">{art(stickers)}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- The relic tablet */

/** A stone tablet that leans toward the pointer, catches its light, and turns over in real 3D to show the back. */
function Relic({ front, back, label, badge, className = '', artClassName = '' }: { front: ReactNode; back: ReactNode; label: string; badge: string; className?: string; artClassName?: string }) {
  const [turned, setTurned] = useState(false);
  const relic = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = relic.current!;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((px - 0.5) * 16).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - py) * 12).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--glare', '1');
  };
  const onLeave = () => {
    const el = relic.current!;
    for (const v of ['--ry', '--rx', '--gx', '--gy', '--glare']) el.style.removeProperty(v);
  };

  return (
    <div ref={relic} onPointerMove={onMove} onPointerLeave={onLeave} className={`relic relative ${turned ? 'is-turned' : ''} ${className}`}>
      <div aria-hidden="true" className="relic__shadow" />
      <div className="relic__tilt">
        <div className="relic__turn" aria-hidden="true">
          <div className="relic__face">
            <div className={`relic__art ${artClassName}`}>{front}</div>
          </div>
          <div className="relic__face relic__face--back">
            <div className={`relic__art ${artClassName}`}>{back}</div>
          </div>
        </div>
        <span aria-hidden="true" className="relic__glare" />
        <span className="relic__proud absolute left-4 top-4 rounded-full bg-night px-3 py-1.5 font-nav text-[11px] uppercase tracking-[0.18em] text-gold">{badge}</span>
        {/* touch: tap to turn it over. With a mouse, hovering turns it; the button stays reachable by keyboard. */}
        <button
          type="button"
          onClick={() => setTurned((t) => !t)}
          aria-pressed={turned}
          aria-label={`Show ${turned ? 'front' : 'back'} of ${label}`}
          className="relic__proud absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-papyrus/85 text-ink shadow-[0_6px_16px_-6px_rgba(30,20,13,0.5)] backdrop-blur transition-[background-color,opacity] hover:bg-gold [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:focus-visible:opacity-100"
        >
          <RefreshCw size={18} />
        </button>
      </div>
    </div>
  );
}

function ReserveLink({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <a
      href={SITE.registerUrl}
      target={!SITE.registerUrl.startsWith('#') ? '_blank' : undefined}
      rel={!SITE.registerUrl.startsWith('#') ? 'noreferrer' : undefined}
      onClick={(e) => {
        if (SITE.registerUrl.startsWith('#')) {
          e.preventDefault();
          scrollToTarget(SITE.registerUrl);
        }
      }}
      className={`inline-flex h-12 items-center justify-center rounded-full font-nav text-[13px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 ${
        strong ? 'bg-night px-8 text-gold hover:bg-gold hover:text-night' : 'border border-ink/15 text-ink hover:border-night hover:bg-night hover:text-gold'
      }`}
    >
      {children}
    </a>
  );
}

/* ---------------------------------------------------------------- Cards */

function KitCard() {
  const included = MERCH_KIT.includes.map((k) => byKind(k).name);
  return (
    <li data-merch className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
      <Relic
        front={<KitFace side="front" />}
        back={<KitFace side="back" />}
        label={MERCH_KIT.name}
        badge="The full pack"
        className="aspect-[4/3] lg:col-span-7 lg:aspect-[16/11]"
        artClassName="!inset-[6%]"
      />
      <div className="lg:col-span-5">
        <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-terracotta">All three, one pack</p>
        <h3 className="mt-3 font-monument text-[clamp(1.9rem,3.2vw,2.8rem)] font-bold leading-[1.05] text-ink">{MERCH_KIT.name}</h3>
        <p className="mt-4 max-w-md text-[16.5px] leading-relaxed text-ink-muted">{MERCH_KIT.note}</p>
        <ul className="mt-6 space-y-2.5 border-y border-ink/12 py-5">
          {included.map((name) => (
            <li key={name} className="flex items-baseline gap-3 text-[15px] text-ink">
              <span aria-hidden="true" className="h-[5px] w-[5px] shrink-0 -translate-y-[2px] rotate-45 bg-gold-deep" />
              {name}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ReserveLink strong>Reserve the kit</ReserveLink>
          <p className="tabular font-nav text-[17px] tracking-[0.06em] text-ink">{MERCH_KIT.price}</p>
        </div>
      </div>
    </li>
  );
}

function MerchCard({ item }: { item: MerchItem }) {
  return (
    <li data-merch className="flex flex-col">
      <Relic front={<ItemFace item={item} side="front" />} back={<ItemFace item={item} side="back" />} label={item.name} badge="Pre-order" className="aspect-square" />
      <div className="mt-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-monument text-xl font-bold text-ink">{item.name}</h3>
          <p className="mt-1 text-[14px] text-ink-muted">{item.note}</p>
        </div>
        <p className="tabular shrink-0 font-nav text-[15px] tracking-[0.06em] text-ink">{item.price}</p>
      </div>
      <div className="mt-4 flex flex-col">
        <ReserveLink>Reserve</ReserveLink>
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------- Section */

export default function Merch() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-merch-grid]').forEach((grid) => {
        gsap.from(grid.querySelectorAll('[data-merch]'), {
          y: 80,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.08,
          scrollTrigger: { trigger: grid, start: 'top 85%' },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="merch" ref={ref} data-torch="light" className="stone relative -mt-px bg-papyrus py-28 text-ink md:py-40">
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading eyebrow="Sacred relics" title="Wear the prophecy" intro="Limited LeadCS 13.0 pieces, crafted for the collective. Take the full pack, or pick the pieces you want." />

        <ul data-merch-grid className="mt-16 md:mt-20">
          <KitCard />
        </ul>

        <div className="mt-20 flex items-center gap-5 md:mt-24">
          <p className="shrink-0 font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-ink-muted">Or on their own</p>
          <span aria-hidden="true" className="h-px flex-1 bg-ink/12" />
        </div>
        <ul data-merch-grid className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {MERCH.map((m) => (
            <MerchCard key={m.id} item={m} />
          ))}
        </ul>
      </div>
    </section>
  );
}
