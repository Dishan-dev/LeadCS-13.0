import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { panel } from './carved';
import { worldUV } from '../intro/TombScene';

/* The flooded hall that joins the river to the temple. The river scene ends in it and the temple scene
   begins in it, with the same measurements, so one can dissolve into the other. */

export const HALL_HALF = 7;
export const HALL_TOP = 12;
/** Distance between columns. */
export const HALL_BAY = 8;

/**
 * How strongly each of the nearest torches shines, given distances sorted from near to far. A torch fades out
 * before its light is handed to another one, so the light never jumps.
 */
export function torchWeights(distances: number[], lights: number) {
  const limit = distances[lights] ?? Infinity;
  return Array.from({ length: lights }, (_, i) => {
    if (distances[i] === undefined) return 0;
    if (limit === Infinity) return 1;
    const k = Math.min(1, Math.max(0, (limit - distances[i]) / (limit * 0.35)));
    return k * k * (3 - 2 * k);
  });
}

/** The paintings along its walls, people at work: weavers, and work in the fields. File id and width over height. */
export const HALL_MURALS: [string, number][] = [['548575', 1.561], ['548438', 1.349]];

/**
 * Columns stand at z = 0, -HALL_BAY, ... with the water at y = 0; walls run from zNear to zFar.
 * Returns where the torches burn.
 */
export function buildHall(opts: { count: number; zNear: number; zFar: number; blocks: THREE.Material; stone: THREE.Material; gold: THREE.Material; /** One material for each of HALL_MURALS. */ murals: THREE.Material[]; frieze: THREE.Material }) {
  const { count, zNear, zFar, blocks, stone, gold, murals, frieze } = opts;
  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    group.add(m);
    return m;
  };
  const len = zNear - zFar;
  const mid = (zNear + zFar) / 2;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, uv = 2.2) => worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y, z), uv);
  for (const s of [-1, 1]) {
    add(box(0.8, HALL_TOP + 2, len, s * (HALL_HALF + 0.4), HALL_TOP / 2 - 1, mid), blocks);
    // a ledge just above the water, with a gold line
    add(box(1.7, 1.6, len, s * (HALL_HALF - 0.5), -0.35, mid), blocks);
    add(new THREE.BoxGeometry(0.05, 0.07, len).translate(s * (HALL_HALF - 1.37), 0.36, mid), gold);
  }
  add(box(HALL_HALF * 2 + 2, 0.8, len, 0, HALL_TOP + 0.4, mid), blocks);

  const P = (pts: number[][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
  const shaft = new THREE.LatheGeometry(P([[0.86, 0.4], [0.86, 0.75], [0.6, 0.86], [0.66, 2], [0.62, 6], [0.5, 8.7]]), 20);
  const uv = shaft.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 4);
  const cap = new THREE.LatheGeometry(P([[0.5, 8.7], [0.56, 9.3], [0.76, 10], [1.15, 10.6], [1.17, 10.7], [0.7, 10.72]]), 24);
  const rings = mergeGeometries([8.6, 8.35, 8.1].map((y) => new THREE.CylinderGeometry(0.56, 0.57, 0.09, 24).translate(0, y, 0)));
  const slab = new THREE.BoxGeometry(1.5, 1.3, 1.5).translate(0, 11.35, 0);
  const spots: [number, number][] = [];
  for (let i = 0; i < count; i++) for (const s of [-1, 1]) spots.push([s * (HALL_HALF - 0.55), -i * HALL_BAY]);
  const capMat = (stone as THREE.MeshStandardMaterial).clone();
  capMat.side = THREE.DoubleSide;
  for (const [geo, mat] of [[shaft, stone], [cap, capMat], [rings, gold], [slab, stone]] as [THREE.BufferGeometry, THREE.Material][]) {
    const m = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach(([x, z], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
    m.computeBoundingSphere();
    group.add(m);
  }

  const torches: THREE.Vector3[] = [];
  for (let i = 0; i < count - 1; i++) {
    const z = -(i + 0.5) * HALL_BAY;
    for (const s of [-1, 1]) {
      torches.push(new THREE.Vector3(s * (HALL_HALF - 0.45), 4.1, z));
      add(new THREE.CylinderGeometry(0.3, 0.12, 0.5, 14).translate(s * (HALL_HALF - 0.45), 3.7, z), gold);
      // gods and kings along the top of the wall
      add(panel('gods', HALL_BAY, 1.83, 0, 8.6, 0).rotateY((-s * Math.PI) / 2).translate(s * (HALL_HALF - 0.02), 0, z), frieze);
      if (!murals.length) continue;
      const k = s > 0 ? 1 : 0;
      const m = add(new THREE.PlaneGeometry(2.7 * HALL_MURALS[k][1], 2.7), murals[k]);
      m.position.set(s * (HALL_HALF - 0.02), 6.6, z);
      m.rotation.y = (-s * Math.PI) / 2;
    }
  }
  return { group, torches };
}
