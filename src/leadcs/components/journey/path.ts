import { MERCH } from '../../data';
import { HALL } from '../../gallery';
import { makeRoute } from '../world/route';

/* ------------------------------------------------------------------
   The route through the temple. The camera travels from stop to stop
   as the page scrolls; captions are tied to the same stops.

        steps -> sealed door -> gallery (-z) -> wall of the partners -> map chamber -> turn right
                -> treasury (+x) -> crown -> light
------------------------------------------------------------------- */

/** The stops of the walk: the parts of LeadCS 12.0, three photos each. The rest are in the gallery. */
export const WALK = HALL;

export const BAY = 6.2;
export const bayZ = (i: number) => -7 - i * BAY;
/** Photos alternate walls: -1 left, 1 right. */
export const sideOf = (i: number) => (i % 2 ? 1 : -1);

/** The partners share one wall, on the right after the last photo. */
export const PARTNERS_Z = bayZ(WALK.length - 1) - 9.9;
export const GALLERY_END = PARTNERS_Z - 6.2;
export const CHAMBER_BACK = GALLERY_END - 18;
export const TREASURY_Z = GALLERY_END - 9;
export const TREASURY_X = 8;
export const relicX = (i: number) => TREASURY_X + 6 + i * 5;
export const CROWN_X = relicX(MERCH.length - 1) + 8;
export const TREASURY_END = CROWN_X + 6;

/** Plain numbers, so that the page can use this route without loading three.js. */
type Point = { x: number; y: number; z: number };
type Stop = {
  /** Scroll needed to get here from the previous stop, in % of screen height. */
  scroll: number;
  pos: Point;
  look: Point;
  /** Where to look on tall, narrow screens, if different. */
  lookTall?: Point;
  /** Where to stand on tall, narrow screens, if different. */
  posTall?: Point;
};
const v = (x: number, y: number, z: number): Point => ({ x, y, z });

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
export const AT_PHOTO = WALK.map((_, i) => {
  const s = sideOf(i);
  return add({ scroll: 60, pos: v(-s * 0.8, 2.35, bayZ(i) + 4.9), posTall: v(-s * 0.9, 2.35, bayZ(i) + 6), look: v(s * 1.9, 2.2, bayZ(i)), lookTall: v(s * 2.9, 1.9, bayZ(i)) });
});
// past the last photo, then across the hall to stand in front of the whole wall
add({ scroll: 30, pos: v(0.2, 2.4, bayZ(WALK.length - 1) - 1.6), look: v(2.6, 2.5, PARTNERS_Z + 1), lookTall: v(3, 2.4, PARTNERS_Z + 1) });
export const AT_PARTNERS = add({ scroll: 60, pos: v(-4.15, 2.75, PARTNERS_Z + 0.7), look: v(4.6, 2.2, PARTNERS_Z + 0.25), posTall: v(-2.9, 2.6, PARTNERS_Z - 0.05), lookTall: v(4.6, 2.05, PARTNERS_Z - 0.12) });
export const AT_PARTNERS_END = add({ scroll: 60, pos: v(-4, 2.75, PARTNERS_Z - 0.6), look: v(4.6, 2.2, PARTNERS_Z - 0.2), posTall: v(-2.8, 2.6, PARTNERS_Z - 0.1), lookTall: v(4.6, 2.05, PARTNERS_Z - 0.1) });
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
    look: v(relicX(i), 2.2, TREASURY_Z + s * 1.0),
    lookTall: v(relicX(i), 1.97, TREASURY_Z + s * 1.95),
  });
});
export const AT_CROWN = add({ scroll: 80, pos: v(CROWN_X - 6, 2.3, TREASURY_Z), look: v(CROWN_X, 2.5, TREASURY_Z) });
export const AT_CROWN_END = add({ scroll: 70, pos: v(CROWN_X - 4.8, 2.3, TREASURY_Z), look: v(CROWN_X, 2.6, TREASURY_Z) });
/** The camera keeps moving toward the light while the next section comes up over it. */
export const AT_LIGHT = add({ scroll: 50, pos: v(CROWN_X - 1.6, 1.9, TREASURY_Z), look: v(CROWN_X + 5, 3, TREASURY_Z) });

export const TEMPLE = makeRoute(STOPS);
