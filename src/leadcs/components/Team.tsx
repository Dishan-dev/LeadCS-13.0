import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUp } from 'lucide-react';
import {
  CONFERENCE_MANAGERS,
  FACIS,
  OC_GROUPS,
  SITE,
  TEAM_GROUP_PHOTOS,
  type FaciMember,
  type OcGroup,
} from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { AvatarArt } from './Placeholders';

gsap.registerPlugin(ScrollTrigger);

type TeamTab = 'oc' | 'faci';

function readInitialTab(): TeamTab {
  if (typeof window === 'undefined') return 'oc';
  const param = new URLSearchParams(window.location.search).get('team');
  if (param === 'faci' || param === 'eb') return 'faci';
  return 'oc';
}

function LinkedInIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05C21.1 9.05 22 11.4 22 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21h-4z" />
    </svg>
  );
}

/** Decorative Egyptian Sun-Disk & Stepped Pyramid Guardian emblem for the Hero. */
function GuardianSunEmblem() {
  return (
    <div className="relative mx-auto flex aspect-square w-[min(82vw,390px)] items-center justify-center">
      {/* Subtle concentric compass rings */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-8 rounded-full border border-terracotta/12" />
      <div aria-hidden="true" className="pointer-events-none absolute -inset-20 rounded-full border border-terracotta/8" />

      <svg viewBox="0 0 420 420" className="h-full w-full drop-shadow-[0_26px_45px_rgba(120,40,15,0.22)]" aria-hidden="true">
        <defs>
          <radialGradient id="team-sun-grad" cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#f6c95c" />
            <stop offset="52%" stopColor="#d45526" />
            <stop offset="100%" stopColor="#8c1f14" />
          </radialGradient>
          <linearGradient id="team-pyr-dark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#352116" />
            <stop offset="100%" stopColor="#140b07" />
          </linearGradient>
          <linearGradient id="team-pyr-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e8b243" />
            <stop offset="100%" stopColor="#8c5214" />
          </linearGradient>
        </defs>

        {/* Outer thin gold ring */}
        <circle cx="210" cy="210" r="176" fill="none" stroke="#b63b24" strokeOpacity="0.22" strokeWidth="1.2" />
        {/* Main Egyptian solar disk */}
        <circle cx="210" cy="210" r="154" fill="url(#team-sun-grad)" />
        {/* Subtle inner solar corona */}
        <circle cx="210" cy="210" r="138" fill="none" stroke="#fff3cf" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 7" />

        {/* Radiant rays */}
        <g stroke="#fff3cf" strokeOpacity="0.24" strokeWidth="1.2">
          <line x1="210" y1="68" x2="210" y2="105" />
          <line x1="152" y1="84" x2="170" y2="116" />
          <line x1="268" y1="84" x2="250" y2="116" />
          <line x1="108" y1="126" x2="138" y2="146" />
          <line x1="312" y1="126" x2="282" y2="146" />
        </g>

        {/* Winged sun / capstone halo above pyramid */}
        <path d="M168 152 Q210 132 252 152" fill="none" stroke="#fff3cf" strokeWidth="2" strokeOpacity="0.7" />
        <circle cx="210" cy="136" r="8" fill="#fff3cf" opacity="0.92" />

        {/* Monumental Pyramid Silhouette */}
        <polygon points="210,152 84,334 210,334" fill="url(#team-pyr-dark)" />
        <polygon points="210,152 336,334 210,334" fill="#23140d" />
        {/* Lit golden capstone */}
        <polygon points="210,152 184,190 210,190" fill="url(#team-pyr-lit)" />
        <polygon points="210,152 236,190 210,190" fill="#c88524" />
        {/* Stepped mortar lines */}
        <g stroke="#e8b243" strokeOpacity="0.24" strokeWidth="1">
          <line x1="164" y1="220" x2="256" y2="220" />
          <line x1="142" y1="252" x2="278" y2="252" />
          <line x1="120" y1="284" x2="300" y2="284" />
          <line x1="98" y1="314" x2="322" y2="314" />
        </g>

        {/* Central glowing doorway */}
        <path d="M196 334 L196 294 A14 14 0 0 1 224 294 L224 334 Z" fill="#f3b75e" opacity="0.9" />
        <line x1="76" y1="334" x2="344" y2="334" stroke="#e8b243" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* Tilted red/terracotta hieroglyphic stamp badge */}
      <div
        aria-hidden="true"
        className="font-glyph absolute bottom-7 right-6 grid h-14 w-14 rotate-[8deg] place-items-center rounded-xl border border-gold/40 bg-terracotta text-[28px] text-[#fff6df] shadow-[0_14px_30px_rgba(140,31,20,0.4)]"
      >
        𓋹
      </div>
    </div>
  );
}

/** Corner geometric Egyptian fretwork SVG */
function CornerFret({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={className}>
      <path d="M4 4 H52 V52 M14 14 H42 V42 M24 24 H32 V32" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

/** Alternating full-width editorial showcase band for each Facilitator / EB member */
function FaciBand({ member, index }: { member: FaciMember; index: number }) {
  const isDark = index % 2 === 1;
  const portraitRight = index % 2 === 0;

  return (
    <article
      data-team-band
      className={`relative overflow-hidden border-t border-terracotta/25 ${
        isDark ? 'egypt-scale-dark text-papyrus' : 'egypt-scale-light text-ink'
      }`}
    >
      {/* Top decorative scallop/dentil accent on dark bands */}
      {isDark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-gold/30 via-terracotta/60 to-gold/30"
        />
      )}

      {/* Corner fretwork */}
      <CornerFret
        className={`pointer-events-none absolute right-5 top-5 h-11 w-11 md:right-9 md:top-8 md:h-14 md:w-14 ${
          isDark ? 'text-gold/65' : 'text-terracotta/45'
        }`}
      />
      <CornerFret
        className={`pointer-events-none absolute bottom-5 left-5 h-11 w-11 rotate-180 md:bottom-8 md:left-9 md:h-14 md:w-14 ${
          isDark ? 'text-gold/50' : 'text-terracotta/35'
        }`}
      />

      {/* Giant faint background hieroglyph */}
      <span
        aria-hidden="true"
        className={`font-glyph pointer-events-none absolute select-none text-[180px] leading-none md:text-[260px] ${
          portraitRight ? 'left-4 top-1/2 -translate-y-1/2' : 'right-4 top-1/2 -translate-y-1/2'
        } ${isDark ? 'text-gold/[0.06]' : 'text-terracotta/[0.06]'}`}
      >
        {member.glyph}
      </span>

      <div className="relative mx-auto grid max-w-[1260px] items-center gap-8 px-6 py-14 md:grid-cols-12 md:gap-10 md:px-12 md:py-20">
        {/* Portrait Column with Solar Halo */}
        <div
          className={`relative flex justify-center md:col-span-5 ${
            portraitRight ? 'md:order-2' : 'md:order-1'
          }`}
        >
          <div className="relative flex w-[250px] items-end justify-center sm:w-[290px] md:w-[330px]">
            {/* Glowing Egyptian Sun-Disk Halo behind portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-5 h-[220px] w-[220px] rounded-full sm:h-[255px] sm:w-[255px] md:h-[285px] md:w-[285px]"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, #f3b75e 0%, #c85a24 54%, #6b1d12 85%, transparent 100%)'
                  : 'radial-gradient(circle, #e8b243 0%, #b63b24 62%, #4a120a 92%, transparent 100%)',
                boxShadow: isDark
                  ? '0 0 60px rgba(232,178,67,0.32)'
                  : '0 0 45px rgba(182,59,36,0.22)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 h-[236px] w-[236px] rounded-full border-2 border-dashed border-gold/45 sm:h-[272px] sm:w-[272px] md:h-[304px] md:w-[304px]"
            />

            {/* Portrait frame (supports transparent cutouts seamlessly or falls back to AvatarArt) */}
            <div
              className={`relative z-10 aspect-[3/4] w-[210px] overflow-hidden rounded-t-[110px] border-2 shadow-[0_24px_50px_-14px_rgba(18,12,8,0.45)] sm:w-[238px] md:w-[264px] ${
                isDark ? 'border-gold/50 bg-night/40' : 'border-white/90 bg-papyrus-deep/80'
              }`}
            >
              {member.photo ? (
                <img
                  src={member.photo}
                  alt={`${member.firstName} ${member.lastName}`}
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <AvatarArt seed={index + 2} />
              )}
            </div>
          </div>
        </div>

        {/* Editorial Info & Portfolio Plaque Column */}
        <div
          className={`flex flex-col items-center text-center md:col-span-7 md:items-start md:text-left ${
            portraitRight ? 'md:order-1 md:pl-6' : 'md:order-2 md:pl-8'
          }`}
        >
          {/* Name lockup: script-like gold first name over bold monument last name */}
          <div className="relative">
            <span
              className={`block font-monument text-[clamp(1.25rem,2.4vw,1.9rem)] italic font-semibold tracking-[0.04em] ${
                isDark ? 'text-gold' : 'text-terracotta'
              }`}
            >
              {member.firstName}
            </span>
            <h3 className="-mt-1.5 font-monument text-[clamp(2rem,4.4vw,3.5rem)] font-extrabold uppercase leading-[1] tracking-[0.04em]">
              {member.lastName}
              <span className="text-gold">.</span>
            </h3>
          </div>

          {/* Hieroglyphic Rule */}
          <div className="mt-4 flex items-center gap-3">
            <span className={`h-px w-10 ${isDark ? 'bg-gold/55' : 'bg-terracotta/45'}`} />
            <span className={`font-glyph text-xl ${isDark ? 'text-gold' : 'text-terracotta'}`}>
              {member.glyph}
            </span>
            <span className="font-nav text-[11px] font-semibold uppercase tracking-[0.26em] opacity-75">
              LeadCS 13.0 · Faci
            </span>
            <span className={`h-px w-10 ${isDark ? 'bg-gold/55' : 'bg-terracotta/45'}`} />
          </div>

          {/* Gilded / Terracotta Angled Portfolio Plaque */}
          <div
            className={`faci-badge-cut relative mt-7 w-full max-w-[340px] border-l-4 px-6 py-5 text-left shadow-[0_18px_40px_-14px_rgba(18,12,8,0.45)] ${
              isDark
                ? 'border-terracotta bg-gradient-to-br from-[#f3c65f] via-[#e2a43b] to-[#b5741d] text-night'
                : 'border-gold bg-gradient-to-br from-[#9c2817] via-[#7c1d12] to-[#3d100a] text-[#fff6df]'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-nav text-[11px] font-bold uppercase tracking-[0.22em] ${
                isDark ? 'bg-[#5a160c] text-[#fff6df]' : 'bg-gold text-night'
              }`}
            >
              ◆ {member.rank}
            </span>
            <div className="mt-2 font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-none tracking-[0.06em]">
              {member.code}
            </div>
            <p
              className={`mt-2 font-nav text-[11px] font-bold uppercase tracking-[0.18em] ${
                isDark ? 'text-night/85' : 'text-papyrus/85'
              }`}
            >
              {member.portfolio}
            </p>
          </div>

          {member.linkedin && member.linkedin !== '#' && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noreferrer"
              className={`mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 font-nav text-[11px] font-bold uppercase tracking-[0.18em] transition-colors ${
                isDark
                  ? 'border-gold/30 text-gold hover:bg-gold hover:text-night'
                  : 'border-ink/20 text-ink hover:bg-ink hover:text-papyrus'
              }`}
            >
              <LinkedInIcon /> LinkedIn
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

/** Functional Organizing Committee department strip (torn papyrus / sandstone bands) */
function OcDepartmentSection({ group, groupIndex }: { group: OcGroup; groupIndex: number }) {
  return (
    <section
      data-team-band
      aria-label={`${group.prefix} ${group.title}`}
      className="relative overflow-hidden bg-gradient-to-b from-[#f6ecd7] via-[#efdcb8] to-[#f6ecd7] pt-14 pb-10 md:pt-20 md:pb-14"
    >
      {/* Department Header with giant ghosted watermark */}
      <header className="relative mx-auto max-w-[1260px] px-6 text-center md:px-10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-display text-[clamp(5.5rem,14vw,10.5rem)] leading-none tracking-[0.08em] text-terracotta/[0.08]"
        >
          {group.prefix}
        </span>

        {/* Vertical hieroglyphic stamp on the right */}
        <div
          aria-hidden="true"
          className="hidden flex-col items-center gap-1.5 border-r border-terracotta/35 pr-3 text-terracotta/80 md:absolute md:right-10 md:top-2 md:flex"
        >
          <span className="font-glyph text-2xl leading-none">{group.glyph}</span>
          <span className="font-nav text-[10px] font-bold uppercase tracking-[0.2em]">
            {String(groupIndex + 1).padStart(2, '0')}
          </span>
        </div>

        <h3 className="relative font-display text-[clamp(2.4rem,5.2vw,4rem)] leading-none tracking-[0.06em] text-ink">
          {group.prefix}
          <span className="ml-1 text-terracotta">*</span>
        </h3>
        <p className="relative mt-2 font-monument text-[clamp(0.95rem,1.8vw,1.35rem)] font-bold uppercase tracking-[0.2em] text-ink">
          {group.title}
        </p>
        <div className="mx-auto mt-3 flex max-w-[220px] items-center justify-center gap-2">
          <span className="h-px flex-1 bg-terracotta/45" />
          <span className="h-2 w-2 rotate-45 bg-terracotta" />
          <span className="h-px flex-1 bg-terracotta/45" />
        </div>
      </header>

      {/* Alternating torn-edge horizontal member ribbons */}
      <div className="mt-8 space-y-2 md:mt-10 md:space-y-0">
        {group.members.map((member, mIdx) => {
          const portraitRight = mIdx % 2 === 1;
          const firstWord = member.name.split(' ')[0]?.toUpperCase() || group.prefix;
          return (
            <div
              key={`${group.title}-${mIdx}`}
              className="relative mx-auto max-w-[1440px] px-2 sm:px-4"
            >
              <div
                className={`${
                  portraitRight ? 'oc-strip-torn-rev' : 'oc-strip-torn'
                } relative overflow-hidden bg-gradient-to-r from-[#5e180e] via-[#8b2416] to-[#4a120a] px-6 py-10 text-[#fff6df] sm:px-10 md:px-16 md:py-12`}
              >
                {/* Giant watermarked first name across the ribbon */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 -translate-y-1/2 select-none font-monument text-[clamp(4.5rem,13vw,10.5rem)] font-extrabold uppercase leading-none tracking-[0.04em] text-[#f3b75e]/[0.1] ${
                    portraitRight ? 'left-6 md:left-14' : 'right-6 md:right-14'
                  }`}
                >
                  {firstWord}
                </span>

                <div className="relative mx-auto flex max-w-[1060px] flex-col items-center justify-between gap-6 md:flex-row">
                  {/* Member Portrait */}
                  <div
                    className={`relative shrink-0 ${
                      portraitRight ? 'md:order-2' : 'md:order-1'
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-[150px] overflow-hidden rounded-t-[75px] border-2 border-gold/60 bg-night/40 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.55)] sm:w-[175px] md:w-[195px]">
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={member.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <AvatarArt seed={groupIndex * 3 + mIdx + 1} />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#5e180e] to-transparent"
                      />
                    </div>
                  </div>

                  {/* Member Name, Role & Hieroglyphic Stamp */}
                  <div
                    className={`flex flex-1 flex-col items-center text-center ${
                      portraitRight
                        ? 'md:order-1 md:items-start md:pr-8 md:text-left'
                        : 'md:order-2 md:items-end md:pl-8 md:text-right'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-3.5 ${
                        portraitRight ? 'flex-row-reverse md:flex-row' : 'flex-row'
                      }`}
                    >
                      {portraitRight && (
                        <span
                          aria-hidden="true"
                          className="font-glyph grid h-11 w-11 shrink-0 -rotate-3 place-items-center rounded-lg border border-gold/45 bg-[#fff6df] text-[22px] text-terracotta shadow-md"
                        >
                          {group.glyph}
                        </span>
                      )}
                      <div>
                        <h4 className="font-monument text-[clamp(1.35rem,2.8vw,2.15rem)] font-extrabold uppercase tracking-[0.05em] text-[#fff6df]">
                          {member.name}
                        </h4>
                        <p className="mt-1 font-nav text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
                          {member.role}
                        </p>
                      </div>
                      {!portraitRight && (
                        <span
                          aria-hidden="true"
                          className="font-glyph grid h-11 w-11 shrink-0 rotate-3 place-items-center rounded-lg border border-gold/45 bg-[#fff6df] text-[22px] text-terracotta shadow-md"
                        >
                          {group.glyph}
                        </span>
                      )}
                    </div>

                    {member.linkedin && member.linkedin !== '#' && (
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-night/30 px-3.5 py-1.5 font-nav text-[11px] font-bold uppercase tracking-[0.16em] text-gold transition-colors hover:bg-gold hover:text-night"
                      >
                        <LinkedInIcon /> LinkedIn
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Shared Group Photo Showcase at the foot of each tab */
function GroupShowcase({ photo, label, subtitle }: { photo: string; label: string; subtitle: string }) {
  return (
    <section aria-label={label} className="egypt-scale-dark relative overflow-hidden border-y border-gold/25 py-14 text-papyrus md:py-20">
      <div className="mx-auto max-w-[1160px] px-5 md:px-10">
        <div className="relative overflow-hidden rounded-[26px] border border-gold/30 bg-night/70 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.65)]">
          {photo ? (
            <img src={photo} alt={label} loading="lazy" className="aspect-[16/9] w-full object-cover" />
          ) : (
            <div className="relative flex aspect-[16/8] min-h-[240px] flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#2d140c] via-[#1a0d08] to-[#3e1a0e] px-6 text-center">
              <span aria-hidden="true" className="font-glyph text-5xl text-gold/35 md:text-6xl">
                𓀀 𓋹 𓂀 𓇳
              </span>
              <p className="mt-4 font-monument text-[clamp(1.25rem,2.6vw,2rem)] font-bold uppercase tracking-[0.14em] text-papyrus">
                {label}
              </p>
              <p className="mt-2 max-w-[44ch] text-sm text-papyrus/65">
                {subtitle}
              </p>
            </div>
          )}
        </div>

        <div className="mt-7 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-sm border border-gold/45 bg-night/80 px-6 py-2.5 font-nav text-[12px] font-bold uppercase tracking-[0.26em] text-gold shadow-lg">
            <span className="font-glyph text-base">𓋹</span>
            {label}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Team() {
  const [tab, setTab] = useState<TeamTab>(readInitialTab);
  const rootRef = useRef<HTMLDivElement>(null);

  const switchTab = (next: TeamTab, scrollToHeader = false) => {
    setTab(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('team', next);
      window.history.replaceState({}, '', url.toString());
    }
    if (scrollToHeader) {
      requestAnimationFrame(() => scrollToTarget('#team-roster'));
    }
  };

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-team-band]').forEach((el) => {
        gsap.from(el, {
          y: 44,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });
    }, rootRef);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [tab]);

  const isOc = tab === 'oc';

  return (
    <div id="team" ref={rootRef} className="relative">
      {/* 1. Editorial Hero Band (Catalyst-inspired layout in LeadCS 13.0 Egyptian aesthetic) */}
      <section className="grain relative overflow-hidden bg-[#f6ecd7] pb-16 pt-28 text-ink md:pb-24 md:pt-36">
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-6 md:px-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Intro */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-terracotta/30 bg-[#faf4e8] px-4 py-1.5 font-nav text-[11px] font-bold uppercase tracking-[0.22em] text-ink shadow-sm">
              <span className="h-2 w-2 rounded-full bg-terracotta" />
              {SITE.org} · The Team
            </span>

            <div className="mt-6 flex items-center gap-3 text-terracotta/80">
              <span className="h-px w-10 bg-terracotta/45" />
              <span className="font-glyph text-xl tracking-[0.25em]">𓀀 𓋹 𓇳</span>
            </div>

            <h1 className="mt-4 font-monument text-[clamp(2rem,4.3vw,3.3rem)] font-extrabold uppercase leading-[1.06] tracking-[0.03em] text-ink">
              The People Behind
              <span className="mt-1 block font-display text-[clamp(2.9rem,6.4vw,5.2rem)] font-normal leading-[0.98] tracking-[0.04em] text-terracotta">
                {SITE.name} {SITE.edition}
              </span>
            </h1>

            {/* Tapered Egyptian brush rule */}
            <div
              aria-hidden="true"
              className="mt-5 h-[3px] w-64 max-w-full rounded-full bg-gradient-to-r from-terracotta via-gold to-transparent"
            />

            <p className="mt-6 max-w-[52ch] text-[16px] leading-relaxed text-ink-muted md:text-[17.5px]">
              {SITE.name} {SITE.edition} is the flagship leadership seminar of AIESEC in University of Moratuwa,
              forged on the timeless belief that not one wears the crown alone. Meet the Organizing Committee and
              Facilitators bringing this journey to life.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="/#about"
                className="inline-flex items-center gap-2.5 rounded-full border border-ink/25 bg-transparent px-6 py-3 font-nav text-[11.5px] font-bold uppercase tracking-[0.18em] text-ink transition-colors hover:border-terracotta hover:bg-terracotta hover:text-[#fff6df]"
              >
                About {SITE.name}
                <ArrowRight size={15} />
              </a>
              <button
                type="button"
                onClick={() => switchTab(isOc ? 'faci' : 'oc', true)}
                className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-[#efe0bf] px-5 py-3 font-nav text-[11.5px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-gold hover:text-night"
              >
                Jump to {isOc ? 'FACIs' : 'The OC'}
              </button>
            </div>
          </div>

          {/* Right Egyptian Sun-Disk & Pyramid Emblem */}
          <div className="lg:col-span-5">
            <GuardianSunEmblem />
          </div>
        </div>
      </section>

      {/* Decorative Egyptian lotus-scale frieze divider */}
      <div aria-hidden="true" className="egypt-frieze" />

      {/* 2. Team Switcher Header (THE OC vs FACIS) */}
      <section id="team-roster" className="relative overflow-hidden bg-[#f6ecd7] py-16 text-center text-ink md:py-24">
        {/* Side vertical hieroglyphic labels (desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-10 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-2 border-l border-terracotta/30 pl-3 text-terracotta/60 lg:flex"
        >
          <span className="font-glyph text-2xl">{isOc ? '𓉐' : '𓇳'}</span>
          <span className="font-nav text-[10px] font-bold uppercase tracking-[0.26em] [writing-mode:vertical-rl]">
            {isOc ? 'Organizing Committee' : 'Facilitators'}
          </span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-2 border-r border-terracotta/30 pr-3 text-terracotta/60 lg:flex"
        >
          <span className="font-glyph text-2xl">𓋹</span>
          <span className="font-nav text-[10px] font-bold uppercase tracking-[0.26em] [writing-mode:vertical-rl]">
            Thirteenth Edition
          </span>
        </div>

        <div className="relative mx-auto max-w-[920px] px-6">
          {/* Eyebrow */}
          <div className="flex items-center justify-center gap-4">
            <span className="h-px w-12 bg-terracotta/35" />
            <span className="font-nav text-[11px] font-bold uppercase tracking-[0.26em] text-ink-muted">
              {isOc ? `THE OC · ${SITE.name} ${SITE.edition}` : `FACIS · ${SITE.name} ${SITE.edition}`}
            </span>
            <span className="h-px w-12 bg-terracotta/35" />
          </div>

          {/* Monumental Heading */}
          <h2 className="mt-5 font-display text-[clamp(2.8rem,7vw,5.4rem)] leading-[0.96] tracking-[0.05em] text-ink">
            {isOc ? (
              <>
                ORGANIZING
                <span className="block text-terracotta">COMMITTEE</span>
              </>
            ) : (
              <>
                THE
                <span className="block text-terracotta">FACILITATORS</span>
              </>
            )}
          </h2>

          <div
            aria-hidden="true"
            className="mx-auto mt-5 h-[3px] w-56 rounded-full bg-gradient-to-r from-transparent via-terracotta to-transparent"
          />

          <p className="mx-auto mt-5 max-w-[50ch] text-[15.5px] leading-relaxed text-ink-muted md:text-[17px]">
            {isOc
              ? 'The builders behind every session, outbound trial, and night under the stars for LeadCS 13.0.'
              : 'Stewards of youth leadership, guiding every conversation and reflection across the two days.'}
          </p>

          {/* 2-Tab Pill Switcher */}
          <div
            role="tablist"
            aria-label="Choose a team"
            className="mt-9 inline-flex items-center rounded-full border border-ink/15 bg-[#faf4e8] p-1.5 shadow-[0_14px_34px_-12px_rgba(30,20,13,0.22)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isOc}
              onClick={() => switchTab('oc')}
              className={`inline-flex items-center gap-2 rounded-full px-6 py-2.5 font-nav text-[12px] font-bold uppercase tracking-[0.18em] transition-all duration-300 ${
                isOc
                  ? 'bg-terracotta text-[#fff6df] shadow-[0_8px_22px_-6px_rgba(182,59,36,0.55)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span className="font-glyph text-base leading-none">𓉐</span>
              The OC
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isOc}
              onClick={() => switchTab('faci')}
              className={`inline-flex items-center gap-2 rounded-full px-6 py-2.5 font-nav text-[12px] font-bold uppercase tracking-[0.18em] transition-all duration-300 ${
                !isOc
                  ? 'bg-terracotta text-[#fff6df] shadow-[0_8px_22px_-6px_rgba(182,59,36,0.55)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span className="font-glyph text-base leading-none">𓇳</span>
              FACIs
            </button>
          </div>
        </div>
      </section>

      {/* 3. Active Tab Content */}
      {isOc ? (
        <div role="tabpanel" aria-label="Organizing Committee">
          {/* Conference Managers 3-Column Showcase Banner */}
          <section
            aria-label="Conference Managers"
            className="egypt-scale-dark relative overflow-hidden border-y border-gold/25 pt-14 pb-12 text-papyrus md:pt-20 md:pb-16"
          >
            <div className="mx-auto max-w-[1160px] px-5 md:px-10">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 md:gap-8">
                {CONFERENCE_MANAGERS.map((cm, idx) => (
                  <div
                    key={idx}
                    className="group relative flex flex-col items-center overflow-hidden rounded-t-[160px] border border-gold/30 bg-gradient-to-b from-[#4a1a10]/80 via-[#2a110a]/90 to-[#160a06] pt-6 shadow-[0_24px_50px_-14px_rgba(0,0,0,0.65)]"
                  >
                    <span
                      aria-hidden="true"
                      className="font-glyph pointer-events-none absolute top-4 text-[96px] leading-none text-gold/[0.12]"
                    >
                      {cm.glyph}
                    </span>
                    <div className="relative z-10 aspect-[3/4] w-[78%] overflow-hidden rounded-t-[110px] border border-gold/35 bg-night/40">
                      {cm.photo ? (
                        <img
                          src={cm.photo}
                          alt={cm.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <AvatarArt seed={idx} />
                      )}
                    </div>
                    <div className="relative z-10 w-full bg-gradient-to-t from-night via-night/90 to-transparent px-4 py-4 text-center">
                      <p className="font-monument text-[16px] font-bold uppercase tracking-[0.06em] text-papyrus">
                        {cm.name}
                      </p>
                      <p className="mt-0.5 font-nav text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">
                        {cm.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bold Centered Conference Managers Banner Plaque */}
              <div className="relative z-20 mt-6 flex flex-col items-center text-center md:mt-8">
                <span className="font-display text-[clamp(2rem,4.6vw,3.4rem)] leading-none tracking-[0.08em] text-[#fff6df] drop-shadow-[0_6px_18px_rgba(0,0,0,0.8)]">
                  CONFERENCE
                </span>
                <div className="mt-1 inline-flex items-center gap-4 rounded-xl border border-gold/60 bg-gradient-to-r from-[#a62c1a] via-[#c84323] to-[#a62c1a] px-8 py-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
                  <span className="font-glyph hidden text-2xl text-gold sm:inline">𓋹</span>
                  <span className="font-display text-[clamp(1.9rem,4.2vw,3.1rem)] leading-none tracking-[0.1em] text-[#fff6df]">
                    MANAGERS
                  </span>
                  <span className="font-glyph hidden text-2xl text-gold sm:inline">𓇳</span>
                </div>
              </div>
            </div>
          </section>

          {/* Organizing Committee Functional Portfolio Strips */}
          {OC_GROUPS.map((group, idx) => (
            <div key={group.title}>
              <OcDepartmentSection group={group} groupIndex={idx} />
              {idx < OC_GROUPS.length - 1 && <div aria-hidden="true" className="egypt-frieze" />}
            </div>
          ))}

          {/* OC Group Photo Showcase */}
          <GroupShowcase
            photo={TEAM_GROUP_PHOTOS.ocPhoto}
            label={TEAM_GROUP_PHOTOS.ocLabel}
            subtitle="Ready for the official LeadCS 13.0 Organizing Committee group portrait — drop the image path into TEAM_GROUP_PHOTOS.ocPhoto in data.ts."
          />
        </div>
      ) : (
        <div role="tabpanel" aria-label="Facilitators">
          {/* Alternating Light/Dark Full-Width Faci Editorial Bands */}
          {FACIS.map((member, idx) => (
            <FaciBand key={`${member.code}-${idx}`} member={member} index={idx} />
          ))}

          {/* Facis Group Photo Showcase */}
          <GroupShowcase
            photo={TEAM_GROUP_PHOTOS.faciPhoto}
            label={TEAM_GROUP_PHOTOS.faciLabel}
            subtitle="Ready for the official LeadCS 13.0 Facilitators group portrait — drop the image path into TEAM_GROUP_PHOTOS.faciPhoto in data.ts."
          />
        </div>
      )}

      {/* 4. Cross-Team Switcher Band ("Also on the Team") */}
      <section className="bg-[#f6ecd7] py-14 text-ink md:py-16">
        <div className="mx-auto max-w-[1160px] px-6 md:px-10">
          <div className="flex flex-col items-start justify-between gap-6 border-y border-ink/15 py-8 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="font-glyph grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-terracotta text-2xl text-[#fff6df] shadow-md"
              >
                {isOc ? '𓇳' : '𓉐'}
              </span>
              <div>
                <p className="font-nav text-[11px] font-bold uppercase tracking-[0.22em] text-terracotta">
                  Also on the Team
                </p>
                <p className="mt-1 font-monument text-lg font-bold text-ink md:text-xl">
                  {isOc ? 'Meet the Facilitators' : 'Meet the Organizing Committee'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => switchTab(isOc ? 'faci' : 'oc', true)}
              className="inline-flex items-center gap-2.5 rounded-full border border-ink/25 bg-[#faf4e8] px-6 py-3 font-nav text-[12px] font-bold uppercase tracking-[0.2em] text-ink transition-colors hover:border-terracotta hover:bg-terracotta hover:text-[#fff6df]"
            >
              {isOc ? 'FACIs' : 'The OC'}
              <ArrowUp size={15} />
            </button>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="egypt-frieze" />

      {/* 5. Continue the Journey (3 Editorial Navigation Cards) */}
      <section className="bg-[#f6ecd7] py-16 text-ink md:py-24">
        <div className="mx-auto max-w-[1160px] px-6 md:px-10">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="font-glyph grid h-9 w-9 shrink-0 place-items-center rounded bg-terracotta text-lg text-[#fff6df]"
            >
              𓂀
            </span>
            <h2 className="font-nav text-[12px] font-bold uppercase tracking-[0.26em] text-ink">
              Continue the Journey
            </h2>
            <span className="h-px flex-1 bg-ink/15" />
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                title: `About ${SITE.name} ${SITE.edition}`,
                desc: 'The prophecy, the pillars, and the two-day leadership journey.',
                href: '/#about',
                glyph: '𓋹',
              },
              {
                title: 'LeadCS 12.0 Moments',
                desc: 'Step through the doorway into memories from last year.',
                href: '/#showcase',
                glyph: '𓇳',
              },
              {
                title: 'Official Merchandise',
                desc: 'Limited edition drops crafted for LeadCS 13.0.',
                href: '/#merch',
                glyph: '𓆣',
              },
            ].map((card) => (
              <a
                key={card.title}
                href={card.href}
                className="group relative overflow-hidden rounded-[22px] border border-ink/12 bg-[#faf4e8] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-terracotta/40 hover:shadow-[0_20px_44px_-16px_rgba(30,20,13,0.2)]"
              >
                <span
                  aria-hidden="true"
                  className="font-glyph pointer-events-none absolute -bottom-3 right-4 text-[105px] leading-none text-terracotta/[0.08] transition-transform duration-500 group-hover:scale-110"
                >
                  {card.glyph}
                </span>
                <h3 className="relative font-display text-[1.65rem] leading-tight tracking-[0.03em] text-ink transition-colors group-hover:text-terracotta">
                  {card.title}
                </h3>
                <p className="relative mt-2.5 max-w-[28ch] text-[14.5px] leading-relaxed text-ink-muted">
                  {card.desc}
                </p>
                <span className="relative mt-5 inline-flex items-center gap-1.5 font-nav text-[11px] font-bold uppercase tracking-[0.18em] text-terracotta">
                  Explore <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
