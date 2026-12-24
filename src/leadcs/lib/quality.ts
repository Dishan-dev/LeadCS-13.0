import type { WebGLRenderer } from 'three';

/* What this device can draw smoothly. The scenes share it, so a later one starts where an earlier one settled. */

let scale = 1;
/** Share of the full resolution to draw at; only ever goes down during a visit. */
export const drawScale = () => scale;
export const lowerDrawScale = (to: number) => {
  scale = Math.min(scale, to);
};

/** Graphics built into the processor: no multisampling, edges are smoothed afterwards instead. */
export function isModestGpu(renderer: WebGLRenderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return !/nvidia|geforce|rtx|radeon rx|radeon pro|apple m\d|arc\b/i.test(name);
}
