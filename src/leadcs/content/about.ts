/* ==========================================================================
   About page (/about): intro copy and signature events.
   SCHEDULE below is not shown on the site any more (components/about/Schedule.tsx is unused); kept for later.
   Everything here is plain data: edit the text, reorder items, add or remove
   entries. Components read it as-is.
   Items marked PLACEHOLDER need the owner's real content.
   ========================================================================== */

export const ABOUT_INTRO = {
  eyebrow: 'What is LeadCS?',
  title: 'Where leaders are forged, together',
  /** Short lead paragraph under the title. */
  lead:
    'LeadCS is the leadership conference of AIESEC in University of Moratuwa: two days where a new generation discovers that leadership is not about occupying a throne. It is about earning trust, taking responsibility, and rising together.',
  /** Longer body copy, one string per paragraph. PLACEHOLDER: review and expand with the real story. */
  body: [
    'Built around the story of Ancient Egypt, LeadCS 13.0 asks a simple question: what does it take for many hands to raise something that outlasts them? Through sessions, outbound challenges and long nights spent together, delegates find their own answer.',
    'Now in its thirteenth edition, LeadCS carries forward the AIESEC in University of Moratuwa tradition of developing young leaders who are self-aware, solution-oriented, world citizens and able to empower others.',
  ],
  /** Key facts strip. */
  facts: [
    { value: '13.0', label: 'Edition' },
    { value: '02 Days', label: 'Duration' },
    { value: 'Feb 13 & 14', label: 'Dates' },
    { value: 'TBA', label: 'Venue' },
  ],
  /** Background art for the hero. */
  heroImage: '/assets/hero-egypt-watercolor.webp',
  /** Wall painting that emerges from the dark beside the title: the winged goddess Maat. */
  heroMural: '/assets/tomb/mural_566408.webp',
  /** Photo hung beside the "legacy" text. */
  legacyPhoto: {
    src: '/assets/leadcs-12/obt-formation.webp',
    alt: 'LeadCS 12.0 delegates seen from above, standing on the beach in the shape of the word LEAD',
    caption: 'LeadCS 12.0, written on the shore',
  },
};

export type SignatureEvent = {
  id: string;
  title: string;
  /** Small label above the title, e.g. 'Day 01 · Afternoon'. */
  when: string;
  summary: string;
  /** Up to 3 short bullet points. */
  highlights: string[];
  /** Photo for the card (LeadCS 12.0). */
  image: string;
  /** CSS object-position for the image crop. */
  imagePosition?: string;
  /** Optional second photo, hung over the corner of the feature card. */
  inset?: string;
  /** Decorative hieroglyph shown on the card. */
  glyph: string;
};

/** Signature experiences, in display order. The first one is shown as the large feature card. */
export const SIGNATURE_EVENTS: SignatureEvent[] = [
  {
    id: 'sessions',
    title: 'Conference Sessions',
    when: 'Both days · Main plenary & breakout halls',
    summary:
      'Keynotes, panels and hands-on workshops that turn big ideas about leadership into tools you can use the week you get home.',
    highlights: ['Keynotes & panel discussions', 'Workshops and case rooms', 'Reflection with your faci group'],
    image: '/assets/leadcs-12/sessions-qa.webp',
    imagePosition: '44% 50%',
    inset: '/assets/leadcs-12/sessions-huddle.webp',
    glyph: '𓂀',
  },
  {
    id: 'obt',
    title: 'OBT · Outward Bound Training',
    when: 'Day 01 · Outbound grounds',
    summary:
      'Team trials under the open sky. Challenges that can only be won by moving as one, and that show you how you lead when it counts.',
    highlights: ['Team challenges and trials', 'Come in clothes you can move in', 'No experience needed'],
    image: '/assets/leadcs-12/obt-ski-race.webp',
    imagePosition: '62% 50%',
    glyph: '𓌂',
  },
  {
    id: 'theme-party',
    title: 'Theme Party',
    when: 'Day 01 · Night',
    summary: 'When the sun goes down, the kingdom celebrates. Dress for the theme and dance under the stars with every delegate.',
    highlights: ['Dress-to-theme night', 'Music, dinner and celebration', 'Bring your best outfit'],
    image: '/assets/leadcs-12/party-night.webp',
    imagePosition: '50% 60%',
    glyph: '𓇳',
  },
  {
    id: 'opening',
    title: 'Opening Ceremony',
    when: 'Day 01 · Morning',
    summary: 'The gates open. Meet your fellow delegates, your facilitators and the story that frames the next two days.',
    highlights: ['Welcome and check-in', 'Meet your faci group'],
    image: '/assets/leadcs-12/opening-stage.webp',
    imagePosition: '46% 50%',
    glyph: '𓆣',
  },
  {
    id: 'closing',
    title: 'Closing Circle',
    when: 'Day 02 · Afternoon',
    summary: 'One last gathering to look back on what was built, celebrate each other and carry the journey home.',
    highlights: ['Reflection and recognition', 'Farewell to the 13.0 family'],
    image: '/assets/leadcs-12/party-closing.webp',
    imagePosition: '50% 60%',
    glyph: '𓋹',
  },
];

export type ScheduleItem = { time: string; title: string; detail?: string; /** Links to a SIGNATURE_EVENTS id. */ event?: string };
export type ScheduleDay = { id: string; label: string; date: string; theme: string; items: ScheduleItem[] };

/** PLACEHOLDER rough agenda: times and order are indicative and should be confirmed by the OC. */
export const SCHEDULE_NOTE = 'A rough outline to help you plan. Exact times will be shared with registered delegates.';

export const SCHEDULE: ScheduleDay[] = [
  {
    id: 'day-1',
    label: 'Day 01',
    date: 'February 13',
    theme: 'The Gathering',
    items: [
      { time: '8:00 AM', title: 'Check-in & welcome', detail: 'Collect your delegate kit and settle in.' },
      { time: 'Morning', title: 'Opening Ceremony', event: 'opening' },
      { time: 'Late morning', title: 'Conference Sessions', detail: 'Opening keynote and first sessions.', event: 'sessions' },
      { time: 'Midday', title: 'Lunch' },
      { time: 'Afternoon', title: 'OBT · Outward Bound Training', detail: 'Team trials on the outbound grounds.', event: 'obt' },
      { time: 'Evening', title: 'Dinner' },
      { time: 'Night', title: 'Theme Party', detail: 'Dress for the theme.', event: 'theme-party' },
    ],
  },
  {
    id: 'day-2',
    label: 'Day 02',
    date: 'February 14',
    theme: 'The Ascent',
    items: [
      { time: 'Morning', title: 'Breakfast' },
      { time: 'Morning', title: 'Conference Sessions', detail: 'Keynotes, panels and workshops.', event: 'sessions' },
      { time: 'Midday', title: 'Lunch' },
      { time: 'Afternoon', title: 'Workshops & case rooms', detail: 'Breakout halls.' },
      { time: 'Late afternoon', title: 'Closing Circle', event: 'closing' },
    ],
  },
];
