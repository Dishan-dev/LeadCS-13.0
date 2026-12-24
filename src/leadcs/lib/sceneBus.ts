/**
 * A tiny channel between the Enter gate (a DOM overlay) and the 3D temple behind it (rendered by the prologue).
 *   gate -> scene: 'progress' (0..100), 'hot' (button hovered), 'open' (visitor pressed Enter)
 *   scene -> gate: 'opened' (doors open, camera at the threshold)
 *   prologue -> graphics.ts: 'calm' (nothing moves for a moment, a good time for heavy work)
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
