import { packed } from '../../lib/packed';
import * as THREE from 'three';
import { glowTexture, worldUV } from '../intro/TombScene';
import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

/* ------------------------------------------------------------------
   The throne hall: the same stone, fire and gold as the intro, with a
   colossal golden Nefertiti rising out of the hoard and two black temple
   cats on guard. The visitor's torch is a real light that moves over her.

   Nefertiti: scan of the bust in the Neues Museum, Berlin (CC0).
   Bastet: Thingiverse / Wikimedia Commons (CC BY 4.0), credited in public/credits.html.
   Stone: Poly Haven (CC0).
------------------------------------------------------------------- */

const T = '/assets/tomb/';

/** Statues are stored as int16 positions + int8 normals + indices ; z is up and they face -y. */
export async function loadStatue(name: string) {
  const b = await packed(`/assets/statues/${name}`);
  const [verts, count] = new Uint32Array(b, 0, 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(b, 8, verts * 4), 4, true));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, 8 + verts * 8, verts * 4), 4, true));
  const at = 8 + verts * 12;
  g.setIndex(new THREE.BufferAttribute(verts < 65536 ? new Uint16Array(b, at, count) : new Uint32Array(b, at, count), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.75);
  return g;
}

/** Something for gold to mirror: a dark room lit by fire. */
export function fireEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x2a1408, side: THREE.BackSide })));
  for (const [x, y, z, c, r] of [
    [-7, 1, 5, 0xff9a3c, 1.7],
    [7, 3, 3, 0xffb055, 1.5],
    [0, 5.4, 4, 0xffe2b0, 1.5],
    [-8, 4, -5, 0xc24a14, 2],
    [8, -1, -6, 0xc24a14, 2],
    [0, -5.6, 3, 0xb06a1c, 3.4],
  ] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z);
    s.add(m);
  }
  const t = pmrem.fromScene(s, 0.05).texture;
  pmrem.dispose();
  return t;
}

/** Heaps of real coins, one draw call: [x, z, radius, height, coins], plus loose ones scattered over the floor. */
export function coinHeaps(heaps: [number, number, number, number, number][], coin: THREE.Material, under: THREE.Material, loose: number, spread = 12) {
  const group = new THREE.Group();
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.013, 14), coin, heaps.reduce((n, h) => n + h[4], loose));
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const m4 = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const at = new THREE.Vector3();
  const rnd = Math.random;
  let k = 0;
  for (const [hx, hz, R, H, n] of heaps) {
    const core = new THREE.Mesh(new THREE.ConeGeometry(R * 0.94, H * 0.94, 36, 1, true), under);
    core.position.set(hx, H * 0.47, hz);
    group.add(core);
    for (let i = 0; i < n; i++) {
      const r = R * Math.sqrt(rnd());
      const a = rnd() * Math.PI * 2;
      const edge = rnd() < 0.08;
      e.set(edge ? Math.PI / 2 : (rnd() - 0.5) * 0.9, rnd() * Math.PI, (rnd() - 0.5) * 0.9);
      coins.setMatrixAt(k++, m4.compose(at.set(hx + Math.cos(a) * r, H * Math.pow(1 - r / R, 1.1) + 0.012, hz + Math.sin(a) * r), q.setFromEuler(e), one));
    }
  }
  for (let i = 0; i < loose; i++) {
    e.set((rnd() - 0.5) * 0.25, rnd() * Math.PI, (rnd() - 0.5) * 0.25);
    coins.setMatrixAt(k++, m4.compose(at.set((rnd() - 0.5) * spread, 0.008, rnd() * 5.5 - 0.5), q.setFromEuler(e), one));
  }
  coins.frustumCulled = false;
  group.add(coins);
  return group;
}

/** Phones get a sharper picture that never drops far; one saving its battery draws every 33 ms at any size, which is not slow. */
const coarse = window.matchMedia('(pointer: coarse)').matches;
const least = Math.min(window.devicePixelRatio || 1, coarse ? 1.3 : 0.75);

export class StatueStage {
  /** 0..1: the title leaving. */
  progress = 0;
  /** 0..1: the About text passing by. */
  about = 0;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  private statue = new THREE.Group();
  private cats: THREE.Object3D[] = [];
  private torch = new THREE.PointLight(0xffa552, 0, 16, 1.7);
  private flames: { s: THREE.Sprite; l: THREE.PointLight; base: number; seed: number; size: number }[] = [];
  private dust: THREE.Points;
  private mouse = new THREE.Vector2(-0.3, 0.1);
  private target = new THREE.Vector2(-0.3, 0.1);
  private still = prefersReducedMotion();
  private fine = isFinePointer();
  private raf = 0;
  private onScreen = false;
  private ready = false;
  private dead = false;
  private last = 0;
  private lit = 0;
  private res: number;
  private slow = 0;
  private io: IntersectionObserver;
  private tall = false;

  constructor(
    private canvas: HTMLCanvasElement,
    onReady?: () => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.res = Math.min(window.devicePixelRatio || 1, coarse ? 2 : 1.5);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const { scene } = this;
    scene.background = new THREE.Color(0x0a0605);
    scene.fog = new THREE.FogExp2(0x0a0605, 0.052);

    const manager = new THREE.LoadingManager();
    const loader = new THREE.TextureLoader(manager);
    const tex = (f: string, color = true) => {
      const t = loader.load(T + f);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const pbr = (id: string, tint: number) =>
      new THREE.MeshStandardMaterial({ map: tex(`${id}_diff.webp`), normalMap: tex(`${id}_nor.webp`, false), roughnessMap: tex(`${id}_rough.webp`, false), color: tint });
    const stone = pbr('sandstone_blocks_08', 0xb99b78);
    const smooth = pbr('old_sandstone_02', 0xa98560);
    const floor = pbr('red_sandstone_pavement', 0x7d6450);
    const env = fireEnv(this.renderer);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe9a93a, metalness: 1, roughness: 0.27, envMap: env, envMapIntensity: 1.15 });
    const coin = new THREE.MeshStandardMaterial({ color: 0xf0b030, metalness: 1, roughness: 0.16, envMap: env, envMapIntensity: 1.3 });
    const under = new THREE.MeshStandardMaterial({ color: 0xa06c14, metalness: 1, roughness: 0.34, envMap: env, envMapIntensity: 0.8 });
    const onyx = new THREE.MeshStandardMaterial({ color: 0x14100e, metalness: 0.35, roughness: 0.24, envMap: env, envMapIntensity: 1.5 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const o = new THREE.Mesh(g, m);
      scene.add(o);
      return o;
    };

    /* the hall: a back wall and two rows of round columns going off into the dark */
    add(worldUV(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 3), floor);
    add(worldUV(new THREE.BoxGeometry(60, 20, 1).translate(0, 10, -13), 2.6), stone);
    for (const x of [-10.5, -6.2, -1.9, 2.4, 6.7, 11]) {
      for (const z of [-5.2, -9.6]) {
        const shaft = new THREE.CylinderGeometry(0.95, 1.05, 14, 40, 1).translate(x, 7, z);
        // wrap the stone round the shaft at its real size
        const uv = shaft.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 6.4);
        add(shaft, stone);
        add(worldUV(new THREE.CylinderGeometry(1.35, 1.45, 0.42, 40).translate(x, 0.21, z), 1.6), smooth);
      }
    }

    /* the hoard */
    const heaps: [number, number, number, number, number][] = [
      [0, 0.1, 2.9, 0.75, 2300],
      [-2.5, 0.9, 1.5, 0.45, 700],
      [2.6, 0.7, 1.5, 0.5, 700],
      [-4.4, 1.7, 1.0, 0.2, 260],
      [4.3, 1.6, 1.1, 0.26, 300],
      [0.4, 2.3, 1.4, 0.2, 420],
    ];
    const hoard = coinHeaps(heaps, coin, under, 420);
    this.hoard = hoard;
    scene.add(hoard, this.statue);

    /* fire */
    const rnd = Math.random;
    const glow = glowTexture();
    const flame = (x: number, y: number, z: number, base: number, size: number) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.set(x, y + 0.34, z);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.17, 0.3, 24), gold);
      bowl.position.set(x, y, z);
      const l = new THREE.PointLight(0xff8f3a, 0, 15, 1.7);
      l.position.set(x, y + 0.5, z);
      scene.add(s, bowl, l);
      add(worldUV(new THREE.CylinderGeometry(0.2, 0.3, y - 0.12, 20).translate(x, (y - 0.12) / 2, z), 1), smooth);
      this.flames.push({ s, l, base, seed: rnd() * 100, size });
    };
    flame(-5.2, 2.1, -2.6, 46, 1.9);
    flame(5.6, 2.1, -2.6, 46, 1.9);

    /* light */
    scene.add(new THREE.HemisphereLight(0x4a3a52, 0x1a0c06, 0.4));
    const rim = new THREE.SpotLight(0xffd9a0, 260, 24, 0.42, 0.8, 1.6);
    rim.position.set(3.5, 11, -5);
    rim.target.position.set(0, 3, 0);
    const key = new THREE.SpotLight(0xffc583, 150, 22, 0.4, 0.9, 1.6);
    key.position.set(-5.5, 7.5, 7.5);
    key.target.position.set(0, 3.2, 0);
    this.rigs = new THREE.Group();
    this.rigs.add(rim, rim.target, key, key.target);
    scene.add(this.rigs, this.torch);

    /* dust hanging in the light */
    const N = 420;
    const p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) p.set([(rnd() - 0.5) * 14, rnd() * 7.5, rnd() * 9 - 4], i * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, size: 0.055, color: 0xffcf8a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(this.dust);

    const textures = new Promise<void>((r) => (manager.onLoad = () => r()));
    Promise.all([loadStatue('nefertiti'), loadStatue('bastet'), textures])
      .then(([queen, cat]) => {
        if (this.dead) return;
        const bust = new THREE.Mesh(queen, gold);
        bust.rotation.x = -Math.PI / 2;
        bust.scale.setScalar(2.75);
        bust.position.y = 2.95;
        this.statue.add(bust);
        for (const sx of [-1, 1]) {
          const c = new THREE.Mesh(cat, onyx);
          c.rotation.set(-Math.PI / 2, 0, sx * -0.22);
          c.scale.setScalar(1.05);
          c.position.set(sx * 3.3, 1.02, 1.0);
          const g = new THREE.Group();
          g.add(c);
          this.cats.push(g);
          scene.add(g);
        }
        this.onResize();
        return this.renderer.compileAsync(scene, this.camera);
      })
      .then(() => {
        if (this.dead) return;
        this.ready = true;
        this.draw(performance.now());
        onReady?.();
      })
      .catch(() => {});

    this.onResize();
    window.addEventListener('resize', this.onResize);
    if (this.fine && !this.still) window.addEventListener('pointermove', this.onMove, { passive: true });
    this.io = new IntersectionObserver(([en]) => {
      this.onScreen = en.isIntersecting;
      if (this.onScreen && !this.raf && !this.dead) this.raf = requestAnimationFrame(this.loop);
    });
    this.io.observe(canvas);
  }

  private hoard: THREE.Group;
  private rigs: THREE.Group;

  private onMove = (e: PointerEvent) => this.target.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);

  private onResize = () => {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.res);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.tall = w / h < 1;
    this.camera.fov = this.tall ? 44 : 32;
    // wide: she stands right of centre, leaving the left to the title; tall: centred, with the title under her chin
    const x = this.tall ? 0 : Math.min(2.9, 1.05 + this.camera.aspect * 0.95);
    for (const g of [this.statue, this.hoard, this.rigs, ...this.cats]) g.position.x = x;
    this.camera.updateProjectionMatrix();
    if (this.ready) this.draw(performance.now());
  };

  private loop = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.onScreen) return;
    if (this.ready && !document.hidden && !covered()) this.draw(now);
    this.raf = requestAnimationFrame(this.loop);
  };

  private draw(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const t = now / 1000;
    if (!this.fine) this.target.set(Math.sin(t * 0.5) * 0.7, 0.2 + Math.sin(t * 0.33) * 0.35);
    if (!this.still) this.mouse.lerp(this.target, 1 - Math.exp(-dt * 3.4));
    this.lit += ((covered() ? 0 : 1) - this.lit) * (1 - Math.exp(-dt * 1.4)); // the fires catch as the hall appears
    const lit = this.still ? 1 : this.lit;
    const p = this.progress;
    const ease = p * p * (3 - 2 * p);
    const sx = this.statue.position.x;

    const q = this.about;

    // she turns to profile and the camera comes in, then drifts up past her crown; she always keeps the right-hand side
    this.statue.rotation.y = -0.42 + this.mouse.x * 0.13 - ease * 0.93 + q * 0.5;
    const z = (this.tall ? 13.6 : 12.6) - ease * 3.6 - q * 1.2;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * z * this.camera.aspect;
    const x = this.tall ? 0 : THREE.MathUtils.lerp(0, sx - half * 0.53, ease);
    this.camera.position.set(x + this.mouse.x * 0.45, 2.7 + this.mouse.y * 0.22 + ease * 0.5 + q * 1.1, z);
    this.camera.lookAt(x + this.mouse.x * 0.12, (this.tall ? 1.9 : 3.0) + ease * 0.3 + q * 0.9, 0);
    this.camera.updateMatrixWorld();

    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * (this.camera.position.z - 2.9);
    this.torch.position.set(this.camera.position.x + this.mouse.x * halfH * this.camera.aspect, this.camera.position.y + this.mouse.y * halfH, 2.9);
    const flick = 1 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1.7) + 0.05 * Math.sin(t * 23.7);
    this.torch.intensity = 34 * flick * lit;
    for (const f of this.flames) {
      const j = 1 + 0.12 * Math.sin(t * 9 + f.seed) + 0.08 * Math.sin(t * 17.3 + f.seed * 2);
      f.s.scale.set(f.size * (0.9 + 0.1 * j) * lit, f.size * 1.25 * j * lit, 1);
      f.l.intensity = f.base * j * lit;
    }
    this.rigs.children.forEach((l, i) => i % 2 === 0 && ((l as THREE.SpotLight).intensity = (i ? 150 : 260) * lit));
    const a = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i) + dt * 0.1;
      a.setY(i, y > 7.5 ? 0 : y);
    }
    a.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);

    this.slow = dt > (coarse ? 0.037 : 0.03) && dt < 0.1 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 40 && this.res > least) {
      this.res = Math.max(least, this.res * 0.82);
      this.slow = 0;
      this.onResize();
    }
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onMove);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) for (const v of Object.values(m.material)) if (v instanceof THREE.Texture) v.dispose();
      (m.material as THREE.Material | undefined)?.dispose?.();
    });
    this.renderer.dispose();
  }
}

/** While the intro still covers the page there is nothing to draw. */
function covered() {
  const intro = document.querySelector<HTMLElement>('.prologue');
  if (!intro || intro.style.display === 'none' || prefersReducedMotion()) return false;
  const stage = intro.querySelector<HTMLElement>('[data-stage]');
  return !stage || stage.style.opacity === '' || Number(stage.style.opacity) > 0.985;
}
