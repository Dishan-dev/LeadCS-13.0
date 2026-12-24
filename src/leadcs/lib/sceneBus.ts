/**
 * A tiny channel between the Enter gate (a DOM overlay) and the 3D temple behind it (rendered by the prologue).
 *   gate -> scene: 'progress' (0..100), 'hot' (button hovered), 'open' (visitor pressed Enter)
 *   gate -> prologue: 'skip' (leave the intro out)
 *   scene -> gate: 'loaded' (0..1 of its files), 'opened' (doors open, camera at the threshold)
 *   3D world -> loading screen: 'built' ({ part, share: 0..1 }); back: 'calm' (the screen has lifted, take it easy)
 * plus sceneReady, which resolves once the temple's textures are loaded (the gate waits for it).
 */
const bus = new EventTarget();

export function emit<T>(type: string, detail?: T) {
  bus.dispatchEvent(new CustomEvent(type, { detail }));
}

export function on<T>(type: string, fn: (detail: T) => void) {
  const h = (e: Event) => fn((e as CustomEvent<T>).detail);
  bus.addEventListener(type, h);
  return () => bus.removeEventListener(type, h);
}

let resolveReady: () => void = () => {};
export const sceneReady = new Promise<void>((r) => (resolveReady = r));
export const markSceneReady = () => resolveReady();
