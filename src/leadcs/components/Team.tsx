import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { Instagram, Linkedin, Mail } from 'lucide-react';
import { FACI_INTRO, OC_INTRO, OC_TEAMS, faciMembers, ocMembers, type TeamMember } from '../content/team';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { PortraitPlaceholder } from './Portrait';
import TeamHero from './TeamHero';

/* ---------------------------------------------------------------- Card */

function MemberLinks({ member }: { member: TeamMember }) {
  const l = member.links ?? {};
  const items = [
    l.linkedin && { href: l.linkedin, label: 'LinkedIn', Icon: Linkedin },
    l.instagram && { href: l.instagram, label: 'Instagram', Icon: Instagram },
    l.email && { href: `mailto:${l.email}`, label: 'Email', Icon: Mail },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Linkedin }[];
  if (!items.length) return null;
  return (
    <ul className="mt-4 flex gap-2">
      {items.map(({ href, label, Icon }) => (
        <li key={label}>
          <a
            href={href}
            target={href.startsWith('mailto:') ? undefined : '_blank'}
            rel="noreferrer"
            aria-label={`${member.name} on ${label}`}
            className="grid h-9 w-9 place-items-center rounded-full border border-ink/15 text-ink-muted transition-colors duration-300 hover:border-gold-deep hover:bg-gold-deep hover:text-papyrus"
          >
            <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Recess({ member, seed }: { member: TeamMember; seed: number }) {
  return (
    <div className="niche__recess aspect-[3/4] bg-night">
      <div className="niche__portrait absolute inset-0">
        {member.photo ? (
          <img src={member.photo} alt={`Portrait of ${member.name}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <PortraitPlaceholder name={member.name} seed={seed} />
        )}
      </div>
      {member.photo.includes('/placeholders/') && (
        <span className="absolute inset-x-0 bottom-3 flex justify-center">
          <span className="rounded-full bg-night/65 px-2.5 py-1 font-nav text-[9px] uppercase tracking-[0.24em] text-papyrus/85 backdrop-blur-sm">
            Placeholder photo
          </span>
        </span>
      )}
    </div>
  );
}

function MemberCard({ member, index, featured = false }: { member: TeamMember; index: number; featured?: boolean }) {
  return (
    <article
      data-member
      className={`team-card group relative ${featured ? 'grid items-center gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] md:gap-12' : 'flex flex-col'}`}
    >
      {/* the portrait stands in an arched niche cut into the stone; the torch (or focus) brings it into the light */}
      <div className={`niche ${featured ? 'mx-auto w-full max-w-[320px]' : ''}`}>
        <Recess member={member} seed={index} />
      </div>

      <div className={featured ? 'text-center md:text-left' : 'mt-6'}>
        {featured && <p className="font-nav text-[11px] font-semibold uppercase tracking-[0.3em] text-terracotta">Leading the kingdom</p>}
        <h3 className={`font-monument font-bold tracking-[0.02em] text-ink ${featured ? 'mt-3 text-[clamp(1.8rem,3.4vw,2.8rem)] leading-tight' : 'text-[1.15rem]'}`}>
          {member.name}
        </h3>
        <p className={`font-nav uppercase tracking-[0.18em] text-gold-deep ${featured ? 'mt-2 text-[13px]' : 'mt-1.5 text-[11px] leading-snug'}`}>{member.role}</p>
        {(member.bio || member.links) && <div aria-hidden="true" className={`my-4 h-px w-12 bg-gold-deep/40 ${featured ? 'mx-auto md:mx-0' : ''}`} />}
        {member.bio && <p className={`font-editorial italic text-ink-muted ${featured ? 'mx-auto max-w-md text-[1.3rem] leading-snug md:mx-0' : 'text-[1.06rem] leading-snug'}`}>{member.bio}</p>}
        <div className={featured ? 'flex justify-center md:justify-start' : ''}>
          <MemberLinks member={member} />
        </div>
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------- One function of the OC */

/** OCVPs stand in gilded niches; Members in smaller, plain ones. */
function OcCard({ member, seed }: { member: TeamMember & { tier: string }; seed: number }) {
  const lead = member.tier === 'ocvp';
  return (
    <article data-member className="team-card group relative">
      <div className={`niche ${lead ? 'niche--gilded' : 'niche--small'}`}>
        <Recess member={member} seed={seed} />
        {lead && <p className="niche__badge font-nav">OCVP</p>}
      </div>
      <h4 className={`text-center font-monument font-bold tracking-[0.02em] text-ink ${lead ? 'mt-7 text-[1.3rem]' : 'mt-4 text-[1.02rem]'}`}>{member.name}</h4>
      {lead && member.bio && <p className="mt-2 text-center font-editorial text-[1.06rem] italic leading-snug text-ink-muted">{member.bio}</p>}
      {member.links && (
        <div className="flex justify-center">
          <MemberLinks member={member} />
        </div>
      )}
    </article>
  );
}

/** `beside`: a function of one, small enough to stand next to the OCP on wide screens. */
function FunctionBand({ id, label, beside = false }: { id: string; label: string; beside?: boolean }) {
  const people = ocMembers.filter((m) => m.tier !== 'ocp' && m.team === id);
  const leads = people.filter((m) => m.tier === 'ocvp');
  const members = people.filter((m) => m.tier === 'member');
  return (
    <section aria-labelledby={`oc-${id}`} className={beside ? 'mt-20 lg:mt-0' : 'mt-20 md:mt-28'}>
      <div className="flex items-center gap-5 md:gap-8">
        <h3 id={`oc-${id}`} className="carved shrink-0 font-display text-[clamp(1.6rem,3vw,2.5rem)] uppercase leading-none tracking-[0.05em] text-ink">
          {label}
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-gold-deep/60 to-gold-deep/10" />
      </div>
      <div data-team-grid className={`mt-10 grid gap-x-12 gap-y-12 ${beside ? '' : 'lg:grid-cols-12'}`}>
        <div
          className={
            beside
              ? 'mx-auto w-full max-w-[320px] lg:mx-0'
              : 'grid grid-cols-2 content-start gap-x-5 gap-y-10 sm:gap-x-8 md:max-lg:max-w-[560px] lg:col-span-5'
          }
        >
          {leads.map((m, i) => (
            <OcCard key={m.photo} member={m} seed={i} />
          ))}
        </div>
        {members.length > 0 && (
          <div className="lg:col-span-7 lg:border-l lg:border-ink/12 lg:pl-12">
            <p className="font-nav text-[11px] font-semibold uppercase tracking-[0.28em] text-terracotta">Members</p>
            <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
              {members.map((m, i) => (
                <OcCard key={m.photo} member={m} seed={i} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Section */

function TeamSection({
  id,
  numeral,
  intro,
  lead,
  members,
  beside,
  children,
}: {
  id: string;
  numeral: string;
  intro: { eyebrow: string; title: string; intro: string };
  lead: TeamMember[];
  members: TeamMember[];
  /** Stands next to the lead on wide screens, under them on small ones. */
  beside?: ReactNode;
  /** Shown instead of the plain grid of members. */
  children?: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 py-20 md:py-28">
      <header className="grid gap-6 border-t border-ink/15 pt-10 md:grid-cols-12 md:gap-10">
        <p className="font-editorial text-[clamp(3.5rem,7vw,6rem)] italic leading-none text-gold-deep/70 md:col-span-2" aria-hidden="true">
          {numeral}
        </p>
        <div className="md:col-span-7">
          <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.3em] text-terracotta">{intro.eyebrow}</p>
          <h2 id={`${id}-title`} className="mt-3 font-display text-[clamp(2.2rem,5vw,4.2rem)] uppercase leading-[1.02] tracking-[0.04em] text-ink">
            {intro.title}
          </h2>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-muted">{intro.intro}</p>
        </div>
        <p className="self-end font-nav text-[11px] uppercase tracking-[0.24em] text-ink-muted md:col-span-3 md:text-right">
          {lead.length + members.length} members
        </p>
      </header>

      {lead.length > 0 && (
        <div className={`mt-14 md:mt-20 ${beside ? 'items-center gap-x-16 lg:grid lg:grid-cols-12' : ''}`}>
          <div data-team-grid className={beside ? 'lg:col-span-7' : ''}>
            {lead.map((m, i) => (
              <MemberCard key={i} member={m} index={i} featured />
            ))}
          </div>
          {beside && <div className="lg:col-span-5">{beside}</div>}
        </div>
      )}

      {children ?? (
        <div data-team-grid className="mt-16 grid grid-cols-1 gap-x-8 gap-y-14 min-[480px]:grid-cols-2 md:mt-24 lg:grid-cols-3 xl:grid-cols-4">
          {members.map((m, i) => (
            <MemberCard key={i} member={m} index={i + lead.length} />
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Page body */

const TABS = [
  { id: 'the-oc', label: 'The OC' },
  { id: 'the-faci', label: 'The Faci' },
];

export default function Team() {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(TABS[0].id);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (!prefersReducedMotion()) {
        gsap.utils.toArray<HTMLElement>('[data-team-grid]').forEach((grid) => {
          gsap.from(grid.querySelectorAll('[data-member]'), {
            y: 50,
            opacity: 0,
            duration: 1.1,
            ease: 'expo.out',
            stagger: 0.07,
            scrollTrigger: { trigger: grid, start: 'top 85%' },
          });
        });
      }
    }, ref);

    // Highlight the switcher tab for the section in view
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    TABS.forEach((t) => {
      const el = document.getElementById(t.id);
      if (el) io.observe(el);
    });
    return () => {
      ctx.revert();
      io.disconnect();
    };
  }, []);

  return (
    <>
    <TeamHero />
    <div ref={ref} id="team" className="stone relative bg-papyrus text-ink" data-nav-tone="light" data-torch="light">
      <div aria-hidden="true" className="frieze" />
      {/* In-page switcher, sticks under the navbar */}
      <nav aria-label="Team sections" className="sticky top-[84px] z-20 mx-auto mt-10 max-w-[1440px] px-5 md:px-10">
          <ul className="flex w-fit gap-1 rounded-full border border-ink/15 bg-papyrus/85 p-1 backdrop-blur-md">
            {TABS.map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  aria-current={current === t.id ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget(`#${t.id}`, -90);
                    history.replaceState(null, '', `#${t.id}`);
                  }}
                  className={`inline-flex h-10 items-center rounded-full px-5 font-nav text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300 ${
                    current === t.id ? 'bg-ink text-papyrus' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
      </nav>

      <div className="relative mx-auto max-w-[1440px] px-5 pb-24 md:px-10 md:pb-36">
        <TeamSection
          id="the-oc"
          numeral="i."
          intro={OC_INTRO}
          lead={ocMembers.filter((m) => m.tier === 'ocp')}
          members={ocMembers.filter((m) => m.tier !== 'ocp')}
          beside={OC_TEAMS.filter((t) => t.id === 'finance').map((t) => <FunctionBand key={t.id} {...t} beside />)}
        >
          {OC_TEAMS.filter((t) => t.id !== 'finance').map((t) => (
            <FunctionBand key={t.id} {...t} />
          ))}
        </TeamSection>
        <TeamSection
          id="the-faci"
          numeral="ii."
          intro={FACI_INTRO}
          lead={faciMembers.filter((m) => m.tier === 'lead')}
          members={faciMembers.filter((m) => m.tier !== 'lead')}
        />
      </div>
    </div>
    </>
  );
}
