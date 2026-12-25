import * as THREE from 'three';
import { SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { UNMIRRORED, builder, clamp01, live, placed, ramp, rnd, smooth, type Steps } from '../world/kit';
import { WorldScene, type Gear } from '../world/World';
import { HALL_BAY, HALL_MURALS, buildHall, torchWeights } from './hall';
import { carvedStone, cornice, panel, roll, towerFace } from './carved';
import { countdown, highlights, type Board } from './boards';
import { buildTitle, granite, BASE_Y, type Letter, type Title, type TitleParts } from './letters';
import { buildMonument, buildVeil, type Monument } from './monuments';
import {
  AT_OBELISK, AT_TITLE, AT_VEIL, AT_VEIL_END, GATE_Z, LETTERS_Z, MONUMENT_X, OBELISKS, PAVILIONS, HALL_START, RIVER_STOPS, VEIL_Z, courseX, riverHalf, riverX, type RiverStop,
} from './path';
import { buildChart } from './chart';
import {
  buildBirds, buildBoat, buildRays, buildSky, buildWater, canvasTexture, dawnSky, lotusGeometry, palms, papyrus, pyramidStone,
  SAND, sandGround,
} from './props';

/* ------------------------------------------------------------------
   The Nile at dawn: the landing scene and the voyage to the temple.
   Designed and built by Dishan (github.com/Dishan-dev/LeadCS-13.0); rebuilt here on the shared world so it runs light.
   Stone is the same Poly Haven (CC0) stone as the temple.
------------------------------------------------------------------- */

/** Height of the ground beside the river. */
const bank = (x: number, z: number) => {
  const d = Math.abs(x - riverX(z)) - riverHalf(z);
  if (d < 0) return Math.max(-2, d * 0.4);
  const dune = ramp(d, 9, 70) * (6 + 4.5 * Math.sin(x * 0.045 + z * 0.028) + 3 * Math.sin(z * 0.07 - x * 0.021));
  return Math.min(1.1, d * 0.32) + Math.max(0, dune);
};

export class RiverScene extends WorldScene {
  declare water: ReturnType<typeof buildWater>;
  private hemi = new THREE.HemisphereLight(0x9fb2dc, 0x7d5a42, 0.6);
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
  private sun = new THREE.DirectionalLight(0xffd2a8, 0);
  private wide?: Title;
  private stacked?: Title;
  private birds!: ReturnType<typeof buildBirds>;
  private mist: THREE.Sprite[] = [];
  private boat!: THREE.Group;
  private chart!: ReturnType<typeof buildChart>;
  private hall!: THREE.Group;
  private monuments: Monument[] = [];
  private boards: Board[] = [];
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
    this.scene.fog = new THREE.FogExp2(0x8d6a78, 0.0032);
  }

  /* ---------- building ---------- */

  *build(): Steps {
    const { kit } = this.gear;
    const { phone } = kit;
    const { add, mesh, block, many } = builder(this.scene);
    const nature = yield* kit.models('nature');
    const ridges = yield* kit.models('letters');
    this.cat = (yield* kit.models('bastet')).cat;
    const blocks = kit.pbr('sandstone_blocks_08', 0xd9c4a6);
    const stone = kit.pbr('old_sandstone_02', 0xd6b080);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe6b777, metalness: 0.9, roughness: 0.32, emissive: 0x2a1708 });
    const carved = carvedStone(kit);
    const hide = <T extends THREE.Object3D>(o: T) => (o.traverse((c) => c.layers.set(UNMIRRORED)), o);

    /* ---------- LEAD CS 13.0 ---------- */
    this.titles = { kit, blocks, stone, ridges };
    // only the arrangement this screen needs; the other is built if a phone is turned
    const title = yield* buildTitle(this.tall, this.titles);
    add(this.stand(title));
    if (this.tall) this.stacked = title;
    else this.wide = title;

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
    this.sky = add(buildSky(kit.tex(dawnSky(kit.phone)), sunAngle));
    this.rays.position.set(Math.sin(sunAngle) * 365, 14, -Math.cos(sunAngle) * 365);
    this.rays.renderOrder = 1;
    hide(add(this.rays));
    yield;

    this.water = add(buildWater(this.gear, this.scene, this.camera, { sun: toSun, sunColor: 0xff8a3c, color: 0x0b2228, w: 420, d: 520 }));
    this.water.position.z = -200;
    yield;

    /* ---------- the banks, in strips, so the ones behind the boat are skipped ---------- */
    const pale = new THREE.Color(0xe4d8be);
    const green = new THREE.Color(0x5b6233);
    const wet = new THREE.Color(0x4a3524);
    const c = new THREE.Color();
    const ground = sandGround(kit);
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
        c.copy(wet).lerp(green, ramp(d, 0, 2.5)).lerp(SAND, ramp(d + Math.sin(x * 0.4 + z * 0.3) * 2, 5, 14)).lerp(pale, 0.5 * ramp(h, 2, 13) + 0.18 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2));
        c.toArray(colors, i * 3);
      }
      land.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const m = mesh(land, ground);
      m.userData.keep = true;
      m.receiveShadow = true;
      yield;
    }

    /* ---------- the skyline ---------- */
    const old = pyramidStone(kit, 0x9db0b4);
    const pyramids = [[-92, -272, 68, 0.12], [64, -322, 54, 1.69], [128, -335, 36, 3.26], [-168, -300, 40, 0.12]];
    /** Is this spot under a pyramid? */
    const buried = (x: number, z: number) => pyramids.some(([px, pz, h]) => Math.max(Math.abs(x - px), Math.abs(z - pz)) < h * 0.9 + 3);
    for (const [x, z, h, turn] of pyramids) {
      const p = mesh(nature.pyramid, old);
      p.userData.keep = true; // no shadow: the long one of the first fell on the temple like a pyramid poking through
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
        return [riverX(tz) + side * (riverHalf(tz) + Math.max(4, out + rnd(-6, 6))), tz];
      });
    })
      .flat()
      .filter(([x, z]) => !buried(x, z))
      .map(([x, z]) => placed(x, bank(x, z) - 0.12, z, 0, rnd(0.8, 1.55)));
    // a few at the ends of the title, where its sandbanks leave the shore
    if (!this.tall) for (const s of [-1, 1]) for (const [x, z, size] of [[50, -5, 1.2], [53, 2, 0.95], [56.5, -8, 1.4], [59, 3, 1.1]]) groves.push(placed(s * x, 0.7, LETTERS_Z + z, 0, size));
    grow(trees, groves);
    // nothing grows in front of the kiosks, so they can be read from the boat
    const clear = (m: THREE.Matrix4) => PAVILIONS.every((o) => Math.sign(m.elements[12] - riverX(o.z)) !== o.side || m.elements[14] < o.z - 4 || m.elements[14] > o.z + 18);
    // and some along the sandbanks of the title, thickest near the shores
    const byTheSteps = Array.from({ length: phone ? 26 : 64 }, (_, i) => placed((i % 2 ? 1 : -1) * (54 - 30 * Math.random() ** 1.7), -0.45, LETTERS_Z + rnd(11.2, 14), rnd(0, 6.3), rnd(0.35, 0.8)));
    grow(reeds, [...scatter(phone ? 110 : 260, -1.1, 1.6, [0.45, 1.05]).filter(clear), ...byTheSteps]).forEach(hide);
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
    this.chart = buildChart(kit, this.tall, yield* kit.models('hands'));
    hide(add(live(this.chart.group)));
    yield;

    /* ---------- the three facts of the event ---------- */
    const dark = granite(stone.normalMap);
    dark.color.set(0x43302a);
    for (const [i, lines] of [['02', 'DAYS'], ['FEB', '13-14'], ['VENUE', 'TBA']].entries()) {
      const o = OBELISKS[i];
      const m = buildMonument(lines, { kit, granite: dark, blocks, gold, relief: stone.normalMap, ridges });
      m.group.position.set(riverX(o.z) + o.side * MONUMENT_X, 0, o.z);
      m.group.rotation.y = -o.side * 0.3;
      add(m.group);
      this.monuments.push(m);
      yield;
    }

    /* ---------- two kiosks: the time that is left, and what is waiting, in glowing stone between the columns ---------- */
    const column = new THREE.LatheGeometry([[0.56, 0], [0.56, 0.25], [0.36, 0.34], [0.42, 1], [0.4, 2.2], [0.31, 3.9], [0.33, 4.1], [0.4, 4.4], [0.62, 4.86], [0.64, 4.96], [0.3, 5]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
    const turns = column.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < turns.count; i++) turns.setXY(i, turns.getX(i), turns.getY(i) * 2);
    const board = kit.pbr('old_sandstone_02', 0x7d5a3a);
    for (const [i, o] of PAVILIONS.entries()) {
      const g = add(new THREE.Group());
      g.position.set(riverX(o.z) + o.side * (riverHalf(o.z) + 1.5), 0, o.z);
      g.rotation.y = -o.side * 0.62;
      block(9.8, 3, 7.4, 0, -1.8, 0, blocks, g);
      block(5, 2.2, 2, 0, -1.8, 4.4, blocks, g);
      for (const x of [-3.9, 3.9]) for (const z of [-2.6, 2.6]) mesh(column, carved.lime, g).position.set(x, 1.2, z);
      for (const z of [-2.6, 2.6]) block(9.1, 1.25, 1.2, 0, 6.2, z, carved.lime, g, 4);
      for (const x of [-3.95, 3.95]) block(1.2, 1.25, 4, x, 6.2, 0, carved.lime, g, 4);
      mesh(panel('row', 9.1, 1.25, 0, 6.2, 3.21), carved.portal, g);
      mesh(roll([-4.6, 7.5, 3.25], [4.6, 7.5, 3.25], 0.13), carved.lime, g);
      mesh(cornice(9.2, 1.5, 6.5, 0, 7.55, 0), carved.portal, g);
      block(6.6, 4.5, 0.55, 0, 1.2, 2.4, board, g, 4);
      block(6.9, 0.32, 0.85, 0, 5.62, 2.4, carved.lime, g, 4);
      this.boards.push((i ? highlights : countdown)(g, { kit, ridges, relief: stone.normalMap }));
      yield;
    }

    /* ---------- the veil of last year ---------- */
    kit.tex(SITE.aftermovieCover);
    this.veil = buildVeil({ carved, blocks, gold });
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
    const onyx = new THREE.MeshStandardMaterial({ color: 0x2c2624, roughness: 0.3, metalness: 0.4 });
    // two leaning towers, carved from the foot to the cornice
    const [FOOT, HEAD, Y0, Y1]: [[number, number], [number, number], number, number] = [[7.6, 36], [8.8, 31.6], -2, 27.5];
    for (const s of [-1, 1]) {
      const tower = new THREE.Shape([[FOOT[0], Y0], [FOOT[1], Y0], [HEAD[1], Y1], [HEAD[0], Y1]].map(([x, y]) => new THREE.Vector2(s * x, y)));
      mesh(worldUV(new THREE.ExtrudeGeometry(tower, { depth: 9, bevelEnabled: false }).translate(0, 0, -9), 4), blocks, gate);
      mesh(towerFace(s, FOOT, HEAD, Y0, Y1, 0.03), carved.tower, gate);
      for (const k of [0, 1]) mesh(roll([s * FOOT[k], Y0, 0.05], [s * HEAD[k], Y1, 0.05], 0.36), carved.lime, gate);
      const middle = (HEAD[0] + HEAD[1]) / 2;
      const wide = HEAD[1] - HEAD[0];
      mesh(roll([s * HEAD[0], Y1, 0.1], [s * HEAD[1], Y1, 0.1], 0.4), carved.lime, gate);
      mesh(cornice(wide, 3, 9, s * middle, Y1 + 0.2, -4.5), carved.portal, gate);
      // the door posts
      block(2.4, 11.2, 11, s * 6.8, -2, -3.4, blocks, gate);
      mesh(panel('jamb', 2.3, 9.2, s * 6.8, 0, 2.13, s > 0), carved.portal, gate);
      block(3.8, 3, 5, s * 11.2, -2, 4, blocks, gate);
      const guard = mesh(this.cat, onyx, gate);
      guard.scale.setScalar(4.8);
      guard.position.set(s * 11.2, 1, 4);
      guard.rotation.y = -s * 0.3;
      torch(new THREE.Vector3(s * 8.6, 6.4, 3), 3.4);
    }
    block(16, 4, 11, 0, 9.2, -3.4, blocks, gate);
    mesh(panel('gods', 16, 3.78, 0, 9.3, 2.13), carved.portal, gate);
    mesh(roll([-8, 13.3, 2.15], [8, 13.3, 2.15], 0.26), carved.lime, gate);
    mesh(cornice(16, 3.2, 11, 0, 13.45, -3.4), carved.portal, gate);
    mesh(new THREE.SphereGeometry(0.86, 28, 16).scale(1, 1, 0.4).translate(0, 14.95, 2.5), gold, gate);
    yield;
    // the flooded hall inside, where the temple scene takes over
    const paint = HALL_MURALS.map(([id]) => new THREE.MeshStandardMaterial({ map: kit.tex(`/assets/tomb/mural_${id}.webp`), roughness: 0.9, color: 0xe6d6bd }));
    const hall = buildHall({ count: 9, zNear: 10 - 0.4, zFar: -8 * HALL_BAY, blocks, stone, gold, murals: paint, frieze: carved.portal });
    this.hall = add(live(hall.group), gate);
    this.hall.position.z = -HALL_START;
    for (const t of hall.torches) torch(t.setY(4.5), 1.7, this.hall);
    // far ahead the wall with the sealed door, where the temple scene has its own
    block(16, 14, 1, 0, -2, -62.5, blocks, gate);
    block(3.2, 4.6, 0.3, 0, 1.75, -61.95, stone, gate);
    block(4.4, 0.8, 0.7, 0, 6.35, -61.9, stone, gate);
    for (const s of [-1, 1]) {
      block(0.6, 5.1, 0.6, s * 1.9, 1.75, -61.9, stone, gate);
      const fire = add(kit.halo(1.4, 0.85), gate);
      fire.material.color.setRGB(2.4, 1.05, 0.34);
      fire.position.set(s * 3.2, 3.7, -60.4);
    }
    const seal = add(kit.halo(3, 0.7, 0xffb060), gate);
    seal.position.set(0, 4.45, -61.5);
    mesh(new THREE.PlaneGeometry(20, 20).translate(0, 5, -76), new THREE.MeshBasicMaterial({ color: 0x07060b, fog: false }), gate);
    for (let i = 0; i < (phone ? 2 : 4); i++) this.torchLights.push(add(new THREE.PointLight(0xff9a48, 0, 20, 1.4)));
    add(this.lead);
  }
  private titles!: TitleParts;

  finish() {
    const { renderer, kit } = this.gear;
    this.veil.paint(kit.picture(SITE.aftermovieCover, 1280, 720));
    // the gold and the stone take their colour from this sky
    const studio = new THREE.Scene();
    const dome = buildSky(kit.tex(dawnSky(kit.phone)), this.sunAngle);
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

  private cat!: THREE.BufferGeometry;
  /** Puts a title in the river, with two cats who keep watch where the boat goes through. */
  private stand({ group, gapX, stone }: Title) {
    for (const s of [-1, 1]) {
      const guard = new THREE.Mesh(this.cat, stone);
      guard.scale.setScalar(this.tall ? 2 : 3.1);
      guard.position.set(gapX + s * (this.tall ? 4.2 : 6.6), BASE_Y - 0.04, 1.2);
      guard.rotation.y = s * -0.25;
      group.add(guard);
    }
    group.position.z = LETTERS_Z;
    // kept together, so it can be hidden as a whole when the other arrangement takes over
    return live(group);
  }

  resize(aspect: number) {
    super.resize(aspect);
    this.camera.fov = this.tall ? 62 : 50;
    this.bloom = this.tall ? 0.18 : 0.34;
    this.veil?.group.scale.setScalar(this.tall ? 0.66 : 1);
    if (!this.wide && !this.stacked) return; // still building
    if (!(this.tall ? this.stacked : this.wide)) {
      const steps = buildTitle(this.tall, this.titles);
      let s = steps.next();
      while (!s.done) s = steps.next();
      const t = s.value;
      this.scene.add(this.stand(t));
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

  /** A hand on the great letters: the one it touches lights up. Returns its place in the name when it is a new touch, else -1. */
  touch(x: number, y: number) {
    if (this.here > 1.2 || this.here < -0.2 || this.dawn < 4) return -1;
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { origin, direction } = this.ray.ray;
    const group = this.title.group;
    // the point where the look meets the faces of the letters
    const k = (group.position.z + 1.2 - origin.z) / direction.z;
    if (!(k > 0)) return -1;
    const p = new THREE.Vector2(origin.x + direction.x * k - group.position.x, origin.y + direction.y * k - group.position.y);
    const l = this.title.letters.find((q) => q.box.containsPoint(p)) ?? null;
    const fresh = l !== null && l !== this.touched;
    this.touched = l;
    return fresh ? l.order : -1;
  }
  private touched: Letter | null = null;
  /** Where the buttons on the map lie (see chart.ts) and how much is to be seen of them, or null once the visitor looks up. */
  buttons() {
    const seen = 1 - clamp01((this.here + 0.96) / 0.3);
    return seen > 0 ? { seen, corners: [this.chart.place(0, this.camera), this.chart.place(1, this.camera)] } : null;
  }

  /** The stop the boat is at. */
  private here = 0;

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

  frame(along: number, dt: number, t: number) {
    /** 0 = bent over the map, 1 = looking up. */
    const gaze = clamp01(along + 1);
    const at = Math.max(0, along);
    this.here = along;
    this.count++;
    if (at > 0.4) this.land();
    // the sun waits until somebody looks
    if (this.dawn >= 0 && gaze > 0.3) this.dawn += dt;
    const { dawn, camera } = this;
    this.place(at, t);
    this.chart.read(camera, gaze, this.mouse, dt, t);

    /* The river lies in the last of the night, so that the title is the brightest thing on it: the first light runs along the old
       stone and it glows. The day itself breaks as the boat sails through the name. */
    const inside = ramp(camera.position.z, GATE_Z + 4, GATE_Z - 16);
    const daybreak = ramp(at, 0.55, 1.4);
    const day = ramp(dawn, 0.4, 5.5) * (0.2 + 0.8 * daybreak);
    this.sun.intensity = (0.2 + 2.15 * ramp(dawn, 1.6, 5) * (0.2 + 0.8 * daybreak)) * (1 - inside);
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
      this.rays.material.uniforms.power.value = ramp(dawn, 1.8, 4.6) * (0.12 + 0.3 * daybreak) * clamp01(1.9 - at);
      this.rays.lookAt(camera.position);
    }
    if (at < 2) {
      const { glow, halos } = this.title;
      glow.value = ramp(dawn, 1.6, 4.4);
      halos.forEach((h, i) => (h.material.opacity = 0.34 * ramp(dawn, 1.8 + i * 0.9, 4.2 + i * 0.6) * (1 + 0.08 * Math.sin(t * 0.7 + i))));
      for (const l of this.title.letters) {
        const k = ramp(dawn, 1.2 + l.order * 0.2, 2.7 + l.order * 0.2);
        l.face.color.copy(this.tint.set(0x7a6664)).lerp(l.lit, k);
        // lit from within once the sun has found it, with a slow shimmer that wanders along the words
        l.face.emissiveIntensity = k * (0.62 - 0.26 * daybreak + 0.08 * Math.sin(t * 0.9 - l.order * 0.55)) + Math.sin(k * Math.PI) * 0.35 + l.hot * 1.5;
        l.hot = l === this.touched ? Math.min(1, l.hot + dt * 9) : l.hot * Math.exp(-dt * 1.7);
      }
    }
    for (const p of this.plants) {
      p.time.value = t;
      p.light.setRGB(0.34, 0.3, 0.42).lerp(this.tint.setRGB(1, 0.95, 0.9), day);
    }
    // the shadows only change when the boat has moved on, or while the monuments rise or the veil moves
    if (this.sun.castShadow && inside < 1) {
      const z = Math.round((camera.position.z - 34) / 16) * 16;
      if (z !== this.shadowZ || (at > AT_OBELISK[0] - 1 && at < AT_VEIL_END + 1 && this.count % 10 === 0)) {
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

    if (at > AT_OBELISK[0] && at < AT_VEIL_END + 1) for (const b of this.boards) b.update(t);

    /* the veil: dawn shines through the painting, then it parts for the boat */
    this.veil.group.visible = at > AT_VEIL - 4.5 && at < AT_VEIL_END + 1;
    this.showing = false;
    if (this.veil.group.visible) {
      const open = clamp01((at - AT_VEIL_END - 0.02) / 0.32);
      this.showing = at > AT_VEIL - 0.45 && open < 0.05;
      this.veil.move(open, 0.05 + 0.18 * ramp(at, AT_VEIL - 0.9, AT_VEIL - 0.1), t);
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
