/* ==========================================================================
   Conference Team page (/team): The OC and The Faci.

   HOW TO EDIT
   - One object per person, in display order.
   - photo: path to a portrait in public/assets/team/ (portrait 3:4, ~800x1067,
     WebP/JPEG). Leave '' to show initials instead. The /assets/placeholders/team/*.webp
     portraits are STOCK PHOTOS (Unsplash), not team members: replace every one before launch.
     Cards using a photo from /placeholders/ show a small "Placeholder" tag.
   - bio (optional): one short line (around 10-20 words), in the person's own words. Leave it out to show none.
     Shown for the OCP, OCVPs and Faci; Member cards are name and photo only.
   - links: any of linkedin / instagram / email. Leave a link out to hide it.
   - tier (OC only): 'ocp' is shown large at the top; 'ocvp' gets a gilded niche; 'member' a smaller one.
   - team (OC only): the function they belong to, one of OC_TEAMS. The page has one band per function.
   - tier (Faci only): 'lead' is shown first and larger; 'faci' fills the grid.
   The OC below is the real LeadCS 13.0 committee (from the announcement poster,
   Dec 2026); its portraits in public/assets/team/ are cropped from that poster —
   swap in the originals when available. The FACI entries are still placeholders.
   ========================================================================== */

export type MemberLinks = { linkedin?: string; instagram?: string; email?: string };

export type TeamMember = {
  name: string;
  role: string;
  bio?: string;
  photo: string;
  /** Their real signature for the footer: a cut-out with a transparent background (WebP/PNG/SVG).
   *  Without it, the footer writes their name in a handwriting font as a PLACEHOLDER. */
  signature?: string;
  links?: MemberLinks;
};

/** The OC's functions, in page order. */
export const OC_TEAMS = [
  { id: 'finance', label: 'Finance' },
  { id: 'delegates', label: 'Delegates' },
  { id: 'marketing', label: 'Marketing & PR' },
  { id: 'pd', label: 'PD' },
  { id: 'events', label: 'Events & Logistics' },
] as const;
export type OcTeam = (typeof OC_TEAMS)[number]['id'];

export type OcMember = TeamMember & ({ tier: 'ocp' } | { tier: 'ocvp' | 'member'; team: OcTeam });
export type FaciMember = TeamMember & { tier: 'lead' | 'faci' };

export const OC_INTRO = {
  eyebrow: 'The OC',
  title: 'The Organizing Committee',
  intro: 'No single pharaoh, but a collective of builders, dreamers and doers crafting every moment of your journey.',
};

export const FACI_INTRO = {
  eyebrow: 'The Faci',
  title: 'The Facilitators',
  intro: 'Your guides through the sands: they lead your group, hold the space for reflection, and make sure no one walks alone.',
};

const BIO = 'Placeholder bio: one short line about who they are and what they bring to LeadCS.';

export const ocMembers: OcMember[] = [
  { tier: 'ocp', name: 'Kavindu', role: 'Organizing Committee President', photo: '/assets/team/kavindu.webp' },
  { tier: 'ocvp', team: 'finance', name: 'Praveen', role: 'OCVP · Finance', photo: '/assets/team/praveen.webp' },
  { tier: 'ocvp', team: 'delegates', name: 'Aaqilah', role: 'OCVP · Delegates', photo: '/assets/team/aaqilah.webp' },
  { tier: 'ocvp', team: 'delegates', name: 'Methmi', role: 'OCVP · Delegates', photo: '/assets/team/methmi.webp' },
  { tier: 'member', team: 'delegates', name: 'Sasindi', role: 'Member · Delegates', photo: '/assets/team/sasindi.webp' },
  { tier: 'member', team: 'delegates', name: 'Semali', role: 'Member · Delegates', photo: '/assets/team/semali.webp' },
  { tier: 'member', team: 'delegates', name: 'Amaya', role: 'Member · Delegates', photo: '/assets/team/amaya.webp' },
  { tier: 'member', team: 'delegates', name: 'Manuga', role: 'Member · Delegates', photo: '/assets/team/manuga.webp' },
  { tier: 'ocvp', team: 'marketing', name: 'Sandiv', role: 'OCVP · Marketing & PR', photo: '/assets/team/sandiv.webp' },
  { tier: 'ocvp', team: 'marketing', name: 'Dimalka', role: 'OCVP · Marketing & PR', photo: '/assets/team/dimalka.webp' },
  { tier: 'member', team: 'marketing', name: 'Sasmitha', role: 'Member · Marketing & PR', photo: '/assets/team/sasmitha.webp' },
  { tier: 'member', team: 'marketing', name: 'Tharinda', role: 'Member · Marketing & PR', photo: '/assets/team/tharinda.webp' },
  { tier: 'member', team: 'marketing', name: 'Ralph', role: 'Member · Marketing & PR', photo: '/assets/team/ralph.webp' },
  { tier: 'member', team: 'marketing', name: 'Oshani', role: 'Member · Marketing & PR', photo: '/assets/team/oshani.webp' },
  { tier: 'ocvp', team: 'pd', name: 'Desandu', role: 'OCVP · PD', photo: '/assets/team/desandu.webp' },
  { tier: 'ocvp', team: 'pd', name: 'Aamilah', role: 'OCVP · PD', photo: '/assets/team/aamilah.webp' },
  { tier: 'member', team: 'pd', name: 'Thinara', role: 'Member · PD', photo: '/assets/team/thinara.webp' },
  { tier: 'member', team: 'pd', name: 'Yenuli', role: 'Member · PD', photo: '/assets/team/yenuli.webp' },
  { tier: 'member', team: 'pd', name: 'Amodya', role: 'Member · PD', photo: '/assets/team/amodya.webp' },
  { tier: 'member', team: 'pd', name: 'Shanaz', role: 'Member · PD', photo: '/assets/team/shanaz.webp' },
  { tier: 'ocvp', team: 'events', name: 'Chanul', role: 'OCVP · Events & Logistics', photo: '/assets/team/chanul.webp' },
  { tier: 'ocvp', team: 'events', name: 'Menula', role: 'OCVP · Events & Logistics', photo: '/assets/team/menula.webp' },
  { tier: 'member', team: 'events', name: 'Jalal', role: 'Member · Events & Logistics', photo: '/assets/team/jalal.webp' },
  { tier: 'member', team: 'events', name: 'Sanumi', role: 'Member · Events & Logistics', photo: '/assets/team/sanumi.webp' },
  { tier: 'member', team: 'events', name: 'Kavindu', role: 'Member · Events & Logistics', photo: '/assets/team/kavindu-el.webp' },
];

export const faciMembers: FaciMember[] = [
  { tier: 'lead', name: 'Facilitator Name', role: 'Head Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-01.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-02.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-03.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-04.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-05.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-06.webp', links: { linkedin: '#' } },
  { tier: 'faci', name: 'Facilitator Name', role: 'Facilitator', bio: BIO, photo: '/assets/placeholders/team/faci-07.webp', links: { linkedin: '#' } },
];

/** Top of the page. */
export const TEAM_HERO = {
  eyebrow: 'Keepers of the kingdom',
  title: ['The Conference', 'Team'],
  lead: 'The people who plan every hour of LeadCS 13.0, and the people who walk beside you through it.',
  /** Wall painting across the top of the page: rows of people at work together. */
  mural: '/assets/tomb/mural_548568.webp',
  facts: [
    { value: String(ocMembers.length), label: 'Organizers' },
    { value: String(OC_TEAMS.length).padStart(2, '0'), label: 'Functions' },
    { value: 'Feb 13 & 14', label: 'Dates' },
    { value: '13.0', label: 'Edition' },
  ],
};
