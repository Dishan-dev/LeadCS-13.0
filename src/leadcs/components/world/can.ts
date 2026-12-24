/* What the page needs to know about the 3D world before three.js has arrived. Nothing here may import three. */
import { sceneReady } from '../../lib/sceneBus';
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

/** Settles once the visitor has arrived behind the gate, or the gate has loaded and there is time to build ahead. */
let arrived: () => void;
const landed = new Promise<void>((r) => (arrived = r));
const quiet = sceneReady.then(() => document.fonts.ready).then(() => new Promise((r) => setTimeout(r, 400)));

/** Take part in the world as soon as it has loaded; behind the gate (`wait`), only once the gate itself is done loading. Returns how to leave it again. */
export function joinWorld(part: Part, wait = true) {
  let gone = false;
  let leave: (() => void) | undefined;
  void Promise.all([import('./World'), wait ? Promise.race([quiet, landed]) : null]).then(
    ([{ world }]) => {
      if (!gone) leave = world.join(part);
    },
    () => !gone && part.onFail?.(),
  );
  return () => {
    gone = true;
    leave?.();
  };
}
/** The visitor is here already: build as fast as possible. */
export const rushWorld = () => {
  arrived();
  void import('./World').then(({ world }) => world.rush(), () => undefined);
};
