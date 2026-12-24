/* ==========================================================================
   Gallery: past-conference photo archive (/gallery).

   HOW TO ADD REAL PHOTOS
   1. Put the images in public/assets/leadcs-12/ (e.g. 1600px on the long edge,
      WebP/JPEG, ~200-400 KB each). Any public URL works too.
   2. Add one row per photo to the list below:
        { src: '/assets/leadcs-12/obt-raft-race.webp', width: 1600, height: 1067,
          category: 'obt', alt: 'Delegates paddling a raft together during OBT',
          caption: 'Raft race', edition: 'LeadCS 12.0' },
      - width/height: the image's real pixel size (only the ratio matters). They
        reserve space so the grid never jumps while photos load.
      - category: one of the GALLERY_CATEGORIES ids below. Add a new category by
        adding it to that list; the filter tabs are built from it.
      - alt: describe the photo for screen-reader users (required).
      - thumb (optional): a tiny (~32px wide) version, shown blurred while the full
        photo loads. Without it, the tile shows `tone` (or a sand colour) + a shimmer.
   Order in this list = order on the page. The page shows GALLERY_PAGE_SIZE photos
   and a "Load more" button for the rest.
   ========================================================================== */

export const GALLERY_CATEGORIES = [
  { id: 'sessions', label: 'Sessions' },
  { id: 'obt', label: 'OBT' },
  { id: 'theme-party', label: 'Theme Party' },
  { id: 'moments', label: 'Moments' },
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]['id'];

export type GalleryPhoto = {
  src: string;
  width: number;
  height: number;
  category: GalleryCategory;
  alt: string;
  caption?: string;
  /** e.g. 'LeadCS 12.0' */
  edition?: string;
  /** Shown instead of the category's name. */
  label?: string;
  /** Smaller copy for the wall; the full photo opens in the viewer. */
  wall?: string;
  /** Optional tiny preview image (blurred while the full photo loads). */
  thumb?: string;
  /** Optional colour shown behind the photo while it loads. */
  tone?: string;
};

/** Photos shown at first, and added by each "Load more". */
export const GALLERY_PAGE_SIZE = 24;

/** LeadCS 12.0. The homepage slideshow and mosaic pick from this list by file name (see SHOWCASE below). */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { src: '/assets/leadcs-12/opening-stage.webp', width: 1920, height: 1146, category: 'moments', alt: 'A host with a microphone on stage in front of the LEAD CS 12.0 screen', caption: 'Opening Ceremony', edition: 'LeadCS 12.0', tone: '#8a7350' },
  { src: '/assets/leadcs-12/sessions-qa.webp', width: 1920, height: 1146, category: 'sessions', alt: 'A delegate standing with a microphone among the seated crowd during a session', caption: 'Voices of Leadership', edition: 'LeadCS 12.0', tone: '#5b5560' },
  { src: '/assets/leadcs-12/obt-formation.webp', width: 1920, height: 1146, category: 'obt', alt: 'Delegates seen from above, standing on the beach in the shape of the word LEAD', caption: 'Built Together', edition: 'LeadCS 12.0', tone: '#d3a878' },
  { src: '/assets/leadcs-12/party-dance.webp', width: 1920, height: 1146, category: 'theme-party', alt: 'Two delegates dancing in the middle of the hall while everyone watches', caption: 'Theme Party', edition: 'LeadCS 12.0', tone: '#9a836a' },
  { src: '/assets/leadcs-12/party-closing.webp', width: 1280, height: 854, category: 'moments', alt: 'Delegates with their arms around each other in one large circle', caption: 'Closing Circle', edition: 'LeadCS 12.0', tone: '#a99a94' },
  { src: '/assets/leadcs-12/obt-blindfold.webp', width: 898, height: 1280, category: 'obt', alt: 'A blindfolded delegate crawling under a rope course on the sand', caption: 'Trust the Rope', edition: 'LeadCS 12.0', tone: '#a8967c' },
  { src: '/assets/leadcs-12/opening-marquee.webp', width: 1280, height: 764, category: 'moments', alt: 'Large LEAD CS letters lit up and wrapped in flowers', caption: 'LeadCS 12.0', edition: 'LeadCS 12.0', tone: '#8d755a' },
  { src: '/assets/leadcs-12/party-gallery.webp', width: 1280, height: 764, category: 'moments', alt: 'Friends posing together beside an arch of fairy lights', caption: 'Memory Walk', edition: 'LeadCS 12.0', tone: '#7a5a48' },
  { src: '/assets/leadcs-12/party-night.webp', width: 898, height: 1280, category: 'theme-party', alt: 'Delegates in evening wear laughing together on the dance floor', caption: 'After Dark', edition: 'LeadCS 12.0', tone: '#8a7766' },
  { src: '/assets/leadcs-12/obt-ski-race.webp', width: 1280, height: 764, category: 'obt', alt: 'Teams racing across the beach on shared wooden skis', caption: 'Moving as One', edition: 'LeadCS 12.0', tone: '#b39c80' },
  { src: '/assets/leadcs-12/sessions-huddle.webp', width: 1280, height: 764, category: 'sessions', alt: 'A small group sitting in a circle on the floor, deep in discussion', caption: 'Team Huddle', edition: 'LeadCS 12.0', tone: '#9b8470' },
  { src: '/assets/leadcs-12/sessions-breakout.webp', width: 1280, height: 764, category: 'sessions', alt: 'Breakout groups sitting in circles in a room lined with bookshelves', caption: 'Breakout Circles', edition: 'LeadCS 12.0', tone: '#b89a55' },
  { src: '/assets/leadcs-12/opening-capture.webp', width: 1280, height: 764, category: 'moments', alt: 'A delegate filming the opening on a phone', caption: 'First Moments', edition: 'LeadCS 12.0', tone: '#4a3020' },
];

export type ShowcaseChapter = {
  /** File name in public/assets/leadcs-12, without .webp. It must also be in GALLERY_PHOTOS. */
  photo: string;
  title: string;
  line: string;
  /** Decorative hieroglyph beside the title. */
  glyph: string;
  /** CSS object-position: what to keep in view when the photo is cropped (mostly on phones). */
  focus?: string;
};

/** Homepage slideshow, in order: one photo for each part of the event. */
export const SHOWCASE: ShowcaseChapter[] = [
  { photo: 'opening-stage', title: 'Opening', line: 'The gates open.', glyph: '𓆣', focus: '48% 50%' },
  { photo: 'sessions-qa', title: 'Sessions', line: 'Every voice gets the floor.', glyph: '𓂀', focus: '44% 50%' },
  { photo: 'obt-formation', title: 'OBT', line: 'It took all of us to spell it.', glyph: '𓌂', focus: '47% 60%' },
  { photo: 'party-dance', title: 'Theme Party', line: 'When the sun goes down, the kingdom celebrates.', glyph: '𓇳', focus: '45% 50%' },
  { photo: 'party-closing', title: 'Closing Circle', line: 'Nobody leaves alone.', glyph: '𓋹', focus: '52% 60%' },
];

export type TempleChamber = {
  title: string;
  line: string;
  /** File names in public/assets/leadcs-12 (without .webp). Up to 3 walls per chamber; 1 photo centers a grand frame. */
  photos: string[];
};

/** 3D temple walkthrough chambers on the homepage. */
export const TEMPLE_CHAMBERS: TempleChamber[] = [
  { title: 'Opening', line: 'The gates open.', photos: ['opening-stage', 'opening-marquee', 'opening-capture'] },
  { title: 'Sessions', line: 'Every voice gets the floor.', photos: ['sessions-qa', 'sessions-huddle', 'sessions-breakout'] },
  { title: 'OBT', line: 'It took all of us to spell it.', photos: ['obt-formation', 'obt-ski-race', 'obt-blindfold'] },
  { title: 'Theme Party', line: 'When the sun goes down, the kingdom celebrates.', photos: ['party-dance', 'party-gallery', 'party-night'] },
  { title: 'Closing Circle', line: 'Nobody leaves alone.', photos: ['party-closing'] },
];

/** Homepage mosaic under the slideshow. The two portrait photos fill a tall space each. */
export const SHOWCASE_MOSAIC = [
  'obt-blindfold',
  'opening-marquee',
  'obt-ski-race',
  'party-night',
  'party-gallery',
  'sessions-huddle',
  'sessions-breakout',
  'opening-capture',
];

/** Index in GALLERY_PHOTOS of a photo, by file name. */
export const photoIndex = (name: string) => GALLERY_PHOTOS.findIndex((p) => p.src.endsWith(`/${name}.webp`));

/* The rest of LeadCS 12.0: 150 photos in the order they were taken. public/gallery holds each one twice,
   full/001.avif (opened) and thumb/001.webp (on the wall). */
const ARCHIVE_COUNT = 150;
/** Each part of the event, with the number of its first photo. */
const ARCHIVE_PARTS: { label: string; category: GalleryCategory; from: number }[] = [
  { label: 'Arrival', category: 'moments', from: 1 },
  { label: 'Opening', category: 'moments', from: 23 },
  { label: 'Sessions', category: 'sessions', from: 44 },
  { label: 'The beach', category: 'obt', from: 66 },
  { label: 'Theme party', category: 'theme-party', from: 88 },
  { label: 'Day two', category: 'moments', from: 110 },
  { label: 'Closing', category: 'moments', from: 131 },
];
const ARCHIVE_PORTRAIT = new Set([74, 88, 94, 106, 107, 108, 137, 138]);
/** Already in GALLERY_PHOTOS, with a caption. */
const ARCHIVE_TWICE = new Set([72, 81]);

export const ARCHIVE_PHOTOS: GalleryPhoto[] = Array.from({ length: ARCHIVE_COUNT }, (_, i) => i + 1)
  .filter((n) => !ARCHIVE_TWICE.has(n))
  .map((n) => {
    const part = ARCHIVE_PARTS.filter((p) => p.from <= n).pop()!;
    const file = String(n).padStart(3, '0');
    const tall = ARCHIVE_PORTRAIT.has(n);
    return {
      src: `/gallery/full/${file}.avif`,
      wall: `/gallery/thumb/${file}.webp`,
      width: tall ? 853 : 1280,
      height: tall ? 1280 : 854,
      category: part.category,
      label: part.label,
      alt: `LeadCS 12.0, ${part.label.toLowerCase()}: photo ${n - part.from + 1}`,
      edition: 'LeadCS 12.0',
      tone: '#8a7350',
    };
  });

/** Everything on /gallery. */
export const ALL_GALLERY_PHOTOS: GalleryPhoto[] = [...GALLERY_PHOTOS, ...ARCHIVE_PHOTOS];
