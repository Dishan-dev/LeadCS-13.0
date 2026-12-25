/* ==========================================================================
   The LeadCS 12.0 gallery: 150 photos, in the order they were taken.
   Files in public/gallery: full/001.avif (opened photo), thumb/001.webp (walls and
   grid, without the sponsor strip), tiles.webp (all of them, small, in one picture)
   and photos.json (each photo's shape, and how they make up the golden queen).
   ========================================================================== */

import type { Texture } from 'three';
import { loadPicture } from './lib/picture';

export const PHOTO_COUNT = 150;

export type Chapter = { label: string; /** Number of its first photo (counting from 1). */ from: number };

export const CHAPTERS: Chapter[] = [
  { label: 'Arrival', from: 1 },
  { label: 'Opening', from: 23 },
  { label: 'Sessions', from: 44 },
  { label: 'OBT games', from: 66 },
  { label: 'Theme party', from: 88 },
  { label: 'Day two', from: 110 },
  { label: 'Closing', from: 131 },
];

/** The ones that hang in the photo hall on the home page, three at every stop: the large one first. All are landscape. */
export const HALL: { label: string; note?: string; photos: [number, number, number] }[] = [
  { label: 'Arrival', photos: [16, 1, 9] },
  { label: 'Opening', photos: [27, 33, 42] },
  { label: 'Sessions', photos: [45, 56, 63] },
  { label: 'OBT games', photos: [69, 80, 75] },
  { label: 'One team', note: 'OBT games, LeadCS 12.0', photos: [81, 76, 74] },
  { label: 'Theme party', photos: [93, 101, 104] },
  { label: 'Closing', photos: [136, 140, 149] },
];

const num = (n: number) => String(n).padStart(3, '0');
export const fullSrc = (n: number) => `/gallery/full/${num(n)}.avif`;
export const thumbSrc = (n: number) => `/gallery/thumb/${num(n)}.webp`;

export const chapterOf = (n: number) => CHAPTERS.filter((c) => c.from <= n).pop() ?? CHAPTERS[0];
export const lastOf = (c: Chapter) => (CHAPTERS[CHAPTERS.indexOf(c) + 1]?.from ?? PHOTO_COUNT + 1) - 1;

export type GalleryData = {
  /** Size of one tile on the queen, as a share of her height. */
  cell: [number, number];
  cols: number;
  rows: number;
  /** width / height without the sponsor strip, and how bright it is */
  photos: [number, number][];
  /** Every tile of the queen: photo number, x, y, z, her colour there, and 1 for the one that flies to the wall. */
  queen: [number, number, number, number, string, 0 | 1][];
};

let data: Promise<GalleryData> | null = null;
export const loadGallery = () =>
  (data ??= fetch('/gallery/photos.json').then((r) => {
    if (!r.ok) throw new Error(`photos.json: ${r.status}`);
    return r.json() as Promise<GalleryData>;
  }).catch((e) => {
    data = null; // ask again next time
    throw e;
  }));

/** All the photos, small, in one picture: asked for together with the 3D itself, so that neither waits for the other. */
type Tiles = Pick<Texture, 'image' | 'flipY' | 'needsUpdate'>;
let tiles: Promise<Tiles> | null = null;
export const TILES = '/gallery/tiles-small.webp';
export function askTiles() {
  const t = {} as Tiles;
  tiles = loadPicture(t as Texture, TILES, { flip: false }).then(() => t);
  tiles.catch(() => {}); // whoever takes them asks again
}
/** Only one can have them: the 3D gives a picture's memory back when it is done with it. */
export function takeTiles() {
  const t = tiles;
  tiles = null;
  return t;
}

/* ---------- The tower: every photo's place on its wall ---------- */
export const TOWER = { R: 7.4, W: 4, H: 2.92, ROW: 3.22, BAND: 2.62 };

/** One ring of photos: from number `first`, `count` of them, at height y, turned by `turn`. */
export type Ring = { first: number; count: number; y: number; turn: number };
/** `from` and `to`: its lowest and highest ring; `sign`: its name, above them all, as a title stands over its pictures. */
export type Floor = { chapter: Chapter; sign: number; from: number; to: number };

/** Each part of the event starts a new floor under its own name; rings hold 10 or 11 photos, so none is left half empty. */
export const RINGS: Ring[] = [];
export const FLOORS: Floor[] = [];
{
  let y = TOWER.BAND;
  for (const c of CHAPTERS) {
    const total = lastOf(c) - c.from + 1;
    const n = Math.max(1, Math.round(total / 11));
    const from = y;
    let first = c.from;
    for (let i = 0; i < n; i++) {
      const count = Math.floor((total * (i + 1)) / n) - Math.floor((total * i) / n);
      RINGS.push({ first, count, y, turn: (i % 2) * 0.5 });
      first += count;
      y += TOWER.ROW;
    }
    const sign = y - 0.69;
    FLOORS.push({ chapter: c, sign, from, to: y - TOWER.ROW });
    y = sign + TOWER.BAND;
  }
}
export const TOP = FLOORS[FLOORS.length - 1].to;
/** Where on the wall a photo hangs: angle and height. */
export function placeOf(n: number) {
  const ring = RINGS.filter((r) => r.first <= n).pop()!;
  return { angle: ((n - ring.first + ring.turn) / ring.count) * Math.PI * 2, y: ring.y };
}

/* ---------- Scrolling, measured in screens ---------- */
export const SCROLL = { queen: 0.35, flight: 1.5, perUnit: 0.15, end: 1.7 };
/** Eye height at the foot of the tower. */
export const EYE = 2.6;
export const CLIMB = (TOP - EYE) * SCROLL.perUnit;
export const SCREENS = SCROLL.queen + SCROLL.flight + CLIMB + SCROLL.end;
/** How many screens to scroll until height y is in front of you. */
export const screenOf = (y: number) => SCROLL.queen + SCROLL.flight + (Math.min(TOP, Math.max(EYE, y)) - EYE) * SCROLL.perUnit;
