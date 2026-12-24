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
   The OC below is the real LeadCS 13.0 committee (from the announcement poster,
   Dec 2026); its portraits in public/assets/team/ are cropped from that poster —
   swap in the originals when available. The FACI entries are still placeholders.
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
  { tier: 'ocp', name: 'Kavindu', role: 'Organizing Committee President', bio: 'Leads the organizing committee, keeping every function building toward the same two days.', photo: '/assets/team/kavindu.webp' },
  { tier: 'ocvp', name: 'Praveen', role: 'OCVP · Finance', bio: 'Keeps the budget honest and the partnerships warm, so the kingdom can run.', photo: '/assets/team/praveen.webp' },
  { tier: 'ocvp', name: 'Aaqilah', role: 'OCVP · Delegates', bio: 'Owns the delegate experience, from the first application to the final goodbye.', photo: '/assets/team/aaqilah.webp' },
  { tier: 'ocvp', name: 'Methmi', role: 'OCVP · Delegates', bio: 'Shapes the delegate journey and makes sure no one walks through it alone.', photo: '/assets/team/methmi.webp' },
  { tier: 'ocvp', name: 'Sasindi', role: 'Member · Delegates', bio: 'Welcomes delegates in and turns first-timers into part of the family.', photo: '/assets/team/sasindi.webp' },
  { tier: 'ocvp', name: 'Semali', role: 'Member · Delegates', bio: 'Helps delegates find their group, their voice, and their place in the kingdom.', photo: '/assets/team/semali.webp' },
  { tier: 'ocvp', name: 'Amaya', role: 'Member · Delegates', bio: 'One of the friendly faces behind delegate care throughout the weekend.', photo: '/assets/team/amaya.webp' },
  { tier: 'ocvp', name: 'Manuga', role: 'Member · Delegates', bio: 'Supports the delegate experience wherever the weekend needs a hand.', photo: '/assets/team/manuga.webp' },
  { tier: 'ocvp', name: 'Sandiv', role: 'OCVP · Marketing & PR', bio: 'Tells the LeadCS story to the world and fills the kingdom with delegates.', photo: '/assets/team/sandiv.webp' },
  { tier: 'ocvp', name: 'Dimalka', role: 'OCVP · Marketing & PR', bio: 'Leads the public face of the conference, from first post to final highlight.', photo: '/assets/team/dimalka.webp' },
  { tier: 'ocvp', name: 'Sasmitha', role: 'Member · Marketing & PR', bio: 'Creates the content that carries the LeadCS story beyond campus.', photo: '/assets/team/sasmitha.webp' },
  { tier: 'ocvp', name: 'Tharinda', role: 'Member · Marketing & PR', bio: 'Brings the conference to life online, one post and story at a time.', photo: '/assets/team/tharinda.webp' },
  { tier: 'ocvp', name: 'Ralph', role: 'Member · Marketing & PR', bio: 'Helps share the journey so everyone watching wishes they were there.', photo: '/assets/team/ralph.webp' },
  { tier: 'ocvp', name: 'Oshani', role: 'Member · Marketing & PR', bio: 'Keeps the kingdom visible, from first announcement to the aftermovie.', photo: '/assets/team/oshani.webp' },
  { tier: 'ocvp', name: 'Desandu', role: 'OCVP · PD', bio: 'Designs the programme that turns two days into one transformation.', photo: '/assets/team/desandu.webp' },
  { tier: 'ocvp', name: 'Aamilah', role: 'OCVP · PD', bio: 'Builds the sessions and moments delegates will carry home with them.', photo: '/assets/team/aamilah.webp' },
  { tier: 'ocvp', name: 'Thinara', role: 'Member · PD', bio: 'Helps shape the programme, session by session and moment by moment.', photo: '/assets/team/thinara.webp' },
  { tier: 'ocvp', name: 'Yenuli', role: 'Member · PD', bio: 'Behind the scenes of the programme, making sure every session lands.', photo: '/assets/team/yenuli.webp' },
  { tier: 'ocvp', name: 'Amodya', role: 'Member · PD', bio: 'Supports the flow of the two days, from opening gate to closing circle.', photo: '/assets/team/amodya.webp' },
  { tier: 'ocvp', name: 'Shanaz', role: 'Member · PD', bio: 'Helps craft the experiences that make delegates feel truly included.', photo: '/assets/team/shanaz.webp' },
  { tier: 'ocvp', name: 'Chanul', role: 'OCVP · Events & Logistics', bio: 'Turns plans into rooms, stages and moments people can walk into.', photo: '/assets/team/chanul.webp' },
  { tier: 'ocvp', name: 'Menula', role: 'OCVP · Events & Logistics', bio: 'Runs the ground operation that keeps every event on time and on stage.', photo: '/assets/team/menula.webp' },
  { tier: 'ocvp', name: 'Jalal', role: 'Member · Events & Logistics', bio: 'Part of the crew that builds the kingdom, piece by piece, before the doors open.', photo: '/assets/team/jalal.webp' },
  { tier: 'ocvp', name: 'Sanumi', role: 'Member · Events & Logistics', bio: 'Helps bring the venue to life and keep every moment running smoothly.', photo: '/assets/team/sanumi.webp' },
  { tier: 'ocvp', name: 'Kavindu', role: 'Member · Events & Logistics', bio: 'On the events crew, turning logistics into the stage delegates remember.', photo: '/assets/team/kavindu-el.webp' },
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
