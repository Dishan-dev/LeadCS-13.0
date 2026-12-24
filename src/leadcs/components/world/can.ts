/* What the page needs to know about the 3D world before three.js has arrived. Nothing here may import three. */
import { emit } from '../../lib/sceneBus';
import type { Part } from './World';

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

let webgl: boolean | undefined;
/** False without usable WebGL, or when the visitor prefers reduced motion: ordinary sections are shown instead. */
export function canRun3D() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (webgl === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      webgl = Boolean(gl);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

/** The parts of the world, and how much of the loading screen each one is worth. */
export const PARTS: Record<string, number> = { river: 0.36, journey: 0.4, night: 0.24 };

/** The letters that get carved into stone and painted on banners; never kept waiting for long. */
const letters = () =>
  Promise.race([
    Promise.all(['700 20px Cinzel', '600 20px Cairo'].map((f) => document.fonts.load(f)).concat(document.fonts.load('400 20px "Noto Sans Egyptian Hieroglyphs"', '𓂀'))),
    new Promise((r) => setTimeout(r, 4000)),
  ]).catch(() => undefined);

/** Take part in the world as soon as it has loaded. Returns how to leave it again. */
export function joinWorld(part: Part) {
  let gone = false;
  let leave: (() => void) | undefined;
  void Promise.all([import('./World'), letters()]).then(
    ([{ world }]) => {
      if (!gone) leave = world.join(part);
    },
    () => {
      emit('built', { part: part.name, share: 1 });
      if (!gone) part.onFail?.();
    },
  );
  return () => {
    gone = true;
    leave?.();
  };
}
/** The visitor is here already: build as fast as possible. */
export const rushWorld = () => {
  void import('./World').then(({ world }) => world.rush(), () => undefined);
};
