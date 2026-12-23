/* ==========================================================================
   Gallery: past-conference photo archive (/gallery).

   HOW TO ADD REAL PHOTOS
   1. Put the images in public/assets/gallery/ (e.g. 1600px on the long edge,
      WebP/JPEG, ~200-400 KB each). Any public URL works too.
   2. Replace the placeholder rows below with one row per photo:
        { src: '/assets/gallery/obt-raft-race.webp', width: 1600, height: 1067,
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
  /** Optional tiny preview image (blurred while the full photo loads). */
  thumb?: string;
  /** Optional colour shown behind the photo while it loads. */
  tone?: string;
};

/** Photos shown at first, and added by each "Load more". */
export const GALLERY_PAGE_SIZE = 24;

/** PLACEHOLDER: 96 generated placeholder tiles. Replace with real photos (see above). */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 01 (Sessions)', caption: 'Placeholder 01', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 02 (Moments)', caption: 'Placeholder 02', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 03 (OBT)', caption: 'Placeholder 03', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 04 (Theme Party)', caption: 'Placeholder 04', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 05 (Sessions)', caption: 'Placeholder 05', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 06 (OBT)', caption: 'Placeholder 06', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/moments-4.svg', width: 800, height: 1200, category: 'moments', alt: 'Placeholder photo 07 (Moments)', caption: 'Placeholder 07', edition: 'LeadCS 12.0', tone: '#c9a877' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 08 (Theme Party)', caption: 'Placeholder 08', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/moments-3.svg', width: 900, height: 900, category: 'moments', alt: 'Placeholder photo 09 (Moments)', caption: 'Placeholder 09', edition: 'LeadCS 12.0', tone: '#f3c474' },
  { src: '/assets/placeholders/gallery/obt-4.svg', width: 800, height: 1200, category: 'obt', alt: 'Placeholder photo 10 (OBT)', caption: 'Placeholder 10', edition: 'LeadCS 12.0', tone: '#b5793a' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 11 (Theme Party)', caption: 'Placeholder 11', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 12 (Sessions)', caption: 'Placeholder 12', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/obt-4.svg', width: 800, height: 1200, category: 'obt', alt: 'Placeholder photo 13 (OBT)', caption: 'Placeholder 13', edition: 'LeadCS 12.0', tone: '#b5793a' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 14 (Moments)', caption: 'Placeholder 14', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 15 (Theme Party)', caption: 'Placeholder 15', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 16 (Sessions)', caption: 'Placeholder 16', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 17 (OBT)', caption: 'Placeholder 17', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 18 (Theme Party)', caption: 'Placeholder 18', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 19 (Sessions)', caption: 'Placeholder 19', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 20 (OBT)', caption: 'Placeholder 20', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 21 (Moments)', caption: 'Placeholder 21', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 22 (Theme Party)', caption: 'Placeholder 22', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 23 (Sessions)', caption: 'Placeholder 23', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 24 (Moments)', caption: 'Placeholder 24', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 25 (Theme Party)', caption: 'Placeholder 25', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 26 (Sessions)', caption: 'Placeholder 26', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 27 (OBT)', caption: 'Placeholder 27', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 28 (Moments)', caption: 'Placeholder 28', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 29 (Theme Party)', caption: 'Placeholder 29', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 30 (Sessions)', caption: 'Placeholder 30', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 31 (Moments)', caption: 'Placeholder 31', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 32 (OBT)', caption: 'Placeholder 32', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 33 (Sessions)', caption: 'Placeholder 33', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/obt-2.svg', width: 800, height: 1000, category: 'obt', alt: 'Placeholder photo 34 (OBT)', caption: 'Placeholder 34', edition: 'LeadCS 12.0', tone: '#c08a4a' },
  { src: '/assets/placeholders/gallery/moments-3.svg', width: 900, height: 900, category: 'moments', alt: 'Placeholder photo 35 (Moments)', caption: 'Placeholder 35', edition: 'LeadCS 12.0', tone: '#f3c474' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 36 (Theme Party)', caption: 'Placeholder 36', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 37 (Sessions)', caption: 'Placeholder 37', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/moments-3.svg', width: 900, height: 900, category: 'moments', alt: 'Placeholder photo 38 (Moments)', caption: 'Placeholder 38', edition: 'LeadCS 12.0', tone: '#f3c474' },
  { src: '/assets/placeholders/gallery/obt-4.svg', width: 800, height: 1200, category: 'obt', alt: 'Placeholder photo 39 (OBT)', caption: 'Placeholder 39', edition: 'LeadCS 12.0', tone: '#b5793a' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 40 (Theme Party)', caption: 'Placeholder 40', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 41 (OBT)', caption: 'Placeholder 41', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/moments-4.svg', width: 800, height: 1200, category: 'moments', alt: 'Placeholder photo 42 (Moments)', caption: 'Placeholder 42', edition: 'LeadCS 12.0', tone: '#c9a877' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 43 (Theme Party)', caption: 'Placeholder 43', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 44 (Sessions)', caption: 'Placeholder 44', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/moments-4.svg', width: 800, height: 1200, category: 'moments', alt: 'Placeholder photo 45 (Moments)', caption: 'Placeholder 45', edition: 'LeadCS 12.0', tone: '#c9a877' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 46 (OBT)', caption: 'Placeholder 46', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 47 (Theme Party)', caption: 'Placeholder 47', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 48 (Sessions)', caption: 'Placeholder 48', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 49 (Moments)', caption: 'Placeholder 49', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 50 (Theme Party)', caption: 'Placeholder 50', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 51 (Sessions)', caption: 'Placeholder 51', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 52 (Moments)', caption: 'Placeholder 52', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 53 (OBT)', caption: 'Placeholder 53', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 54 (Theme Party)', caption: 'Placeholder 54', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 55 (Sessions)', caption: 'Placeholder 55', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 56 (OBT)', caption: 'Placeholder 56', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 57 (Theme Party)', caption: 'Placeholder 57', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 58 (Sessions)', caption: 'Placeholder 58', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 59 (Moments)', caption: 'Placeholder 59', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/obt-2.svg', width: 800, height: 1000, category: 'obt', alt: 'Placeholder photo 60 (OBT)', caption: 'Placeholder 60', edition: 'LeadCS 12.0', tone: '#c08a4a' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 61 (Theme Party)', caption: 'Placeholder 61', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 62 (Sessions)', caption: 'Placeholder 62', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/obt-2.svg', width: 800, height: 1000, category: 'obt', alt: 'Placeholder photo 63 (OBT)', caption: 'Placeholder 63', edition: 'LeadCS 12.0', tone: '#c08a4a' },
  { src: '/assets/placeholders/gallery/moments-3.svg', width: 900, height: 900, category: 'moments', alt: 'Placeholder photo 64 (Moments)', caption: 'Placeholder 64', edition: 'LeadCS 12.0', tone: '#f3c474' },
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 65 (Sessions)', caption: 'Placeholder 65', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 66 (Moments)', caption: 'Placeholder 66', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 67 (OBT)', caption: 'Placeholder 67', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 68 (Theme Party)', caption: 'Placeholder 68', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 69 (Sessions)', caption: 'Placeholder 69', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 70 (OBT)', caption: 'Placeholder 70', edition: 'LeadCS 12.0', tone: '#e3b46c' },
  { src: '/assets/placeholders/gallery/moments-4.svg', width: 800, height: 1200, category: 'moments', alt: 'Placeholder photo 71 (Moments)', caption: 'Placeholder 71', edition: 'LeadCS 12.0', tone: '#c9a877' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 72 (Theme Party)', caption: 'Placeholder 72', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/moments-3.svg', width: 900, height: 900, category: 'moments', alt: 'Placeholder photo 73 (Moments)', caption: 'Placeholder 73', edition: 'LeadCS 12.0', tone: '#f3c474' },
  { src: '/assets/placeholders/gallery/obt-4.svg', width: 800, height: 1200, category: 'obt', alt: 'Placeholder photo 74 (OBT)', caption: 'Placeholder 74', edition: 'LeadCS 12.0', tone: '#b5793a' },
  { src: '/assets/placeholders/gallery/theme-party-1.svg', width: 1200, height: 800, category: 'theme-party', alt: 'Placeholder photo 75 (Theme Party)', caption: 'Placeholder 75', edition: 'LeadCS 12.0', tone: '#6b2a14' },
  { src: '/assets/placeholders/gallery/sessions-2.svg', width: 800, height: 1000, category: 'sessions', alt: 'Placeholder photo 76 (Sessions)', caption: 'Placeholder 76', edition: 'LeadCS 12.0', tone: '#6b5a3a' },
  { src: '/assets/placeholders/gallery/obt-4.svg', width: 800, height: 1200, category: 'obt', alt: 'Placeholder photo 77 (OBT)', caption: 'Placeholder 77', edition: 'LeadCS 12.0', tone: '#b5793a' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 78 (Moments)', caption: 'Placeholder 78', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 79 (Theme Party)', caption: 'Placeholder 79', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 80 (Sessions)', caption: 'Placeholder 80', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 81 (OBT)', caption: 'Placeholder 81', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/theme-party-2.svg', width: 800, height: 1000, category: 'theme-party', alt: 'Placeholder photo 82 (Theme Party)', caption: 'Placeholder 82', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/sessions-3.svg', width: 900, height: 900, category: 'sessions', alt: 'Placeholder photo 83 (Sessions)', caption: 'Placeholder 83', edition: 'LeadCS 12.0', tone: '#a8722e' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 84 (OBT)', caption: 'Placeholder 84', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 85 (Moments)', caption: 'Placeholder 85', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 86 (Theme Party)', caption: 'Placeholder 86', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 87 (Sessions)', caption: 'Placeholder 87', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/moments-1.svg', width: 1200, height: 800, category: 'moments', alt: 'Placeholder photo 88 (Moments)', caption: 'Placeholder 88', edition: 'LeadCS 12.0', tone: '#e5d2ad' },
  { src: '/assets/placeholders/gallery/theme-party-3.svg', width: 900, height: 900, category: 'theme-party', alt: 'Placeholder photo 89 (Theme Party)', caption: 'Placeholder 89', edition: 'LeadCS 12.0', tone: '#b63b24' },
  { src: '/assets/placeholders/gallery/sessions-4.svg', width: 800, height: 1200, category: 'sessions', alt: 'Placeholder photo 90 (Sessions)', caption: 'Placeholder 90', edition: 'LeadCS 12.0', tone: '#8c5214' },
  { src: '/assets/placeholders/gallery/obt-1.svg', width: 1200, height: 800, category: 'obt', alt: 'Placeholder photo 91 (OBT)', caption: 'Placeholder 91', edition: 'LeadCS 12.0', tone: '#d29a52' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 92 (Moments)', caption: 'Placeholder 92', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/theme-party-4.svg', width: 800, height: 1200, category: 'theme-party', alt: 'Placeholder photo 93 (Theme Party)', caption: 'Placeholder 93', edition: 'LeadCS 12.0', tone: '#c85a24' },
  { src: '/assets/placeholders/gallery/sessions-1.svg', width: 1200, height: 800, category: 'sessions', alt: 'Placeholder photo 94 (Sessions)', caption: 'Placeholder 94', edition: 'LeadCS 12.0', tone: '#7a4a1e' },
  { src: '/assets/placeholders/gallery/moments-2.svg', width: 800, height: 1000, category: 'moments', alt: 'Placeholder photo 95 (Moments)', caption: 'Placeholder 95', edition: 'LeadCS 12.0', tone: '#d4b483' },
  { src: '/assets/placeholders/gallery/obt-3.svg', width: 900, height: 900, category: 'obt', alt: 'Placeholder photo 96 (OBT)', caption: 'Placeholder 96', edition: 'LeadCS 12.0', tone: '#e3b46c' },
];
