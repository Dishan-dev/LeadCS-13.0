import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowTexture, worldUV } from '../intro/TombScene';
import { clamp01 } from './can';

/* What the river, the temple and the lantern night share: one set of textures, and helpers that keep them light to draw. */

export { clamp01 };
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const ramp = (x: number, a: number, b: number) => smooth(clamp01((x - a) / (b - a)));
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Things only the visitor's eye sees; the water does not mirror them. */
export const UNMIRRORED = 1;

/** Work done in small steps so the page never freezes. A yielded promise is waited for. */
export type Steps<T = void> = Generator<Promise<unknown> | void, T, unknown>;

const oldSafari = (() => {
  const ua = navigator.userAgent;
  const v = /Version\/(\d+).*Safari/.exec(ua);
  return Boolean(v) && !/Chrome|Android/.test(ua) && Number(v![1]) < 17;
})();

export class Kit {
  readonly phone = window.matchMedia('(pointer: coarse)').matches;
  readonly glow = glowTexture();
  private textures = new Map<string, { t: THREE.Texture; loaded: Promise<void> }>();
  /** Textures asked for since the last take(). */
  private asked = new Set<string>();

  constructor(private aniso: number) {}

  /** A tiling texture, loaded once however many scenes use it, and decoded off the main thread. */
  tex(url: string, color = true) {
    this.asked.add(url);
    const known = this.textures.get(url);
    if (known) return known.t;
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = this.aniso;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    const load = async () => {
      if (oldSafari) {
        const img = new Image();
        img.src = url;
        await img.decode();
        t.image = img;
      } else {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        t.image = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        t.flipY = false;
      }
      t.needsUpdate = true;
    };
    // one missing picture must not take the whole scene down
    this.textures.set(url, { t, loaded: load().catch((e) => console.warn(e)) });
    return t;
  }
  loaded(url: string) {
    return this.textures.get(url)!.loaded;
  }
  /** Pixels of a loaded picture, resized to w by h, first row at the top. */
  pixels(url: string, w: number, h: number) {
    const t = this.textures.get(url)!.t;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    if (!t.flipY) {
      g.translate(0, h);
      g.scale(1, -1);
    }
    if (t.image) g.drawImage(t.image as CanvasImageSource, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  }
  /** Everything asked for since the last call, once it has arrived. */
  async take() {
    const urls = [...this.asked];
    this.asked.clear();
    await Promise.all(urls.map((u) => this.loaded(u)));
    return urls.map((u) => this.textures.get(u)!.t).filter((t) => t.image);
  }

  /** A stone or wood from public/assets/tomb (Poly Haven, CC0). */
  pbr(id: string, color: number, normal = 1) {
    return new THREE.MeshStandardMaterial({
      map: this.tex(`/assets/tomb/${id}_diff.webp`),
      normalMap: this.tex(`/assets/tomb/${id}_nor.webp`, false),
      normalScale: new THREE.Vector2(normal, normal),
      roughness: 0.92,
      color,
    });
  }

  halo(size: number, opacity: number, color = 0xffc27a) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
    s.scale.setScalar(size);
    return s;
  }
}

/** Adds things to a scene; positions are baked into the geometry where possible, so compact() can merge them. */
export function builder(scene: THREE.Object3D) {
  const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = scene) => (parent.add(o), o);
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent?: THREE.Object3D) => add(new THREE.Mesh(geo, mat), parent);
  /** A block standing on y. */
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent?: THREE.Object3D, uv = 3) =>
    mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), uv), mat, parent);
  /** The same thing many times. Split along z, so what is behind the visitor costs nothing. */
  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, spots: THREE.Matrix4[], cell = 1e9, parent?: THREE.Object3D) => {
    const bins = new Map<number, THREE.Matrix4[]>();
    for (const s of spots) {
      const k = Math.floor(s.elements[14] / cell);
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k)!.push(s);
    }
    return [...bins.values()].map((bin) => {
      const m = add(new THREE.InstancedMesh(geo, mat, bin.length), parent);
      bin.forEach((s, i) => m.setMatrixAt(i, s));
      m.computeBoundingSphere();
      return m;
    });
  };
  return { add, mesh, block, many };
}

/** Marks something that moves on its own: it is merged within itself, never with its surroundings. */
export const live = <T extends THREE.Object3D>(o: T) => ((o.userData.live = true), o);

/**
 * Hundreds of separate blocks become a handful of meshes: everything still that shares a material is merged,
 * in cells, so that whatever is off screen is still skipped.
 */
export function* compact(root: THREE.Object3D, cell = 26): Steps {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const bins = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
  const alive: THREE.Object3D[] = [];
  const m = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const walk = (o: THREE.Object3D) => {
    for (const c of [...o.children]) {
      if (c.userData.live) {
        alive.push(c);
        continue;
      }
      walk(c);
      const s = c as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      if (!s.isMesh || (c as THREE.InstancedMesh).isInstancedMesh || c.userData.keep || !(s.material instanceof THREE.MeshStandardMaterial) || s.material.transparent) {
        if (!s.isMesh && c.type === 'Group' && !c.children.length) o.remove(c);
        continue;
      }
      const g = s.geometry.clone().applyMatrix4(m.multiplyMatrices(inverse, c.matrixWorld));
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      g.clearGroups();
      g.computeBoundingBox();
      g.boundingBox!.getCenter(at);
      const key = `${s.material.uuid} ${Math.floor(at.x / cell)} ${Math.floor(at.z / cell)}`;
      if (!bins.has(key)) bins.set(key, { mat: s.material, geos: [] });
      bins.get(key)!.geos.push(g);
      if (!c.children.length) o.remove(c);
    }
  };
  walk(root);
  yield;
  for (const { mat, geos } of bins.values()) {
    const mesh = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat);
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    yield;
  }
  for (const a of alive) yield* compact(a, cell);
}

/** A row of columns, torches and so on, as matrices. */
export const placed = (x: number, y: number, z: number, turn = 0, scale = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(scale, scale, scale));
