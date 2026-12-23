import { Vector3 } from 'three';
import { MERCH, MOMENTS, PHOTOS, type Photo } from '../../data';

/* ------------------------------------------------------------------
   The route through the temple. The camera travels from stop to stop
   as the page scrolls; captions are tied to the same stops.

        outside -> gallery (-z) -> map chamber -> turn right
                -> treasury (+x) -> crown -> light
------------------------------------------------------------------- */

/** The photos in walking order, grouped by part of the event. */
export const GALLERY: Photo[] = MOMENTS.flatMap((m) => PHOTOS.filter((p) => p.moment === m.id));

export const BAY = 6.2;
export const bayZ = (i: number) => -7 - i * BAY;
/** Photos alternate walls: -1 left, 1 right. */
export const sideOf = (i: number) => (i % 2 ? 1 : -1);

export const GALLERY_END = bayZ(GALLERY.length - 1) - 5.6;
export const CHAMBER_BACK = GALLERY_END - 18;
export const TREASURY_Z = GALLERY_END - 9;
export const TREASURY_X = 8;
export const relicX = (i: number) => TREASURY_X + 6 + i * 5;
export const CROWN_X = relicX(MERCH.length - 1) + 8;
export const TREASURY_END = CROWN_X + 6;

type Stop = {
  /** Scroll needed to get here from the previous stop, in % of screen height. */
  scroll: number;
  pos: Vector3;
  look: Vector3;
  /** Where to look on tall, narrow screens, if different. */
  lookTall?: Vector3;
};
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export const STOPS: Stop[] = [];
const add = (s: Stop) => STOPS.push(s) - 1;

export const AT_DOOR = add({ scroll: 0, pos: v(0, 2.3, 9.5), look: v(0, 2.7, 0) });
export const AT_THRESHOLD = add({ scroll: 90, pos: v(0, 2.4, 4.2), look: v(0, 2.4, -8) });
export const AT_PHOTO = GALLERY.map((_, i) => {
  const s = sideOf(i);
  return add({ scroll: 60, pos: v(-s * 0.9, 2.35, bayZ(i) + 6), look: v(s * 2, 2.2, bayZ(i)), lookTall: v(s * 2.9, 1.9, bayZ(i)) });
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
export const AT_CROWN = add({ scroll: 80, pos: v(CROWN_X - 6, 2.3, TREASURY_Z), look: v(CROWN_X, 2.5, TREASURY_Z) });
export const AT_CROWN_END = add({ scroll: 45, pos: v(CROWN_X - 4.8, 2.3, TREASURY_Z), look: v(CROWN_X, 2.6, TREASURY_Z) });
export const AT_LIGHT = add({ scroll: 50, pos: v(CROWN_X - 1.6, 1.9, TREASURY_Z), look: v(CROWN_X + 5, 3, TREASURY_Z) });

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
