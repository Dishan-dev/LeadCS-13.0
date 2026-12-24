import * as THREE from 'three';
import { MERCH } from '../../data';
import { glowTexture, worldUV } from '../intro/TombScene';
import { Finish } from '../finish';
import { affordable, batchStatic, lateGuests, prepareScene } from '../../lib/batch';
import { drawScale, lowerDrawScale } from '../../lib/quality';
import { HALL_BAY, HALL_TOP, buildHall, torchWeights } from '../river/hall';
import { buildBoat, buildWater } from '../river/props';
import { carvedPartner } from './carving';
import { SEAL_Y, SealedDoor, buildJackal } from './sealedDoor';
import { fireEnv, loadStatue } from './statues';
import { buildCrown, buildIsland, buildRelic, islandPoint } from './relics';
import {
  AT_CROWN, AT_CROWN_END, AT_MAP, AT_QUEEN, AT_RELIC, AT_SEAL, BAY, CHAMBER_BACK, CROWN_X, GALLERY, GALLERY_END, HALL_Z, MOORED_Z, WATER_Y,
  PILLARS, PILLAR_X, QUEEN_SIDE, QUEEN_X, STOPS, TREASURY_END, TREASURY_X, TREASURY_Z, bayZ, relicX, rowZ, sideOf,
} from './path';

/* ------------------------------------------------------------------
   Deeper into the temple: the 3D walk that carries the showcase, the
   venue and the merch. Same stone, paintings and torch as the intro
   (see TombScene.ts for sources and licences).
------------------------------------------------------------------- */

const A = '/assets/tomb/';
const MURALS: [string, number][] = [
  ['548438', 1.349], ['557735', 1.4], ['545114', 1.302], ['544614', 1.582],
  ['548575', 1.561], ['566417', 1.881], ['548576', 1.562], ['545140', 2.158],
];
const HALL_W = 4.6; // half width of the gallery
const HALL_H = 6.4;
const DOOR_W = 3.2;
const DOOR_H = 4.6;
const ISLAND_H = 6.2;
/** Stops on the map the light hops between (map viewBox coordinates). */
const PLACES = [[396.6, 241.5], [384.4, 310.1], [341.8, 439.2], [305.2, 347], [444.3, 177], [320.5, 67.4]];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (x: number) => x * x * (3 - 2 * x);

type Flame = { pos: THREE.Vector3; sprite: THREE.Sprite; base: number; seed: number; size: number };

export class JourneyScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  private raf = 0;
  private loading = new THREE.LoadingManager();
  /** Resolves when everything is loaded and has been drawn once. */
  readonly prepared: Promise<void>;
  private running = false;
  private disposed = false;
  private clock = new THREE.Clock(false);
  private res: number;
  private frameAvg = 16;
  private lastResCheck = 0;
  private tall = false;
  private phone = window.matchMedia('(pointer: coarse)').matches;

  private torch = new THREE.PointLight(0xffa552, 10, 16, 1.7);
  private ahead = new THREE.PointLight(0xffc27a, 26, 26, 1.4);
  private flames: Flame[] = [];
  private flameLights: THREE.PointLight[] = [];
  private finish: Finish;
  private water!: ReturnType<typeof buildWater>;
  private boat!: THREE.Group;
  private dawnlight = new THREE.DirectionalLight(0xff9a56, 0);
  private warm = false;
  private door!: SealedDoor;
  /** Seconds since the seal was pressed, or -1. */
  private pressed = -1;
  private heat = 0;
  private heatTarget = 0;
  private photos: THREE.Mesh[] = [];
  private pin!: THREE.Sprite;
  private relics: { spin: THREE.Group; face: number; stop: number }[] = [];
  private queen = new THREE.Group();
  private crown!: ReturnType<typeof buildCrown>;
  private exit!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private sunlight!: THREE.Sprite;
  private dust!: THREE.Points;

  private mouse = new THREE.Vector2();
  private mouseTarget = new THREE.Vector2();
  private hasPointer = false;
  private ray = new THREE.Raycaster();
  /** Eased position along the route, in stops. */
  private at = -1;

  /**
   * @param read   where the page is: stop along the route, and whether the river still covers this scene
   * @param onFrame called with the eased position, so captions stay in step with the camera
   */
  constructor(
    private canvas: HTMLCanvasElement,
    private read: () => { stop: number; hidden: boolean },
    private onFrame: (stop: number) => void,
    onProgress?: (amount: number) => void,
  ) {
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, powerPreference: 'high-performance' });
    this.res = Math.min(dpr, 1.5) * drawScale();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene.background = new THREE.Color(0x07060b);
    this.scene.fog = new THREE.FogExp2(0x07060b, 0.03);
    this.finish = new Finish(this.renderer, this.scene, this.camera, !this.phone, 0.3);
    this.prepared = new Promise((ok) => (this.loading.onLoad = () => void this.prepare(onProgress).then(ok)));
    this.build();
    this.onResize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  /** Loads everything onto the graphics chip and settles how sharp this device can draw it. */
  private async prepare(onProgress?: (amount: number) => void) {
    this.loading.onLoad = () => {};
    const draw = () => this.finish.render(0);
    this.camera.position.copy((this.tall && STOPS[0].posTall) || STOPS[0].pos);
    this.camera.lookAt((this.tall && STOPS[0].lookTall) || STOPS[0].look);
    await prepareScene({ renderer: this.renderer, scene: this.scene, camera: this.camera, into: this.phone ? 'both' : 'texture', draw, stopped: () => this.disposed, onProgress });
    if (this.disposed) return new Promise<void>(() => {});
    const full = Math.min(window.devicePixelRatio || 1, 1.5);
    // a cautious first guess, counted from full sharpness; a device that still struggles goes lower while running
    const res = Math.min(this.res, Math.max(this.res * affordable(this.renderer, draw), full * (this.phone ? 0.7 : 0.85)));
    if (res < this.res * 0.97) {
      this.res = res;
      lowerDrawScale(res / full);
      this.onResize();
      draw();
    }
    this.warm = true;
  }

  private build() {
    const loader = new THREE.TextureLoader(this.loading);
    loader.setCrossOrigin('anonymous');
    // these come from other websites: wait for them, but not for long
    const photos = new THREE.TextureLoader(lateGuests(this.loading)).setCrossOrigin('anonymous');
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const tex = (file: string, color = true) => {
      const t = loader.load(A + file);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const pbr = (id: string, color: number, n = 1) =>
      new THREE.MeshStandardMaterial({
        map: tex(`${id}_diff.webp`),
        normalMap: tex(`${id}_nor.webp`, false),
        roughnessMap: tex(`${id}_rough.webp`, false),
        normalScale: new THREE.Vector2(n, n),
        color,
      });
    const stone = pbr('old_sandstone_02', 0xc9a983, 1.1);
    const blocks = pbr('sandstone_blocks_08', 0xd9c2a0, 1.2);
    const floor = pbr('red_sandstone_pavement', 0x9c8268);
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.55, roughness: 0.32, emissive: 0x3a1f05 });
    const ochre = new THREE.MeshStandardMaterial({ color: 0x6b2a16, roughness: 0.9 });
    const glow = glowTexture();

    const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = this.scene) => (parent.add(o), o);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent?: THREE.Object3D) => add(new THREE.Mesh(geo, mat), parent);
    /** A stone block given by its bounds. */
    const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material = stone, uv = 1.8) =>
      mesh(worldUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), uv), mat);
    const halo = (size: number, opacity: number, color = 0xffc27a) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false, toneMapped: false }));
      s.scale.setScalar(size);
      return s;
    };
    const flame = (x: number, y: number, z: number, base: number, size: number) => {
      const sprite = add(halo(size, 0.85, 0xff7a3c));
      if (!this.phone) sprite.material.color.setRGB(2.4, 1.05, 0.34);
      sprite.position.set(x, y + 0.3, z);
      if (z < 14) mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.26, 18).translate(x, y, z), gold);
      this.flames.push({ pos: new THREE.Vector3(x, y + 0.35, z), sprite, base, seed: this.flames.length * 13.7, size });
    };
    const brazier = (x: number, z: number, h: number) => {
      wall(x - 0.26, x + 0.26, 0, h, z - 0.26, z + 0.26, stone, 1.2);
      flame(x, h + 0.13, z, 20, 1.4);
    };
    const mural = ([id, aspect]: [string, number], h: number, x: number, y: number, z: number, rotY: number, maxW = 4.4) => {
      const w = Math.min(maxW, h * aspect);
      const g = add(new THREE.Group());
      mesh(new THREE.PlaneGeometry(w + 0.18, w / aspect + 0.18), ochre, g);
      mesh(
        new THREE.PlaneGeometry(w, w / aspect),
        new THREE.MeshStandardMaterial({ map: tex(`mural_${id}.webp`), normalMap: stone.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, color: 0xe6d6bd }),
        g,
      ).position.z = 0.012;
      g.position.set(x, y, z);
      g.rotation.y = rotY;
    };

    /* ---------- ground ---------- */
    mesh(worldUV(new THREE.PlaneGeometry(130, 90).rotateX(-Math.PI / 2).translate(15, 0, -38), 3), floor);

    /* ---------- the steps up to the door, watched by jackals ---------- */
    const STEPS = 8;
    const RISE = 0.3;
    mesh(worldUV(new THREE.PlaneGeometry(40, 60).rotateX(-Math.PI / 2).translate(0, -STEPS * RISE, 37), 3), floor);

    /* ---------- the flooded hall the boat glides in through; the river scene ends in the same one ---------- */
    const wood = new THREE.MeshStandardMaterial({ map: tex('dark_wooden_planks_diff.webp'), normalMap: tex('dark_wooden_planks_nor.webp', false), roughness: 0.92, color: 0xb88358 });
    this.boat = add(buildBoat(wood, gold));
    this.water = add(buildWater({ phone: this.phone, sunColor: 0x000000, color: 0x0a1a1c, w: 15, d: 64, distortion: 1.5, hide: () => [this.boat] }));
    this.water.position.set(0, WATER_Y, 39);
    const paint = [MURALS[7], MURALS[6]].map(([id]) => new THREE.MeshStandardMaterial({ map: tex(`mural_${id}.webp`), roughness: 0.9, color: 0xe6d6bd }));
    const hall = buildHall({ count: 6, zNear: 14, zFar: 6.8 - HALL_Z, blocks, stone, gold, murals: paint });
    hall.group.position.set(0, WATER_Y, HALL_Z);
    add(hall.group);
    for (const p of hall.torches) flame(p.x, p.y + WATER_Y, p.z + HALL_Z, 26, 1.7);
    this.dawnlight.position.set(0, WATER_Y + HALL_TOP, HALL_Z + HALL_BAY * 3);
    add(this.dawnlight);
    add(this.dawnlight.target);
    for (let i = 0; i < STEPS; i++) wall(-3.1, 3.1, -STEPS * RISE, -i * RISE - (i ? 0 : 0.001), 7 + (i + 1) * 0.72, 6.9, blocks, 2.2);
    const jackal = new THREE.MeshStandardMaterial({ color: 0x6a5d54, roughness: 0.32, metalness: 0.35 });
    for (const s of [-1, 1]) {
      // the terrace either side of the steps
      wall(s > 0 ? 3.1 : -26, s > 0 ? 26 : -3.1, -STEPS * RISE, 0, 7, 6.6, blocks, 2.2);
      for (let i = 0; i < 3; i++) {
        const z = 8.6 + i * 2.9;
        const top = -0.35 - i * 0.62;
        wall(s * 4.5 - 1.45, s * 4.5 + 1.45, -STEPS * RISE, top, z + 0.55, z - 0.55, stone, 1.6);
        mesh(new THREE.BoxGeometry(2.96, 0.07, 1.16).translate(s * 4.5, top - 0.12, z), gold);
        const dog = add(buildJackal(jackal));
        dog.position.set(s * 4.5, top, z);
        dog.rotation.y = s > 0 ? Math.PI : 0;
        mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24).rotateX(Math.PI / 2 - 0.3).translate(s * (4.5 - 0.46), top + 0.98, z), gold);
      }
    }

    /* ---------- the sealed door ---------- */
    const dw = DOOR_W / 2;
    wall(-26, -dw, 0, 15, 2, 1, blocks, 2.2);
    wall(dw, 26, 0, 15, 2, 1, blocks, 2.2);
    wall(-dw, dw, DOOR_H, 15, 2, 1, blocks, 2.2);
    for (const s of [-1, 1]) wall(s * (dw + 0.3) - 0.3, s * (dw + 0.3) + 0.3, 0, DOOR_H + 0.5, 2.3, 1, stone, 1.4);
    wall(-dw - 0.6, dw + 0.6, DOOR_H, DOOR_H + 0.8, 2.35, 1.9, stone, 1.4);
    wall(-dw - 0.9, dw + 0.9, DOOR_H + 0.8, DOOR_H + 1.3, 2.6, 1.9, stone, 1.4);
    mesh(new THREE.BoxGeometry(DOOR_W + 1.2, 0.1, 0.06).translate(0, DOOR_H + 0.4, 2.37), gold);
    this.door = new SealedDoor(DOOR_W, DOOR_H, stone, gold, glow, this.phone);
    add(this.door.group);
    for (const s of [-1, 1]) brazier(s * 3.2, 3.6, 1.5);

    /* ---------- the gallery ---------- */
    for (const s of [-1, 1]) wall(s > 0 ? HALL_W : -HALL_W - 0.4, s > 0 ? HALL_W + 0.4 : -HALL_W, 0, HALL_H, 1, GALLERY_END);
    const ceiling = (x0: number, x1: number, y: number, z0: number, z1: number) => {
      const t = starTexture();
      t.repeat.set((x1 - x0) / 2.4, Math.abs(z1 - z0) / 2.4);
      const c = mesh(new THREE.PlaneGeometry(x1 - x0, Math.abs(z1 - z0)).rotateX(Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 }));
      return c;
    };
    ceiling(-HALL_W, HALL_W, HALL_H, 1, GALLERY_END);

    // papyrus columns between the bays
    const profile = [[0.72, 0], [0.72, 0.22], [0.5, 0.3], [0.44, 0.42], [0.5, 1.2], [0.47, 3], [0.38, 4.7]].map(([r, y]) => new THREE.Vector2(r, y));
    const capital = [[0.4, 4.7], [0.43, 5.1], [0.55, 5.6], [0.82, 5.98], [0.84, 6.04], [0.5, 6.06]].map(([r, y]) => new THREE.Vector2(r, y));
    const shaftGeo = new THREE.LatheGeometry(profile, 22);
    const uv = shaftGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2.6);
    const spots: [number, number][] = [];
    for (let i = 0; i <= GALLERY.length; i++) for (const s of [-1, 1]) spots.push([s * 3.75, bayZ(i) + BAY / 2]);
    const many = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = add(new THREE.InstancedMesh(geo, mat, spots.length));
      spots.forEach(([x, z], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
      m.computeBoundingSphere();
    };
    many(shaftGeo, stone);
    many(new THREE.LatheGeometry(capital, 28), new THREE.MeshStandardMaterial({ map: petalTexture(), roughness: 0.85, side: THREE.DoubleSide }));
    many(new THREE.BoxGeometry(1, 0.36, 1).translate(0, 6.22, 0), stone);
    many(new THREE.CylinderGeometry(0.44, 0.45, 0.07, 22).translate(0, 4.35, 0), gold);

    // the photos, on standing slabs turned to meet the visitor; a tomb painting faces each one
    GALLERY.forEach((photo, i) => {
      const s = sideOf(i);
      const z = bayZ(i);
      const w = photo.shape === 'landscape' ? 3.3 : 2.9;
      const h = photo.shape === 'landscape' ? 2.35 : 2.75;
      const g = add(new THREE.Group());
      g.position.set(s * 2.95, 0, z);
      g.rotation.y = -s * 0.66;
      const y = 0.75 + h / 2;
      const block = (bw: number, bh: number, bd: number, by: number) => mesh(worldUV(new THREE.BoxGeometry(bw, bh, bd).translate(0, by, 0), 1.6), stone, g);
      block(w + 0.44, h + 0.44, 0.3, y);
      block(w + 0.8, 0.5, 0.8, 0.25);
      mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04).translate(0, y, 0.16), gold, g);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, emissive: 0xffffff, emissiveIntensity: 0 });
      const show = (t: THREE.Texture) => {
        if (this.disposed) return t.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = aniso;
        // crop to fill the frame
        const img = t.image as HTMLImageElement;
        const k = img.width / img.height / (w / h);
        t.repeat.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k);
        t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2);
        mat.map = mat.emissiveMap = t;
        mat.emissiveIntensity = 0.42; // readable even away from the torch
        mat.needsUpdate = true;
        if (this.warm) this.renderer.initTexture(t);
      };
      const fallback = '/assets/prophecy-crowd.jpg';
      photos.load(photo.src || fallback, show, undefined, () => photos.load(fallback, show));
      const m = mesh(new THREE.PlaneGeometry(w, h), mat, g);
      m.position.set(0, y, 0.19);
      m.userData.index = i;
      this.photos.push(m);

      flame(s * 3.1, 3.55, z + BAY / 2, 13, 0.95);
      mural(MURALS[i % MURALS.length], 2.7, -s * (HALL_W - 0.02), 2.6, z, (s * Math.PI) / 2);
    });

    /* ---------- the partners hall: a logo carved into every column ---------- */
    PILLARS.forEach((partner, i) => {
      const s = i % 2 ? 1 : -1;
      const z = rowZ(Math.floor(i / 2));
      const g = add(new THREE.Group());
      g.position.set(s * PILLAR_X, 0, z);
      const tube = (r0: number, r1: number, y0: number, y1: number, mat: THREE.Material) => mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 36).translate(0, (y0 + y1) / 2, 0), mat, g);
      const trunk = new THREE.CylinderGeometry(0.92, 1, 5.3, 36, 1, true).translate(0, 3.05, 0);
      const tuv = trunk.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < tuv.count; k++) tuv.setXY(k, tuv.getX(k) * 3, tuv.getY(k) * 2.6);
      mesh(trunk, stone, g);
      tube(1.25, 1.2, 0, 0.4, stone);
      tube(0.99, 0.99, 0.95, 1.05, gold);
      tube(0.95, 0.95, 4.55, 4.65, gold);
      tube(0.94, 1.3, 5.7, 6.4, stone);
      // the carving wraps around the side that faces the visitor
      const arc = 1.85;
      const face = mesh(
        new THREE.CylinderGeometry(0.965, 0.985, 2.35, 30, 1, true, -arc / 2, arc),
        new THREE.MeshStandardMaterial({ map: carvedPartner(partner, i), transparent: true, roughness: 0.6, metalness: 0.2, emissive: 0xc07a28, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2 }),
        g,
      );
      face.position.y = 2.75;
      face.rotation.y = -s * 0.36;
      flame(s * (HALL_W - 0.35), 3.7, z + 2.7, 15, 1);
    });

    /* ---------- the chamber of the island ---------- */
    const C = 8;
    const CH = 9;
    const tz0 = TREASURY_Z + 1.9;
    const tz1 = TREASURY_Z - 1.9;
    for (const s of [-1, 1]) wall(s > 0 ? HALL_W : -C, s > 0 ? C : -HALL_W, 0, CH, GALLERY_END, GALLERY_END + 0.4);
    wall(-HALL_W, HALL_W, HALL_H, CH, GALLERY_END, GALLERY_END + 0.4);
    wall(-C - 0.4, -C, 0, CH, GALLERY_END, CHAMBER_BACK);
    wall(-C, C, 0, CH, CHAMBER_BACK, CHAMBER_BACK - 0.4, blocks, 2.2);
    wall(C, C + 0.4, 0, CH, GALLERY_END, tz0);
    wall(C, C + 0.4, 0, CH, tz1, CHAMBER_BACK);
    wall(C, C + 0.4, DOOR_H, CH, tz0, tz1);
    ceiling(-C, C, CH, GALLERY_END, CHAMBER_BACK);
    mural(MURALS[4], 3.6, -C + 0.03, 3.4, TREASURY_Z, Math.PI / 2, 7);
    // gilded surround on the way to the treasury
    for (const z of [tz0, tz1]) mesh(new THREE.BoxGeometry(0.12, DOOR_H, 0.12).translate(C - 0.03, DOOR_H / 2, z), gold);
    mesh(new THREE.BoxGeometry(0.12, 0.14, tz0 - tz1).translate(C - 0.03, DOOR_H, TREASURY_Z), gold);

    // a disc of night sky behind the island, so the gold stands out
    const night = starTexture();
    night.repeat.set(3, 3);
    mesh(new THREE.CircleGeometry(3.72, 72), new THREE.MeshStandardMaterial({ map: night, color: 0x8f9bb0, roughness: 0.9 })).position.set(2.9, 4.35, CHAMBER_BACK + 0.04);
    const island = add(buildIsland(ISLAND_H));
    island.position.set(2.9, 4.35, CHAMBER_BACK + 0.25);
    const sun = (r: number, t: number) => mesh(new THREE.TorusGeometry(r, t, 12, 90), gold).position.set(2.9, 4.35, CHAMBER_BACK + 0.06);
    sun(3.75, 0.07);
    sun(3.95, 0.025);
    for (const [x, y] of PLACES) {
      const dot = halo(0.5, 0.75);
      dot.position.copy(islandPoint(x, y, ISLAND_H));
      island.add(dot);
    }
    this.pin = halo(1.9, 1, 0xffb060);
    island.add(this.pin);
    brazier(-7, CHAMBER_BACK + 2.2, 1.3);
    brazier(7.1, CHAMBER_BACK + 2.2, 1.3);

    /* ---------- the treasury ---------- */
    const T = 4;
    const TH = 6;
    const X0 = TREASURY_X + 0.4;
    wall(X0, TREASURY_END, 0, TH, TREASURY_Z + T + 0.4, TREASURY_Z + T);
    wall(X0, TREASURY_END, 0, TH, TREASURY_Z - T, TREASURY_Z - T - 0.4);
    for (const s of [-1, 1]) wall(X0, X0 + 0.1, 0, TH, TREASURY_Z + s * 1.9, TREASURY_Z + s * T);
    wall(X0, X0 + 0.1, DOOR_H, TH, TREASURY_Z + 1.9, TREASURY_Z - 1.9);
    ceiling(X0, TREASURY_END, TH, TREASURY_Z + T, TREASURY_Z - T);
    // the way out: a tall doorway full of daylight
    for (const s of [-1, 1]) wall(TREASURY_END, TREASURY_END + 0.5, 0, TH, TREASURY_Z + s * 1.7, TREASURY_Z + s * T);
    wall(TREASURY_END, TREASURY_END + 0.5, 5, TH, TREASURY_Z + 1.7, TREASURY_Z - 1.7);
    this.exit = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5), new THREE.MeshBasicMaterial({ map: daylightTexture(), fog: false, toneMapped: false }));
    this.exit.rotation.y = -Math.PI / 2;
    this.exit.position.set(TREASURY_END + 0.45, 2.5, TREASURY_Z);
    add(this.exit);
    this.sunlight = add(halo(11, 0.5, 0xffb765));
    this.sunlight.position.set(TREASURY_END - 0.3, 2.6, TREASURY_Z);

    MERCH.forEach((item, i) => {
      const s = sideOf(i);
      const x = relicX(i);
      const z = TREASURY_Z + s * 1.9;
      wall(x - 0.75, x + 0.75, 0, 0.2, z - 0.75, z + 0.75, stone, 1.2);
      wall(x - 0.55, x + 0.55, 0.2, 1.05, z - 0.55, z + 0.55, stone, 1.2);
      mesh(new THREE.BoxGeometry(1.2, 0.09, 1.2).translate(x, 1.09, z), gold);
      const spin = add(new THREE.Group());
      spin.position.set(x, 1.16, z);
      spin.add(buildRelic(item));
      const back = add(halo(4.6, 0.42, 0xff9d45));
      back.position.set(x + 0.9, 2.1, z + s * 0.5);
      // turned to face the stop in front of it
      this.relics.push({ spin, face: Math.atan2(-4.5, -s * 2.7), stop: AT_RELIC[i] });
      flame(x - 1.4, 3.3, TREASURY_Z + s * (T - 0.35), 15, 1);
      mural(MURALS[(i * 3 + 1) % MURALS.length], 2.5, x, 2.6, TREASURY_Z - s * (T - 0.02), s > 0 ? 0 : Math.PI, 4);
    });

    /* ---------- the golden queen, with two temple cats on guard ---------- */
    const env = fireEnv(this.renderer);
    const mirror = new THREE.MeshStandardMaterial({ color: 0xe9a93a, metalness: 1, roughness: 0.27, envMap: env, envMapIntensity: 1.1 });
    const onyx = new THREE.MeshStandardMaterial({ color: 0x14100e, metalness: 0.35, roughness: 0.24, envMap: env, envMapIntensity: 1.5 });
    const qz = TREASURY_Z + QUEEN_SIDE * 2;
    wall(QUEEN_X - 1, QUEEN_X + 1, 0, 0.25, qz - 1, qz + 1, stone, 1.2);
    wall(QUEEN_X - 0.75, QUEEN_X + 0.75, 0.25, 1, qz - 0.75, qz + 0.75, stone, 1.2);
    mesh(new THREE.BoxGeometry(1.62, 0.09, 1.62).translate(QUEEN_X, 1.04, qz), gold);
    this.queen.position.set(QUEEN_X, 1.08, qz);
    add(this.queen);
    const cats = add(new THREE.Group());
    /** Height in metres, standing on y = 0. */
    const statue = (name: 'nefertiti' | 'bastet', height: number, mat: THREE.Material, put: (geo: THREE.BufferGeometry) => void) => {
      this.loading.itemStart(name);
      void loadStatue(name)
        .then((geo) => {
          if (this.disposed) return geo.dispose();
          const box = geo.boundingBox!;
          const k = height / (box.max.y - box.min.y);
          put(geo.translate(0, -box.min.y, 0).scale(k, k, k));
        })
        .catch(() => {}) // the walk is complete without them
        .finally(() => this.loading.itemEnd(name));
    };
    statue('nefertiti', 2.5, mirror, (geo) => mesh(geo, mirror, this.queen));
    statue('bastet', 1.7, onyx, (geo) => {
      for (const s of [-1, 1]) {
        const cat = mesh(geo, onyx, cats);
        cat.position.set(CROWN_X - 2.6, 0, TREASURY_Z + s * 2.5);
        cat.rotation.y = -Math.PI / 2 - s * 0.35;
      }
    });
    flame(QUEEN_X - 1.7, 3.3, TREASURY_Z + QUEEN_SIDE * (T - 0.35), 18, 1);
    const glory = add(halo(6, 0.34, 0xff9d45));
    glory.position.set(QUEEN_X + 1, 2.6, qz + QUEEN_SIDE * 0.7);

    // heaps of coins along the walls
    const heaps: [number, number][] = [];
    for (let x = X0 + 1.4; x < TREASURY_END - 1; x += 2.5) for (const s of [-1, 1]) heaps.push([x, TREASURY_Z + s * 3.35]);
    const PER = 90;
    const coins = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 10), gold, heaps.length * PER));
    const o = new THREE.Object3D();
    heaps.forEach(([hx, hz], h) => {
      for (let i = 0; i < PER; i++) {
        const r = Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        o.position.set(hx + Math.cos(a) * r * 1.05, 0.03 + (1 - r) * 0.55 * Math.random() ** 0.35, hz + Math.sin(a) * r * 0.55);
        o.rotation.set(Math.random() * 0.9 - 0.45, Math.random() * 3, Math.random() * 0.9 - 0.45);
        o.updateMatrix();
        coins.setMatrixAt(h * PER + i, o.matrix);
      }
    });
    coins.computeBoundingSphere();

    /* ---------- the crown ---------- */
    this.crown = buildCrown(gold);
    this.crown.crown.position.set(CROWN_X, 2.75, TREASURY_Z);
    add(this.crown.crown);
    for (const s of [-1, 1]) brazier(CROWN_X + 0.6, TREASURY_Z + s * 2.6, 1.2);

    /* ---------- lights ---------- */
    add(new THREE.HemisphereLight(0x33406a, 0x140d08, 0.4));
    add(this.torch);
    add(this.ahead);
    for (let i = 0; i < (this.phone ? 2 : 4); i++) this.flameLights.push(add(new THREE.PointLight(0xff9a48, 0, 13, 1.7)));

    /* ---------- dust, kept in a box around the camera ---------- */
    const n = this.phone ? 180 : 420;
    const p = new Float32Array(n * 3).map(() => Math.random() * 16);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dust = add(new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, size: 0.05, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.dust.frustumCulled = false;

    batchStatic(this.scene, [this.door.group, this.queen, cats, this.boat, this.crown.crown, ...this.relics.map((r) => r.spin)], 14);
  }

  /* ---------- inputs ---------- */

  private size = '';
  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    // phones report a resize whenever the address bar moves; redoing the same size would blank the picture for a moment
    const size = `${w} ${h} ${this.res}`;
    if (size === this.size) return;
    this.size = size;
    this.tall = w / h < 0.8;
    this.finish.setSize(w, h, this.res);
    this.camera.aspect = w / h;
    this.camera.fov = this.tall ? 68 : 50;
    this.camera.updateProjectionMatrix();
  };

  private onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.hasPointer = true;
    this.mouseTarget.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };

  /** Which photo is under this point of the screen, if any. */
  photoAt(clientX: number, clientY: number) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1)), this.camera);
    this.ray.far = 11;
    const hit = this.ray.intersectObjects(this.photos)[0];
    return hit ? (hit.object.userData.index as number) : -1;
  }

  /** 0 sealed, 1 open. */
  opened = 0;
  pressSeal() {
    if (this.pressed < 0) this.pressed = this.opened * 3.6;
  }
  /** The visitor is reaching for the seal. */
  setHeat(on: boolean) {
    this.heatTarget = on ? 1 : 0;
  }
  /** Where the seal is on screen, in px from the top left of the canvas. */
  sealOnScreen() {
    const c = new THREE.Vector3(0, SEAL_Y, 2).project(this.camera);
    const e = new THREE.Vector3(1.1, SEAL_Y, 2).project(this.camera);
    const w = this.canvas.clientWidth;
    return { x: ((c.x + 1) / 2) * w, y: ((1 - c.y) / 2) * this.canvas.clientHeight, r: (Math.abs(e.x - c.x) / 2) * w };
  }

  setRunning(on: boolean) {
    if (on === this.running || this.disposed) return;
    this.running = on;
    if (on) {
      this.clock.start();
      this.loop();
    } else cancelAnimationFrame(this.raf);
  }

  /* ---------- the frame ---------- */

  private time = 0;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private dir = new THREE.Vector3();

  private loop = () => {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const raw = this.clock.getDelta();
    const dt = Math.min(0.05, raw);
    const t = (this.time += dt);

    /* where we are: ease along the route itself, so fast scrolling never cuts through a wall */
    const { stop, hidden } = this.read();
    if (hidden) return;
    if (!this.warm) return this.onFrame(stop); // still loading: the words are there already
    this.at = this.at < 0 ? stop : this.at + (stop - this.at) * (1 - Math.pow(0.004, Math.min(0.2, raw)));
    const at = this.at;
    const i = Math.min(STOPS.length - 2, Math.floor(at));
    const f = at - i;
    const e = f * 0.45 + smooth(f) * 0.55; // linger a little at each stop, without ever standing still
    const from = STOPS[i];
    const to = STOPS[i + 1];
    this.pos.lerpVectors((this.tall && from.posTall) || from.pos, (this.tall && to.posTall) || to.pos, e);
    this.look.lerpVectors((this.tall && from.lookTall) || from.look, (this.tall && to.lookTall) || to.look, e);
    // aboard until the boat touches the steps, then on foot
    const aboard = clamp01((this.pos.z - MOORED_Z - 2.2) / 3);
    this.boat.visible = this.water.visible = at < AT_SEAL + 0.3;
    this.boat.position.set(0, WATER_Y + Math.sin(t * 1.1) * 0.04, Math.max(MOORED_Z, this.pos.z - 2.2));
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.01, 0, Math.sin(t * 0.9) * 0.014 - this.mouse.x * 0.05 * aboard);
    this.water.material.uniforms.time.value = t * 0.4;
    this.dawnlight.intensity = 0.5 * clamp01(1.6 - at);
    this.pos.y += Math.sin((this.pos.x - this.pos.z) * 1.3) * 0.03 * (1 - aboard) + Math.sin(t * 1.1 + 0.4) * 0.05 * aboard;

    if (!this.hasPointer) this.mouseTarget.set(Math.sin(t * 0.4) * 0.35, Math.sin(t * 0.27) * 0.2);
    this.mouse.lerp(this.mouseTarget, 1 - Math.pow(0.0015, dt));

    // while the door is sealed there is nothing to see behind it, so do not draw those rooms
    const depth = this.opened > 0 || at > AT_SEAL ? 120 : this.pos.z + 3;
    if (Math.abs(depth - this.camera.far) > 0.5) {
      this.camera.far = depth;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
    this.camera.rotateY(-this.mouse.x * 0.07);
    this.camera.rotateX(this.mouse.y * 0.035);
    this.camera.updateMatrixWorld();

    /* the torch, toward the pointer; a warm glow always a little ahead */
    this.dir.set(this.mouse.x, this.mouse.y, 0.5).unproject(this.camera).sub(this.pos).normalize();
    this.torch.position.copy(this.pos).addScaledVector(this.dir, 2.8);
    this.torch.intensity = 11 * (1 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1.7) + 0.05 * Math.sin(t * 23.7));
    this.camera.getWorldDirection(this.dir);
    this.ahead.position.copy(this.pos).addScaledVector(this.dir, 7 + aboard * 7);
    this.ahead.position.y = 3.8;
    this.ahead.intensity = 26 + aboard * 34;
    this.ahead.distance = 26 + aboard * 20;

    /* flames: the two nearest to what we are looking at cast real light */
    const focus = this.ahead.position;
    const near = [...this.flames].sort((a, b) => a.pos.distanceToSquared(focus) - b.pos.distanceToSquared(focus));
    const shine = torchWeights(near.slice(0, this.flameLights.length + 1).map((n) => n.pos.distanceTo(focus)), this.flameLights.length);
    for (const fl of this.flames) {
      const k = 1 + 0.12 * Math.sin(t * 9 + fl.seed) + 0.08 * Math.sin(t * 17.3 + fl.seed * 2);
      fl.sprite.scale.set(fl.size * (0.9 + 0.1 * k), fl.size * 1.25 * k, 1);
      const li = near.indexOf(fl);
      if (li < this.flameLights.length) {
        this.flameLights[li].position.copy(fl.pos);
        this.flameLights[li].intensity = fl.base * k * 1.3 * shine[li];
      }
    }

    /* the sealed door: opened by pressing the seal, or simply by walking on */
    if (this.pressed >= 0) this.pressed += dt;
    this.heat += (this.heatTarget - this.heat) * (1 - Math.pow(0.01, dt));
    this.opened = Math.max(clamp01(this.pressed / 3.6), clamp01((at - AT_SEAL - 0.08) / 0.62));
    if (at < AT_SEAL + 3) this.door.update(this.opened, this.heat, t);

    /* the light on the island hops from place to place */
    if (Math.abs(at - AT_MAP) < 3) {
      const h = (t / 2.2) % PLACES.length;
      const a = PLACES[Math.floor(h)];
      const b = PLACES[(Math.floor(h) + 1) % PLACES.length];
      const k = smooth(clamp01((h % 1) * 2.4 - 1.4));
      this.pin.position.copy(islandPoint(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, ISLAND_H));
      this.pin.position.z += Math.sin(k * Math.PI) * 0.8;
    }

    /* relics turn once as you come up to them, then sway with the pointer; they turn away as you leave */
    for (const r of this.relics) {
      const d = at - r.stop;
      const turn = Math.sign(d) * smooth(clamp01(Math.abs(d) - 0.12)) * Math.PI * 2;
      r.spin.rotation.y = r.face + turn + Math.sin(t * 0.7) * 0.22 + this.mouse.x * 0.7;
    }

    // she follows the visitor with a slow turn of the head
    this.queen.rotation.y = Math.atan2(-5.2, -QUEEN_SIDE * 2.9) + (at - AT_QUEEN) * 0.5 + this.mouse.x * 0.16;

    /* the crown */
    this.crown.assemble(clamp01((at - AT_CROWN + 0.45) / 1.25), t);
    this.crown.crown.rotation.y = t * 0.25;
    this.crown.crown.position.y = 2.75 + Math.sin(t * 0.9) * 0.05 + clamp01(at - AT_CROWN_END) * 0.9;

    /* out into the light */
    const out = clamp01(at - AT_CROWN_END);
    this.sunlight.material.opacity = 0.3 + 0.25 * clamp01(at - AT_CROWN + 1) + out * 0.45;
    this.sunlight.scale.setScalar(9 + Math.sin(t * 0.8) * 0.3 + out * 8);
    this.renderer.toneMappingExposure = 1.15 + smooth(out) * 1.8;

    /* dust */
    const arr = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const wrap = (n: number, c: number) => c + ((((n - c + 8) % 16) + 16) % 16) - 8;
    for (let j = 0; j < arr.count; j++) {
      arr.setXYZ(j, wrap(arr.getX(j) + Math.sin(t * 0.3 + j) * dt * 0.03, this.pos.x), wrap(arr.getY(j) + dt * 0.08, 4), wrap(arr.getZ(j), this.pos.z));
    }
    arr.needsUpdate = true;

    /* Slow device: draw fewer pixels. Done before drawing, because resizing wipes the canvas; and it only ever
       goes down, so the picture never hunts between two sharpnesses. */
    this.frameAvg += (Math.min(raw, 0.2) * 1000 - this.frameAvg) * 0.05;
    if (t > 3 && t - this.lastResCheck > 2.5) {
      this.lastResCheck = t;
      const next = this.frameAvg > 24 ? Math.max(this.phone ? 0.5 : 0.7, this.res * 0.85) : this.res;
      if (this.res - next > 0.04) {
        this.res = next;
        lowerDrawScale(next / Math.min(window.devicePixelRatio || 1, this.phone ? 1.25 : 1.5));
        this.onResize();
      }
    }

    this.finish.render(t);
    this.onFrame(at);
  };

  dispose() {
    this.setRunning(false);
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        for (const val of Object.values(mat)) if (val instanceof THREE.Texture) val.dispose();
        mat.dispose();
      }
    });
    this.finish.dispose();
    this.renderer.dispose();
  }
}

/** Gold stars on a night-blue ceiling, as in the royal tombs. */
function starTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#14304f';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#e8b243';
  for (let r = 0; r < 4; r++) {
    for (let q = 0; q < 4; q++) {
      const x = q * 64 + (r % 2 ? 48 : 16);
      const y = r * 64 + 32;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5 - Math.PI / 2;
        const rad = k % 2 ? 4 : 13;
        g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Daylight through the way out: white-hot in the middle, gold toward the frame. */
function daylightTexture() {
  const c = document.createElement('canvas');
  c.width = 170;
  c.height = 250;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(85, 120, 10, 85, 125, 165);
  r.addColorStop(0, '#fffaf0');
  r.addColorStop(0.4, '#ffe7b8');
  r.addColorStop(1, '#f0a03c');
  g.fillStyle = r;
  g.fillRect(0, 0, 170, 250);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Painted papyrus petals for the column capitals. */
function petalTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9a05c';
  g.fillRect(0, 0, 512, 256);
  const colors = ['#1c5a70', '#8a2f1c', '#2f7058'];
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * 512;
    g.fillStyle = colors[i % 3];
    g.beginPath();
    g.moveTo(x + 2, 256);
    g.quadraticCurveTo(x + 1, 90, x + 10.6, 30);
    g.quadraticCurveTo(x + 20, 90, x + 19, 256);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
