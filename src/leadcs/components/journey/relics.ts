import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import type { MerchItem } from '../../data';
import { SRI_LANKA_PATH } from '../sriLankaPath';

/** Solid geometry from an SVG path, upright, centred on the given point of its viewBox. */
function solid(d: string, cx: number, cy: number, scale: number, depth: number, bevel: number) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const shapes = paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelSize: bevel * 0.6, bevelThickness: bevel, bevelOffset: -bevel * 0.6, bevelSegments: 5, curveSegments: 14 });
  geo.translate(-cx, -cy, -depth / 2).rotateX(Math.PI).scale(scale, scale, scale);
  return { geo, shapes };
}

/** Sri Lanka as a gold relief, with a bright line along the coast. */
export function buildIsland(height: number) {
  const scale = height / 400;
  const group = new THREE.Group();
  const { geo, shapes } = solid(SRI_LANKA_PATH, 408, 248, scale, 26, 5);
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe0a23c, metalness: 0.5, roughness: 0.38, emissive: 0x6b3d0c })));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffdf9a });
  for (const s of shapes) {
    const pts = s.getPoints().map((p) => new THREE.Vector3((p.x - 408) * scale, -(p.y - 248) * scale, 19 * scale));
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  return group;
}
/** A place on the map (its viewBox coordinates) in the island's own space. */
export const islandPoint = (x: number, y: number, height: number) => new THREE.Vector3((x - 408) * (height / 400), -(y - 248) * (height / 400), 0.42);

const TEE = 'M130 62 L170 48 Q200 74 230 48 L270 62 L342 112 L310 164 L282 148 L282 352 L118 352 L118 148 L90 164 L58 112 Z';
const HOODIE = 'M138 74 Q200 22 262 74 L332 112 L348 332 L304 338 L296 172 L292 354 L108 354 L104 172 L96 338 L52 332 L68 112 Z';
const TOTE = 'M104 138 L296 138 L312 354 L88 354 Z';

/** The printed emblem: sun over pyramids, optionally with the wordmark. */
function printTexture(ink: string, wordmark: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const tri = (color: string, ...p: number[]) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(p[2], p[3]);
    g.lineTo(p[4], p[5]);
    g.fill();
  };
  g.fillStyle = '#e8b243';
  g.beginPath();
  g.arc(256, 180, 120, 0, 7);
  g.fill();
  tri('#b63b24', 40, 330, 200, 110, 350, 330);
  tri('#f3b75e', 220, 330, 350, 160, 472, 330);
  if (wordmark) {
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = '76px "Caesar Dressing", serif';
    g.fillText('LEADCS 13.0', 256, 440);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** One merch piece, about 1.7 units tall, standing on y = 0 and facing +z. */
export function buildRelic(item: MerchItem) {
  const group = new THREE.Group();
  const S = 1.75 / 310;
  const fabric = (hex: string) => new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).lerp(new THREE.Color('#c08a5a'), 0.08), roughness: 0.86, emissive: hex, emissiveIntensity: 0.55 }); // its own glow keeps the dye true under orange torchlight
  const mat = fabric(item.color);
  const ink = item.color === '#d4b483' ? '#1e140d' : '#f2e6cc';

  if (item.images) {
    // real product shots, front and back
    const loader = new THREE.TextureLoader();
    item.images.forEach((src, i) => {
      const map = loader.load(src);
      map.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.05, roughness: 0.9 }));
      m.position.set(0, 0.9, i ? -0.01 : 0.01);
      m.rotation.y = i ? Math.PI : 0;
      group.add(m);
    });
    return group;
  }

  const print = (size: number, x: number, y: number, z: number, back = false, wordmark = false) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: printTexture(ink, wordmark), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    m.position.set(x, y, back ? -z : z);
    m.rotation.y = back ? Math.PI : 0;
    group.add(m);
  };

  if (item.kind === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    dome.scale.set(1, 0.95, 1.12);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 36, 1, false, -Math.PI / 2, Math.PI), mat);
    brim.scale.set(0.95, 1, 1.05);
    brim.position.set(0, 0.03, 0.5);
    brim.rotation.x = 0.14;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), mat);
    button.position.y = 0.6;
    const cap = new THREE.Group();
    cap.add(dome, brim, button);
    group.add(cap);
    print(0.36, 0, 0.36, 0.63);
    group.children[group.children.length - 1].rotation.x = -0.42;
    group.position.y = 0.05;
    group.scale.setScalar(1.15);
    return group;
  }

  const [d, bottom] = item.kind === 'tee' ? [TEE, 352] : item.kind === 'hoodie' ? [HOODIE, 354] : [TOTE, 354];
  const { geo } = solid(d, 200, bottom, S, 26, 16);
  group.add(new THREE.Mesh(geo, mat));
  const face = 29.6 * S;
  if (item.kind === 'tee') {
    print(0.34, 0.24, 1.22, face);
    print(1.0, 0, 0.9, face, true, true);
  } else if (item.kind === 'hoodie') {
    print(0.8, 0, 0.86, face, false, true);
    print(0.95, 0, 0.82, face, true, true);
    const pocket = solid('M150 276 L250 276 L262 326 L138 326 Z', 200, bottom, S, 4, 3);
    const pm = new THREE.Mesh(pocket.geo, mat);
    pm.position.z = face;
    group.add(pm);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.085, 12, 30), mat);
    hood.scale.set(1.1, 0.72, 1);
    hood.position.set(0, (bottom - 78) * S, 0.09);
    hood.rotation.x = -0.5;
    group.add(hood);
  } else {
    print(0.72, 0, 0.56, face);
    print(0.8, 0, 0.56, face, true, true);
    for (const z of [-0.1, 0.1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 10, 28, Math.PI), mat);
      handle.scale.y = 1.5;
      handle.position.set(0, (bottom - 142) * S, z);
      group.add(handle);
    }
  }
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
    const piece = new THREE.Group();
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
