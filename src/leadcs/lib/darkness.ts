/** Is the visitor inside the temple, where they carry the torch? The 3D parts of the home page say so; the pointer listens (see Cursor). */
let inside = false;
const ears = new Set<(inside: boolean) => void>();

export function setInside(on: boolean) {
  if (on === inside) return;
  inside = on;
  ears.forEach((hear) => hear(on));
}
export function onInside(hear: (inside: boolean) => void) {
  ears.add(hear);
  hear(inside);
  return () => void ears.delete(hear);
}
