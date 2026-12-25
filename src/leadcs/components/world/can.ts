/* What the page needs to know about the 3D world before three.js has arrived. Nothing here may import three. */
import { emit, on } from '../../lib/sceneBus';
import { fromInside } from '../../lib/visit';
import type { Part } from './World';

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The names of a "graphics chip" that is only the processor drawing everything itself. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function software(gl: WebGL2RenderingContext) {
  if (new URLSearchParams(window.location.search).has('3d')) return false; // asked for the 3D whatever draws it
  let name = String(gl.getParameter(gl.RENDERER));
  // Chrome and Safari keep the real name behind an extension; Firefox gives it straight away
  const real = name === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info');
  if (real) name = String(gl.getParameter(real.UNMASKED_RENDERER_WEBGL));
  return SOFTWARE.test(name);
}

let webgl: boolean | undefined;
/** False without usable WebGL or a real graphics chip, or when the visitor prefers reduced motion: ordinary sections are shown instead. */
export function canRun3D() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (webgl === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      webgl = gl !== null && !software(gl);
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

/**
 * A phone gets one thing after the other: the gate, then the river while the visitor walks the corridor, then the rest
 * once they are on the river. A computer has the room to go on straight away.
 */
const phone = window.matchMedia('(pointer: coarse)').matches;
const opened = new Promise<void>((r) => (fromInside || !phone ? r() : on('calm', () => r())));
const landed = new Promise<void>((r) => (phone ? window.addEventListener('leadcs:landed', () => setTimeout(r, 600), { once: true }) : r()));

/** Take part in the world as soon as it has loaded. Returns how to leave it again. */
export function joinWorld(part: Part) {
  let gone = false;
  let leave: (() => void) | undefined;
  void (part.name === 'river' ? opened : landed).then(() => Promise.all([import('./World'), letters()])).then(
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
