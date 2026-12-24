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
  const ink = '#f2e6cc';

  if (item.images) {
    // real product shots, front and back
    const loader = new THREE.TextureLoader();
    item.images.forEach((src, i) => {
      const map = loader.load(src, (t) => {
        const img = t.image as HTMLImageElement;
        m.scale.x = img.width / img.height;
      });
      map.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.95), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.05, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.5 }));
      m.position.set(0, 0.95, i ? -0.01 : 0.01);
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

  if (item.kind === 'bucket') {
    // brim, soft edge, crown and flat top in one turned profile
    const profile = [[1.02, 0], [1.04, 0.03], [1, 0.07], [0.68, 0.34], [0.64, 0.42], [0.52, 1.0], [0.47, 1.06], [0, 1.09]].map(([r, y]) => new THREE.Vector2(r, y));
    const cloth = fabric(item.color);
    cloth.side = THREE.DoubleSide;
    const hat = new THREE.Group();
    hat.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 48), cloth));
    const thread = new THREE.MeshStandardMaterial({ color: 0xe8b243, roughness: 0.6, emissive: 0x6b3d0c });
    for (const [r, y] of [[0.655, 0.4], [0.92, 0.145], [0.8, 0.24]]) hat.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 64).rotateX(Math.PI / 2).translate(0, y + 0.012, 0), thread));
    group.add(hat);
    // the emblem, bent around the front
    const arc = 1.05;
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.545, 0.635, 0.5, 20, 1, true, -arc / 2, arc),
      new THREE.MeshStandardMaterial({ map: printTexture(ink, false), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    badge.position.y = 0.72;
    group.add(badge);
    group.scale.setScalar(0.98);
    group.position.y = 0.15;
    return group;
  }

  if (item.kind === 'stickers') {
    // the sheet, with two loose stickers leaning against it
    const paper = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.05, roughness: 0.55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.62, 0.03), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? paper(stickerSheet()) : new THREE.MeshStandardMaterial({ color: 0xeadcbd, roughness: 0.8 }))));
    sheet.position.set(0, 0.88, 0);
    group.add(sheet);
    [[-0.62, 0.3, 0.24, 0.16], [0.6, 0.28, 0.3, -0.2]].forEach(([x, y, z, tilt], i) => {
      const loose = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), paper(roundel(i ? '#b63b24' : '#1c4e63')));
      loose.position.set(x, y, z);
      loose.rotation.set(-0.25, 0, tilt);
      group.add(loose);
    });
    return group;
  }

  const { geo } = solid(TEE, 200, 352, S, 26, 16);
  group.add(new THREE.Mesh(geo, mat));
  const face = 29.6 * S;
  print(0.34, 0.24, 1.22, face);
  print(1.0, 0, 0.9, face, true, true);
  return group;
}

/** A round die-cut sticker: the emblem on one colour, with a white border. */
function drawRoundel(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const disc = (radius: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, radius, 0, 7);
    g.fill();
  };
  disc(r, '#fffdf6');
  disc(r * 0.88, color);
  g.fillStyle = '#e8b243';
  g.beginPath();
  g.arc(x, y - r * 0.18, r * 0.34, 0, 7);
  g.fill();
  const tri = (fill: string, a: number, b: number, c: number, top: number) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x + a * r, y + r * 0.4);
    g.lineTo(x + b * r, y + top * r);
    g.lineTo(x + c * r, y + r * 0.4);
    g.fill();
  };
  tri('#f2e6cc', -0.6, -0.1, 0.4, -0.3);
  tri('#f3b75e', 0, 0.32, 0.64, -0.05);
}
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const roundel = (color: string) => canvasTexture(256, 256, (g) => drawRoundel(g, 128, 128, 124, color));
const stickerSheet = () =>
  canvasTexture(640, 800, (g) => {
    g.fillStyle = '#eadcbd';
    g.fillRect(0, 0, 640, 800);
    drawRoundel(g, 185, 185, 132, '#1e140d');
    drawRoundel(g, 185, 480, 132, '#b63b24');
    const label = (x: number, y: number, w: number, h: number, fill: string, ink: string, text: string, size: number) => {
      for (const [grow, color] of [[14, '#fffdf6'], [0, fill]] as const) {
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, h / 2);
        g.fill();
      }
      g.fillStyle = ink;
      g.font = `${size}px "Caesar Dressing", serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, x + w / 2, y + h / 2 + 4);
    };
    label(372, 120, 212, 124, '#e8b243', '#1e140d', '13.0', 82);
    label(110, 664, 420, 92, '#1c4e63', '#f2e6cc', 'LEADCS', 66);
    // ankh
    for (const [w, color] of [[52, '#fffdf6'], [26, '#b63b24']] as const) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      g.ellipse(478, 392, 40, 54, 0, 0, 7);
      g.moveTo(406, 470);
      g.lineTo(550, 470);
      g.moveTo(478, 470);
      g.lineTo(478, 588);
      g.stroke();
    }
  });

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
