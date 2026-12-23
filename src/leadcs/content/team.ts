/* ==========================================================================
   Conference Team page (/team): The OC and The Faci.

   HOW TO EDIT
   - One object per person, in display order.
   - photo: path to a portrait in public/assets/team/ (portrait 3:4, ~800x1067,
     WebP/JPEG). Leave '' to show initials instead. The /assets/placeholders/team/*.webp
     portraits are STOCK PHOTOS (Unsplash), not team members: replace every one before launch.
     Cards using a photo from /placeholders/ show a small "Placeholder" tag.
   - bio: one short line (around 10-20 words).
   - links: any of linkedin / instagram / email. Leave a link out to hide it.
   - tier (OC only): 'ocp' is shown large at the top; 'ocvp' fills the grid below.
   - tier (Faci only): 'lead' is shown first and larger; 'faci' fills the grid.
   ALL ENTRIES BELOW ARE PLACEHOLDERS.
   ========================================================================== */

export type MemberLinks = { linkedin?: string; instagram?: string; email?: string };

export type TeamMember = {
  name: string;
  role: string;
  bio: string;
  photo: string;
  links?: MemberLinks;
};

export type OcMember = TeamMember & { tier: 'ocp' | 'ocvp' };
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
  { tier: 'ocp', name: 'Member Name', role: 'Organizing Committee President', bio: BIO, photo: '/assets/placeholders/team/oc-01.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Delegate Experience', bio: BIO, photo: '/assets/placeholders/team/oc-02.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Marketing', bio: BIO, photo: '/assets/placeholders/team/oc-03.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Programme', bio: BIO, photo: '/assets/placeholders/team/oc-04.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Logistics', bio: BIO, photo: '/assets/placeholders/team/oc-05.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Finance & Partnerships', bio: BIO, photo: '/assets/placeholders/team/oc-06.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Talent', bio: BIO, photo: '/assets/placeholders/team/oc-07.webp', links: { linkedin: '#' } },
  { tier: 'ocvp', name: 'Member Name', role: 'OCVP · Digital', bio: BIO, photo: '/assets/placeholders/team/oc-08.webp', links: { linkedin: '#' } },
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
