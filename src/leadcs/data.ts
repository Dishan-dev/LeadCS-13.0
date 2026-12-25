/* ==========================================================================
   LeadCS 13.0: content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   ========================================================================== */

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in CS',
  dates: 'Feb 13 & 14',
  /** Check-in on the first day, Sri Lankan time: what the countdown by the river runs to. Also in public/leadcs-13.ics. */
  starts: '2027-02-13T08:00:00+05:30',
  tagline: 'Not one shall wear the crown alone',

  /** The logo of the conference, at the top of every page. */
  logo: { src: '/assets/logos/leadcs-13.webp', alt: 'LeadCS 13.0', width: 879, height: 300 },
  /** The same, sharp enough for the gate. */
  logoLarge: '/assets/logos/leadcs-13-large.webp',
  /** Who makes it: at the foot of every page, side by side with a line between them. `tall`: height on screen, 1 = the usual logo height. */
  logos: [
    { src: '/assets/logos/aiesec.webp', alt: 'AIESEC', width: 590, height: 84, tall: 0.62 },
    { src: '/assets/logos/aiesec-in-cs.webp', alt: 'AIESEC in CS', width: 121, height: 132, tall: 1 },
  ],

  /** Where every Register CTA points. Swap for your Tally / Google Form link. */
  registerUrl: '#register',
  /** [INSERT_REGISTRATION_FORM_URL]: final "Register now" button in the footer. */
  registerFormUrl: '#',
  /** The merch pre-order form. While this is '#', the bag says that pre-orders are not open yet. */
  merchFormUrl: '#',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/meridian-gate.mp3',

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',
  /** Its cover, saved from YouTube. Replace together with the ID. */
  aftermovieCover: '/assets/aftermovie-12.webp',

  /** The people to ask, shown just before the last screen. */
  contacts: [
    { name: 'Methmi', photo: '/assets/oc/methmi.webp', role: 'Vice President, Delegate Experience', phone: '076 488 0834', email: 'methmi.weerasekara@aiesec.net' },
    { name: 'Aaqilah', photo: '/assets/oc/aaqilah.webp', role: 'Vice President, Delegate Experience', phone: '077 220 4709', email: 'aaqilahismail@aiesec.net' },
  ],
  /** Who a new partner talks to, shown by "Become a partner". */
  partnerContacts: [
    { name: 'Aamilah', photo: '/assets/oc/aamilah.webp', role: 'Vice President, PD', phone: '077 179 1729' },
    { name: 'Desandu', photo: '/assets/oc/desandu.webp', role: 'Vice President, PD', phone: '074 095 0191' },
  ],
  email: 'hello@leadcs.example',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'TikTok', href: '#' },
  ],
};

/** False until there is a form to send people to; the gold buttons then say that registration opens soon. */
export const REGISTRATION_OPEN = SITE.registerFormUrl !== '' && SITE.registerFormUrl !== '#';

/** false: the merch page only shows shadows and says that it is coming soon. true: the pieces, sizes, prices and the bag. */
export const MERCH_ANNOUNCED: boolean = false;
export const PREORDERS_OPEN = SITE.merchFormUrl !== '' && SITE.merchFormUrl !== '#';

/** Menu entries that are pages of their own; every other entry is a section of the home page. */
export const PAGES: Record<string, string> = { gallery: '/gallery.html', merch: '/merch.html', team: '/team.html' };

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

/** They run the conference; on the team page they stand between the committee and the Facis. */
export const MANAGERS: Person[] = [
  { name: 'Dishan', photo: '/assets/faci/dishan.webp' },
  { name: 'Thisuni', photo: '/assets/faci/thisuni.webp' },
];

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

/** The Facis: the current Executive Board, in the owner's order, and the elect one, as on lb-27-28.1azy.ink. */
export const FACIS: { title: string; copy: string; people: (Person & { role: string })[] }[] = [
  {
    title: 'The Facis',
    copy: 'The Executive Board, your facilitators at LeadCS 13.0.',
    people: [
      { name: 'Minangi', role: 'LCP', photo: '/assets/faci/minangi.webp' },
      { name: 'Sanuthmi', role: 'iGV IR & M', photo: '/assets/faci/sanuthmi.webp' },
      { name: 'Ishan', role: 'iGV B2B & CXP', photo: '/assets/faci/ishan.webp' },
      { name: 'Ravinesh', role: 'oGV PS', photo: '/assets/faci/ravinesh.webp' },
      { name: 'Kithmini', role: 'oGV B2C', photo: '/assets/faci/kithmini.webp' },
      { name: 'Poojanee', role: 'iGT IR & M', photo: '/assets/faci/poojanee.webp' },
      { name: 'Oshadi', role: 'iGT B2B & CXP', photo: '/assets/faci/oshadi.webp' },
      { name: 'Dinithi', role: 'oGTe', photo: '/assets/faci/dinithi.webp' },
      { name: 'Imindu', role: 'oGTa', photo: '/assets/faci/imindu.webp' },
      { name: 'Savithmi', role: 'EM', photo: '/assets/faci/savithmi.webp' },
      { name: 'Shinthurie', role: 'FnL', photo: '/assets/faci/shinthurie.webp' },
      { name: 'Dishan', role: 'PR & IM', photo: '/assets/faci/dishan.webp' },
      { name: 'Deveen', role: 'MKT', photo: '/assets/faci/deveen.webp' },
      { name: 'Hiran', role: 'TM', photo: '/assets/faci/hiran.webp' },
      { name: 'Thisuni', role: 'BD', photo: '/assets/faci/thisuni.webp' },
    ],
  },
  {
    title: 'The Elect Board',
    copy: 'Next in line to lead AIESEC in CS, and facilitators at LeadCS 13.0 too.',
    people: [
      { name: 'Deveen', role: 'LCP', photo: '/assets/faci/deveen.webp' },
      { name: 'Jalal', role: 'iGV IR & M', photo: '/assets/faci/jalal.webp' },
      { name: 'Aamilah', role: 'iGV B2B', photo: '/assets/faci/aamilah.webp' },
      { name: 'Chanul', role: 'iGV CXP', photo: '/assets/faci/chanul.webp' },
      { name: 'Sayuri', role: 'oGV PS', photo: '/assets/faci/sayuri.webp' },
      { name: 'Ralph', role: 'oGV B2C', photo: '/assets/faci/ralph.webp' },
      { name: 'Dulagi', role: 'iGT IR & M', photo: '/assets/faci/dulagi.webp' },
      { name: 'Praveen', role: 'iGT B2B & CXP', photo: '/assets/faci/praveen.webp' },
      { name: 'Aaqilah', role: 'oGTa', photo: '/assets/faci/aaqilah.webp' },
      { name: 'Tharushi', role: 'oGTe', photo: '/assets/faci/tharushi.webp' },
      { name: 'Sasindi', role: 'EM', photo: '/assets/faci/sasindi.webp' },
      { name: 'Thisuka', role: 'BD', photo: '/assets/faci/thisuka.webp' },
      { name: 'Vidath', role: 'FnL', photo: '/assets/faci/vidath.webp' },
      { name: 'Kavindu', role: 'TM', photo: '/assets/faci/kavindu.webp' },
      { name: 'Hasandi', role: 'MKT', photo: '/assets/faci/hasandi.webp' },
      { name: 'Raj', role: 'PR & IM', photo: '/assets/faci/raj.webp' },
    ],
  },
];

export type MerchItem = {
  name: string;
  /** The garment in assets/models/merch.bin; its print is assets/merch/<model>.webp. */
  model: 'tee' | 'hoodie' | 'tote' | 'cap';
  note: string;
  /** [front, back], cut out on a transparent background, 880 x 1040. */
  images: [string, string];
  /** Said under its shadow while the merch is still a secret. */
  teaser: string;
  /** Empty: one size. */
  sizes: string[];
  /** In rupees. Without one the shop says that the price is coming. */
  price?: number;
};

/** What the light behind the linen gives away. Made from the front picture. */
export const shadowOf = (m: MerchItem) => `/assets/merch/${m.model}-shadow.webp`;
export const rupees = (n: number) => `Rs. ${n.toLocaleString('en-LK')}`;
export const priceOf = (m: MerchItem) => (m.price ? rupees(m.price) : 'Price coming soon');
/** PLACEHOLDER: the usual sizes, until the supplier's are known. */
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** PLACEHOLDER designs, printed on stock garments. Swap the pictures in public/assets/merch for the real ones. */
export const MERCH: MerchItem[] = [
  { name: 'Prophecy Tee', model: 'tee', note: 'T-shirt', images: ['/assets/merch/tee-front.webp', '/assets/merch/tee-back.webp'], sizes: SIZES, teaser: 'For the games.' },
  { name: 'Dune Hoodie', model: 'hoodie', note: 'Hoodie', images: ['/assets/merch/hoodie-front.webp', '/assets/merch/hoodie-back.webp'], sizes: SIZES, teaser: 'For the long nights.' },
  { name: 'Cartouche Tote', model: 'tote', note: 'Tote bag', images: ['/assets/merch/tote-front.webp', '/assets/merch/tote-back.webp'], sizes: [], teaser: 'For everything you bring back.' },
  { name: 'Sun Disk Cap', model: 'cap', note: 'Cap', images: ['/assets/merch/cap-front.webp', '/assets/merch/cap-back.webp'], sizes: [], teaser: 'For the sun.' },
];

/* ---------- Intro (Enter gate, night desert prologue, then a "<presenter> presents" page before the hero) ---------- */
export const INTRO = {
  /** Shown on its own page after the night desert: "<presenter> presents", and at the foot of the gate. */
  presenter: 'AIESEC in University of Moratuwa',
  /** Told one after another as the visitor walks the painted corridor. Short: they stand there in hieroglyphs first and turn into English. */
  narration: [
    'Many hands built this.',
    'Not one worked alone.',
    'One crown waits inside.',
  ],
};

/** What is waiting at the conference, on the second kiosk by the river. Three short lines. */
export const HIGHLIGHTS = ['Sessions', 'OBT games', 'Theme party'];

/** The two days. Fill in `sessions` when the agenda is announced: each day is then listed beside its kiosk by the river. */
export const AGENDA: { day: string; date: string; sessions: { time: string; title: string }[] }[] = [
  { day: 'Day 1', date: 'Feb 13', sessions: [] },
  { day: 'Day 2', date: 'Feb 14', sessions: [] },
];

export type Partner = { name: string; /** The logo in its own colours, best on a transparent background. Without one the name is carved. */ logo?: string; url?: string };
/** One stone each on the partners' wall. While this is empty, PARTNER_SLOTS free stones hang there. */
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
    a: 'Three essentials: swimwear, clothes you can move freely in for the OBT games, and an outfit for the theme party. Come ready to get active by day and dress up by night.',
  },
  {
    q: 'How do merch pre‑orders work?',
    a: 'Pre-orders are not open yet. When they open, you will pick your pieces and sizes in a form, and the Organizing Committee will confirm payment and pickup with you before the conference.',
  },
  {
    q: 'Are accommodation and transport arranged?',
    a: 'Yes, both are taken care of. Accommodation comes with your registration, and transport is organized for all delegates for a small additional fee.',
  },
  {
    q: 'Who do I contact with questions?',
    a: 'Ask Methmi or Aaqilah, our Vice Presidents for Delegate Experience. Their numbers and emails are just below.',
  },
];
