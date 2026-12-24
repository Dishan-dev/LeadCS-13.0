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

  /** Shown side by side with a line between them. `tall`: height on screen, 1 = the usual logo height. */
  logos: [
    { src: '/assets/logos/aiesec.webp', alt: 'AIESEC', width: 590, height: 84, tall: 0.62 },
    { src: '/assets/logos/aiesec-in-cs.webp', alt: 'AIESEC in CS', width: 121, height: 132, tall: 1 },
  ],

  /** Where every Register CTA points. Swap for your Tally / Google Form link. */
  registerUrl: '#contact',
  /** [INSERT_REGISTRATION_FORM_URL]: final "Register now" button in the footer. */
  registerFormUrl: '#',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/meridian-gate.mp3',

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',
  /** Its cover, saved from YouTube. Replace together with the ID. */
  aftermovieCover: '/assets/aftermovie-12.webp',

  /** The people to ask, shown on the last screen. */
  contacts: [
    { name: 'Methmi', role: 'OCVP Delegate Experience', phone: '076 488 0834', email: 'methmi.weerasekara@aiesec.net' },
    { name: 'Aaqilah', role: 'OCVP Delegate Experience', phone: '077 220 4709', email: 'aaqilahismail@aiesec.net' },
  ],
  email: 'hello@leadcs.example',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'TikTok', href: '#' },
  ],
};

/** Menu entries that are pages of their own; every other entry is a section of the home page. */
export const PAGES: Record<string, string> = { gallery: '/gallery.html', team: '/team.html' };

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'merch', label: 'Merch' },
  { id: 'faq', label: 'FAQ' },
  { id: 'team', label: 'Conference Team' },
  { id: 'contact', label: 'Contact' },
] as const;

export type Person = {
  name: string;
  /** Optional line under the name. */
  role?: string;
  photo: string;
};

/** The Organizing Committee President. */
export const OCP: Person = { name: 'Kavindu Jayalath', role: 'Organizing Committee President', photo: '/assets/oc/kavindu-jayalath.webp' };

/** The Organizing Committee, team by team: vice presidents (OCVPs) first, then members. */
export type Stone = 'carnelian' | 'lapis' | 'malachite' | 'amethyst' | 'gold';

export const OC_TEAMS: { name: string; /** The jewel its hall is cut from (public/assets/stones). */ stone: Stone; vps: Person[]; members: Person[] }[] = [
  {
    name: 'Delegate Experience',
    stone: 'carnelian',
    vps: [
      { name: 'Methmi', photo: '/assets/oc/methmi.webp' },
      { name: 'Aaqilah', photo: '/assets/oc/aaqilah.webp' },
    ],
    members: [
      { name: 'Sasindi', photo: '/assets/oc/sasindi.webp' },
      { name: 'Semali', photo: '/assets/oc/semali.webp' },
      { name: 'Amaya', photo: '/assets/oc/amaya.webp' },
      { name: 'Manuga', photo: '/assets/oc/manuga.webp' },
    ],
  },
  {
    // "PD" as written on the photos: spell it out here if you want the full name on the page.
    name: 'PD',
    stone: 'lapis',
    vps: [
      { name: 'Aamilah', photo: '/assets/oc/aamilah.webp' },
      { name: 'Desandu', photo: '/assets/oc/desandu.webp' },
    ],
    members: [
      { name: 'Yenuli J', photo: '/assets/oc/yenuli-j.webp' },
      { name: 'Thinara', photo: '/assets/oc/thinara.webp' },
      { name: 'Amodya', photo: '/assets/oc/amodya.webp' },
      { name: 'Shanaz', photo: '/assets/oc/shanaz.webp' },
    ],
  },
  {
    name: 'Logistics',
    stone: 'malachite',
    vps: [
      { name: 'Menula', photo: '/assets/oc/menula.webp' },
      { name: 'Chanul', photo: '/assets/oc/chanul.webp' },
    ],
    members: [
      { name: 'Sanumi', photo: '/assets/oc/sanumi.webp' },
      { name: 'Jalal', photo: '/assets/oc/jalal.webp' },
      { name: 'Kavindu Akalanka', photo: '/assets/oc/kavindu-akalanka.webp' },
    ],
  },
  {
    name: 'Marketing',
    stone: 'amethyst',
    vps: [
      { name: 'Dimalka', photo: '/assets/oc/dimalka.webp' },
      { name: 'Sandiv', photo: '/assets/oc/sandiv.webp' },
    ],
    members: [
      { name: 'Tharinda', photo: '/assets/oc/tharinda.webp' },
      { name: 'Oshani', photo: '/assets/oc/oshani.webp' },
      { name: 'Sasmitha', photo: '/assets/oc/sasmitha.webp' },
      { name: 'Ralph', photo: '/assets/oc/ralph.webp' },
    ],
  },
  {
    name: 'Finance',
    stone: 'gold',
    vps: [{ name: 'Praveen', photo: '/assets/oc/praveen.webp' }],
    members: [],
  },
];

/**
 * PLACEHOLDER facilitators: painted portraits from Roman Egypt (The Met, public domain) hold the places.
 * Swap in real names and photos when the Facis are announced.
 */
export const FACIS: Person[] = Array.from({ length: 8 }, (_, i) => ({ name: 'To be announced', photo: `/assets/faci/portrait-${i + 1}.webp` }));

export type MerchItem = {
  name: string;
  /** The garment in assets/models/merch.bin; its print is assets/merch/<model>.webp. */
  model: 'tee' | 'hoodie' | 'tote' | 'cap';
  note: string;
  /** [front, back], cut out on a transparent background, 880 x 1040. */
  images: [string, string];
};

/** PLACEHOLDER designs, printed on stock garments. Swap the pictures in public/assets/merch for the real ones. */
export const MERCH: MerchItem[] = [
  { name: 'Prophecy Tee', model: 'tee', note: 'T-shirt', images: ['/assets/merch/tee-front.webp', '/assets/merch/tee-back.webp'] },
  { name: 'Dune Hoodie', model: 'hoodie', note: 'Heavyweight hoodie', images: ['/assets/merch/hoodie-front.webp', '/assets/merch/hoodie-back.webp'] },
  { name: 'Cartouche Tote', model: 'tote', note: 'Tote bag', images: ['/assets/merch/tote-front.webp', '/assets/merch/tote-back.webp'] },
  { name: 'Sun Disk Cap', model: 'cap', note: 'Embroidered cap', images: ['/assets/merch/cap-front.webp', '/assets/merch/cap-back.webp'] },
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

/** The two days, on the banners of the pavilions by the river. Fill in `sessions` when the agenda is announced. */
export const AGENDA: { day: string; date: string; sessions: { time: string; title: string }[] }[] = [
  { day: 'Day 1', date: 'Feb 13', sessions: [] },
  { day: 'Day 2', date: 'Feb 14', sessions: [] },
];

export type Partner = { name: string; /** A logo on a transparent background: it is carved into the column as a silhouette. */ logo?: string; url?: string };
/** One column each in the partners' hall. While this is empty, PARTNER_SLOTS placeholder columns stand there. */
export const PARTNERS: Partner[] = [];
export const PARTNER_SLOTS = 6;

export const VENUE = {
  /** Until the venue is announced. */
  teaser: 'It is somewhere on this island. Keep the two days free, and we will tell you where to go.',
  dates: 'February 13 & 14, check-in at 8:00 AM',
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
    q: 'Who do I contact with questions?',
    a: 'Reach out to our Organizing Committee President, Kavindu Jayalath, or our OCVPs for Delegate Experience, Methmi and Aaqilah. Their numbers and emails are on the last screen, just below.',
  },
];
