import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { worldUV } from '../intro/TombScene';

export const SEAL_Y = 2.7;
const SEAL_Z = 2;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (x: number) => x * x * (3 - 2 * x);
const phase = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Where the stone cracks: x offsets from the middle, bottom to top. */
const CRACK = [0.1, -0.16, 0.12, -0.06, 0.2, -0.02, 0.05, -0.2, 0.14, -0.08, 0.1];

/** A recumbent jackal guarding the steps, in profile, looking along +x. About 2.6 long and 1.7 tall. */
const JACKAL =
  'M20 168 L20 150 Q26 118 58 108 Q96 98 132 100 Q150 92 156 72 L160 44 L166 12 L176 34 L184 10 L192 42 Q200 48 214 52 L236 60 Q240 66 234 70 L206 76 Q198 96 196 116 L200 146 L262 152 Q270 160 262 168 Z';

export function buildJackal(material: THREE.Material) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${JACKAL}"/></svg>`);
  const geo = new THREE.ExtrudeGeometry(paths.flatMap((p) => SVGLoader.createShapes(p)), { depth: 30, bevelEnabled: true, bevelSize: 5, bevelThickness: 14, bevelOffset: -4, bevelSegments: 5, curveSegments: 10 });
  geo.translate(-140, -168, -15).rotateX(Math.PI).scale(0.0108, 0.0108, 0.0108);
  return new THREE.Mesh(geo, material);
}

/**
 * The door to the inner temple. One number drives it, 0 sealed to 1 open, so pressing the seal
 * and simply scrolling on both play the same thing:
 * the seal sinks and glows, sand pours, the stone cracks, light bursts out, the halves part.
 */
export class SealedDoor {
  group = new THREE.Group();
  private left = new THREE.Group();
  private right = new THREE.Group();
  private seam: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private seal: THREE.MeshStandardMaterial;
  private halo: THREE.Sprite;
  private burst: THREE.Sprite;
  private light = new THREE.PointLight(0xffc27a, 0, 22, 1.4);
  private sand: THREE.Points;
  private grains: { x: number; z: number; born: number; vx: number; vz: number; rest: number }[];

  constructor(w: number, h: number, stone: THREE.Material, gold: THREE.MeshStandardMaterial, glow: THREE.Texture, phone: boolean) {
    const edge = CRACK.map((x, i) => new THREE.Vector2(x, (i / (CRACK.length - 1)) * h));
    const half = (s: number) =>
      worldUV(
        new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2((s * w) / 2, 0), ...edge, new THREE.Vector2((s * w) / 2, h)]), { depth: 0.36, bevelEnabled: false }).translate(0, 0, 1.52),
        2.6,
      );
    // stone faces both ways, whichever way round the outline runs
    const slab = (stone as THREE.MeshStandardMaterial).clone();
    slab.side = THREE.DoubleSide;
    this.left.add(new THREE.Mesh(half(-1), slab));
    this.right.add(new THREE.Mesh(half(1), slab));

    // the seal straddles the crack: half on each side, so it breaks with the stone
    this.seal = gold.clone();
    this.seal.emissive.set(0xff9a30);
    this.seal.side = THREE.DoubleSide;
    for (const [g, start] of [[this.right, 0], [this.left, Math.PI]] as const) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.12, 30, 1, false, start, Math.PI).rotateX(Math.PI / 2).translate(0, SEAL_Y, SEAL_Z - 0.06), this.seal);
      const arc = (r: number, t: number) =>
        new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 36, Math.PI).rotateZ(start ? Math.PI / 2 : -Math.PI / 2).translate(0, SEAL_Y, SEAL_Z - 0.09), gold);
      g.add(disc, arc(1.05, 0.05), arc(0.88, 0.02));
    }

    const crack = new THREE.BufferGeometry();
    const pts: number[] = [];
    const idx: number[] = [];
    edge.forEach((p, i) => {
      pts.push(p.x - 0.03, p.y, 0, p.x + 0.03, p.y, 0);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    crack.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    crack.setIndex(idx);
    this.seam = new THREE.Mesh(crack, new THREE.MeshBasicMaterial({ color: 0xffd48a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    this.seam.position.z = 1.9;

    const sprite = (size: number, z: number) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff9a4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
      s.position.set(0, SEAL_Y, z);
      s.scale.setScalar(size);
      return s;
    };
    this.halo = sprite(3.2, 2.2);
    this.burst = sprite(9, 2.4);
    this.light.position.set(0, SEAL_Y, 3.4);

    const n = phone ? 1100 : 3200;
    this.grains = Array.from({ length: n }, () => {
      const crackIt = Math.random() < 0.4;
      const side = Math.random() * 2 - 1;
      return {
        x: crackIt ? side * 0.12 : side * (w / 2),
        z: 1.98 + Math.random() * 0.2,
        born: 0.06 + Math.random() * 0.62,
        vx: side * (crackIt ? 0.35 : 0.06),
        vz: 0.1 + Math.random() * 0.45,
        rest: (1 - Math.abs(side)) * 0.3 * Math.random(),
      };
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-50), 3));
    this.sand = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xa8682f, size: phone ? 0.05 : 0.034 }));
    this.sand.frustumCulled = false;

    this.top = h;
    this.group.add(this.left, this.right, this.seam, this.halo, this.burst, this.light, this.sand);
  }
  private top: number;
  private lastSand = -1;

  /** @param t 0 sealed, 1 open  @param heat 0..1, the visitor is reaching for the seal */
  update(t: number, heat: number, time: number) {
    const press = smooth(phase(t, 0, 0.12));
    const part = smooth(phase(t, 0.42, 1));
    const rattle = t > 0.08 && t < 0.92 ? Math.sin(time * 61) * 0.008 : 0;
    this.left.position.set(-part * 1.62 + rattle, 0, -press * 0.03);
    this.right.position.set(part * 1.62 - rattle, 0, -press * 0.03);

    const beat = 0.5 + 0.5 * Math.sin(time * 2.4);
    this.seal.emissiveIntensity = 0.45 + beat * 0.35 + heat * 0.8 + press * 1.6;
    this.halo.material.opacity = (0.22 + beat * 0.16 + heat * 0.25 + press * 0.3) * (1 - phase(t, 0.4, 0.62));

    const crack = phase(t, 0.16, 0.44);
    this.seam.material.opacity = crack * (1 - phase(t, 0.44, 0.56));
    this.seam.scale.x = 1 + crack * 0.8;

    const flash = Math.sin(phase(t, 0.32, 1) * Math.PI);
    this.burst.material.opacity = flash * 0.95;
    this.burst.scale.setScalar(5 + phase(t, 0.32, 1) * 12);
    this.light.intensity = (press * 14 + flash * 90) * (0.92 + 0.08 * Math.sin(time * 19));

    if (t === this.lastSand) return;
    this.lastSand = t;
    this.sand.visible = t > 0;
    const pos = this.sand.geometry.attributes.position as THREE.BufferAttribute;
    this.grains.forEach((g, i) => {
      const age = (t - g.born) * 3.4;
      if (age <= 0) return pos.setXYZ(i, 0, -50, 0);
      const fall = this.top - 3 * age * age;
      const ageLand = Math.sqrt(this.top / 3);
      const a = Math.min(age, ageLand);
      pos.setXYZ(i, g.x + g.vx * a, Math.max(0.02 + g.rest, fall), g.z + g.vz * a);
    });
    pos.needsUpdate = true;
  }
}
