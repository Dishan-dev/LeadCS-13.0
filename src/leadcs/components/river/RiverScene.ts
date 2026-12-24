import * as THREE from 'three';
import { AGENDA, SITE } from '../../data';
import { glowTexture, worldUV } from '../intro/TombScene';
import { buildJackal } from '../journey/sealedDoor';
import { clamp01 } from '../walk';
import { Finish } from '../finish';
import { affordable, batchStatic, lateGuests, prepareScene } from '../../lib/batch';
import { drawScale, lowerDrawScale } from '../../lib/quality';
import { HALL_BAY, buildHall, torchWeights } from './hall';
import { buildMonument, buildVeil, type Monument } from './monuments';
import { buildTitle, type Title } from './letters';
import {
  AT_OBELISK, AT_VEIL, AT_VEIL_END, AT_TITLE, GATE_Z, LETTERS_Z, MONUMENT_X, OBELISKS, PAVILIONS, HALL_START, RIVER_STOPS, VEIL_Z, courseX, riverHalf, riverX, type RiverStop,
} from './path';
import {
  buildBirds, buildBoat, buildRays, buildSky, buildWater, canvasTexture, cloth, frondTexture, lotusGeometry, palmGeometry, pyramidGeometry, reedGeometry, reedTexture, sway,
} from './props';

/* ------------------------------------------------------------------
   The Nile at dawn: the landing scene and the voyage to the temple.
   Stone and wood are the same Poly Haven (CC0) textures as the temple.
------------------------------------------------------------------- */

const A = '/assets/tomb/';
const smooth = (x: number) => x * x * (3 - 2 * x);
const ramp = (x: number, a: number, b: number) => smooth(clamp01((x - a) / (b - a)));

export class RiverScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.3, 700);
  private clock = new THREE.Clock(false);
  private phone = window.matchMedia('(pointer: coarse)').matches;
  private tall = false;
  private raf = 0;
  private loading = new THREE.LoadingManager();
  /** Resolves when everything is loaded and has been drawn once. */
  readonly prepared: Promise<void>;
  private warm = false;
  private running = false;
  private disposed = false;
  private res: number;
  private frameAvg = 16;
  private lastResCheck = 0;
  private frames = 0;
  private time = 0;

  private water!: ReturnType<typeof buildWater>;
  private finish: Finish;
  private hemi = new THREE.HemisphereLight(0x8fa0d0, 0x7a4526, 0.5);
  private rim = new THREE.DirectionalLight(0xff8a3a, 0);
  private rays = buildRays(720);
  private wind: { value: number }[] = [];
  private torches: { at: THREE.Vector3; sprite: THREE.Sprite }[] = [];
  private torchLights: THREE.PointLight[] = [];
  private lead = new THREE.PointLight(0xff9a48, 0, 46, 1.4);
  private shadowZ = 1e9;
  private sky!: ReturnType<typeof buildSky>;
  private sun = new THREE.DirectionalLight(0xffa45e, 0);
  private wide!: Title;
  private stacked!: Title;
  private birds!: ReturnType<typeof buildBirds>;
  private mist: THREE.Sprite[] = [];
  private boat!: THREE.Group;
  private monuments: Monument[] = [];
  private banners: ReturnType<typeof cloth>[] = [];
  private veil!: ReturnType<typeof buildVeil>;
  private painted = false;

  private mouse = new THREE.Vector2();
  private mouseTarget = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private at = -1;
  /** Seconds since the mist began to lift, or -1 while the intro still covers the river. */
  private dawn = -1;

  constructor(
    private canvas: HTMLCanvasElement,
    private read: () => number,
    private onFrame: (stop: number) => void,
    /** True once the temple has completely replaced the river. */
    private done: () => boolean,
    onProgress?: (amount: number) => void,
  ) {
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, powerPreference: 'high-performance' });
    this.res = Math.min(dpr, this.cap) * drawScale();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.scene.fog = new THREE.FogExp2(0xb0593a, 0.003);
    if (!this.phone) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
    }
    this.finish = new Finish(this.renderer, this.scene, this.camera, !this.phone, 0.34);
    this.prepared = new Promise((ok) => (this.loading.onLoad = () => void this.prepare(onProgress).then(ok)));
    this.build();
    this.onResize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.place(0, 0);
  }

  private get cap() {
    return Math.min(window.devicePixelRatio || 1, this.phone ? 1.25 : 1.5);
  }

  /* ---------- building ---------- */

  /** Loads everything onto the graphics chip and settles how sharp this device can draw it. */
  private async prepare(onProgress?: (amount: number) => void) {
    this.loading.onLoad = () => {};
    const draw = () => this.finish.render(0);
    await prepareScene({ renderer: this.renderer, scene: this.scene, camera: this.camera, into: this.phone ? 'both' : 'texture', draw, never: [this.tall ? this.wide.group : this.stacked.group], stopped: () => this.disposed, onProgress });
    if (this.disposed) return new Promise<void>(() => {});
    const full = this.cap;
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
    const { phone } = this;
    const loader = new THREE.TextureLoader(this.loading);
    loader.setCrossOrigin('anonymous');
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const tex = (file: string, color = true) => {
      const t = loader.load(A + file);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const pbr = (id: string, color: number) =>
      new THREE.MeshStandardMaterial({ map: tex(`${id}_diff.webp`), normalMap: tex(`${id}_nor.webp`, false), roughness: 0.92, color });
    const blocks = pbr('sandstone_blocks_08', 0xe2bd8c);
    const stone = pbr('old_sandstone_02', 0xd6b080);
    // dressed stone: the grain without the dark bands
    const smoothStone = new THREE.MeshStandardMaterial({ normalMap: stone.normalMap, roughness: 0.85, color: 0xa9713f });
    const tan = blocks.clone();
    tan.color.set(0xc08a5c);
    // far away in the morning haze, so the letters stand out against them
    const haze = blocks.clone();
    haze.color.set(0x8b7a7c);
    const wood = pbr('dark_wooden_planks', 0xb88358);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a640, metalness: 0.5, roughness: 0.32, emissive: 0x4a2606 });
    const glow = glowTexture();

    const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = this.scene) => (parent.add(o), o);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent?: THREE.Object3D) => add(new THREE.Mesh(geo, mat), parent);
    const block = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent?: THREE.Object3D, uv = 3) =>
      mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), uv), mat, parent);
    const halo = (size: number, opacity: number, color = 0xff8a3c) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, toneMapped: false, fog: false }));
      s.scale.setScalar(size);
      return s;
    };

    /* ---------- LEAD CS 13.0 ---------- */
    const body = stone.clone();
    body.color.set(0xa67a55);
    this.wide = buildTitle(false, body, blocks, stone.normalMap);
    this.stacked = buildTitle(true, body, blocks, stone.normalMap);
    for (const t of [this.wide, this.stacked]) {
      t.group.position.z = LETTERS_Z;
      add(t.group);
    }

    /* ---------- light and sky: the sun comes up exactly in the opening between the letters ---------- */
    const sunAngle = Math.atan2(this.wide.gapX, 76);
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
    const skyMap = loader.load('/assets/river/dawn.webp', () => {
      if (this.disposed) return;
      // the gold and the stone take their colour from this sky
      const studio = new THREE.Scene();
      const dome = buildSky(skyMap, sunAngle);
      dome.material.uniforms.day.value = 0.9;
      studio.add(dome);
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(studio, 0, 1, 1000).texture;
      pmrem.dispose();
    });
    this.sky = add(buildSky(skyMap, sunAngle));
    this.rays.position.set(Math.sin(sunAngle) * 365, 14, -Math.cos(sunAngle) * 365);
    this.rays.renderOrder = 1;
    add(this.rays);

    /* ---------- the water ---------- */
    let small: THREE.Object3D[] = [];
    this.water = add(buildWater({ phone, sun: toSun, sunColor: 0xff8a3c, color: 0x0b2228, w: 420, d: 520, hide: () => [this.boat, ...(phone ? small : small.slice(1))] }));
    this.water.position.z = -200;

    /* ---------- the banks ---------- */
    const bank = (x: number, z: number) => {
      const d = Math.abs(x - riverX(z)) - riverHalf(z);
      if (d < 0) return Math.max(-2, d * 0.4);
      const dune = ramp(d, 9, 70) * (6 + 4.5 * Math.sin(x * 0.045 + z * 0.028) + 3 * Math.sin(z * 0.07 - x * 0.021));
      return Math.min(1.1, d * 0.32) + Math.max(0, dune);
    };
    const land = new THREE.PlaneGeometry(400, 470, phone ? 90 : 120, phone ? 110 : 140).rotateX(-Math.PI / 2).translate(0, 0, -190);
    const lp = land.attributes.position as THREE.BufferAttribute;
    const lc = new Float32Array(lp.count * 3);
    const sand = new THREE.Color(0xd8a063);
    const green = new THREE.Color(0x59682f);
    const wet = new THREE.Color(0x5a3f25);
    const c = new THREE.Color();
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i);
      const z = lp.getZ(i);
      const d = Math.abs(x - riverX(z)) - riverHalf(z);
      lp.setY(i, bank(x, z));
      c.copy(wet).lerp(green, ramp(d, 0, 2.5)).lerp(sand, ramp(d + Math.sin(x * 0.4 + z * 0.3) * 2, 7, 17));
      c.toArray(lc, i * 3);
    }
    land.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    land.computeVertexNormals();
    const ripples = loader.load('/assets/river/sand_nor.webp');
    ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
    ripples.repeat.set(90, 105);
    mesh(land, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, normalMap: ripples, normalScale: new THREE.Vector2(1.2, 1.2) }));

    /* ---------- the skyline ---------- */
    for (const [x, z, h, casing] of [[-92, -272, 68, 0.24], [64, -322, 54, 0], [128, -335, 36, 0], [-168, -300, 40, 0.1]]) {
      const p = pyramidGeometry(h, casing);
      for (const m of [mesh(p.body, haze), mesh(p.tip, gold)]) {
        m.position.set(x, -1, z);
        m.rotation.y = 0.12;
      }
    }

    /* ---------- plants ---------- */
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const scatter = (count: number, near: number, far: number, size: [number, number]) =>
      Array.from({ length: count }, () => {
        const z = rnd(20, GATE_Z + 14);
        const side = Math.random() < 0.5 ? -1 : 1;
        const x = riverX(z) + side * (riverHalf(z) + rnd(near, far));
        return matrix.clone().compose(new THREE.Vector3(x, Math.max(-0.4, bank(x, z) - 0.15), z), turn.setFromAxisAngle(up, rnd(0, 6.3)).clone(), new THREE.Vector3().setScalar(rnd(...size)));
      });
    const plant = (geo: THREE.BufferGeometry, mat: THREE.Material, spots: THREE.Matrix4[]) => {
      const m = add(new THREE.InstancedMesh(geo, mat, spots.length));
      spots.forEach((s, i) => m.setMatrixAt(i, s));
      m.computeBoundingSphere();
      return m;
    };
    const [trunk, crown] = palmGeometry();
    const palms = scatter(phone ? 48 : 130, 5, 26, [0.85, 1.5]);
    const leaves = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
    plant(trunk, new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 1 }), palms);
    const fronds = leaves(frondTexture());
    const papyrus = leaves(reedTexture());
    this.wind.push(sway(fronds, 0.018), sway(papyrus, 0.06));
    plant(crown, fronds, palms);
    small = [plant(reedGeometry(), papyrus, scatter(phone ? 150 : 560, -1.2, 1.6, [0.7, 1.35]))];
    // lotus in the shallows, and a few drifting further out
    const [pad, flower] = lotusGeometry();
    const afloat = (n: number, near: number, far: number, size: [number, number]) =>
      Array.from({ length: n }, () => {
        const z = rnd(14, GATE_Z + 24);
        const side = Math.random() < 0.5 ? -1 : 1;
        return matrix.clone().compose(new THREE.Vector3(riverX(z) + side * (riverHalf(z) - rnd(near, far)), 0.035, z), turn.setFromAxisAngle(up, rnd(0, 6.3)).clone(), new THREE.Vector3().setScalar(rnd(...size)));
      });
    const pads = afloat(phone ? 120 : 420, 0.6, 5.5, [0.7, 1.9]);
    small.push(
      plant(pad, new THREE.MeshStandardMaterial({ color: 0x3f5a2a, roughness: 0.55, side: THREE.DoubleSide }), pads),
      plant(flower, new THREE.MeshStandardMaterial({ color: 0xf6c9d2, roughness: 0.6, emissive: 0x5a1f2c, emissiveIntensity: 0.4 }), pads.filter((_, i) => i % 5 === 0)),
    );

    /* ---------- birds behind the letters ---------- */
    this.birds = add(buildBirds(phone ? 34 : 80, 40, 3, LETTERS_Z));

    /* ---------- mist on the water ---------- */
    const fogMap = canvasTexture(128, 64, (g) => {
      const r = g.createRadialGradient(64, 32, 0, 64, 32, 62);
      r.addColorStop(0, 'rgba(255,236,214,0.9)');
      r.addColorStop(1, 'rgba(255,220,190,0)');
      g.setTransform(1, 0, 0, 0.5, 0, 16);
      g.fillStyle = r;
      g.fillRect(0, -32, 128, 128);
    });
    for (let i = 0; i < (phone ? 7 : 16); i++) {
      const s = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: fogMap, transparent: true, depthWrite: false, opacity: 0, fog: false })));
      s.position.set(rnd(-48, 48), rnd(0.6, 2.6), -18 - i * 5.4);
      s.scale.set(rnd(34, 62), rnd(7, 13), 1);
      this.mist.push(s);
    }

    /* ---------- the visitor's boat ---------- */
    this.boat = add(buildBoat(wood, gold));

    /* ---------- the three facts of the event ---------- */
    const granite = new THREE.MeshStandardMaterial({ color: 0x4a342f, roughness: 0.42, metalness: 0.15, normalMap: stone.normalMap, normalScale: new THREE.Vector2(0.18, 0.18) });
    [['02', 'DAYS'], ['FEB', '13-14'], ['VENUE', 'TBA']].forEach((lines, i) => {
      const o = OBELISKS[i];
      const m = buildMonument(lines, { granite, blocks, gold, relief: stone.normalMap });
      m.group.position.set(riverX(o.z) + o.side * MONUMENT_X, 0, o.z);
      m.group.rotation.y = -o.side * 0.3;
      add(m.group);
      this.monuments.push(m);
    });

    /* ---------- the pavilions of day one and day two ---------- */
    const column = new THREE.LatheGeometry([[0.5, 0], [0.5, 0.25], [0.34, 0.35], [0.36, 1.6], [0.28, 4.1], [0.33, 4.4], [0.62, 5], [0.62, 5.1], [0.3, 5.12]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    PAVILIONS.forEach((o, i) => {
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
        k.font = '170px "Caesar Dressing", serif';
        k.fillText(AGENDA[i].day.toUpperCase(), 320, 245);
        k.fillStyle = '#e8b243';
        k.font = '700 84px Cinzel, serif';
        k.fillText(AGENDA[i].date, 320, 375);
      });
      const b = mesh(banner.geo, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 }), g);
      b.position.set(0, 4.3, 2.5);
      this.banners.push(banner);
    });

    /* ---------- the veil of last year ---------- */
    this.veil = buildVeil({ stone: smoothStone, blocks, gold });
    this.veil.group.position.set(riverX(VEIL_Z), 0, VEIL_Z);
    add(this.veil.group);
    const id = SITE.aftermovieYoutubeId;
    const covers = [...(id ? [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`] : []), SITE.aftermoviePoster, '/assets/prophecy-crowd.jpg'].filter(Boolean);
    const covering = new THREE.TextureLoader(lateGuests(this.loading)).setCrossOrigin('anonymous');
    const cover = (n: number): void => {
      if (n >= covers.length) return;
      covering.load(
        covers[n],
        (t) => {
          if (this.disposed) return t.dispose();
          this.veil.paint(t.image as HTMLImageElement);
          t.dispose();
        },
        undefined,
        () => cover(n + 1),
      );
    };
    cover(0);

    /* ---------- the temple's water gate ---------- */
    const gate = add(new THREE.Group());
    gate.position.set(riverX(GATE_Z), 0, GATE_Z);
    const torch = (p: THREE.Vector3, size: number) => {
      const sprite = add(halo(size, 0.95, 0xff7a3c), gate);
      if (!phone) sprite.material.color.setRGB(2.6, 1.1, 0.34);
      sprite.position.copy(p);
      this.torches.push({ at: p.clone().add(gate.position), sprite });
    };
    for (const s of [-1, 1]) {
      const tower = new THREE.Shape([[7, -2], [38, -2], [33, 25], [8.6, 25]].map(([x, y]) => new THREE.Vector2(s * x, y)));
      mesh(worldUV(new THREE.ExtrudeGeometry(tower, { depth: 9, bevelEnabled: false }).translate(0, 0, -9), 4), blocks, gate);
      block(26.6, 1.8, 10.4, s * 20.8, 25, -4.5, smoothStone, gate);
      block(2, 11, 3, s * 6.6, -2, 0.6, smoothStone, gate);
      block(6, 3, 7, s * 11.2, -2, 4, blocks, gate);
      const dog = add(buildJackal(new THREE.MeshStandardMaterial({ color: 0x3f3632, roughness: 0.35, metalness: 0.35 })), gate);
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
    // the flooded hall inside, which dissolves into the same hall in the temple scene
    const paint = ['mural_545140', 'mural_548576'].map((m) => new THREE.MeshStandardMaterial({ map: tex(`${m}.webp`), roughness: 0.9, color: 0xe6d6bd }));
    const hall = buildHall({ count: 9, zNear: 10 - 0.4, zFar: -8 * HALL_BAY, blocks: tan, stone: smoothStone, gold, murals: paint });
    hall.group.position.z = -HALL_START;
    gate.add(hall.group);
    for (const t of hall.torches) torch(t.setZ(t.z - HALL_START).setY(4.5), 1.7);
    // far ahead, the seal of the temple
    const seal = add(halo(3, 0.7, 0xffb060), gate);
    seal.position.set(0, 4.1, -64);
    mesh(new THREE.PlaneGeometry(20, 20).translate(0, 5, -76), tan, gate);
    for (let i = 0; i < (phone ? 2 : 4); i++) this.torchLights.push(add(new THREE.PointLight(0xff9a48, 0, 20, 1.4)));
    add(this.lead);

    batchStatic(this.scene, [this.boat, ...this.veil.cloth, ...this.monuments.flatMap((m) => m.moving), this.wide.group, this.stacked.group]);
    if (!phone) {
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !(m.material instanceof THREE.MeshStandardMaterial)) return;
        m.receiveShadow = true;
        m.castShadow = m.geometry !== land;
      });
    }
  }

  /* ---------- inputs ---------- */

  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.tall = w / h < 0.8;
    this.finish.setSize(w, h, this.res);
    this.camera.aspect = w / h;
    this.camera.fov = this.tall ? 62 : 50;
    this.camera.updateProjectionMatrix();
    this.wide.group.visible = !this.tall;
    this.stacked.group.visible = this.tall;
    this.veil.group.scale.setScalar(this.tall ? 0.66 : 1);
  };

  /** The cursor, or a sideways drag on touch screens, leans the boat. */
  private onPointer = (e: PointerEvent) => {
    this.mouseTarget.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };

  /** The intro is dissolving: lift the mist and let the sun up. */
  land() {
    if (this.dawn < 0) this.dawn = 0;
  }

  /** Is the painted veil under this point of the screen? */
  overVeil(clientX: number, clientY: number) {
    if (!this.painted) return false;
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1)), this.camera);
    return this.ray.intersectObjects(this.veil.cloth).length > 0;
  }

  /** Middle of the veil in px from the top left of the canvas, or null while it is empty. */
  veilOnScreen() {
    if (!this.painted) return null;
    const p = this.veil.group.localToWorld(this.veil.middle.clone());
    p.project(this.camera);
    return p.z > 1 ? null : { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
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

  private aim = new THREE.Vector3();
  private tint = new THREE.Color();
  private lookOf(s: RiverStop, i: number, out: THREE.Vector3) {
    const [side, height, ahead] = (this.tall && s.lookTall) || s.look;
    const z = this.zOf(s) - ahead;
    return out.set((i === AT_TITLE ? 0 : courseX(z, this.gapX)) + side, height, z);
  }
  private zOf(s: RiverStop) {
    return (this.tall && s.zTall) || s.z;
  }
  private get gapX() {
    return (this.tall ? this.stacked : this.wide).gapX;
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
    const x = courseX(z, this.gapX);
    const heading = Math.atan2(courseX(z - 3, this.gapX) - x, 3);
    const lean = -this.mouse.x * 0.075 + Math.sin(t * 0.9) * 0.014;

    this.boat.position.set(x, Math.sin(t * 1.1) * 0.05, z);
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.012, -heading, lean, 'YXZ');

    this.camera.position.set(x - Math.sin(heading) * -2.2 - lean * 3, 3.15 + Math.sin(t * 1.1 + 0.4) * 0.06, z + Math.cos(heading) * 2.2);
    if (!this.tall) {
      const fov = 50 * ((a.zoom ?? 1) + ((b.zoom ?? 1) - (a.zoom ?? 1)) * smooth(f));
      if (Math.abs(fov - this.camera.fov) > 0.01) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
      }
    }
    this.lookOf(a, i, this.aim).lerp(this.lookOf(b, i + 1, new THREE.Vector3()), e);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.aim);
    this.camera.rotateY(-this.mouse.x * 0.05);
    this.camera.rotateX(this.mouse.y * 0.02);
    this.camera.rotateZ(lean * 0.45);
    this.camera.updateMatrixWorld();
    this.sky.position.copy(this.camera.position);
  }

  private loop = () => {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const raw = this.clock.getDelta();
    if (this.done()) return;
    if (!this.warm) return this.onFrame(this.read()); // still loading: the words are there already
    const dt = Math.min(0.05, raw);
    const t = (this.time += dt);
    this.frames++;

    const stop = this.read();
    this.at = this.at < 0 ? stop : this.at + (stop - this.at) * (1 - Math.pow(0.006, Math.min(0.2, raw)));
    const at = this.at;
    if (at > 0.4) this.land();
    if (this.dawn >= 0) this.dawn += dt;
    const { dawn } = this;
    this.mouse.lerp(this.mouseTarget, 1 - Math.pow(0.02, dt));
    this.place(at, t);

    /* sunrise: the letters rise out of the river one after the other, the light runs along them, then the birds go up */
    const inside = ramp(this.camera.position.z, GATE_Z + 4, GATE_Z - 16);
    const day = ramp(dawn, 0.4, 5.5);
    this.sun.intensity = (0.25 + 2.1 * ramp(dawn, 1.6, 5)) * (1 - inside);
    this.rim.intensity = (0.6 + 3.4 * day) * (1 - inside);
    this.hemi.intensity = 0.5 - 0.42 * inside;
    this.scene.environmentIntensity = (0.3 + 0.34 * day) * (1 - 0.93 * inside);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = 0.003 + 0.027 * inside * inside;
    fog.color.set(0x4a2a35).lerp(this.tint.set(0xb0593a), day).lerp(this.tint.set(0x07060b), inside);
    this.renderer.toneMappingExposure = 1.05 + 0.1 * inside;
    this.sky.material.uniforms.day.value = 0.85 * day + 0.15 * clamp01(at / 6);
    this.sky.material.uniforms.time.value = t;
    this.rays.material.uniforms.time.value = t;
    this.rays.material.uniforms.power.value = ramp(dawn, 1.8, 4.6) * 0.42 * clamp01(1.9 - at);
    this.rays.lookAt(this.camera.position);
    this.rays.visible = at < 1.9;
    for (const l of (this.tall ? this.stacked : this.wide).letters) {
      const up = clamp01((dawn - 0.5 - l.order * 0.1) / 2.6);
      if (!this.tall) l.rise.position.y = -11.5 * Math.pow(1 - up, 3);
      const k = ramp(dawn, 2.3 + l.order * 0.12, 3.2 + l.order * 0.12);
      l.face.emissiveIntensity = k * 0.05 + Math.sin(k * Math.PI) * 0.9;
    }
    // on tall screens the whole gateway comes up, letters and all
    this.stacked.group.position.y = -27 * Math.pow(1 - clamp01((dawn - 0.5) / 3.4), 3);
    for (const w of this.wind) w.value = t;
    if (!this.phone) {
      const z = Math.round((this.camera.position.z - 34) / 8) * 8;
      if (z !== this.shadowZ || (dawn > 0 && dawn < 6 && this.frames % 4 === 0) || (at > AT_OBELISK[0] - 1 && at < AT_VEIL_END + 1 && this.frames % 10 === 0)) {
        this.shadowZ = z;
        // move the shadow map in whole texels, or every shadow edge would shimmer as the boat advances
        const texel = 124 / 2048;
        const back = this.aim.set(-62, 34, 86).normalize();
        const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
        const over = back.clone().cross(right);
        const c = new THREE.Vector3(0, 0, z);
        c.addScaledVector(right, Math.round(c.dot(right) / texel) * texel - c.dot(right));
        c.addScaledVector(over, Math.round(c.dot(over) / texel) * texel - c.dot(over));
        this.sun.target.position.copy(c);
        this.sun.position.set(-62, 34, 86).add(c);
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.birds.material.uniforms.t.value = dawn - 2.9;
    this.birds.visible = dawn > 2.9 && dawn < 20;
    const lifting = 0.4 - 0.27 * ramp(dawn, 0, 6);
    this.mist.forEach((m, i) => {
      m.position.x += dt * (i % 2 ? 0.5 : -0.4);
      m.material.opacity = lifting * (0.5 + 0.3 * Math.sin(t * 0.3 + i)) * clamp01((this.camera.position.z - m.position.z - 5) / 14);
    });

    this.water.material.uniforms.time.value = t * 0.5;

    /* the monuments wake as the boat reaches them, and stay awake */
    this.monuments.forEach((m, i) => {
      m.group.visible = at < AT_OBELISK[i] + 1.6;
      m.wake(clamp01((at - AT_OBELISK[i] + 0.8) / 0.72), t);
    });
    this.banners.forEach((b, i) => b.blow(0.25 + 0.12 * Math.sin(t * 0.9 + i), t));

    /* the veil: dawn shines through the painting, then it parts for the boat */
    this.veil.group.visible = at > AT_VEIL - 4.5 && at < AT_VEIL_END + 1;
    if (this.veil.group.visible) {
      const open = clamp01((at - AT_VEIL_END - 0.02) / 0.32);
      this.painted = this.veil.ready && at > AT_VEIL - 0.45 && open < 0.05;
      this.veil.move(open, 0.12 + 0.5 * ramp(at, AT_VEIL - 0.9, AT_VEIL - 0.1), t);
    } else this.painted = false;

    /* torches: the two nearest the boat cast real light */
    if (at > AT_VEIL_END - 1) {
      const ahead = this.camera.position.z - 7;
      const far = (p: THREE.Vector3) => Math.abs(p.z - ahead);
      this.torches.sort((a, b) => far(a.at) - far(b.at));
      const shine = torchWeights(this.torches.map((o) => far(o.at)), this.torchLights.length);
      this.torches.forEach(({ at: p, sprite }, i) => {
        const k = 1 + 0.1 * Math.sin(t * 9 + p.z * 3 + p.x) + 0.06 * Math.sin(t * 17 + p.x);
        const size = p.y > 8 ? 3.4 : 1.7;
        sprite.scale.set(size * (0.9 + 0.1 * k), size * 1.25 * k, 1);
        if (i < shine.length) {
          this.torchLights[i].position.set(p.x * 0.86, p.y, p.z);
          this.torchLights[i].intensity = 62 * k * inside * shine[i];
        }
      });
    }

    // and a glow goes ahead of the boat, down the hall
    this.lead.position.set(0, 5.5, this.camera.position.z - 14);
    this.lead.intensity = 60 * inside;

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
    this.scene.environment?.dispose();
    this.finish.dispose();
    this.renderer.dispose();
  }
}
