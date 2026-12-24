import * as THREE from 'three';
import { AGENDA, SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { buildJackal } from '../journey/sealedDoor';
import { UNMIRRORED, builder, clamp01, live, placed, ramp, rnd, smooth, type Models, type Steps } from '../world/kit';
import { WorldScene, type Gear } from '../world/World';
import { HALL_BAY, buildHall, torchWeights } from './hall';
import { buildTitle, granite, type Title } from './letters';
import { buildMonument, buildVeil, type Monument } from './monuments';
import {
  AT_OBELISK, AT_TITLE, AT_VEIL, AT_VEIL_END, GATE_Z, LETTERS_Z, MONUMENT_X, OBELISKS, PAVILIONS, HALL_START, RIVER_STOPS, VEIL_Z, courseX, riverHalf, riverX, type RiverStop,
} from './path';
import {
  buildBirds, buildBoat, buildRays, buildSky, buildWater, canvasTexture, cloth, lotusGeometry, palms, papyrus, pyramidStone,
} from './props';

/* ------------------------------------------------------------------
   The Nile at dawn: the landing scene and the voyage to the temple.
   Designed and built by Dishan (github.com/Dishan-dev/LeadCS-13.0); rebuilt here on the shared world so it runs light.
   Stone is the same Poly Haven (CC0) stone as the temple.
------------------------------------------------------------------- */

const DAWN = '/assets/river/dawn.webp';

/** Height of the ground beside the river. */
const bank = (x: number, z: number) => {
  const d = Math.abs(x - riverX(z)) - riverHalf(z);
  if (d < 0) return Math.max(-2, d * 0.4);
  const dune = ramp(d, 9, 70) * (6 + 4.5 * Math.sin(x * 0.045 + z * 0.028) + 3 * Math.sin(z * 0.07 - x * 0.021));
  return Math.min(1.1, d * 0.32) + Math.max(0, dune);
};

export class RiverScene extends WorldScene {
  declare water: ReturnType<typeof buildWater>;
  private hemi = new THREE.HemisphereLight(0x8fa0d0, 0x7a4526, 0.5);
  private rim = new THREE.DirectionalLight(0xff8a3a, 0);
  private rays = buildRays(720);
  private torchLights: THREE.PointLight[] = [];
  /** A glow that goes ahead of the boat, down the hall. */
  private lead = new THREE.PointLight(0xff9a48, 0, 46, 1.4);
  private torches: { at: THREE.Vector3; sprite: THREE.Sprite }[] = [];
  private plants: ReturnType<typeof palms>[] = [];
  private shadowZ = NaN;
  private sky!: ReturnType<typeof buildSky>;
  private sunAngle = 0;
  private sun = new THREE.DirectionalLight(0xffb87c, 0);
  private wide?: Title;
  private stacked?: Title;
  private birds!: ReturnType<typeof buildBirds>;
  private mist: THREE.Sprite[] = [];
  private boat!: THREE.Group;
  private hall!: THREE.Group;
  private monuments: Monument[] = [];
  private banners: ReturnType<typeof cloth>[] = [];
  private veil!: ReturnType<typeof buildVeil>;
  /** The painting hangs closed in front of the visitor: it can be pressed. */
  private showing = false;
  private ray = new THREE.Raycaster();
  private count = 0;
  /** Seconds since the mist began to lift, or -1 while the intro still covers the river. */
  private dawn = -1;

  constructor(gear: Gear) {
    super(gear);
    this.camera.near = 0.3;
    this.bloom = 0.34;
    this.scene.fog = new THREE.FogExp2(0x8d6a78, 0.0032);
  }

  /* ---------- building ---------- */

  *build(): Steps {
    const { kit } = this.gear;
    const { phone } = kit;
    const { add, mesh, block, many } = builder(this.scene);
    const nature = yield* kit.models('nature');
    const ridges = yield* kit.models('letters');
    const blocks = kit.pbr('sandstone_blocks_08', 0xe2bd8c);
    const stone = kit.pbr('old_sandstone_02', 0xd6b080);
    // dressed stone: the grain without the dark bands
    const smoothStone = new THREE.MeshStandardMaterial({ normalMap: stone.normalMap, roughness: 0.85, color: 0xa9713f });
    const tan = blocks.clone();
    tan.color.set(0xc08a5c);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a640, metalness: 0.5, roughness: 0.32, emissive: 0x4a2606 });
    const hide = <T extends THREE.Object3D>(o: T) => (o.traverse((c) => c.layers.set(UNMIRRORED)), o);

    /* ---------- LEAD CS 13.0 ---------- */
    this.titles = { blocks, relief: stone.normalMap, ridges };
    // only the arrangement this screen needs; the other is built if a phone is turned
    const title = yield* buildTitle(this.tall, blocks, stone.normalMap, ridges);
    title.group.position.z = LETTERS_Z;
    add(title.group);
    if (this.tall) this.stacked = title;
    else this.wide = title;
    if (this.tall) live(title.group);

    /* ---------- light and sky: the sun comes up exactly in the opening between the letters ---------- */
    this.sunAngle = Math.atan2(this.tall ? 11.8 : title.gapX, 76);
    const { sunAngle } = this;
    const toSun = new THREE.Vector3(Math.sin(sunAngle), 0.075, -Math.cos(sunAngle)).normalize();
    add(this.hemi);
    this.sun.position.set(-62, 34, 52);
    add(this.sun);
    add(this.sun.target);
    this.rim.position.copy(toSun).multiplyScalar(100).setY(26);
    add(this.rim);
    if (!phone) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 0.08;
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -62;
      c.right = c.top = 62;
      c.far = 260;
      c.updateProjectionMatrix();
    }
    this.sky = add(buildSky(kit.tex(DAWN), sunAngle));
    this.rays.position.set(Math.sin(sunAngle) * 365, 14, -Math.cos(sunAngle) * 365);
    this.rays.renderOrder = 1;
    hide(add(this.rays));
    yield;

    this.water = add(buildWater(this.gear, this.scene, this.camera, { sun: toSun, sunColor: 0xff8a3c, color: 0x0b2228, w: 420, d: 520 }));
    this.water.position.z = -200;
    yield;

    /* ---------- the banks, in strips, so the ones behind the boat are skipped ---------- */
    const sand = new THREE.Color(0xc4b090);
    const pale = new THREE.Color(0xe4d8be);
    const green = new THREE.Color(0x5b6233);
    const wet = new THREE.Color(0x4a3524);
    const c = new THREE.Color();
    // the photo of the sand is grey: it brings the grain, the colours below bring the warmth
    const ground = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, map: kit.tex('/assets/river/sand.webp'), normalMap: kit.tex('/assets/river/sand_nor.webp', false), normalScale: new THREE.Vector2(1.5, 1.5),
    });
    ground.color.setScalar(4);
    const n = new THREE.Vector3();
    for (let k = 0; k < 6; k++) {
      const land = new THREE.PlaneGeometry(400, 78.4, phone ? 80 : 120, phone ? 16 : 24).rotateX(-Math.PI / 2).translate(0, 0, 6 - k * 78.33);
      const p = land.attributes.position as THREE.BufferAttribute;
      const uv = land.attributes.uv as THREE.BufferAttribute;
      const colors = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const z = p.getZ(i);
        const h = bank(x, z);
        const d = Math.abs(x - riverX(z)) - riverHalf(z);
        p.setY(i, h);
        n.set(h - bank(x + 1, z), 1, h - bank(x, z + 1)).normalize();
        land.attributes.normal.setXYZ(i, n.x, n.y, n.z);
        uv.setXY(i, x / 10, z / 11.19);
        c.copy(wet).lerp(green, ramp(d, 0, 2.5)).lerp(sand, ramp(d + Math.sin(x * 0.4 + z * 0.3) * 2, 5, 14)).lerp(pale, 0.5 * ramp(h, 2, 13) + 0.18 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2));
        c.toArray(colors, i * 3);
      }
      land.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const m = mesh(land, ground);
      m.userData.keep = true;
      m.receiveShadow = true;
      yield;
    }

    /* ---------- the skyline ---------- */
    const old = pyramidStone(kit, 0xb0b2b8);
    for (const [x, z, h, turn] of [[-92, -272, 68, 0.12], [64, -322, 54, 1.69], [128, -335, 36, 3.26], [-168, -300, 40, 0.12]]) {
      const p = mesh(nature.pyramid, old);
      p.scale.set(h, h, h);
      p.position.set(x, -1, z);
      p.rotation.y = turn;
      yield;
    }

    /* ---------- plants ---------- */
    const scatter = (count: number, near: number, far: number, size: [number, number]) =>
      Array.from({ length: count }, () => {
        const z = rnd(20, GATE_Z + 14);
        const x = riverX(z) + (Math.random() < 0.5 ? -1 : 1) * (riverHalf(z) + rnd(near, far));
        return placed(x, Math.max(-0.4, bank(x, z) - 0.15), z, rnd(0, 6.3), rnd(...size));
      });
    const trees = palms(kit);
    const reeds = papyrus(kit);
    this.plants.push(trees, reeds);
    const grow = (plant: typeof trees, spots: THREE.Matrix4[]) => {
      // far to near, which is the order they are blended in
      spots.sort((a, b) => a.elements[14] - b.elements[14]);
      return many(plant.geo, plant.mat, spots, 40).map((m) => {
        m.castShadow = !phone;
        m.customDepthMaterial = plant.shadow;
        return m;
      });
    };
    // palms stand in groups, as they do around a well, with open sand between them
    const groves = Array.from({ length: phone ? 15 : 26 }, (_, i) => {
      const z = 8 + ((GATE_Z + 14 - 8) * (i + rnd(0, 0.8))) / (phone ? 15 : 26);
      const side = i % 2 ? 1 : -1;
      const out = rnd(6, 24);
      return Array.from({ length: Math.round(rnd(2, 6)) }, () => {
        const tz = z + rnd(-6, 6);
        const x = riverX(tz) + side * (riverHalf(tz) + Math.max(4, out + rnd(-6, 6)));
        return placed(x, bank(x, tz) - 0.12, tz, 0, rnd(0.8, 1.55));
      });
    }).flat();
    grow(trees, groves);
    grow(reeds, scatter(phone ? 110 : 260, -1.1, 1.6, [0.45, 1.05])).forEach(hide);
    yield;
    // lotus in the shallows, and a few drifting further out
    const [pad, flower] = lotusGeometry();
    const pads = Array.from({ length: phone ? 120 : 380 }, () => {
      const z = rnd(14, GATE_Z + 24);
      return placed(riverX(z) + (Math.random() < 0.5 ? -1 : 1) * (riverHalf(z) - rnd(0.6, 5.5)), 0.035, z, rnd(0, 6.3), rnd(0.7, 1.9));
    });
    many(pad, new THREE.MeshStandardMaterial({ color: 0x3f5a2a, roughness: 0.55, side: THREE.DoubleSide }), pads, 100).forEach(hide);
    many(flower, new THREE.MeshStandardMaterial({ color: 0xf6c9d2, roughness: 0.6, emissive: 0x5a1f2c, emissiveIntensity: 0.4 }), pads.filter((_, i) => i % 5 === 0), 100).forEach(hide);

    /* ---------- birds behind the letters, mist on the water ---------- */
    this.birds = hide(add(buildBirds(phone ? 16 : 30, 40, 4, LETTERS_Z - 8)));
    const fogMap = canvasTexture(128, 64, (g) => {
      const r = g.createRadialGradient(64, 32, 0, 64, 32, 62);
      r.addColorStop(0, 'rgba(226,196,206,0.9)');
      r.addColorStop(1, 'rgba(214,176,190,0)');
      g.setTransform(1, 0, 0, 0.5, 0, 16);
      g.fillStyle = r;
      g.fillRect(0, -32, 128, 128);
    });
    const puffs = phone ? 6 : 10;
    for (let i = 0; i < puffs; i++) {
      const s = hide(add(new THREE.Sprite(new THREE.SpriteMaterial({ map: fogMap, transparent: true, depthWrite: false, opacity: 0, fog: false }))));
      s.position.set(rnd(-48, 48), rnd(0.6, 2.6), LETTERS_Z - 9 - i * (70 / puffs));
      s.scale.set(rnd(38, 66), rnd(7, 13), 1);
      this.mist.push(s);
    }
    yield;

    this.boat = add(live(buildBoat(kit, nature)));
    yield;

    /* ---------- the three facts of the event ---------- */
    const dark = granite(stone.normalMap);
    dark.color.set(0x43302a);
    for (const [i, lines] of [['02', 'DAYS'], ['FEB', '13-14'], ['VENUE', 'SEALED']].entries()) {
      const o = OBELISKS[i];
      const m = buildMonument(lines, { granite: dark, blocks, gold, relief: stone.normalMap, ridges });
      m.group.position.set(riverX(o.z) + o.side * MONUMENT_X, 0, o.z);
      m.group.rotation.y = -o.side * 0.3;
      add(m.group);
      this.monuments.push(m);
      yield;
    }

    /* ---------- the pavilions of day one and day two ---------- */
    const column = new THREE.LatheGeometry([[0.5, 0], [0.5, 0.25], [0.34, 0.35], [0.36, 1.6], [0.28, 4.1], [0.33, 4.4], [0.62, 5], [0.62, 5.1], [0.3, 5.12]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    for (const [i, o] of PAVILIONS.entries()) {
      const g = add(new THREE.Group());
      g.position.set(riverX(o.z) + o.side * (riverHalf(o.z) + 1.5), 0, o.z);
      g.rotation.y = -o.side * 0.62;
      block(9.4, 3, 7, 0, -1.8, 0, blocks, g);
      block(5, 2.2, 2, 0, -1.8, 4.2, blocks, g);
      for (const x of [-3.7, 3.7]) for (const z of [-2.5, 2.5]) mesh(column, smoothStone, g).position.set(x, 1.2, z);
      block(9, 0.7, 6.6, 0, 6.3, 0, smoothStone, g);
      block(9.8, 0.55, 7.4, 0, 7, 0, smoothStone, g);
      mesh(new THREE.BoxGeometry(9.1, 0.12, 0.05).translate(0, 6.65, 3.33), gold, g);
      const banner = cloth(5.2, 3.9);
      const map = canvasTexture(640, 480, (k) => {
        k.fillStyle = i ? '#1c4e63' : '#8a2c1a';
        k.fillRect(0, 0, 640, 480);
        k.strokeStyle = '#e8b243';
        k.lineWidth = 9;
        k.strokeRect(24, 24, 592, 432);
        k.fillStyle = '#f7e2b0';
        k.textAlign = 'center';
        k.font = '800 138px Cinzel, serif';
        k.fillText(AGENDA[i].day.toUpperCase(), 320, 240);
        k.fillStyle = '#e8b243';
        k.font = '700 84px Cinzel, serif';
        k.fillText(AGENDA[i].date, 320, 375);
      });
      const b = mesh(banner.geo, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 }), g);
      b.position.set(0, 4.3, 2.5);
      b.userData.keep = true;
      this.banners.push(banner);
      yield;
    }

    /* ---------- the veil of last year ---------- */
    kit.tex(SITE.aftermovieCover);
    this.veil = buildVeil({ stone: smoothStone, blocks, gold });
    this.veil.group.position.set(riverX(VEIL_Z), 0, VEIL_Z);
    add(this.veil.group);
    yield;

    /* ---------- the temple's water gate ---------- */
    const gate = add(new THREE.Group());
    gate.position.set(riverX(GATE_Z), 0, GATE_Z);
    const torch = (p: THREE.Vector3, size: number, parent: THREE.Object3D = gate) => {
      const sprite = add(kit.halo(size, 0.95, 0xff7a3c), parent);
      sprite.material.color.setRGB(2.6, 1.1, 0.34);
      sprite.position.copy(p);
      this.torches.push({ at: p.clone().add(gate.position).add(parent === gate ? new THREE.Vector3() : parent.position), sprite });
    };
    const dogStone = new THREE.MeshStandardMaterial({ color: 0x3f3632, roughness: 0.35, metalness: 0.35 });
    for (const s of [-1, 1]) {
      const tower = new THREE.Shape([[7, -2], [38, -2], [33, 25], [8.6, 25]].map(([x, y]) => new THREE.Vector2(s * x, y)));
      mesh(worldUV(new THREE.ExtrudeGeometry(tower, { depth: 9, bevelEnabled: false }).translate(0, 0, -9), 4), blocks, gate);
      block(26.6, 1.8, 10.4, s * 20.8, 25, -4.5, smoothStone, gate);
      block(2, 11, 3, s * 6.6, -2, 0.6, smoothStone, gate);
      block(6, 3, 7, s * 11.2, -2, 4, blocks, gate);
      const dog = add(buildJackal(dogStone), gate);
      dog.scale.setScalar(2);
      dog.position.set(s * 11.4, 1, 4.4);
      dog.rotation.y = s > 0 ? Math.PI : 0;
      torch(new THREE.Vector3(s * 6.6, 9.9, 2.1), 3.4);
    }
    block(16, 6, 9, 0, 9, -4.5, blocks, gate);
    block(17.4, 1.5, 10.4, 0, 15, -4.5, smoothStone, gate);
    mesh(new THREE.BoxGeometry(12, 0.25, 0.1).translate(0, 9.8, 0.05), gold, gate);
    // a winged sun over the opening
    mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.3, 40).rotateX(Math.PI / 2).translate(0, 12.4, 0.1), gold, gate);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(5 - k * 1.2, 0.34, 0.16).translate(s * (3.6 - k * 0.6), 12.75 - k * 0.45, 0.06), gold, gate);
    yield;
    // the flooded hall inside, where the temple scene takes over
    const paint = ['mural_545140', 'mural_548576'].map((m) => new THREE.MeshStandardMaterial({ map: kit.tex(`/assets/tomb/${m}.webp`), roughness: 0.9, color: 0xe6d6bd }));
    const hall = buildHall({ count: 9, zNear: 10 - 0.4, zFar: -8 * HALL_BAY, blocks: tan, stone: smoothStone, gold, murals: paint });
    this.hall = add(live(hall.group), gate);
    this.hall.position.z = -HALL_START;
    for (const t of hall.torches) torch(t.setY(4.5), 1.7, this.hall);
    // far ahead, the seal of the temple
    const seal = add(kit.halo(3, 0.7, 0xffb060), gate);
    seal.position.set(0, 4.1, -64);
    mesh(new THREE.PlaneGeometry(20, 20).translate(0, 5, -76), new THREE.MeshBasicMaterial({ color: 0x07060b, fog: false }), gate);
    for (let i = 0; i < (phone ? 2 : 4); i++) this.torchLights.push(add(new THREE.PointLight(0xff9a48, 0, 20, 1.4)));
    add(this.lead);
  }
  private titles!: { blocks: THREE.Material; relief: THREE.Texture | null; ridges: Models };

  finish() {
    const { renderer, kit } = this.gear;
    this.veil.paint(kit.picture(SITE.aftermovieCover, 1280, 720));
    // the gold and the stone take their colour from this sky
    const studio = new THREE.Scene();
    const dome = buildSky(kit.tex(DAWN), this.sunAngle);
    dome.material.uniforms.day.value = 0.9;
    studio.add(dome);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(studio, 0, 1, 1000).texture;
    pmrem.dispose();
    if (kit.phone) return;
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || o.userData.keep || !(m.material instanceof THREE.MeshStandardMaterial) || m.material.transparent) return;
      m.receiveShadow = true;
      m.castShadow = true;
    });
    this.boat.traverse((o) => (o.castShadow = false));
    this.hall.traverse((o) => (o.castShadow = o.receiveShadow = false));
    this.boat.traverse((o) => o.layers.set(UNMIRRORED));
  }

  /* ---------- inputs ---------- */

  resize(aspect: number) {
    super.resize(aspect);
    this.camera.fov = this.tall ? 62 : 50;
    this.veil?.group.scale.setScalar(this.tall ? 0.66 : 1);
    if (!this.wide && !this.stacked) return; // still building
    if (!(this.tall ? this.stacked : this.wide)) {
      const steps = buildTitle(this.tall, this.titles.blocks, this.titles.relief, this.titles.ridges);
      let s = steps.next();
      while (!s.done) s = steps.next();
      const t = s.value;
      t.group.position.z = LETTERS_Z;
      this.scene.add(t.group);
      if (this.tall) this.stacked = t;
      else this.wide = t;
    }
    if (this.wide) this.wide.group.visible = !this.tall;
    if (this.stacked) this.stacked.group.visible = this.tall;
  }

  /** The intro is dissolving: lift the mist and let the sun up. */
  land() {
    if (this.dawn < 0) this.dawn = 0;
  }

  /** Is the painted veil under this point of the screen (-1..1)? */
  overVeil(x: number, y: number) {
    if (!this.showing) return false;
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return this.ray.intersectObjects(this.veil.cloth).length > 0;
  }

  /** Where the button on the veil goes, 0..1 from the top left of the screen, or null while there is nothing to press. */
  veilOnScreen() {
    if (!this.showing) return null;
    const p = this.veil.group.localToWorld(this.tmp.copy(this.veil.middle)).project(this.camera);
    return p.z > 1 ? null : { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
  }

  /* ---------- the frame ---------- */

  private tmp = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private next = new THREE.Vector3();
  private tint = new THREE.Color();
  private back = new THREE.Vector3();
  private right = new THREE.Vector3();
  private over = new THREE.Vector3();
  private spot = new THREE.Vector3();
  private get title() {
    return (this.tall ? this.stacked : this.wide)!;
  }
  private zOf(s: RiverStop) {
    return (this.tall && s.zTall) || s.z;
  }
  private lookOf(s: RiverStop, i: number, out: THREE.Vector3) {
    const [side, height, ahead] = (this.tall && s.lookTall) || s.look;
    const z = this.zOf(s) - ahead;
    return out.set((i === AT_TITLE ? 0 : courseX(z, this.title.gapX)) + side, height, z);
  }

  /** Put the boat, and the visitor in it, at a point of the voyage. */
  private place(at: number, t: number) {
    const i = Math.min(RIVER_STOPS.length - 2, Math.floor(at));
    const f = at - i;
    const e = f * 0.5 + smooth(f) * 0.5;
    const a = RIVER_STOPS[i];
    const b = RIVER_STOPS[i + 1];
    const from = this.zOf(a);
    const z = from + (this.zOf(b) - from) * e;
    const { gapX } = this.title;
    const x = courseX(z, gapX);
    const heading = Math.atan2(courseX(z - 3, gapX) - x, 3);
    const lean = -this.mouse.x * 0.075 + Math.sin(t * 0.9) * 0.014;

    this.boat.position.set(x, Math.sin(t * 1.1) * 0.05, z);
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.012, -heading, lean, 'YXZ');

    const { camera } = this;
    if (!this.tall) {
      const fov = 50 * ((a.zoom ?? 1) + ((b.zoom ?? 1) - (a.zoom ?? 1)) * smooth(f));
      if (Math.abs(fov - camera.fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.position.set(x - Math.sin(heading) * -2.2 - lean * 3, 3.15 + Math.sin(t * 1.1 + 0.4) * 0.06, z + Math.cos(heading) * 2.2);
    this.lookOf(a, i, this.aim).lerp(this.lookOf(b, i + 1, this.next), e);
    camera.up.set(0, 1, 0);
    camera.lookAt(this.aim);
    camera.rotateY(-this.mouse.x * 0.05);
    camera.rotateX(this.mouse.y * 0.02);
    camera.rotateZ(lean * 0.45);
    camera.updateMatrixWorld();
    this.sky.position.copy(camera.position);
  }

  frame(at: number, dt: number, t: number) {
    this.count++;
    if (at > 0.4) this.land();
    if (this.dawn >= 0) this.dawn += dt;
    const { dawn, camera } = this;
    this.place(at, t);

    /* sunrise: the letters rise out of the river one after the other, the light runs along them, then the birds go up */
    const inside = ramp(camera.position.z, GATE_Z + 4, GATE_Z - 16);
    const day = ramp(dawn, 0.4, 5.5);
    this.sun.intensity = (0.25 + 2.1 * ramp(dawn, 1.6, 5)) * (1 - inside);
    this.rim.intensity = (0.6 + 3.4 * day) * (1 - inside);
    this.hemi.intensity = 0.5 - 0.42 * inside;
    this.scene.environmentIntensity = (0.3 + 0.34 * day) * (1 - 0.93 * inside);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = 0.0032 + 0.027 * inside * inside;
    fog.color.set(0x4a2a35).lerp(this.tint.set(0x8d6a78), day).lerp(this.tint.set(0x07060b), inside);
    this.exposure = 1.05 + 0.1 * inside;
    this.sky.material.uniforms.day.value = 0.85 * day + 0.15 * clamp01(at / 6);
    this.sky.material.uniforms.time.value = t;
    this.sky.visible = inside < 1;
    this.rays.visible = at < 1.9 && dawn > 1.8;
    if (this.rays.visible) {
      this.rays.material.uniforms.time.value = t;
      this.rays.material.uniforms.power.value = ramp(dawn, 1.8, 4.6) * 0.42 * clamp01(1.9 - at);
      this.rays.lookAt(camera.position);
    }
    if (at < 2) {
      for (const l of this.title.letters) {
        const up = clamp01((dawn - 0.5 - l.order * 0.1) / 2.6);
        if (!this.tall) l.rise.position.y = -11.5 * Math.pow(1 - up, 3);
        const k = ramp(dawn, 2.3 + l.order * 0.12, 3.2 + l.order * 0.12);
        l.face.emissiveIntensity = k * 0.05 + Math.sin(k * Math.PI) * 0.9;
      }
      // on tall screens the whole gateway comes up, letters and all
      if (this.stacked) this.stacked.group.position.y = -27 * Math.pow(1 - clamp01((dawn - 0.5) / 3.4), 3);
    }
    for (const p of this.plants) {
      p.time.value = t;
      p.light.setRGB(0.34, 0.3, 0.42).lerp(this.tint.setRGB(1, 0.95, 0.9), day);
    }
    // the shadows only change when the boat has moved on, or while something rises or the veil moves
    if (this.sun.castShadow && inside < 1) {
      const z = Math.round((camera.position.z - 34) / 16) * 16;
      if (z !== this.shadowZ || (dawn > 0 && dawn < 6 && this.count % 4 === 0) || (at > AT_OBELISK[0] - 1 && at < AT_VEIL_END + 1 && this.count % 10 === 0)) {
        this.shadowZ = z;
        // moved in whole texels, or every shadow edge would shimmer as the boat advances
        const texel = 124 / 2048;
        const { back, right, over, spot } = this;
        back.set(-62, 34, 86).normalize();
        right.set(0, 1, 0).cross(back).normalize();
        over.copy(back).cross(right);
        spot.set(0, 0, z);
        const [r, o] = [spot.dot(right), spot.dot(over)];
        spot.addScaledVector(right, Math.round(r / texel) * texel - r).addScaledVector(over, Math.round(o / texel) * texel - o);
        this.sun.target.position.copy(spot);
        this.sun.position.set(-62, 34, 86).add(spot);
        this.gear.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.birds.material.uniforms.t.value = dawn - 2.9;
    this.birds.visible = dawn > 2.9 && dawn < 20 && at < 3;
    const lifting = 0.44 - 0.28 * ramp(dawn, 0, 6);
    this.mist.forEach((m, i) => {
      m.position.x += dt * (i % 2 ? 0.5 : -0.4);
      m.material.opacity = lifting * (0.5 + 0.3 * Math.sin(t * 0.3 + i)) * clamp01((camera.position.z - m.position.z - 5) / 14);
      m.visible = m.material.opacity > 0.01;
    });

    this.water.material.uniforms.time.value = t * 0.5;

    /* the monuments wake as the boat reaches them, and stay awake */
    this.monuments.forEach((m, i) => {
      m.group.visible = at < AT_OBELISK[i] + 1.6;
      if (m.group.visible) m.wake(clamp01((at - AT_OBELISK[i] + 0.8) / 0.72), t);
    });
    if (at > 3 && at < AT_VEIL + 1) this.banners.forEach((b, i) => b.blow(0.25 + 0.12 * Math.sin(t * 0.9 + i), t));

    /* the veil: dawn shines through the painting, then it parts for the boat */
    this.veil.group.visible = at > AT_VEIL - 4.5 && at < AT_VEIL_END + 1;
    this.showing = false;
    if (this.veil.group.visible) {
      const open = clamp01((at - AT_VEIL_END - 0.02) / 0.32);
      this.showing = at > AT_VEIL - 0.45 && open < 0.05;
      this.veil.move(open, 0.12 + 0.5 * ramp(at, AT_VEIL - 0.9, AT_VEIL - 0.1), t);
    }

    /* torches: the nearest ones cast real light */
    this.hall.visible = camera.position.z < -230;
    if (at > AT_VEIL_END - 1) {
      const ahead = camera.position.z - 7;
      const far = (p: THREE.Vector3) => Math.abs(p.z - ahead);
      this.torches.sort((a, b) => far(a.at) - far(b.at));
      const shine = torchWeights(this.torches.map((o) => far(o.at)), this.torchLights.length);
      this.torches.forEach(({ at: p, sprite }, i) => {
        const k = 1 + 0.1 * Math.sin(t * 9 + p.z * 3 + p.x) + 0.06 * Math.sin(t * 17 + p.x);
        const size = p.y > 8 ? 3.4 : 1.7;
        sprite.scale.set(size * (0.9 + 0.1 * k), size * 1.25 * k, 1);
        if (i >= shine.length) return;
        this.torchLights[i].position.set(p.x * 0.86, p.y, p.z);
        this.torchLights[i].intensity = 62 * k * inside * shine[i];
      });
    }
    this.lead.position.set(0, 5.5, camera.position.z - 14);
    this.lead.intensity = 60 * inside;
  }
}
