/* ==========================================================================
   LeadCS 13.0: content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   ========================================================================== */

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in CS',
  dates: 'Feb 13 & 14',
  tagline: 'Not one shall wear the crown alone',

  /** [INSERT_LOGO_PATH], e.g. '/assets/aiesec-in-cs-logo.svg'. Empty = built-in wordmark. */
  logoSrc: '',

  /** Where every Register CTA points. Swap for your Tally / Google Form link. */
  registerUrl: '#contact',
  /** [INSERT_REGISTRATION_FORM_URL]: final "Register now" button in the footer. */
  registerFormUrl: '#',

  /** Hero vector pyramid artwork (leave empty to use procedural SVG layers). */
  heroBgSrc: '/assets/hero-egypt-watercolor.webp',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/meridian-gate.mp3',

  /** Subtle duotone backdrop behind Chapter I: The Prophecy (leave empty to disable). */
  prophecyBgSrc: '/assets/prophecy-crowd.jpg',

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',

  /** Optional muted MP4 loop for the Aftermovie preview card (leave empty to use the YouTube cover without flashing). */
  aftermoviePreviewSrc: '',

  /** Fallback MP4 if no YouTube ID is configured. */
  aftermovieSrc: '/assets/prophecy-intro-10s.mp4',
  aftermoviePoster: '',

  email: 'hello@leadcs.example',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'TikTok', href: '#' },
  ],
};

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'venue', label: 'Venue' },
  { id: 'merch', label: 'Merch' },
  { id: 'faq', label: 'FAQ' },
  { id: 'team', label: 'Conference Team' },
  { id: 'contact', label: 'Contact' },
] as const;

/**
 * Parts of the event, in the order the showcase scrolls through them.
 * The big label over the showcase switches to each one as its photos pass the middle of the screen.
 */
export const MOMENTS = [
  { id: 'opening', label: 'Opening' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'theme-party', label: 'Theme Party' },
  { id: 'obt', label: 'OBT' },
] as const;

export type MomentId = (typeof MOMENTS)[number]['id'];

export type Photo = {
  /** [INSERT_PHOTO_URLS]: leave empty to show a vector placeholder. */
  src: string;
  /** Which part of the event this photo is from (see MOMENTS). */
  moment: MomentId;
  caption: string;
  detail: string;
  shape: 'landscape' | 'portrait';
  palette: [string, string, string];
};

export const PHOTOS: Photo[] = [
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80', moment: 'opening', caption: 'Opening Ceremony', detail: 'Day 01 · The gates open', shape: 'landscape', palette: ['#2a140c', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80', moment: 'obt', caption: 'The Obstacle Course', detail: 'Day 01 · Outbound trials', shape: 'portrait', palette: ['#421b0d', '#c85a24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=900&q=80', moment: 'sessions', caption: 'Keynote Session', detail: 'Day 01 · Voices of leadership', shape: 'landscape', palette: ['#120c08', '#8c5214', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80', moment: 'sessions', caption: 'Team Huddle', detail: 'Day 01 · Collective strategy', shape: 'portrait', palette: ['#1c4e63', '#8c5214', '#f2e6cc'] },
  { src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80', moment: 'theme-party', caption: 'Cultural Night', detail: 'Day 01 · Under the stars', shape: 'landscape', palette: ['#120c08', '#6b2a14', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80', moment: 'obt', caption: 'Rebuild the Pyramid', detail: 'Day 02 · Built together', shape: 'portrait', palette: ['#3d1a0e', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80', moment: 'theme-party', caption: 'Closing Circle', detail: 'Day 02 · The prophecy fulfilled', shape: 'landscape', palette: ['#5c2412', '#c85a24', '#fff3cf'] },
  { src: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=900&q=80', moment: 'opening', caption: 'The 12.0 Family', detail: 'Day 02 · Until next time', shape: 'portrait', palette: ['#1c4e63', '#b63b24', '#f3b75e'] },
];

/**
 * [INSERT_PARTNERS]: partners carved into the columns of the partners hall, in walking order.
 *   { name: 'Company', logo: '/assets/partners/company.svg', url: 'https://...' }
 * Logos need a transparent background (SVG or PNG): they are carved as a silhouette.
 * While the list is empty, clearly marked placeholders are shown.
 */
export type Partner = { name: string; logo?: string; url?: string };
export const PARTNERS: Partner[] = [];
/** How many placeholder columns to show while PARTNERS is empty. */
export const PARTNER_SLOTS = 6;

/**
 * [INSERT_AGENDA]: what each day holds. Empty lists show "Revealing soon".
 *   sessions: [{ time: '9:00 AM', title: 'Opening' }], speakers: [{ name: '...', role: '...' }]
 */
export type AgendaDay = {
  day: string;
  date: string;
  sessions: { time: string; title: string }[];
  speakers: { name: string; role?: string }[];
};
export const AGENDA: [AgendaDay, AgendaDay] = [
  { day: 'Day 1', date: 'Feb 13', sessions: [], speakers: [] },
  { day: 'Day 2', date: 'Feb 14', sessions: [], speakers: [] },
];

export type Member = { name: string; role: string; photo: string; linkedin: string };

export const TEAM: Member[] = [
  { name: 'Member Name', role: 'Organizing Committee President', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Delegate Experience', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Marketing', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Programme', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Logistics', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Finance & Partnerships', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Talent', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP - Digital', photo: '', linkedin: '#' },
];

export type MerchKind = 'tee' | 'hoodie' | 'tote' | 'cap';
export type MerchItem = {
  name: string;
  kind: MerchKind;
  price: string;
  color: string;
  altColor: string;
  note: string;
  /** Optional real product shots: [front, back]. */
  images?: [string, string];
};

export const MERCH: MerchItem[] = [
  { name: 'Prophecy Tee', kind: 'tee', price: 'LKR -', color: '#1e140d', altColor: '#1e140d', note: 'Hover to see the back print' },
  { name: 'Dune Hoodie', kind: 'hoodie', price: 'LKR -', color: '#1c4e63', altColor: '#1c4e63', note: 'Heavyweight, Nile lapis' },
  { name: 'Cartouche Tote', kind: 'tote', price: 'LKR -', color: '#d4b483', altColor: '#b63b24', note: 'Two colourways' },
  { name: 'Sun Disk Cap', kind: 'cap', price: 'LKR -', color: '#b63b24', altColor: '#1e140d', note: 'Embroidered emblem' },
];

/* ---------- Intro (Enter gate, night desert prologue, then a "<presenter> presents" page before the hero) ---------- */
export const INTRO = {
  /** Shown on its own page after the night desert: "<presenter> presents", and at the foot of the gate. */
  presenter: 'AIESEC in University of Moratuwa',
  /** Told one after another as the visitor walks the painted corridor. */
  narration: [
    'No pharaoh raised these walls. Thousands of hands did, each one choosing to lead where it stood.',
    'Walk the hall they left behind. At its end waits a crown that no one wears alone.',
  ],
};

export const VENUE = {
  eyebrow: 'Conference Venue',
  name: 'Venue Announcement Soon',
  location: 'Colombo, Sri Lanka',
  dates: 'February 13 & 14 · 8:00 AM Check-in',
  summary:
    'Two days of indoor keynotes, breakout spaces, and open-air outbound grounds, set up for team challenges by day and cultural night under the open sky.',
  imageSrc: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=80',
  mapsUrl: '#contact',
  highlights: [
    { label: 'Main Plenary', value: 'Keynotes & Opening' },
    { label: 'Outbound Grounds', value: 'Day 01 Team Trials' },
    { label: 'Breakout Halls', value: 'Workshops & Case Rooms' },
    { label: 'Open Courtyard', value: 'Cultural Night & Dinner' },
  ],
};

export type FaqItem = { q: string; a: string };

export const FAQS: FaqItem[] = [
  {
    q: 'Who can join LeadCS 13.0?',
    a: 'Every AIESEC in CS member, and any University of Moratuwa undergraduate ready to step up and lead. No prior experience needed, just the will to show up and take part.',
  },
  {
    q: 'What does my registration cover?',
    a: 'Almost everything. Your stay is covered, and so are your meals: lunch and dinner on Day 1, breakfast and lunch on Day 2. Every session and activity is included too. The only extras are merch and a small transport fee.',
  },
  {
    q: 'What should I pack?',
    a: 'Three essentials: swimwear, clothes you can move freely in for the OBT, and an outfit for the theme party. Come ready to get active by day and dress up by night.',
  },
  {
    q: 'How do merch pre-orders work?',
    a: 'Pick your pieces and sizes through the pre-order form. The Organizing Committee will confirm payment and pickup details with you before the conference.',
  },
  {
    q: 'Are accommodation and transport arranged?',
    a: 'Yes, both are taken care of. Accommodation comes with your registration, and transport is organised for all delegates for a small additional fee.',
  },
  {
    // PLACEHOLDER contact details: replace with the real OCP / OCVP names and numbers.
    q: 'Who do I contact with questions?',
    a: 'Reach out to our Organizing Committee President, Kasun Perera (+94 77 000 0001), or our OCVP for Delegate Experience, Nethmi Fernando (+94 77 000 0002). They are happy to help.',
  },
];
