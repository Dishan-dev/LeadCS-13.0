import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowTexture, worldUV } from '../intro/TombScene';
import { loadPicture } from '../../lib/picture';
import { packed } from '../../lib/packed';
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

/** Real models, packed small: whole numbers instead of fractions, see `unpack`. */
export type Models = Record<string, THREE.BufferGeometry>;
async function unpack(path: string): Promise<Models> {
  const buf = await packed(path); // the temple of the intro comes first
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Record<string, { v: number; i: number; at: number; s: number; us: number }>;
  const out: Models = {};
  for (const [name, { v, i, at, s, us }] of Object.entries(head)) {
    const o = 4 + n + at;
    const [p, u, d] = [new Int16Array(buf, o, v * 4), new Int16Array(buf, o + v * 8, v * 2), new Int8Array(buf, o + v * 12, v * 4)];
    const [pos, nor, uv] = [new Float32Array(v * 3), new Float32Array(v * 3), new Float32Array(v * 2)];
    for (let k = 0; k < v; k++) {
      for (let c = 0; c < 3; c++) {
        pos[k * 3 + c] = (p[k * 4 + c] / 32767) * s;
        nor[k * 3 + c] = d[k * 4 + c] / 127;
      }
      uv[k * 2] = (u[k * 2] / 32767) * us;
      uv[k * 2 + 1] = (u[k * 2 + 1] / 32767) * us;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + v * 16, i), 1));
    out[name] = g;
  }
  return out;
}

/** A glow stands up to 0.55 in front of its flame as far as depth goes, or the wall behind a torch cuts it off in a straight line. */
const inFront = (sh: { vertexShader: string }) => {
  sh.vertexShader = sh.vertexShader.replace(
    'gl_Position = projectionMatrix * mvPosition;',
    `gl_Position = projectionMatrix * mvPosition;
    vec4 nearer = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + min(0.55, max(0.0, -mvPosition.z * 0.4)), 1.0);
    gl_Position.z = nearer.z / nearer.w * gl_Position.w;`,
  );
};

export class Kit {
  readonly phone = window.matchMedia('(pointer: coarse)').matches;
  readonly glow = glowTexture();
  private textures = new Map<string, { t: THREE.Texture; loaded: Promise<void> }>();
  /** Textures asked for since the last take(). */
  private asked = new Set<string>();

  private packs = new Map<string, { loading: Promise<unknown>; models?: Models }>();

  constructor(private aniso: number) {}

  /** Starts the download of a file in public/assets/models, once. */
  fetchModels(name: string) {
    let p = this.packs.get(name);
    if (!p) {
      const pack: { loading: Promise<unknown>; models?: Models } = { loading: Promise.resolve() };
      pack.loading = unpack(`/assets/models/${name}`).then((m) => (pack.models = m));
      pack.loading.catch(() => {}); // whoever builds with them gets the error
      this.packs.set(name, (p = pack));
    }
    return p;
  }

  /** The models of a file in public/assets/models, loaded once. */
  *models(name: string): Steps<Models> {
    const p = this.fetchModels(name);
    if (!p.models) yield p.loading;
    return p.models!;
  }

  /** A tiling texture, loaded once however many scenes use it, and decoded off the main thread. */
  tex(url: string, color = true) {
    this.asked.add(url);
    const known = this.textures.get(url);
    if (known) return known.t;
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = this.aniso;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    // one missing picture must not take the whole scene down
    this.textures.set(url, {
      t,
      loaded: loadPicture(t, url, { priority: 'low' }).catch((e) => {
        console.warn(e);
        // the scene goes on without it, and it is asked for once more when things have calmed down
        setTimeout(() => void loadPicture(t, url).catch(() => undefined), 5000);
      }),
    });
    return t;
  }
  loaded(url: string) {
    return this.textures.get(url)!.loaded;
  }
  /** Pixels of a loaded picture, resized to w by h, first row at the top. */
  pixels(url: string, w: number, h: number) {
    return this.picture(url, w, h).getContext('2d')!.getImageData(0, 0, w, h).data;
  }
  /** The loaded picture itself, right way up. */
  picture(url: string, w: number, h: number) {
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
    return c;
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
    s.material.onBeforeCompile = inFront;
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

const dot = (r: number, g: number, b: number) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
const WHITE = dot(255, 255, 255);
const FLAT = dot(128, 128, 255);

/**
 * Shaders are what takes the time while loading. Materials that only differ in having a picture or a relief get a blank
 * one, and every scene gets the same number of lights: a dozen shaders then do the work of forty.
 */
export function alike(scene: THREE.Scene) {
  const lights = { dir: 0, point: 0 };
  scene.traverse((o) => {
    if ((o as THREE.DirectionalLight).isDirectionalLight) lights.dir++;
    if ((o as THREE.PointLight).isPointLight) lights.point++;
    const m = (o as THREE.Mesh).material;
    if (!(m instanceof THREE.MeshStandardMaterial)) return;
    m.map ??= WHITE;
    m.normalMap ??= FLAT;
  });
  for (let i = lights.dir; i < 2; i++) scene.add(new THREE.DirectionalLight(0x000000, 0));
  for (let i = lights.point; i < 4; i++) scene.add(new THREE.PointLight(0x000000, 0, 1));
}

/** A row of columns, torches and so on, as matrices. */
export const placed = (x: number, y: number, z: number, turn = 0, scale = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(scale, scale, scale));
