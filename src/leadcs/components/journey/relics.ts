import * as THREE from 'three';
import type { MerchItem } from '../../data';
import { live, type Kit, type Steps } from '../world/kit';

const RELIEF = '/assets/sri-lanka-relief.webp';

/**
 * Sri Lanka beaten in gold, upright: true elevation (red channel: height, green: coastline), facing +z.
 * Also returns a few places on it for the light that goes on searching.
 */
export function* buildIsland(kit: Kit, height: number): Steps<{ group: THREE.Group; places: THREE.Vector3[] }> {
  const relief = kit.tex(RELIEF, false);
  const normal = kit.tex('/assets/sri-lanka-normal.webp', false);
  yield kit.loaded(RELIEF);
  const img = relief.image as { width: number; height: number } | null;
  const w = img ? (height * img.width) / img.height : height * 0.55;
  const nx = kit.phone ? 110 : 170;
  const ny = Math.round((nx * height) / w);
  const px = kit.pixels(RELIEF, nx + 1, ny + 1);
  yield;
  const geo = new THREE.PlaneGeometry(w, height, nx, ny);
  const pos = geo.attributes.position;
  const lift = (i: number) => (height / 6) * ((px[i * 4 + 1] / 255) * 0.1 + Math.pow(px[i * 4] / 255, 1.5) * 0.4);
  for (let i = 0; i < pos.count; i++) pos.setZ(i, lift(i));
  geo.computeVertexNormals();
  yield;
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0a94a, metalness: 0.5, roughness: 0.36, emissive: 0x5a330a, normalMap: normal, normalScale: new THREE.Vector2(0.5, 0.5), side: THREE.DoubleSide });
  // cut along the coast with the picture's own green channel
  gold.onBeforeCompile = (s) => {
    s.uniforms.relief = { value: relief };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D relief;\nvoid main() {\n  if (texture2D(relief, vNormalMapUv).g < 0.5) discard;');
  };
  gold.customProgramCacheKey = () => 'island';
  const mesh = new THREE.Mesh(geo, gold);
  mesh.userData.keep = true;
  const group = live(new THREE.Group());
  group.add(mesh);
  const places = [[0.5, 0.86], [0.42, 0.6], [0.62, 0.45], [0.3, 0.3], [0.55, 0.66], [0.38, 0.1], [0.72, 0.62]]
    .map(([u, v]) => Math.round(v * ny) * (nx + 1) + Math.round(u * nx))
    .filter((i) => px[i * 4 + 1] > 127)
    .map((i) => new THREE.Vector3(pos.getX(i), pos.getY(i), lift(i) + 0.18));
  if (!places.length) places.push(new THREE.Vector3(0, 0, 0.4));
  return { group, places };
}

/** How tall each piece stands on its pedestal. */
const TALL = { tee: 2.3, hoodie: 2.65, tote: 2.6, cap: 1.25 };

/** One merch piece, a real garment that can be turned all the way round. It hangs just above y = 0, facing +z. */
export function* buildRelic(kit: Kit, item: MerchItem): Steps<THREE.Group> {
  const models = yield* kit.models('merch');
  const geo = models[item.model].clone();
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const k = TALL[item.model] / (max.y - min.y);
  geo.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2).scale(k, k, k);
  const map = kit.tex(`/assets/merch/${item.model}.webp`);
  // some light of its own keeps the dye true under orange torches
  const cloth = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.94, side: THREE.DoubleSide });
  // where the picture is half see-through, there is gold on the cloth; the inside of it is in shadow
  cloth.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n  float ink = smoothstep(0.9, 0.6, texture2D(map, vMapUv).a);\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.3;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.3, ink);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= gl_FrontFacing ? 1.0 + ink : 0.15;');
  };
  cloth.customProgramCacheKey = () => 'cloth';
  const m = new THREE.Mesh(geo, cloth);
  m.position.y = 0.1;
  m.userData.keep = true;
  const group = new THREE.Group();
  group.add(m);
  return group;
}

/** The crown no one wears alone: thirteen pieces that only make a crown together. */
export function buildCrown(metal: THREE.Material) {
  const gold = metal.clone();
  gold.side = THREE.DoubleSide;
  const N = 13;
  const R = 0.95;
  const crown = new THREE.Group();
  const gems = [0xb63b24, 0x1c6e8c, 0x2f8f6b].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, metalness: 0.2, emissive: c, emissiveIntensity: 0.45 }));
  const arc = (Math.PI * 2) / N;
  const band = new THREE.CylinderGeometry(R, R * 0.94, 0.34, 6, 1, true, -arc * 0.47, arc * 0.94);
  const core = new THREE.CylinderGeometry(R * 0.88, R * 0.84, 0.36, 6, 1, true, -arc * 0.5, arc);
  const spike = new THREE.ConeGeometry(0.17, 0.78, 4);
  const ball = new THREE.SphereGeometry(0.06, 14, 10);
  const gem = new THREE.OctahedronGeometry(0.085);
  const pieces = Array.from({ length: N }, (_, i) => {
    const piece = live(new THREE.Group());
    const inner = new THREE.Mesh(core, gold);
    const sp = new THREE.Mesh(spike, gold);
    sp.position.set(0, 0.5, R * 0.95);
    sp.scale.z = 0.45;
    sp.rotation.x = 0.12;
    const b = new THREE.Mesh(ball, gold);
    b.position.set(0, 0.92, R);
    const g = new THREE.Mesh(gem, gems[i % 3]);
    g.position.set(0, 0, R + 0.02);
    piece.add(new THREE.Mesh(band, gold), inner, sp, b, g);
    const a = i * arc;
    crown.add(piece);
    // where the piece floats before the crown comes together
    const r = 1.7 + ((i * 7) % 5) * 0.28;
    return { piece, a, from: new THREE.Vector3(Math.sin(a) * r * 0.7, Math.cos(i * 2.4) * 1.25, Math.cos(a) * r), spin: new THREE.Vector3(i * 1.7, i * 2.3, i * 0.9) };
  });
  /** 0 = scattered, 1 = whole */
  const assemble = (t: number, time: number) => {
    pieces.forEach(({ piece, a, from, spin }, i) => {
      const k = Math.min(1, Math.max(0, t * 1.6 - (i / N) * 0.6));
      const e = 1 - Math.pow(1 - k, 3);
      const f = 1 - e;
      piece.position.set(from.x * f, (from.y + Math.sin(time * 0.8 + i) * 0.12) * f, from.z * f);
      piece.rotation.set(Math.sin(spin.x + time * 0.3) * 1.2 * f, a + spin.y * f, Math.sin(spin.z + time * 0.25) * 1.2 * f);
    });
  };
  assemble(0, 0);
  return { crown, assemble };
}
