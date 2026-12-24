import { Vector3 } from 'three';
import { MERCH, MOMENTS, PARTNERS, PARTNER_SLOTS, PHOTOS, type Partner, type Photo } from '../../data';

/* ------------------------------------------------------------------
   The route through the temple. The camera travels from stop to stop
   as the page scrolls; captions are tied to the same stops.

        steps -> sealed door -> gallery (-z) -> partners hall -> map chamber -> turn right
                -> treasury (+x) -> crown -> light
------------------------------------------------------------------- */

/** Every photo, grouped by part of the event (the full showcase). */
export const ALL_PHOTOS: Photo[] = MOMENTS.flatMap((m) => PHOTOS.filter((p) => p.moment === m.id));
/** The photos on the walk: the first one of each part of the event. */
export const GALLERY: Photo[] = ALL_PHOTOS.filter((p, i, all) => all.findIndex((q) => q.moment === p.moment) === i);

export const BAY = 6.2;
export const bayZ = (i: number) => -7 - i * BAY;
/** Photos alternate walls: -1 left, 1 right. */
export const sideOf = (i: number) => (i % 2 ? 1 : -1);

/** One column each, in pairs down the hall. null = placeholder. */
export const PILLARS: (Partner | null)[] = PARTNERS.length ? PARTNERS : Array.from({ length: PARTNER_SLOTS }, () => null);
const ROWS = Math.ceil(PILLARS.length / 2);
export const rowZ = (r: number) => bayZ(GALLERY.length - 1) - 8.5 - r * 5.5;
export const PILLAR_X = 2.55;

export const GALLERY_END = rowZ(ROWS - 1) - 5;
export const CHAMBER_BACK = GALLERY_END - 18;
export const TREASURY_Z = GALLERY_END - 9;
export const TREASURY_X = 8;
export const relicX = (i: number) => TREASURY_X + 6 + i * 5;
/** The golden queen stands after the last piece of merch, on the way to the crown. */
export const QUEEN_X = relicX(MERCH.length) + 0.6;
export const QUEEN_SIDE = sideOf(MERCH.length);
export const CROWN_X = QUEEN_X + 8.5;
export const TREASURY_END = CROWN_X + 6;

type Stop = {
  /** Scroll needed to get here from the previous stop, in % of screen height. */
  scroll: number;
  pos: Vector3;
  look: Vector3;
  /** Where to look on tall, narrow screens, if different. */
  lookTall?: Vector3;
  /** Where to stand on tall, narrow screens, if different. */
  posTall?: Vector3;
};
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export const STOPS: Stop[] = [];
const add = (s: Stop) => STOPS.push(s) - 1;

/** Water level of the flooded hall in front of the steps, and where the boat comes to rest. */
export const WATER_Y = -1.75;
export const MOORED_Z = 19.4;
/** Third column of the hall; the river scene ends the same distance from one, so the two views line up. */
export const HALL_Z = 58;
// still in the boat, gliding down the hall
add({ scroll: 0, pos: v(0, WATER_Y + 3.15, 50), look: v(0, 2.35, 0) });
export const AT_STEPS = add({ scroll: 150, pos: v(0, WATER_Y + 3.15, MOORED_Z + 2.2), look: v(0, 2.2, 0) });
export const AT_SEAL = add({ scroll: 80, pos: v(0, 2.3, 8.6), look: v(0, 2.35, 0) });
export const AT_THRESHOLD = add({ scroll: 90, pos: v(0, 2.4, 4.2), look: v(0, 2.4, -8) });
export const AT_PHOTO = GALLERY.map((_, i) => {
  const s = sideOf(i);
  return add({ scroll: 60, pos: v(-s * 0.9, 2.35, bayZ(i) + 6), look: v(s * 2, 2.2, bayZ(i)), lookTall: v(s * 2.9, 1.9, bayZ(i)) });
});
// one stop per column: wide screens see a pair at a time, tall ones turn from one to the next
export const AT_PARTNERS = PILLARS.map((_, i) => {
  const r = Math.floor(i / 2);
  const s = i % 2 ? 1 : -1;
  return add({
    scroll: i ? 28 : 60,
    pos: v(0, 2.4, rowZ(r) + 6.4 - (i % 2) * 0.7),
    look: v(0, 2.3, rowZ(r)),
    posTall: v(-s * 0.35, 2.4, rowZ(r) + 5.2),
    lookTall: v(s * PILLAR_X * 0.92, 2.1, rowZ(r)),
  });
});
export const AT_MAP = add({
  scroll: 90,
  pos: v(0, 2.9, GALLERY_END - 5.5),
  look: v(0, 4, CHAMBER_BACK),
  lookTall: v(2.6, 2.4, CHAMBER_BACK),
});
export const AT_MAP_END = add({
  scroll: 50,
  pos: v(0.4, 3, GALLERY_END - 7),
  look: v(0.4, 4.1, CHAMBER_BACK),
  lookTall: v(2.6, 2.6, CHAMBER_BACK),
});
add({ scroll: 50, pos: v(3.2, 2.6, TREASURY_Z + 0.2), look: v(14, 2.3, TREASURY_Z) });
export const AT_RELIC = MERCH.map((_, i) => {
  const s = sideOf(i);
  return add({
    scroll: 60,
    pos: v(relicX(i) - 4.5, 2.35, TREASURY_Z - s * 0.8),
    look: v(relicX(i), 2.0, TREASURY_Z + s * 1.0),
    lookTall: v(relicX(i), 1.6, TREASURY_Z + s * 1.95),
  });
});
export const AT_QUEEN = add({
  scroll: 70,
  pos: v(QUEEN_X - 5.2, 2.5, TREASURY_Z - QUEEN_SIDE * 0.9),
  look: v(QUEEN_X, 2.45, TREASURY_Z + QUEEN_SIDE * 0.9),
  lookTall: v(QUEEN_X, 1.9, TREASURY_Z + QUEEN_SIDE * 1.8),
});
export const AT_CROWN = add({ scroll: 80, pos: v(CROWN_X - 6, 2.3, TREASURY_Z), look: v(CROWN_X, 2.5, TREASURY_Z) });
export const AT_CROWN_END = add({ scroll: 70, pos: v(CROWN_X - 4.8, 2.3, TREASURY_Z), look: v(CROWN_X, 2.6, TREASURY_Z) });
export const AT_LIGHT = add({ scroll: 50, pos: v(CROWN_X - 1.6, 1.9, TREASURY_Z), look: v(CROWN_X + 5, 3, TREASURY_Z) });

/** In this last stretch the daylight clears and shows the river at sunset, which already waits underneath (.evening in leadcs.css). */
export const AT_OUT = add({ scroll: 70, pos: v(CROWN_X - 1.6, 1.9, TREASURY_Z), look: v(CROWN_X + 5, 3, TREASURY_Z) });

/** Length of the whole walk, in % of screen height. */
export const WALK_LENGTH = STOPS.reduce((sum, s) => sum + s.scroll, 0);
const starts: number[] = [];
STOPS.reduce((sum, s) => (starts.push((sum + s.scroll) / WALK_LENGTH), sum + s.scroll), 0);

/** Scroll progress (0..1) at which the camera reaches a stop. */
export const progressAt = (stop: number) => starts[stop];

/** Scroll progress (0..1) -> position along the route in stops, e.g. 2.5 is halfway from stop 2 to 3. */
export function stopAt(p: number) {
  for (let i = 1; i < starts.length; i++) {
    if (p <= starts[i]) return i - 1 + Math.max(0, p - starts[i - 1]) / (starts[i] - starts[i - 1]);
  }
  return starts.length - 1;
}
