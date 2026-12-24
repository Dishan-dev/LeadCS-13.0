import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { worldUV } from '../intro/TombScene';
import type { Kit } from '../world/kit';

/* Temple walls with their real carvings. The reliefs are the pylon of the temple of Horus at Edfu, as engraved for the
   Description de l'Egypte (public domain, New York Public Library), cut into Poly Haven's sandstone (CC0). */

export function carvedStone(kit: Kit) {
  const relief = (name: string, depth: number) =>
    new THREE.MeshStandardMaterial({
      map: kit.tex(`/assets/river/${name}_diff.webp`),
      normalMap: kit.tex(`/assets/river/${name}_nor.webp`, false),
      normalScale: new THREE.Vector2(depth, depth),
      roughness: 0.94,
    });
  return {
    /** One tower, from its outer edge to the door. */
    tower: relief('pylon', 1.1),
    /** The parts of the door, see PART. */
    portal: relief('portal', 1.1),
    /** Dressed stone without joints. */
    lime: new THREE.MeshStandardMaterial({
      map: kit.tex('/assets/river/limestone_diff.webp'),
      normalMap: kit.tex('/assets/tomb/old_sandstone_02_nor.webp', false),
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
  };
}
export type Carved = ReturnType<typeof carvedStone>;

/** Where each part is in the portal picture: left, top, right, bottom in pixels of 1280 by 1024. */
const PART = {
  jamb: [2, 2, 220, 1022],
  wings: [232, 4, 1278, 218],
  gods: [232, 234, 1278, 473],
  row: [232, 490, 1278, 675],
} as const;
type Part = keyof typeof PART;
const partUV = (part: Part, u: number, v: number): [number, number] => {
  const [l, t, r, b] = PART[part];
  return [(l + (r - l) * u) / 1280, 1 - (b + (t - b) * v) / 1024];
};

/** A flat carved panel, w by h, facing the visitor, standing on y. */
export function panel(part: Part, w: number, h: number, x: number, y: number, z: number, flip = false) {
  const g = new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...partUV(part, flip ? 1 - uv.getX(i) : uv.getX(i), uv.getY(i)));
  return g;
}

/** The hollow Egyptian cornice with a winged sun: w by d at its foot, curling outwards to a flat lip. Stands on y. */
export function cornice(w: number, h: number, d: number, x: number, y: number, z: number) {
  const flare = h * 0.42;
  const N = 9;
  const rings = Array.from({ length: N + 2 }, (_, i) => {
    const t = Math.min(1, i / N);
    return { out: flare * (1 - Math.cos((t * Math.PI) / 2)), up: i > N ? h : t * h * 0.84 };
  });
  const sides = [0, 1, 2, 3].map((k) => {
    const wide = k % 2 ? d : w;
    const deep = k % 2 ? w : d;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    rings.forEach(({ out, up }, i) => {
      for (const s of [-1, 1]) {
        pos.push(s * (wide / 2 + out), up, deep / 2 + out);
        // the sides show the plain fluted end of the picture
        uv.push(...partUV('wings', k % 2 ? (s < 0 ? 0 : 0.12) : s < 0 ? 0 : 1, up / h));
      }
      if (i) {
        const a = (i - 1) * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g.rotateY((k * Math.PI) / 2);
  });
  const top = new THREE.PlaneGeometry(w + flare * 2, d + flare * 2).rotateX(-Math.PI / 2).translate(0, h, 0);
  const uv = top.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...partUV('wings', uv.getX(i) * 0.05, uv.getY(i) * 0.1));
  return mergeGeometries([...sides, top]).translate(x, y, z);
}

/** A round moulding from one point to another. */
export function roll(a: [number, number, number], b: [number, number, number], r: number) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), 10, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  return worldUV(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), 4);
}

/** The front of a leaning tower: inner and outer x at its foot and its top. s: -1 left, 1 right. */
export function towerFace(s: number, foot: [number, number], top: [number, number], y0: number, y1: number, z: number) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = uv.getY(i);
    const u = uv.getX(i);
    const across = s < 0 ? 1 - u : u; // 0 at the door, 1 outside
    const inner = foot[0] + (top[0] - foot[0]) * v;
    const outer = foot[1] + (top[1] - foot[1]) * v;
    p.setXYZ(i, s * (inner + (outer - inner) * across), y0 + (y1 - y0) * v, z);
    uv.setXY(i, 1 - across, v);
  }
  return g;
}
