/* ==========================================================================
   LeadCS 13.0: content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   ========================================================================== */

import { GALLERY_PHOTOS, TEMPLE_CHAMBERS, photoIndex } from './content/gallery';

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in University of Moratuwa',
  dates: 'Feb 13 & 14',
  tagline: 'Not one shall wear the crown alone',

  /** [INSERT_LOGO_PATH], e.g. '/assets/aiesec-uom-logo.svg'. Empty = built-in wordmark. */
  logoSrc: '',

  /** Where every Register CTA points. Currently the LeadCS 13.0 sensing form (temporary). */
  registerUrl: 'http://click.aiesec.lk/cs/leadcs13-sensing-form',
  /** Final "Register now" button in the footer. Currently the LeadCS 13.0 sensing form (temporary). */
  registerFormUrl: 'http://click.aiesec.lk/cs/leadcs13-sensing-form',

  /** Hero vector pyramid artwork (leave empty to use procedural SVG layers). */
  heroBgSrc: '/assets/hero-egypt-watercolor.webp',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/meridian-gate.mp3',

  /** Subtle duotone backdrop behind Chapter I: The Prophecy (leave empty to disable). */
  prophecyBgSrc: '/assets/prophecy-crowd.jpg',

  /** Tomb painting faded into the footer wall: craftsmen at work together. Empty = plain wall. */
  footerMural: '/assets/tomb/mural_548568.webp',

  /** Candid OC prints shown in the footer. */
  footerPhotos: [
    { src: '/assets/footer/oc-frame.webp', alt: 'The LeadCS 13.0 organizing committee posing around a handmade LEAD CS 13.0 frame', caption: 'The crew behind 13.0' },
    { src: '/assets/footer/oc-night.webp', alt: 'The organizing committee taking a group selfie together at night', caption: 'One more!' },
    { src: '/assets/footer/oc-hangout.webp', alt: 'Organizing committee members smiling together at a team hangout', caption: 'Halloween' },
  ],

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',

  /** Optional muted MP4 loop for the Aftermovie preview card (leave empty to use the YouTube cover without flashing). */
  aftermoviePreviewSrc: '',

  /** Fallback MP4 if no YouTube ID is configured. */
  aftermovieSrc: '/assets/prophecy-intro-10s.mp4',
  aftermoviePoster: '/assets/aftermovie-12.webp',

  /** The LeadCS Instagram profile. Our only social account, used as a behind-the-scenes channel. */
  instagramUrl: 'https://www.instagram.com/oc.spartans/',
};

/** Who delegates write to, shown in the footer and the FAQ. */
export const CONTACTS = [
  { name: 'Kavindu', role: 'Organizing Committee President', email: 'kavindujayalath@aiesec.net' },
  { name: 'Aaqilah', role: 'OCVP · Delegates', email: 'aaqilahismail@aiesec.net' },
  { name: 'Methmi', role: 'OCVP · Delegates', email: 'methmi.weerasekara@aiesec.net' },
];

/**
 * Primary navigation, in display order.
 * - `page` items are standalone pages (clean URLs, see vite.config.ts / vercel.json).
 * - `section` items scroll to a section of the homepage (or of the footer, for Contact).
 */
export const NAV = [
  { id: 'home', label: 'Home', page: '/' },
  { id: 'about', label: 'About', page: '/about' },
  { id: 'gallery', label: 'Gallery', page: '/gallery' },
  { id: 'venue', label: 'Venue', section: 'venue' },
  { id: 'merch', label: 'Merch', section: 'merch' },
  { id: 'faq', label: 'FAQ', section: 'faq' },
  { id: 'team', label: 'Conference Team', page: '/team' },
  { id: 'contact', label: 'Contact', section: 'contact' },
] as const;

export type NavItem = (typeof NAV)[number];
export type NavId = NavItem['id'];
/** Which page is rendering (one per HTML entry). */
export type PageId = 'home' | 'about' | 'gallery' | 'team';

export type Photo = {
  /** Which part of the event it is from (an id in MOMENTS). */
  moment: string;
  /** [INSERT_PHOTO_URLS]: leave empty to show a vector placeholder. */
  src: string;
  caption: string;
  detail: string;
  shape: 'landscape' | 'portrait';
  palette: [string, string, string];
};

/* Photos live in content/gallery.ts: the /gallery archive, and the homepage slideshow and mosaic.
   The temple walk hangs the first photo of each chamber listed there (TEMPLE_CHAMBERS). */
export const MOMENTS = TEMPLE_CHAMBERS.map((c) => ({ id: c.title, label: c.title }));
export const PHOTOS: Photo[] = TEMPLE_CHAMBERS.flatMap((c) =>
  c.photos.map((name): Photo => {
    const p = GALLERY_PHOTOS[photoIndex(name)];
    return { src: p.src, moment: c.title, caption: p.caption ?? c.title, detail: c.line, shape: p.width >= p.height ? 'landscape' : 'portrait', palette: ['#2a140c', '#b63b24', '#f3b75e'] };
  }),
);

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

/* Conference team data lives in content/team.ts (ocMembers, faciMembers). */

export type MerchKind = 'tee' | 'bucket' | 'stickers';
export type MerchItem = {
  id: MerchKind;
  name: string;
  kind: MerchKind;
  price: string;
  color: string;
  altColor: string;
  note: string;
  /** Optional real product shots, [front, back], e.g. ['/assets/merch/tee-front.webp', '/assets/merch/tee-back.webp'].
   *  Square images work best. When set, they replace the illustration. */
  images?: [string, string];
};

/** The pieces, each also sold on its own. Prices are placeholders. */
export const MERCH: MerchItem[] = [
  { id: 'tee', name: 'Prophecy Tee', kind: 'tee', price: 'LKR -', color: '#1e140d', altColor: '#1e140d', note: 'Printed front and back', images: ['/assets/merch/tee-front.webp', '/assets/merch/tee-back.webp'] },
  { id: 'bucket', name: 'Sun Bucket Hat', kind: 'bucket', price: 'LKR -', color: '#1c4e63', altColor: '#1c4e63', note: 'Embroidered emblem' },
  { id: 'stickers', name: 'Sticker Pack', kind: 'stickers', price: 'LKR -', color: '#f2e6cc', altColor: '#f2e6cc', note: 'A sheet of LeadCS 13.0 stickers' },
];

/** The bundle: all three pieces in one pack. Price is a placeholder. */
export const MERCH_KIT: { name: string; price: string; note: string; includes: MerchKind[]; images?: [string, string] } = {
  name: 'The Full Kit',
  price: 'LKR -',
  note: 'The tee, the bucket hat and the sticker pack, together in one pack.',
  includes: ['tee', 'bucket', 'stickers'],
};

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

/** contacts: list the people in CONTACTS under the answer. */
export type FaqItem = { q: string; a: string; contacts?: boolean };

export const FAQS: FaqItem[] = [
  {
    q: 'Who can join LeadCS 13.0?',
    a: 'Every AIESEC in University of Moratuwa member, and any University of Moratuwa undergraduate ready to step up and lead. No prior experience needed, just the will to show up and take part.',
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
    a: 'Write to our Organizing Committee President or to either of our OCVPs for Delegates. They are happy to help.',
    contacts: true,
  },
];
