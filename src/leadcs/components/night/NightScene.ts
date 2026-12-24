import * as THREE from 'three';
import { glowTexture } from '../intro/TombScene';
import { Finish } from '../finish';
import { affordable, batchStatic, prepareScene } from '../../lib/batch';
import { drawScale, lowerDrawScale } from '../../lib/quality';
import { buildTitle, type Title } from '../river/letters';
import { buildBoat, buildEveningSky, buildWater, palmGeometry, frondTexture, pyramidGeometry } from '../river/props';
import { clamp01, followPointer } from '../walk';

/* ------------------------------------------------------------------
   Evening: the last scene. Sunset behind the questions, then lantern night. The same river, the same boat and the
   same letters as at dawn, now lit by lanterns. The first one is lit
   from the boat; the light then spreads across the water and the sky.
------------------------------------------------------------------- */

const A = '/assets/tomb/';
const LETTERS_Z = -66;
const SUN_X = 80;

/* the light at sunset and at night: [sunset, night] */
const mixOf = (a: number, b: number) => [new THREE.Color(a), new THREE.Color(b)] as const;
const FOG = mixOf(0xb04a22, 0x141430);
const ABOVE = mixOf(0xffa070, 0x5a6db0);
const BELOW = mixOf(0x6a2c1c, 0x2a1a18);
const WATER = mixOf(0x3a1210, 0x050c1c);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => x * x * (3 - 2 * x);

type Lantern = { home: THREE.Vector3; drift: THREE.Vector3; delay: number; size: number; seed: number; floats: boolean };

export class NightScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 700);
  private clock = new THREE.Clock(false);
  private phone = window.matchMedia('(pointer: coarse)').matches;
  private finish: Finish;
  private raf = 0;
  private loading = new THREE.LoadingManager();
  /** Resolves when everything is loaded and has been drawn once. */
  readonly prepared: Promise<void>;
  private warm = false;
  private running = false;
  private disposed = false;
  private tall = false;
  private res: number;
  private frameAvg = 16;
  private lastResCheck = 0;
  private time = 0;
  /** Seconds since the first lantern was lit, or -1. */
  private lit = -1;
  private at = 0;
  /** 0 sunset, 1 night. */
  private dusk = -1;
  private sky!: ReturnType<typeof buildEveningSky>;
  private ambient = new THREE.HemisphereLight();
  private moon = new THREE.DirectionalLight(0x8ea4e8, 0);
  private sun = new THREE.DirectionalLight(0xff7a30, 0);
  private fog = new THREE.FogExp2(0x141430, 0.0042);
  private mouse = new THREE.Vector2();
  private mouseTarget = new THREE.Vector2();
  private unfollow: () => void;

  private wide!: Title;
  private stacked!: Title;
  private water!: ReturnType<typeof buildWater>;
  private boat!: THREE.Group;
  private lanterns: Lantern[] = [];
  private paper!: THREE.InstancedMesh;
  private glows!: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private shore = [-24, 0, 24].map(() => new THREE.PointLight(0xff8a3a, 0, 80, 1));
  private near = new THREE.PointLight(0xffa552, 0, 16, 1.6);

  /** @param read how late it is, and how far the footer has been scrolled; both 0..1 */
  constructor(private canvas: HTMLCanvasElement, private read: () => { dusk: number; lanterns: number }, private covered: () => boolean, onProgress?: (amount: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' });
    this.res = this.cap * drawScale();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene.fog = this.fog;
    this.finish = new Finish(this.renderer, this.scene, this.camera, !this.phone, 0.42);
    this.prepared = new Promise((ok) => (this.loading.onLoad = () => void this.prepare(onProgress).then(ok)));
    this.build();
    this.onResize();
    window.addEventListener('resize', this.onResize);
    this.unfollow = followPointer(this.mouseTarget);
  }

  private get cap() {
    return Math.min(window.devicePixelRatio || 1, this.phone ? 1.25 : 1.5);
  }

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
    const loader = new THREE.TextureLoader(this.loading);
    const tex = (file: string, color = true) => {
      const t = loader.load(A + file);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const pbr = (id: string, color: number) => new THREE.MeshStandardMaterial({ map: tex(`${id}_diff.webp`), normalMap: tex(`${id}_nor.webp`, false), roughness: 0.92, color });
    const blocks = pbr('sandstone_blocks_08', 0xc49a70);
    const stone = pbr('old_sandstone_02', 0xa67a55);
    const wood = pbr('dark_wooden_planks', 0xb88358);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a640, metalness: 0.5, roughness: 0.32, emissive: 0x4a2606 });
    const add = <T extends THREE.Object3D>(o: T) => (this.scene.add(o), o);
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);

    this.sky = add(buildEveningSky(loader.load('/assets/river/dawn.webp'), loader.load('/assets/river/night.webp')));
    add(this.ambient);
    add(this.moon).position.set(-40, 50, 30);
    // low behind the letters, so they stand dark against it with burning edges
    add(this.sun).position.set(SUN_X, 26, -200);
    this.shore.forEach((l, i) => add(l).position.set((i - 1) * 27, 5, LETTERS_Z + 26));
    add(this.near);

    this.wide = buildTitle(false, stone, blocks, null);
    this.stacked = buildTitle(true, stone, blocks, null);
    for (const t of [this.wide, this.stacked]) {
      t.group.position.z = LETTERS_Z;
      add(t.group);
    }
    this.stacked.group.scale.setScalar(0.86); // so the whole name fits a phone

    // the far bank
    const dark = blocks.clone();
    dark.color.set(0x3c3a52);
    for (const [x, z, h] of [[-92, -250, 68], [64, -290, 54], [140, -300, 36], [-175, -280, 40]]) {
      const p = new THREE.Mesh(pyramidGeometry(h).body, dark);
      p.position.set(x, -1, z);
      p.rotation.y = 0.12;
      add(p);
    }
    const bank = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(330, 5, 60).translate(0, -1.5, -190), new THREE.MeshStandardMaterial({ color: 0x3a3040, roughness: 1 }));
    add(bank);
    const [trunk, crown] = palmGeometry();
    const spots = Array.from({ length: this.phone ? 26 : 60 }, () => {
      const x = rnd(-120, 120);
      return new THREE.Matrix4().compose(new THREE.Vector3(x, -0.4, rnd(-142, -128)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6)), new THREE.Vector3().setScalar(rnd(1.1, 1.9)));
    });
    for (const [geo, mat] of [
      [trunk, new THREE.MeshStandardMaterial({ color: 0x33261f, roughness: 1 })],
      [crown, new THREE.MeshStandardMaterial({ map: frondTexture(), color: 0x55606a, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 })],
    ] as [THREE.BufferGeometry, THREE.Material][]) {
      const m = add(new THREE.InstancedMesh(geo, mat, spots.length));
      spots.forEach((s, i) => m.setMatrixAt(i, s));
      m.computeBoundingSphere();
    }

    this.boat = add(buildBoat(wood, gold));
    this.water = add(buildWater({ phone: this.phone, sunColor: 0x000000, color: 0x050c1c, w: 420, d: 320, distortion: 1.7, hide: () => [this.boat] }));
    this.water.position.z = -130;

    /* lanterns: number 0 is the one lit from the boat, the rest follow by distance */
    const n = this.phone ? 70 : 170;
    for (let i = 0; i < n; i++) {
      const floats = i % 5 < 2;
      const home = i === 0 ? new THREE.Vector3(1.9, 0.3, -1.6) : floats ? new THREE.Vector3(rnd(-34, 34), 0.3, rnd(-60, -5)) : new THREE.Vector3(rnd(-62, 62), rnd(1, 9), rnd(-120, -14));
      if (i && floats && Math.abs(home.x) < 2.6) home.x += Math.sign(home.x || 1) * 3;
      const away = Math.hypot(home.x - 1.9, home.z + 1.6);
      this.lanterns.push({
        home, floats, seed: Math.random() * 40, delay: i ? 1.1 + away * 0.045 + Math.random() * 1.2 : 0.2,
        drift: new THREE.Vector3(rnd(-0.25, 0.25), floats ? 0 : rnd(0.35, 0.85), floats ? rnd(0.02, 0.12) : rnd(-0.1, 0.25)),
        size: floats ? rnd(0.75, 1) : rnd(0.9, 1.5),
      });
    }
    const shape = new THREE.LatheGeometry([[0.2, 0], [0.27, 0.12], [0.31, 0.42], [0.24, 0.66], [0.12, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    this.paper = add(new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ color: this.phone ? new THREE.Color(1, 0.4, 0.09) : new THREE.Color(2.3, 0.85, 0.2), side: THREE.DoubleSide }), n));
    this.paper.frustumCulled = false;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.glows = add(
      new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { map: { value: glowTexture() }, scale: { value: 1 } },
          vertexShader: `attribute float glow; varying float g; uniform float scale;
            void main() { g = glow; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(420.0, scale * 3.4 * glow / -p.z); gl_Position = projectionMatrix * p; }`,
          fragmentShader: `uniform sampler2D map; varying float g;
            void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * t.r * t.a * 0.4 * min(g, 1.0), 1.0); }`,
        }),
      ),
    );
    this.glows.frustumCulled = false;
    batchStatic(this.scene, [this.boat, this.wide.group, this.stacked.group]);
  }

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
    this.camera.fov = this.tall ? 62 : 50;
    this.camera.updateProjectionMatrix();
    this.glows.material.uniforms.scale.value = (h * this.res) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.wide.group.visible = !this.tall;
    this.stacked.group.visible = this.tall;
  };

  setRunning(on: boolean) {
    if (on === this.running || this.disposed) return;
    this.running = on;
    if (on) {
      this.clock.start();
      this.loop();
    } else cancelAnimationFrame(this.raf);
  }

  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();

  private loop = () => {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || !this.warm || this.covered()) return;
    const raw = this.clock.getDelta();
    const dt = Math.min(0.05, raw);
    const t = (this.time += dt);
    const { lanterns: where, dusk } = this.read();
    this.dusk = this.dusk < 0 ? dusk : this.dusk + (dusk - this.dusk) * (1 - Math.pow(0.03, dt));
    const d = this.dusk;
    const dark = smooth(d);
    this.fog.color.lerpColors(FOG[0], FOG[1], dark);
    this.fog.density = lerp(0.0026, 0.0042, dark);
    this.ambient.color.lerpColors(ABOVE[0], ABOVE[1], dark);
    this.ambient.groundColor.lerpColors(BELOW[0], BELOW[1], dark);
    this.ambient.intensity = lerp(1.25, 0.75, dark);
    this.moon.intensity = 0.55 * dark;
    this.sun.intensity = 7 * (1 - smooth(clamp01(d * 1.5)));
    this.water.material.uniforms.waterColor.value.lerpColors(WATER[0], WATER[1], dark);
    this.sky.material.uniforms.dusk.value = d;
    this.sky.material.uniforms.time.value = t;
    this.at += (where - this.at) * (1 - Math.pow(0.01, dt));
    const evening = clamp01((d - 0.35) / 0.4);
    if (where > 0.02 && this.lit < 0) this.lit = 0;
    if (!evening) this.lit = -1;
    if (this.lit >= 0) this.lit += dt;
    this.mouse.lerp(this.mouseTarget, 1 - Math.pow(0.02, dt));

    /* the boat drifts on; at the very end the view lifts to follow the lanterns */
    const e = smooth(clamp01(this.at));
    const lean = -this.mouse.x * 0.06 + Math.sin(t * 0.9) * 0.014;
    this.boat.position.set(0, Math.sin(t * 1.1) * 0.05, 2 - e * 5);
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.012, 0, lean);
    this.camera.position.set(-lean * 3, 3.15 + Math.sin(t * 1.1 + 0.4) * 0.06 + e * 1.1, this.boat.position.z + 2.6);
    this.camera.lookAt(0, (this.tall ? 29 : lerp(15, 21, dark)) - e * (this.tall ? 31 : 20.5), LETTERS_Z);
    this.camera.rotateY(-this.mouse.x * 0.045);
    this.camera.rotateX(this.mouse.y * 0.02);
    this.camera.rotateZ(lean * 0.4);
    this.camera.updateMatrixWorld();

    /* lanterns */
    const pos = this.glows.geometry.attributes.position as THREE.BufferAttribute;
    const glow = this.glows.geometry.attributes.glow as THREE.BufferAttribute;
    let sum = 0;
    this.lanterns.forEach((l, i) => {
      const age = Math.max(0, this.lit - l.delay);
      const on = this.lit < 0 ? 0 : smooth(clamp01(age / 1.4)) * evening;
      sum += on;
      const { p } = this;
      if (l.floats) p.set(l.home.x + Math.sin(t * 0.13 + l.seed) * 0.9, 0.02 + Math.sin(t * 1.2 + l.seed) * 0.05, l.home.z + Math.sin(t * 0.1 + l.seed * 2) * 0.8);
      else {
        // rise, then start again from the water
        const h = (age * l.drift.y + l.home.y) % 46;
        p.set(l.home.x + Math.sin(t * 0.2 + l.seed) * 1.6 + l.drift.x * h, h, l.home.z + l.drift.z * h);
      }
      const edge = l.floats ? 1 : clamp01(p.y / 2) * clamp01((46 - p.y) / 10);
      this.s.setScalar(l.size * Math.max(0.0001, on * edge));
      this.m.compose(p, this.q.setFromAxisAngle(this.s.clone().set(0, 0, 1), Math.sin(t * 0.8 + l.seed) * 0.08), this.s);
      this.paper.setMatrixAt(i, this.m);
      pos.setXYZ(i, p.x, p.y + 0.35 * l.size, p.z);
      glow.setX(i, on * edge * l.size * (0.9 + 0.1 * Math.sin(t * 7 + l.seed)));
    });
    this.paper.instanceMatrix.needsUpdate = true;
    pos.needsUpdate = glow.needsUpdate = true;

    const all = sum / this.lanterns.length;
    this.shore.forEach((l, i) => (l.intensity = 34 * all * (1 + 0.05 * Math.sin(t * 3 + i * 2))));
    this.near.position.set(1.9, 1.2, -1.6);
    this.near.intensity = 16 * evening * clamp01(this.lit / 1.5) * (1 + 0.08 * Math.sin(t * 8));
    for (const l of (this.tall ? this.stacked : this.wide).letters) l.face.emissiveIntensity = smooth(clamp01((this.lit - 2 - l.order * 0.16) / 1.6)) * (0.34 + 0.03 * Math.sin(t * 1.6 + l.order)) * evening;

    this.water.material.uniforms.time.value = t * 0.4;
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
  };

  dispose() {
    this.setRunning(false);
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.unfollow();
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
