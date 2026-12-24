import * as THREE from 'three';
import { AGENDA, SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { buildJackal } from '../journey/sealedDoor';
import { UNMIRRORED, builder, clamp01, live, placed, ramp, rnd, smooth, type Steps } from '../world/kit';
import { WorldScene, type Gear } from '../world/World';
import { HALL_BAY, buildHall } from './hall';
import { buildTitle, type Title } from './letters';
import {
  AT_OBELISK, AT_SAIL, AT_SAIL_END, AT_TITLE, GATE_Z, LETTERS_Z, OBELISKS, PAVILIONS, HALL_START, RIVER_STOPS, SAIL_Z, courseX, riverHalf, riverX, type RiverStop,
} from './path';
import {
  buildBirds, buildBoat, buildRays, buildSky, buildWater, canvasTexture, cloth, frondTexture, lotusGeometry, palmGeometry, pyramidGeometry, reedGeometry, reedTexture, sway,
} from './props';

/* ------------------------------------------------------------------
   The Nile at dawn: the landing scene and the voyage to the temple.
   Designed and built by Dishan (github.com/Dishan-dev/LeadCS-13.0); rebuilt here on the shared world so it runs light.
   Stone and wood are the same Poly Haven (CC0) textures as the temple.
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
  private torches: { at: THREE.Vector3; sprite: THREE.Sprite }[] = [];
  private wind: { value: number }[] = [];
  private shadowZ = NaN;
  private sky!: ReturnType<typeof buildSky>;
  private sunAngle = 0;
  private sun = new THREE.DirectionalLight(0xffa45e, 0);
  private wide?: Title;
  private stacked?: Title;
  private birds!: ReturnType<typeof buildBirds>;
  private mist: THREE.Sprite[] = [];
  private boat!: THREE.Group;
  private hall!: THREE.Group;
  private obelisks: { text: THREE.MeshStandardMaterial; tip: THREE.MeshStandardMaterial; halo: THREE.Sprite }[] = [];
  private banners: ReturnType<typeof cloth>[] = [];
  private movieBoat = live(new THREE.Group());
  private sail = cloth(9, 5.06);
  private movie!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private ray = new THREE.Raycaster();
  private count = 0;
  /** Seconds since the mist began to lift, or -1 while the intro still covers the river. */
  private dawn = -1;

  constructor(gear: Gear) {
    super(gear);
    this.bloom = 0.34;
    this.scene.fog = new THREE.FogExp2(0xb0593a, 0.003);
  }

  /* ---------- building ---------- */

  *build(): Steps {
    const { kit } = this.gear;
    const { phone } = kit;
    const { add, mesh, block, many } = builder(this.scene);
    const blocks = kit.pbr('sandstone_blocks_08', 0xe2bd8c);
    const stone = kit.pbr('old_sandstone_02', 0xd6b080);
    // dressed stone: the grain without the dark bands
    const smoothStone = new THREE.MeshStandardMaterial({ normalMap: stone.normalMap, roughness: 0.85, color: 0xa9713f });
    const tan = blocks.clone();
    tan.color.set(0xc08a5c);
    // far away in the morning haze, so the letters stand out against them
    const haze = blocks.clone();
    haze.color.set(0x8b7a7c);
    const wood = kit.pbr('dark_wooden_planks', 0xb88358);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a640, metalness: 0.5, roughness: 0.32, emissive: 0x4a2606 });
    const hide = <T extends THREE.Object3D>(o: T) => (o.traverse((c) => c.layers.set(UNMIRRORED)), o);

    /* ---------- LEAD CS 13.0 ---------- */
    const body = stone.clone();
    body.color.set(0xa67a55);
    this.titles = { body, blocks, relief: stone.normalMap };
    // only the arrangement this screen needs; the other is built if a phone is turned
    const title = yield* buildTitle(this.tall, body, blocks, stone.normalMap);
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
    const sand = new THREE.Color(0xd8a063);
    const green = new THREE.Color(0x59682f);
    const wet = new THREE.Color(0x5a3f25);
    const c = new THREE.Color();
    const ripples = kit.tex('/assets/river/sand_nor.webp', false);
    ripples.repeat.set(1, 1);
    const ground = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, normalMap: ripples, normalScale: new THREE.Vector2(1.2, 1.2) });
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
        uv.setXY(i, x / 4.44, z / 4.48);
        c.copy(wet).lerp(green, ramp(d, 0, 2.5)).lerp(sand, ramp(d + Math.sin(x * 0.4 + z * 0.3) * 2, 7, 17));
        c.toArray(colors, i * 3);
      }
      land.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const m = mesh(land, ground);
      m.userData.keep = true;
      m.receiveShadow = true;
      yield;
    }

    /* ---------- the skyline ---------- */
    for (const [x, z, h, casing] of [[-92, -272, 68, 0.24], [64, -322, 54, 0], [128, -335, 36, 0], [-168, -300, 40, 0.1]]) {
      const p = pyramidGeometry(h, casing);
      for (const m of [mesh(p.body, haze), mesh(p.tip, gold)]) {
        m.position.set(x, -1, z);
        m.rotation.y = 0.12;
      }
      yield;
    }

    /* ---------- plants ---------- */
    const scatter = (count: number, near: number, far: number, size: [number, number]) =>
      Array.from({ length: count }, () => {
        const z = rnd(20, GATE_Z + 14);
        const x = riverX(z) + (Math.random() < 0.5 ? -1 : 1) * (riverHalf(z) + rnd(near, far));
        return placed(x, Math.max(-0.4, bank(x, z) - 0.15), z, rnd(0, 6.3), rnd(...size));
      });
    const [trunk, crown] = palmGeometry();
    const palms = scatter(phone ? 48 : 120, 5, 26, [0.85, 1.5]);
    const leaves = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
    const fronds = leaves(frondTexture());
    const papyrus = leaves(reedTexture());
    this.wind.push(sway(fronds, 0.018), sway(papyrus, 0.06));
    const tall = [...many(trunk, new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 1 }), palms, 100), ...many(crown, fronds, palms, 100)];
    tall.forEach((m) => (m.castShadow = !phone));
    many(reedGeometry(), papyrus, scatter(phone ? 150 : 480, -1.2, 1.6, [0.7, 1.35]), 70).forEach(hide);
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
    this.birds = hide(add(buildBirds(phone ? 34 : 80, 40, 3, LETTERS_Z)));
    const fogMap = canvasTexture(128, 64, (g) => {
      const r = g.createRadialGradient(64, 32, 0, 64, 32, 62);
      r.addColorStop(0, 'rgba(255,236,214,0.9)');
      r.addColorStop(1, 'rgba(255,220,190,0)');
      g.setTransform(1, 0, 0, 0.5, 0, 16);
      g.fillStyle = r;
      g.fillRect(0, -32, 128, 128);
    });
    const puffs = phone ? 6 : 10;
    for (let i = 0; i < puffs; i++) {
      const s = hide(add(new THREE.Sprite(new THREE.SpriteMaterial({ map: fogMap, transparent: true, depthWrite: false, opacity: 0, fog: false }))));
      s.position.set(rnd(-48, 48), rnd(0.6, 2.6), -20 - i * (84 / puffs));
      s.scale.set(rnd(38, 66), rnd(7, 13), 1);
      this.mist.push(s);
    }
    yield;

    this.boat = add(live(buildBoat(wood, gold)));
    yield;

    /* ---------- three obelisks that light up ---------- */
    const lines = [['02', 'DAYS'], ['FEB', '13', '&', '14'], ['VENUE', 'SEALED']];
    for (const [i, o] of OBELISKS.entries()) {
      const g = add(new THREE.Group());
      g.position.set(riverX(o.z) + o.side * 10.6, 0, o.z);
      g.rotation.y = -o.side * 0.42;
      block(4.6, 2.6, 4.6, 0, -1.6, 0, blocks, g);
      block(3.6, 0.5, 3.6, 0, 1, 0, smoothStone, g);
      mesh(worldUV(new THREE.CylinderGeometry(0.98, 1.6, 9.6, 4, 1).rotateY(Math.PI / 4).translate(0, 6.3, 0), 3), smoothStone, g);
      const tip = gold.clone();
      mesh(new THREE.ConeGeometry(0.98, 1.5, 4).rotateY(Math.PI / 4).translate(0, 11.85, 0), tip, g);
      const map = canvasTexture(256, 1024, (k) => {
        k.fillStyle = '#fff';
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.font = '104px "Noto Sans Egyptian Hieroglyphs", serif';
        ['𓋹', '𓇳'].forEach((s, q) => k.fillText(s, 128, 90 + q * 130));
        lines[i].forEach((t, q) => {
          let size = 116;
          do k.font = `700 ${size}px Cinzel, serif`;
          while (k.measureText(t).width > 205 && (size -= 4));
          k.fillText(t, 128, 650 + (q - (lines[i].length - 1) / 2) * 128);
        });
        k.fillRect(24, 300, 208, 6);
        k.fillRect(24, 950, 208, 6);
      });
      const text = new THREE.MeshStandardMaterial({ color: 0x5a3616, alphaMap: map, transparent: true, emissive: 0xffa63c, emissiveIntensity: 0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
      const face = mesh(new THREE.PlaneGeometry(1.55, 7.2), text, g);
      face.position.set(0, 6, 0.95);
      face.rotation.x = -0.046;
      const halo = add(kit.halo(5, 0, 0xffa030), g);
      halo.position.set(0, 11.6, 0.4);
      this.obelisks.push({ text, tip, halo });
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

    /* ---------- the aftermovie boat ---------- */
    const hull = add(buildBoat(wood, gold), this.movieBoat);
    hull.scale.set(1.35, 1.15, 1.2);
    const pole = (r: number, len: number, y: number, z: number, flat = false) => {
      const geo = new THREE.CylinderGeometry(r * 0.8, r, len, 10);
      if (flat) geo.rotateZ(Math.PI / 2);
      mesh(geo.translate(0, y, z), wood, this.movieBoat);
    };
    pole(0.13, 8.4, 4.2, -0.25);
    pole(0.09, 9.6, 7.72, 0, true);
    pole(0.08, 9.2, 2.58, 0, true);
    const canvasSail = mesh(this.sail.geo, new THREE.MeshStandardMaterial({ color: 0xead2a4, side: THREE.DoubleSide, roughness: 0.95 }), this.movieBoat);
    canvasSail.position.set(0, 5.15, 0.05);
    canvasSail.userData.keep = true;
    this.movie = add(
      new THREE.Mesh(this.sail.geo, new THREE.MeshBasicMaterial({ map: kit.tex(SITE.aftermovieCover), color: 0xd8d8d8, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false })),
      this.movieBoat,
    );
    this.movie.position.copy(canvasSail.position);
    add(this.movieBoat);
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
    for (let i = 0; i < 3; i++) this.torchLights.push(add(new THREE.PointLight(0xff9a48, 0, i < 2 ? 20 : 46, 1.4)));
  }
  private titles!: { body: THREE.Material; blocks: THREE.Material; relief: THREE.Texture | null };

  finish() {
    const { renderer, kit } = this.gear;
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
    this.movieBoat.traverse((o) => (o.castShadow = false));
    this.hall.traverse((o) => (o.castShadow = o.receiveShadow = false));
    this.boat.traverse((o) => o.layers.set(UNMIRRORED));
  }

  /* ---------- inputs ---------- */

  resize(aspect: number) {
    super.resize(aspect);
    this.camera.fov = this.tall ? 62 : 50;
    this.movieBoat.scale.setScalar(this.tall ? 0.82 : 1);
    if (!this.wide && !this.stacked) return; // still building
    if (!(this.tall ? this.stacked : this.wide)) {
      const steps = buildTitle(this.tall, this.titles.body, this.titles.blocks, this.titles.relief);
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

  /** Is the aftermovie sail under this point of the screen (-1..1)? */
  overSail(x: number, y: number) {
    if (!this.movieBoat.visible || this.movie.material.opacity < 0.5) return false;
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return this.ray.intersectObject(this.movie).length > 0;
  }

  /** Middle of the sail, 0..1 from the top left of the screen, or null while it is empty. */
  sailOnScreen() {
    if (!this.movieBoat.visible || this.movie.material.opacity < 0.5) return null;
    const p = this.movie.getWorldPosition(this.tmp).project(this.camera);
    return p.z > 1 ? null : { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
  }

  /* ---------- the frame ---------- */

  private tmp = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private next = new THREE.Vector3();
  private tint = new THREE.Color();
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
    fog.density = 0.003 + 0.027 * inside * inside;
    fog.color.set(0x4a2a35).lerp(this.tint.set(0xb0593a), day).lerp(this.tint.set(0x07060b), inside);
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
    for (const w of this.wind) w.value = t;
    // the shadows only change when the boat has moved on, or while the letters are rising
    if (this.sun.castShadow && inside < 1) {
      const z = Math.round((camera.position.z - 34) / 16) * 16;
      if (z !== this.shadowZ || (dawn > 0 && dawn < 5 && this.count % 4 === 0)) {
        this.shadowZ = z;
        this.sun.target.position.set(0, 0, z);
        this.sun.position.set(-62, 34, z + 86);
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

    /* the obelisks wake as the boat reaches them, and stay lit */
    this.obelisks.forEach((o, i) => {
      const k = ramp(at, AT_OBELISK[i] - 0.62, AT_OBELISK[i] - 0.12);
      o.text.emissiveIntensity = k * (3.4 + Math.sin(t * 2 + i) * 0.25);
      o.tip.emissiveIntensity = 1 + k * 7;
      o.halo.material.opacity = k * 0.55;
    });
    if (at > 3 && at < AT_SAIL + 1) this.banners.forEach((b, i) => b.blow(0.25 + 0.12 * Math.sin(t * 0.9 + i), t));

    /* the other boat comes up the river, takes the wind, shows the film, and passes */
    const coming = Math.max(0, AT_SAIL - at);
    const going = Math.max(0, at - AT_SAIL_END);
    this.movieBoat.visible = coming < 3 && going < 1;
    if (this.movieBoat.visible) {
      const z = SAIL_Z - coming * 26 + going * 34;
      this.movieBoat.position.set(riverX(z) - (this.tall ? 4.4 : 5.2) - Math.min(1, going * 3) * 3.6, Math.sin(t * 0.9) * 0.06, z);
      this.movieBoat.rotation.set(0, 0.1, Math.sin(t * 0.7) * 0.02);
      this.sail.blow(ramp(at, AT_SAIL - 0.95, AT_SAIL - 0.4), t);
      this.movie.material.opacity = ramp(at, AT_SAIL - 0.5, AT_SAIL - 0.15);
    }

    /* torches: the two nearest the boat cast real light */
    this.hall.visible = camera.position.z < -230;
    if (at > AT_SAIL_END - 1) {
      const ahead = camera.position.z - 7;
      let a = -1;
      let b = -1;
      this.torches.forEach(({ at: p, sprite }, i) => {
        const k = 1 + 0.1 * Math.sin(t * 9 + p.z * 3 + p.x) + 0.06 * Math.sin(t * 17 + p.x);
        const size = p.y > 8 ? 3.4 : 1.7;
        sprite.scale.set(size * (0.9 + 0.1 * k), size * 1.25 * k, 1);
        const d = Math.abs(p.z - ahead);
        if (a < 0 || d < Math.abs(this.torches[a].at.z - ahead)) [a, b] = [i, a];
        else if (b < 0 || d < Math.abs(this.torches[b].at.z - ahead)) b = i;
      });
      [a, b].forEach((n, i) => {
        const p = this.torches[n].at;
        this.torchLights[i].position.set(p.x * 0.86, p.y, p.z);
        this.torchLights[i].intensity = 62 * (1 + 0.1 * Math.sin(t * 9 + p.z * 3 + p.x)) * inside;
      });
    }
    // and a glow goes ahead of the boat, down the hall
    this.torchLights[2].position.set(0, 5.5, camera.position.z - 14);
    this.torchLights[2].intensity = 60 * inside;
  }
}
