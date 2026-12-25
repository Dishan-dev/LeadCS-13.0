import * as THREE from 'three';
import { OC_TEAMS, type MerchItem } from '../../data';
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
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0a94a, metalness: 0.5, roughness: 0.36, emissive: 0x6e3f0e, fog: false, normalMap: normal, normalScale: new THREE.Vector2(0.5, 0.5), side: THREE.DoubleSide });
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
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.5, ink);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= gl_FrontFacing ? 1.0 + ink * 0.35 : 0.15;');
  };
  cloth.customProgramCacheKey = () => 'cloth';
  const m = new THREE.Mesh(geo, cloth);
  m.position.y = 0.1;
  m.userData.keep = true;
  const group = new THREE.Group();
  group.add(m);
  return group;
}

/** The crown no one wears alone: thirteen pieces that only make a crown together, set with the stones of the five teams (OC_TEAMS). */
export function buildCrown(kit: Kit, metal: THREE.MeshStandardMaterial) {
  const gold = metal.clone();
  gold.side = THREE.DoubleSide;
  // beaten, not cast: the sheet shows its leaf and its dents
  gold.map = gold.bumpMap = kit.tex('/assets/gold-leaf.webp');
  gold.bumpScale = 1.6;
  gold.color.set(0xffc766);
  gold.roughness = 0.36;
  gold.emissive.set(0x4a2607);
  const N = 13;
  const R = 0.95;
  const crown = new THREE.Group();
  // the stones of the five teams, polished
  const stones = OC_TEAMS.map(({ stone }) => {
    const map = kit.tex(`/assets/stones/${stone}.webp`);
    return new THREE.MeshStandardMaterial({ map, roughness: 0.16, metalness: 0.1, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, side: THREE.DoubleSide });
  });
  const arc = (Math.PI * 2) / N;
  /** A lotus petal of beaten sheet, h high and w wide, domed down its middle, following the round of the crown and opening outward. */
  const petal = (w: number, h: number, foot: number, out: number, dome: number) => {
    const NX = 14;
    const NY = 26;
    const place = (u: number, v: number, lift: number) => {
      const y = foot + v * h;
      const a = (u * (w / 2) * (1 - v) ** 0.62 * (0.62 + 1.75 * v)) / R;
      const r = R + out + lift + 0.17 * Math.max(0, y - 0.1) ** 1.7;
      return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    };
    const sheet = new THREE.PlaneGeometry(1, 1, NX, NY);
    const p = sheet.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;
      const v = p.getY(i) + 0.5;
      const q = place(u, v, dome * (1 - u * u) * (1 - v * 0.7));
      p.setXYZ(i, q.x, q.y, q.z);
    }
    sheet.computeVertexNormals();
    const edge = [-1, 1].flatMap((side) => Array.from({ length: 17 }, (_, i) => place(side, side < 0 ? i / 16 : 1 - i / 16, 0)));
    edge.splice(17, 1); // the tip, once
    return { sheet, rim: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 64, 0.013, 6) };
  };
  const tall = petal(0.46, 1.02, 0.12, 0, 0.05);
  const inlay = petal(0.23, 0.54, 0.24, 0.05, 0.022);
  const band = new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.3, 10, 1, true, -arc / 2, arc);
  const core = new THREE.CylinderGeometry(R - 0.03, R - 0.03, 0.3, 10, 1, true, -arc / 2, arc);
  const rim = new THREE.TorusGeometry(R + 0.03, 0.026, 8, 10, arc).rotateZ(Math.PI / 2 - arc / 2).rotateX(Math.PI / 2);
  // an oval stone, cut low, in a raised setting
  const gem = new THREE.SphereGeometry(0.066, 18, 12).scale(1.25, 0.92, 0.42);
  const setting = new THREE.TorusGeometry(0.076, 0.015, 8, 24).scale(1.22, 0.94, 1);
  const pieces = Array.from({ length: N }, (_, i) => {
    const piece = live(new THREE.Group());
    const stone = stones[i % stones.length];
    const at = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(0, y, z);
      piece.add(o);
    };
    at(band, gold);
    at(core, gold);
    at(rim, gold, 0.15);
    at(rim, gold, -0.15);
    at(tall.sheet, gold);
    at(tall.rim, gold);
    at(inlay.sheet, stone);
    at(inlay.rim, gold);
    at(gem, stone, 0, R + 0.035);
    at(setting, gold, 0, R + 0.04);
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
