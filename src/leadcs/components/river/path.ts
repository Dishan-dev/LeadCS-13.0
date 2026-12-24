import { makeRoute } from '../walk';

/* ------------------------------------------------------------------
   The voyage: down the Nile (-z) at dawn, from open water, between the
   giant letters, past the obelisks and the two day pavilions, alongside
   the aftermovie boat, and into the shadow of the temple's water gate.
------------------------------------------------------------------- */

const smooth = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const LETTERS_Z = -75;
export const GATE_Z = -374;
/** First pair of columns inside the gate, measured from it. */
export const HALL_START = 14;

/** The middle of the river, and half its width. */
export const riverX = (z: number) => 9 * Math.sin((z + 130) / 42) * smooth(-z, 90, 140) * (1 - smooth(-z, 330, 366));
export const riverHalf = (z: number) => 52 - 37 * smooth(-z, 88, 140);
/** The course the boat takes; gapX is the opening between the letters. */
export const courseX = (z: number, gapX: number) => {
  const toGap = gapX * smooth(-z, 12, 62);
  return toGap + (riverX(z) - toGap) * smooth(-z, 86, 132);
};

export type RiverStop = {
  /** Scroll needed to get here, in % of screen height. */
  scroll: number;
  z: number;
  zTall?: number;
  /** Look this far to the side of the river's middle (or of the page's middle at the title), at this height and distance ahead. */
  look: [side: number, height: number, ahead: number];
  lookTall?: [side: number, height: number, ahead: number];
};
export const RIVER_STOPS: RiverStop[] = [];
const add = (s: RiverStop) => RIVER_STOPS.push(s) - 1;

export const AT_TITLE = add({ scroll: 0, z: -5, zTall: 10, look: [0, 4.4, 85], lookTall: [0, 7, 85] });
export const AT_GAP = add({ scroll: 100, z: LETTERS_Z + 9, look: [0, 4.5, 60] });
export const AT_ABOUT = add({ scroll: 65, z: -128, look: [0, 4.5, 60] });

/** Where the obelisks stand: side of the river and z. */
export const OBELISKS = [-1, 1, -1].map((side, i) => ({ side, z: -176 - i * 27 }));
export const AT_OBELISK = OBELISKS.map((o) => add({ scroll: 42, z: o.z + 16, look: [o.side * 5.5, 4.6, 16], lookTall: [o.side * 9, 4.2, 16] }));

/** The pavilions of day one and day two. */
export const PAVILIONS = [1, -1].map((side, i) => ({ side, z: -268 - i * 34 }));
export const AT_DAY = PAVILIONS.map((o) => add({ scroll: 58, z: o.z + 20, look: [o.side * 8.5, 4, 20], lookTall: [o.side * 14, 2.6, 20] }));

export const SAIL_Z = -334;
export const AT_SAIL = add({ scroll: 65, z: SAIL_Z + 13, look: [-3.4, 4.6, 13], lookTall: [-4.4, 3.6, 15] });
export const AT_SAIL_END = add({ scroll: 40, z: SAIL_Z + 12, look: [-3.4, 4.6, 12], lookTall: [-4.4, 3.6, 14] });
export const AT_GATE = add({ scroll: 60, z: GATE_Z + 15, look: [0, 4.6, 30] });
export const AT_HALL = add({ scroll: 70, z: GATE_Z - 16.2, look: [0, 4.1, 40] });
/** The last stretch dissolves into the temple scene, which starts in the same hall (see hall.ts and journey/path.ts). */
export const DISSOLVE = 60;
export const AT_INSIDE = add({ scroll: DISSOLVE, z: GATE_Z - 26.8, look: [0, 4.1, 40] });

export const RIVER = makeRoute(RIVER_STOPS);
