import { makeRoute } from '../world/route';

/* ------------------------------------------------------------------
   The voyage: down the Nile (-z) at dawn, from open water, between the
   giant letters, past the obelisks and the two day pavilions, through
   the painted veil of last year, and into the shadow of the temple's water gate.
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
  /** Leans in on what matters here: share of the normal field of view (wide screens). */
  zoom?: number;
};
export const RIVER_STOPS: RiverStop[] = [];
const add = (s: RiverStop) => RIVER_STOPS.push(s) - 1;

/** Before the voyage the visitor reads their map (see chart.ts): a stop of its own in front of the others, so it counts as -1. */
export const AT_MAP = -1;
const LOOK_UP = 105;

export const AT_TITLE = add({ scroll: 0, z: -5, zTall: 10, look: [0, 4.4, 85], lookTall: [0, 7, 85] });
export const AT_GAP = add({ scroll: 100, z: LETTERS_Z + 9, look: [0, 4.5, 60] });
export const AT_ABOUT = add({ scroll: 65, z: -128, look: [0, 4.5, 60] });

/** Where the obelisks stand: side of the river and z. */
export const OBELISKS = [-1, 1, -1].map((side, i) => ({ side, z: -176 - i * 27 }));
/** How far from the middle of the river the monuments stand. */
export const MONUMENT_X = 8.8;
export const AT_OBELISK = OBELISKS.map((o) => add({ scroll: 58, z: o.z + 17, look: [o.side * 6.4, 4.9, 17], lookTall: [o.side * MONUMENT_X, 4.6, 17], zoom: 0.8 }));

/** The pavilions of day one and day two. */
export const PAVILIONS = [1, -1].map((side, i) => ({ side, z: -268 - i * 34 }));
export const AT_DAY = PAVILIONS.map((o) => add({ scroll: 58, z: o.z + 20, look: [o.side * 8.5, 4, 20], lookTall: [o.side * 14, 2.6, 20] }));

/** A linen veil hangs across the river here, painted with last year. The boat sails through it to the temple. */
export const VEIL_Z = -337;
export const AT_VEIL = add({ scroll: 70, z: VEIL_Z + 17, look: [0, 4.9, 17], lookTall: [0, 3.3, 17], zoom: 0.86 });
export const AT_VEIL_END = add({ scroll: 45, z: VEIL_Z + 15.5, look: [0, 4.9, 15.5], lookTall: [0, 3.3, 15.5], zoom: 0.86 });
export const AT_GATE = add({ scroll: 60, z: GATE_Z + 15, look: [0, 4.6, 30] });
/** The voyage ends in the flooded hall; the temple scene begins in the same hall, at the same spot (see hall.ts and journey/path.ts). */
export const AT_HALL = add({ scroll: 70, z: GATE_Z - 16.2, look: [0, 4.1, 40] });

const route = makeRoute([{ scroll: 0 }, { scroll: LOOK_UP }, ...RIVER_STOPS.slice(1)]);
export const RIVER: typeof route = { ...route, progressAt: (stop) => route.progressAt(stop + 1), stopAt: (p) => route.stopAt(p) - 1 };
