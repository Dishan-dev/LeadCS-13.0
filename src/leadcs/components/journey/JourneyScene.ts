import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MERCH } from '../../data';
import { thumbSrc } from '../../gallery';
import { worldUV } from '../intro/TombScene';
import { HALL_BAY, HALL_MURALS, HALL_TOP, buildHall } from '../river/hall';
import { buildBoat, buildWater, dawnSky } from '../river/props';
import { UNMIRRORED, builder, clamp01, live, placed, smooth, type Steps } from '../world/kit';
import { WorldScene, type Gear } from '../world/World';
import { buildPartnerWall } from './partnerWall';
import { buildCrown, buildIsland, buildRelic } from './relics';
import { carvedStone } from '../river/carved';
import { SEAL_Y, SealedDoor } from './sealedDoor';
import {
  AT_CROWN, AT_CROWN_END, AT_MAP, AT_RELIC, AT_SEAL, BAY, CHAMBER_BACK, CROWN_X, GALLERY_END, HALL_Z, MOORED_Z, WATER_Y,
  AT_PARTNERS, AT_PARTNERS_END, AT_PHOTO, PARTNERS_Z, STOPS, TREASURY_END, TREASURY_X, TREASURY_Z, WALK, bayZ, relicX, sideOf,
} from './path';

/* ------------------------------------------------------------------
   Deeper into the temple: the flooded hall, the sealed door, last
   year's photos, the partners' wall, the island, the treasury and
   the crown. Designed and built by Dishan (github.com/Dishan-dev/LeadCS-13.0);
   rebuilt here on the shared world so it runs light.
   Same stone, paintings and torch as the intro (see TombScene.ts for sources and licences).
------------------------------------------------------------------- */

const MURALS: [string, number][] = [
  ['548438', 1.349], ['557735', 1.4], ['545114', 1.302], ['544614', 1.582],
  ['548575', 1.561], ['566417', 1.881], ['548576', 1.562],
];
const HALL_W = 4.6; // half width of the gallery
const HALL_H = 6.4;
const DOOR_W = 3.2;
const DOOR_H = 4.6;
const ISLAND_H = 6.6;
const ISLAND_AT = new THREE.Vector3(2.9, 4.45, CHAMBER_BACK + 1.2);

/** Something the visitor can take hold of and turn: how far it is turned, and how fast it still spins. */
type Hand = { turn: number; push: number; held: boolean };
type Relic = Hand & { spin: THREE.Group; face: number; stop: number; /** Seconds since it was let go. */ rest: number; /** It has no side worth seeing: it sways instead of turning. */ flat: boolean };

type Flame = { pos: THREE.Vector3; sprite: THREE.Sprite; base: number; seed: number; size: number };

export class JourneyScene extends WorldScene {
  private torch = new THREE.PointLight(0xffa552, 10, 20, 1.7);
  private ahead = new THREE.PointLight(0xffc27a, 26, 26, 1.4);
  private flames: Flame[] = [];
  private flameLights = [0, 1].map(() => new THREE.PointLight(0xff9a48, 0, 13, 1.7));
  declare water: ReturnType<typeof buildWater>;
  private boat!: THREE.Group;
  private dawnlight = new THREE.DirectionalLight(0xff9a56, 0);
  private door!: SealedDoor;
  /** Seconds since the seal was pressed, or -1. */
  private pressed = -1;
  private heat = 0;
  private heatTarget = 0;
  private photos: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>[] = [];
  /** The partners' wall, laid out for wide and for upright screens. */
  private walls: THREE.Group[] = [];
  private island!: THREE.Group;
  private places: THREE.Vector3[] = [];
  private pin!: THREE.Sprite;
  private relics: Relic[] = [];
  private crown!: ReturnType<typeof buildCrown>;
  private sunlight!: THREE.Sprite;
  private dust!: THREE.Points;
  /** All that lies behind the sealed door, and within it the treasury: left out of the picture whole while walls hide it. */
  private inner!: THREE.Group;
  private vault!: THREE.Group;
  /** Is the water in view at all? If not, nothing needs mirroring in it. */
  private frustum = new THREE.Frustum();
  private projection = new THREE.Matrix4();
  private waterBox = new THREE.Box3(new THREE.Vector3(-7.5, WATER_Y, 6), new THREE.Vector3(7.5, WATER_Y, 71));
  private ray = new THREE.Raycaster();

  private land: Hand = { turn: 0, push: 0, held: false };
  /** What the visitor is turning right now. */
  private hand: Hand | null = null;
  /** Where they are along the route, for the page around it. */
  at = 0;

  constructor(gear: Gear) {
    super(gear);
    this.camera.near = 0.1;
    this.camera.far = 120;
    this.scene.background = new THREE.Color(0x07060b);
    this.scene.fog = new THREE.FogExp2(0x07060b, 0.03);
  }

  *build(): Steps {
    const { kit } = this.gear;
    const { phone } = kit;
    const { add: put, mesh: place, many: repeat } = builder(this.scene);
    /** Where the things built from here on go. */
    let into: THREE.Object3D = this.scene;
    const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = into) => put(o, parent);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = into) => place(geo, mat, parent);
    const many = (geo: THREE.BufferGeometry, mat: THREE.Material, spots: THREE.Matrix4[], cell?: number) => repeat(geo, mat, spots, cell, into);
    const stone = kit.pbr('old_sandstone_02', 0xc9a983, 1.1);
    const blocks = kit.pbr('sandstone_blocks_08', 0xd9c2a0, 1.2);
    const floor = kit.pbr('red_sandstone_pavement', 0x9c8268);
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.55, roughness: 0.32, emissive: 0x3a1f05 });
    const ochre = new THREE.MeshStandardMaterial({ color: 0x6b2a16, roughness: 0.9 });
    const muralMats = new Map<string, THREE.MeshStandardMaterial>();
    const muralMat = (id: string) => {
      if (!muralMats.has(id)) muralMats.set(id, new THREE.MeshStandardMaterial({ map: kit.tex(`/assets/tomb/mural_${id}.webp`), normalMap: stone.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, color: 0xe6d6bd }));
      return muralMats.get(id)!;
    };

    /** A stone block given by its bounds. */
    const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material = stone, uv = 1.8) =>
      mesh(worldUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), uv), mat);
    const flame = (x: number, y: number, z: number, base: number, size: number) => {
      const sprite = add(kit.halo(size, 0.85));
      sprite.material.color.setRGB(2.4, 1.05, 0.34);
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
      mesh(new THREE.PlaneGeometry(w, w / aspect), muralMat(id), g).position.z = 0.012;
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
    this.boat = add(live(buildBoat(kit, yield* kit.models('nature'))));
    this.water = add(buildWater(this.gear, this.scene, this.camera, { sunColor: 0x000000, color: 0x0a1a1c, w: 15, d: 64, distortion: 1.5 }));
    this.water.position.set(0, WATER_Y, 39);
    yield;
    const hall = buildHall({ count: 6, zNear: 14, zFar: 6.8 - HALL_Z, blocks, stone, gold, murals: HALL_MURALS.map(([id]) => muralMat(id)), frieze: carvedStone(kit).portal });
    hall.group.position.set(0, WATER_Y, HALL_Z);
    add(hall.group);
    for (const p of hall.torches) flame(p.x, p.y + WATER_Y, p.z + HALL_Z, 26, 1.7);
    this.dawnlight.position.set(0, WATER_Y + HALL_TOP, HALL_Z + HALL_BAY * 3);
    add(this.dawnlight);
    add(this.dawnlight.target);
    yield;
    for (let i = 0; i < STEPS; i++) wall(-3.1, 3.1, -STEPS * RISE, -i * RISE - (i ? 0 : 0.001), 7 + (i + 1) * 0.72, 6.9, blocks, 2.2);
    const { cat } = yield* kit.models('bastet');
    const onyx = new THREE.MeshStandardMaterial({ color: 0x4a403a, roughness: 0.3, metalness: 0.4 });
    for (const s of [-1, 1]) {
      // the terrace either side of the steps
      wall(s > 0 ? 3.1 : -26, s > 0 ? 26 : -3.1, -STEPS * RISE, 0, 7, 6.6, blocks, 2.2);
      for (let i = 0; i < 3; i++) {
        const z = 8.6 + i * 2.9;
        const top = -0.35 - i * 0.62;
        wall(s * 4.5 - 0.75, s * 4.5 + 0.75, -STEPS * RISE, top, z + 0.55, z - 0.55, stone, 1.6);
        mesh(new THREE.BoxGeometry(1.56, 0.07, 1.16).translate(s * 4.5, top - 0.12, z), gold);
        const guard = mesh(cat, onyx);
        guard.scale.setScalar(1.6);
        guard.position.set(s * 4.5, top, z);
        guard.rotation.y = -s * 0.35;
        yield;
      }
    }

    /* ---------- the sealed door ---------- */
    const dw = DOOR_W / 2;
    // the bricks end inside the posts: two faces in the same place would flicker through each other
    wall(-26, -dw - 0.3, 0, 15, 2, 1, blocks, 2.2);
    wall(dw + 0.3, 26, 0, 15, 2, 1, blocks, 2.2);
    wall(-dw - 0.3, dw + 0.3, DOOR_H, 15, 2, 1, blocks, 2.2);
    for (const s of [-1, 1]) wall(s * (dw + 0.3) - 0.3, s * (dw + 0.3) + 0.3, 0, DOOR_H + 0.5, 2.3, 1, stone, 1.4);
    wall(-dw - 0.6, dw + 0.6, DOOR_H, DOOR_H + 0.8, 2.35, 1.9, stone, 1.4);
    wall(-dw - 0.9, dw + 0.9, DOOR_H + 0.8, DOOR_H + 1.3, 2.6, 1.9, stone, 1.4);
    mesh(new THREE.BoxGeometry(DOOR_W + 1.2, 0.1, 0.06).translate(0, DOOR_H + 0.4, 2.37), gold);
    this.door = new SealedDoor(DOOR_W, DOOR_H, stone, gold, kit.glow, phone);
    add(this.door.group);
    for (const s of [-1, 1]) brazier(s * 3.2, 3.6, 1.5);
    yield;

    /* ---------- the gallery ---------- */
    this.inner = add(live(new THREE.Group()));
    into = this.inner;
    for (const s of [-1, 1]) wall(s > 0 ? HALL_W : -HALL_W - 0.4, s > 0 ? HALL_W + 0.4 : -HALL_W, 0, HALL_H, 1, GALLERY_END);
    const tiled = (geo: THREE.BufferGeometry, u: number, v: number) => {
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
      return geo;
    };
    // roofs of cut stone, a little darker than the walls, carried by heavy beams
    const roof = blocks.clone();
    roof.color.set(0xa08b74);
    const ceiling = (x0: number, x1: number, y: number, z0: number, z1: number) => wall(x0, x1, y, y + 0.3, z0, z1, roof, 2.2);
    const beam = (x0: number, x1: number, y: number, z0: number, z1: number) => wall(x0, x1, y - 0.42, y + 0.01, z0, z1, stone, 1.6);
    ceiling(-HALL_W, HALL_W, HALL_H, 1, GALLERY_END);
    for (const z of [...WALK.map((_, i) => bayZ(i) + BAY / 2), bayZ(WALK.length) + BAY / 2, PARTNERS_Z + 2.9, PARTNERS_Z - 2.9]) beam(-HALL_W, HALL_W, HALL_H, z + 0.36, z - 0.36);
    for (const s of [-1, 1]) beam(s * 3.75 - 0.36, s * 3.75 + 0.36, HALL_H - 0.02, 1, GALLERY_END);

    // papyrus columns between the bays
    const P = (pts: number[][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
    const spots: THREE.Matrix4[] = [];
    for (let i = 0; i <= WALK.length; i++) for (const s of [-1, 1]) spots.push(placed(s * 3.75, 0, bayZ(i) + BAY / 2));
    many(tiled(new THREE.LatheGeometry(P([[0.72, 0], [0.72, 0.22], [0.5, 0.3], [0.44, 0.42], [0.5, 1.2], [0.47, 3], [0.38, 4.7]]), 22), 2, 2.6), stone, spots, 14);
    const carved = stone.clone();
    carved.vertexColors = true;
    carved.side = THREE.DoubleSide;
    many(capitalGeometry(), carved, spots, 14);
    many(new THREE.BoxGeometry(1, 0.36, 1).translate(0, 6.22, 0), stone, spots, 14);
    many(new THREE.CylinderGeometry(0.44, 0.45, 0.07, 22).translate(0, 4.35, 0), gold, spots, 14);
    yield;

    // the photos, on standing slabs turned to meet the visitor: a large one over two small ones; a tomb painting faces each slab
    const W = 3.5;
    const H = 2.3;
    const GAP = 0.13;
    const w2 = (W - GAP) / 2;
    const h2 = w2 / (W / H);
    for (const [i, { photos }] of WALK.entries()) {
      const s = sideOf(i);
      const z = bayZ(i);
      const g = add(new THREE.Group());
      g.position.set(s * 2.95, 0, z);
      g.rotation.y = -s * 0.66;
      const block = (bw: number, bh: number, bd: number, by: number) => mesh(worldUV(new THREE.BoxGeometry(bw, bh, bd).translate(0, by, 0), 1.6), stone, g);
      const foot = 0.66;
      const tall = H + GAP + h2;
      block(W + 0.44, tall + 0.44, 0.3, foot + tall / 2);
      block(W + 0.8, 0.44, 0.8, 0.22);
      const hang = (n: number, w: number, h: number, x: number, y: number) => {
        mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04).translate(x, y, 0.16), gold, g);
        const map = kit.tex(thumbSrc(n));
        // readable even away from the torch
        const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, emissiveMap: map, color: 0x6e6862, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 1 })), g);
        m.position.set(x, y, 0.19);
        m.userData = { photo: n, keep: true };
        this.photos.push(m);
      };
      hang(photos[0], W, H, 0, foot + h2 + GAP + H / 2);
      for (const k of [0, 1]) hang(photos[k + 1], w2, h2, (k ? 1 : -1) * ((w2 + GAP) / 2), foot + h2 / 2);
      flame(s * 3.1, 3.55, z + BAY / 2, 13, 0.95);
      mural(MURALS[i % MURALS.length], 2.7, -s * (HALL_W - 0.02), 2.6, z, (s * Math.PI) / 2);
      yield;
    }

    /* ---------- the wall of the partners: everyone together ---------- */
    for (const tall of [false, true]) {
      // kept apart from the hall, or the two would be merged into one
      const g = add(live(yield* buildPartnerWall(kit, stone, gold, tall)));
      g.position.set(HALL_W - 0.02, 0, PARTNERS_Z);
      g.rotation.y = -Math.PI / 2;
      this.walls.push(g);
    }
    for (const s of [-1, 1]) flame(HALL_W - 0.45, 3.7, PARTNERS_Z + s * 5.55, 24, 1.1);
    yield;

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
    for (let z = GALLERY_END - 2.4; z > CHAMBER_BACK + 1; z -= 3) beam(-C, C, CH, z + 0.4, z - 0.4);
    mural(MURALS[4], 3.6, -C + 0.03, 3.4, TREASURY_Z, Math.PI / 2, 7);
    // gilded surround on the way to the treasury, old and dull: it stands right beside a flame
    const dull = gold.clone();
    dull.color.set(0x7a5220);
    dull.metalness = 0.25;
    dull.roughness = 0.85;
    for (const z of [tz0, tz1]) mesh(new THREE.BoxGeometry(0.12, DOOR_H, 0.12).translate(C - 0.03, DOOR_H / 2, z), dull);
    mesh(new THREE.BoxGeometry(0.12, 0.14, tz0 - tz1).translate(C - 0.03, DOOR_H, TREASURY_Z), dull);
    // a disc of dark blue stone behind the island, so the gold stands out
    mesh(tiled(new THREE.CircleGeometry(3.72, 72), 3, 3).translate(ISLAND_AT.x, ISLAND_AT.y, CHAMBER_BACK + 0.04), new THREE.MeshStandardMaterial({ color: 0x16304a, normalMap: stone.normalMap, roughness: 0.8 }));
    const sun = (r: number, t: number) => mesh(new THREE.TorusGeometry(r, t, 12, 90).translate(ISLAND_AT.x, ISLAND_AT.y, CHAMBER_BACK + 0.06), gold);
    sun(3.75, 0.07);
    sun(3.95, 0.025);
    const { group: island, places } = yield* buildIsland(kit, ISLAND_H);
    this.island = add(island);
    this.places = places;
    island.position.copy(ISLAND_AT);
    // seen from the far end of the photo hall, this is the light at the end of it
    // (flat on the wall: a sprite turns to the viewer, and half of it would sink into the stone)
    const glow = kit.halo(1, 1).material.map;
    mesh(new THREE.PlaneGeometry(12.5, 10).translate(ISLAND_AT.x, ISLAND_AT.y - 0.2, CHAMBER_BACK + 0.09), new THREE.MeshBasicMaterial({ map: glow, color: 0xffa95a, opacity: 0.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    // a light goes on searching the island: nobody has been told where yet
    this.pin = add(kit.halo(1.9, 1, 0xffb060), island);
    brazier(-7, CHAMBER_BACK + 2.2, 1.3);
    brazier(7.1, CHAMBER_BACK + 2.2, 1.3);
    yield;

    /* ---------- the treasury ---------- */
    this.vault = add(live(new THREE.Group()));
    into = this.vault;
    const T = 4;
    const TH = 6;
    const X0 = TREASURY_X + 0.4;
    wall(X0, TREASURY_END, 0, TH, TREASURY_Z + T + 0.4, TREASURY_Z + T);
    wall(X0, TREASURY_END, 0, TH, TREASURY_Z - T, TREASURY_Z - T - 0.4);
    for (const s of [-1, 1]) wall(X0, X0 + 0.1, 0, TH, TREASURY_Z + (s > 0 ? T : -1.9), TREASURY_Z + (s > 0 ? 1.9 : -T));
    wall(X0, X0 + 0.1, DOOR_H, TH, TREASURY_Z + 1.9, TREASURY_Z - 1.9);
    ceiling(X0, TREASURY_END, TH, TREASURY_Z + T, TREASURY_Z - T);
    for (let x = X0 + 2.2; x < TREASURY_END - 1; x += 3) beam(x - 0.36, x + 0.36, TH, TREASURY_Z + T, TREASURY_Z - T);
    // the way out: a tall doorway, and in it the evening sky the visitor is about to walk into
    for (const s of [-1, 1]) wall(TREASURY_END, TREASURY_END + 0.5, 0, TH, TREASURY_Z + (s > 0 ? T : -1.7), TREASURY_Z + (s > 0 ? 1.7 : -T));
    wall(TREASURY_END, TREASURY_END + 0.5, 5, TH, TREASURY_Z + 1.7, TREASURY_Z - 1.7);
    // its frame, standing a little out of the wall under an overhanging lintel
    for (const s of [-1, 1]) wall(TREASURY_END - 0.24, TREASURY_END + 0.3, 0, 5, TREASURY_Z + (s > 0 ? 2.15 : -1.7), TREASURY_Z + (s > 0 ? 1.7 : -2.15), stone, 1.2);
    wall(TREASURY_END - 0.24, TREASURY_END + 0.3, 5, 5.42, TREASURY_Z + 2.15, TREASURY_Z - 2.15, stone, 1.2);
    wall(TREASURY_END - 0.5, TREASURY_END + 0.3, 5.42, 5.72, TREASURY_Z + 2.45, TREASURY_Z - 2.45, stone, 1.2);
    const dusk = new THREE.MeshBasicMaterial({ map: kit.tex(dawnSky(phone)), fog: false });
    dusk.color.setRGB(1.25, 0.6, 0.26);
    const doorway = new THREE.PlaneGeometry(3.4, 5).rotateY(-Math.PI / 2).translate(TREASURY_END + 0.45, 2.5, TREASURY_Z);
    // only the burning part of the photo, low beside the sun
    const crop = doorway.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < crop.count; i++) crop.setXY(i, 0.37 + crop.getX(i) * 0.14, crop.getY(i) * 0.36);
    mesh(doorway, dusk);
    this.sunlight = add(kit.halo(11, 0.5, 0xff8a3a));
    this.sunlight.position.set(TREASURY_END - 0.3, 2.6, TREASURY_Z);
    yield;

    const slab = stone.clone();
    slab.color.multiplyScalar(0.8);
    for (const [i, item] of MERCH.entries()) {
      const s = sideOf(i);
      const x = relicX(i);
      const z = TREASURY_Z + s * 1.9;
      wall(x - 0.75, x + 0.75, 0, 0.2, z + 0.75, z - 0.75, stone, 1.2);
      wall(x - 0.55, x + 0.55, 0.2, 1.05, z + 0.55, z - 0.55, stone, 1.2);
      // the top is a worn slab of the same stone, on a thin line of gold
      mesh(new THREE.BoxGeometry(1.14, 0.025, 1.14).translate(x, 1.05, z), dull);
      wall(x - 0.61, x + 0.61, 1.06, 1.15, z + 0.61, z - 0.61, slab, 1.2);
      const spin = add(live(new THREE.Group()));
      spin.position.set(x, 1.2, z);
      spin.add(yield* buildRelic(kit, item));
      const back = add(kit.halo(4.6, 0.42, 0xff9d45));
      back.position.set(x + 0.9, 2.1, z + s * 0.5);
      // turned to face the stop in front of it
      this.relics.push({ spin, face: Math.atan2(-4.5, -s * 2.7), stop: AT_RELIC[i], turn: 0, push: 0, held: false, rest: 0, flat: item.model === 'tee' || item.model === 'sticker' });
      flame(x - 1.4, 3.3, TREASURY_Z + s * (T - 0.35), 15, 1);
      mural(MURALS[(i * 3 + 1) % MURALS.length], 2.5, x, 2.6, TREASURY_Z - s * (T - 0.02), s > 0 ? 0 : Math.PI, 4);
      yield;
    }

    // heaps of coins along the walls
    const heap: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    const PER = phone ? 50 : 90;
    for (let x = X0 + 1.4; x < TREASURY_END - 1; x += 2.5) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < PER; i++) {
          const r = Math.sqrt(Math.random());
          const a = Math.random() * Math.PI * 2;
          o.position.set(x + Math.cos(a) * r * 1.05, 0.03 + (1 - r) * 0.55 * Math.random() ** 0.35, TREASURY_Z + s * 3.35 + Math.sin(a) * r * 0.55);
          o.rotation.set(Math.random() * 0.9 - 0.45, Math.random() * 3, Math.random() * 0.9 - 0.45);
          o.updateMatrix();
          heap.push(o.matrix.clone());
        }
      }
    }
    many(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 10), gold, heap);
    yield;

    /* ---------- the crown ---------- */
    this.crown = buildCrown(kit, gold);
    live(this.crown.crown).position.set(CROWN_X, 2.75, TREASURY_Z);
    add(this.crown.crown);
    for (const s of [-1, 1]) brazier(CROWN_X + 0.6, TREASURY_Z + s * 2.6, 1.2);

    /* ---------- lights ---------- */
    into = this.scene; // never hidden: a change in the number of lamps means new shaders
    add(new THREE.HemisphereLight(0x33406a, 0x140d08, 0.4));
    add(this.torch);
    add(this.ahead);
    this.flameLights.forEach((l) => add(l));

    /* ---------- dust, kept in a box around the camera ---------- */
    const n = phone ? 160 : 360;
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).map(() => Math.random() * 16), 3));
    this.dust = add(new THREE.Points(dg, new THREE.PointsMaterial({ map: kit.glow, size: 0.05, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.dust.frustumCulled = false;
  }

  finish() {
    this.boat.traverse((o) => o.layers.set(UNMIRRORED));
    this.dust.layers.set(UNMIRRORED);
    // crop each photo to fill its frame
    for (const m of this.photos) {
      const t = m.material.map!;
      const img = t.image as { width: number; height: number } | null;
      if (!img) continue;
      const { width, height } = m.geometry.parameters;
      const k = img.width / img.height / (width / height);
      t.repeat.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k);
      t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2);
    }
  }

  resize(aspect: number) {
    super.resize(aspect);
    this.camera.fov = this.tall ? 68 : 50;
  }

  /* ---------- inputs: points on the screen are -1..1 ---------- */

  private point = new THREE.Vector2();
  /** Which photo is under this point of the screen, if any. */
  photoAt(x: number, y: number) {
    this.ray.setFromCamera(this.point.set(x, y), this.camera);
    this.ray.far = 11;
    const hit = this.ray.intersectObjects(this.photos)[0];
    return hit ? (hit.object.userData.photo as number) : 0;
  }
  /** What can be turned under this point of the screen, near enough to take hold of. */
  private under(x: number, y: number): Hand | null {
    const near = (p: THREE.Vector3, half: number) => {
      const c = this.look.copy(p).project(this.camera);
      const e = this.dir.set(p.x, p.y + half, p.z).project(this.camera);
      return Math.hypot((x - c.x) * this.camera.aspect, y - c.y) < Math.abs(e.y - c.y) * 1.05;
    };
    if (Math.abs(this.at - AT_MAP - 0.5) < 1) return near(ISLAND_AT, ISLAND_H / 2) ? this.land : null;
    const r = this.relics.find((o) => Math.abs(this.at - o.stop) < 0.45);
    return r && near(this.spot.copy(r.spin.position).setY(2.4), 1.45) ? r : null;
  }
  private spot = new THREE.Vector3();
  canTurn(x: number, y: number) {
    return this.under(x, y) !== null;
  }
  /** Take hold of it; false if there is nothing here. */
  take(x: number, y: number) {
    this.hand = this.under(x, y);
    if (this.hand) {
      this.hand.held = true;
      this.hand.push = 0;
    }
    return this.hand !== null;
  }
  pull(by: number) {
    if (!this.hand) return;
    this.hand.push = by * 0.0085;
    this.hand.turn += this.hand.push;
  }
  letGo() {
    if (this.hand) this.hand.held = false;
    this.hand = null;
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
  /** Where the seal is on screen: 0..1 from the top left, and its radius as a share of the width. */
  sealOnScreen() {
    const c = this.look.set(0, SEAL_Y, 2).project(this.camera);
    const e = this.dir.set(1.1, SEAL_Y, 2).project(this.camera);
    return { x: (c.x + 1) / 2, y: (1 - c.y) / 2, r: Math.abs(e.x - c.x) / 2 };
  }

  /* ---------- the frame ---------- */

  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private dir = new THREE.Vector3();

  frame(at: number, dt: number, t: number) {
    this.at = at;
    const { camera, mouse, pos } = this;
    const i = Math.min(STOPS.length - 2, Math.floor(at));
    const f = at - i;
    const e = f * 0.45 + smooth(f) * 0.55; // linger a little at each stop, without ever standing still
    const from = STOPS[i];
    const to = STOPS[i + 1];
    pos.copy((this.tall && from.posTall) || from.pos).lerp(this.dir.copy((this.tall && to.posTall) || to.pos), e);
    this.look.copy((this.tall && from.lookTall) || from.look).lerp(this.dir.copy((this.tall && to.lookTall) || to.look), e);
    // a phone on its side: the wall of the partners stands clear of the menu
    if (!this.tall && window.innerHeight < 500) this.look.y += 1.05 * clamp01(1 - Math.max(AT_PARTNERS - at, at - AT_PARTNERS_END, 0));
    // aboard until the boat touches the steps, then on foot
    const aboard = clamp01((pos.z - MOORED_Z - 2.2) / 3);
    const wet = at < AT_SEAL + 0.3;
    this.boat.visible = wet;
    if (wet) {
      this.boat.position.set(0, WATER_Y + Math.sin(t * 1.1) * 0.04, Math.max(MOORED_Z, pos.z - 2.2));
      this.boat.rotation.set(Math.sin(t * 0.8) * 0.01, 0, Math.sin(t * 0.9) * 0.014 - mouse.x * 0.05 * aboard);
      this.water.material.uniforms.time.value = t * 0.4;
      this.dawnlight.intensity = 1.3 * clamp01(1.6 - at);
    }
    pos.y += Math.sin((pos.x - pos.z) * 1.3) * 0.03 * (1 - aboard) + Math.sin(t * 1.1 + 0.4) * 0.05 * aboard;

    camera.position.copy(pos);
    camera.lookAt(this.look);
    camera.rotateY(-mouse.x * (this.tall ? 0.035 : 0.07)); // the last tap must not push the view off a narrow screen
    camera.rotateX(mouse.y * 0.035);
    camera.updateMatrixWorld();
    // at the door the water is behind and below the view: mirroring it would draw the whole scene again for nothing
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.water.visible = wet && this.frustum.intersectsBox(this.waterBox);

    /* the torch, toward the pointer; a warm glow always a little ahead */
    this.dir.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(pos).normalize();
    // far enough in front to reach the stone that is pointed at; a phone has no torch to point with
    const { phone } = this.gear.kit;
    this.torch.position.copy(pos).addScaledVector(this.dir, phone ? 2.8 : 3.6);
    this.torch.intensity = (phone ? 11 : 36) * (1 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1.7) + 0.05 * Math.sin(t * 23.7));
    camera.getWorldDirection(this.dir);
    // on the photo walk and at the partners it stays back, or it would burn a white spot into the picture in front
    const photos = smooth(clamp01(at - AT_PHOTO[0] + 1.2)) * (1 - smooth(clamp01(at - AT_PARTNERS_END - 0.3)));
    const focus = this.ahead.position.copy(pos).addScaledVector(this.dir, 7 + aboard * 7 - photos * 3.4);
    focus.y = 3.8;
    this.ahead.intensity = 26 + aboard * 34;
    this.ahead.distance = 26 + aboard * 20;

    /* flames: the two nearest to what we are looking at cast real light */
    let a: Flame | null = null;
    let b: Flame | null = null;
    let da = 1e9;
    let db = 1e9;
    for (const fl of this.flames) {
      const k = this.flicker(fl, t);
      fl.sprite.scale.set(fl.size * (0.9 + 0.1 * k), fl.size * 1.25 * k, 1);
      const d = fl.pos.distanceToSquared(focus);
      if (d < da) [b, db, a, da] = [a, da, fl, d];
      else if (d < db) [b, db] = [fl, d];
    }
    [a!, b!].forEach((fl, k) => {
      this.flameLights[k].position.copy(fl.pos);
      this.flameLights[k].intensity = fl.base * this.flicker(fl, t) * 1.3;
      this.flameLights[k].distance = 13;
    });

    this.walls.forEach((g, i) => (g.visible = this.tall === !!i && at > AT_PHOTO[0] && at < AT_MAP + 1));

    /* the sealed door: opened by pressing the seal, or simply by walking on */
    if (this.pressed >= 0) this.pressed += dt;
    this.heat += (this.heatTarget - this.heat) * (1 - Math.pow(0.01, dt));
    this.opened = Math.max(clamp01(this.pressed / 3.6), clamp01((at - AT_SEAL - 0.08) / 0.62));
    this.door.group.visible = at < AT_SEAL + 3;
    if (this.door.group.visible) {
      this.door.update(this.opened, this.heat, t);
      // while light bursts from the crack, it takes over the weaker of the two lamps
      if (this.door.power > 1) {
        const lamp = this.flameLights[1];
        lamp.position.set(0, SEAL_Y, 3.4);
        lamp.intensity = this.door.power;
        lamp.distance = 22;
      }
    }

    // the halves of the door do not move before 0.08, so until then nothing behind it can be seen
    this.inner.visible = this.opened > 0.08;
    // the treasury lies round a corner: from most of the gallery the end wall hides all of it (a limit with room to spare)
    this.vault.visible = pos.x > HALL_W || pos.z < GALLERY_END + 4 * (HALL_W + 0.4 - pos.x);

    /* the island turns with the pointer or a drag; the light on it hops from place to place */
    if (Math.abs(at - AT_MAP) < 3) {
      const { land } = this;
      if (!land.held) {
        land.turn += land.push;
        land.push *= Math.exp(-dt * 2.6);
        land.turn *= Math.exp(-dt * 0.35); // and slowly comes back
      }
      land.turn = THREE.MathUtils.clamp(land.turn, -0.85, 0.85);
      this.island.rotation.y = land.turn + mouse.x * 0.16 + Math.sin(t * 0.4) * 0.05;
      this.island.rotation.x = -mouse.y * 0.06;
      const n = this.places.length;
      const h = (t / 2.2) % n;
      const p = this.places[Math.floor(h)];
      const q = this.places[(Math.floor(h) + 1) % n];
      const k = smooth(clamp01((h % 1) * 2.4 - 1.4));
      this.pin.position.lerpVectors(p, q, k);
      this.pin.position.z += Math.sin(k * Math.PI) * 0.8;
    }

    /* the merch faces you as you come up to it, then turns slowly to show every side, until you turn it yourself */
    for (const r of this.relics) {
      const d = Math.abs(at - r.stop);
      r.spin.visible = d < 5;
      if (!r.spin.visible) continue;
      if (d > 0.8) {
        r.turn = r.push = 0;
        r.rest = 0;
      } else if (r.held) r.rest = -4;
      else {
        r.rest += dt;
        r.turn += r.push + 0.42 * dt * smooth(clamp01(r.rest / 1.5 - 0.5)) * clamp01(3 - d * 5) * (r.flat ? Math.cos(r.rest * 0.75) : 1);
        r.push *= Math.exp(-dt * 2.2);
      }
      r.spin.rotation.y = r.face + r.turn + Math.sign(at - r.stop) * smooth(clamp01(d - 0.12)) * 0.6 + mouse.x * 0.12;
      r.spin.position.y = 1.2 + Math.sin(t * 0.9 + r.stop) * 0.03;
    }

    /* the crown */
    const { crown, assemble } = this.crown;
    // its pieces stay out of sight while the merch is being looked at, then come out of the light
    const shown = smooth(clamp01((at - AT_CROWN + 0.66) / 0.24));
    crown.visible = shown > 0;
    if (crown.visible) {
      assemble(clamp01((at - AT_CROWN + 0.6) / 0.5), t); // whole when the words are up
      crown.rotation.y = t * 0.25;
      crown.scale.setScalar(Math.max(0.001, shown));
      crown.position.y = 2.75 + Math.sin(t * 0.9) * 0.05 + clamp01(at - AT_CROWN_END) * 0.9;
    }

    /* toward the light */
    const out = clamp01(at - AT_CROWN_END);
    this.sunlight.material.opacity = 0.2 + 0.25 * clamp01(at - AT_CROWN + 1) + out * 0.2;
    this.sunlight.scale.setScalar(9 + Math.sin(t * 0.8) * 0.3 + out * 4);
    this.exposure = 1.15 + smooth(out) * 0.35;

    /* dust */
    const arr = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const wrap = (n: number, c: number) => c + ((((n - c + 8) % 16) + 16) % 16) - 8;
    for (let j = 0; j < arr.count; j++) {
      arr.setXYZ(j, wrap(arr.getX(j) + Math.sin(t * 0.3 + j) * dt * 0.03, pos.x), wrap(arr.getY(j) + dt * 0.08, 4), wrap(arr.getZ(j), pos.z));
    }
    arr.needsUpdate = true;
  }
  private flicker = (fl: Flame, t: number) => 1 + 0.12 * Math.sin(t * 9 + fl.seed) + 0.08 * Math.sin(t * 17.3 + fl.seed * 2);
}

/** The open papyrus head of a column, cut from the stone: a bell of fine stems with eight broad leaves around its foot. */
function capitalGeometry() {
  const FOOT = 4.7;
  const TOP = 6.05;
  const bell = (k: number) => 0.4 + 0.06 * k + 0.4 * k ** 3.2; // how wide it is, 0 at the foot to 1 at the rim
  /** One sheet of stone; `at` gives angle, radius, height and how much light reaches it. */
  const sheet = (across: number, up: number, at: (u: number, v: number) => [number, number, number, number]) => {
    const g = new THREE.PlaneGeometry(1, 1, across, up);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const shade = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const [a, r, y, light] = at(uv.getX(i), uv.getY(i));
      pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
      uv.setXY(i, (a / Math.PI) * 1.5, y / 1.5);
      shade.fill(light, i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    g.computeVertexNormals();
    return g;
  };
  const STEMS = 20;
  const LEAVES = 8;
  const parts = [
    sheet(STEMS * 4, 10, (u, v) => {
      const round = Math.abs(Math.sin(u * Math.PI * STEMS)); // each stem swells between two grooves
      return [u * Math.PI * 2, bell(v) + (round - 0.6) * 0.045, FOOT + (TOP - FOOT) * v, 0.42 + 0.58 * round];
    }),
    // the flat top, under the block
    sheet(32, 1, (u, v) => [u * Math.PI * 2, 0.84 - 0.4 * v, TOP, 0.5]),
  ];
  for (let n = 0; n < LEAVES; n++) {
    parts.push(
      sheet(6, 8, (u, v) => {
        const side = u * 2 - 1;
        const wide = Math.sqrt(Math.max(0, 1 - v ** 2.4)) * (Math.PI / LEAVES) * 0.98;
        const k = v * 0.7;
        return [(n / LEAVES) * Math.PI * 2 + side * wide, bell(k) + 0.035 + 0.05 * (1 - side * side) + 0.09 * v ** 4, FOOT + (TOP - FOOT) * k, 0.55 + 0.45 * (1 - side * side)];
      }),
    );
  }
  return mergeGeometries(parts);
}
