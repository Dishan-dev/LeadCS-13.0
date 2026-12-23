import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { glowTexture, worldUV } from '../intro/TombScene';
import { Stage } from './Stage';
import { fireEnv, loadStatue } from './StatueStage';

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The tagline made visible: thousands of loose coins lift off the floor, circle, and together become the queen.
 * No single coin is the crown.
 */
export class CrownStage extends Stage {
  /** 0 = coins on the floor, 1 = the queen stands. */
  progress = 0;
  private p = 0;
  private drawn = -1;
  private queen = new THREE.Group();
  private coins: THREE.InstancedMesh | null = null;
  private N: number;
  private from!: Float32Array; // angle, radius, y, delay
  private goal!: Float32Array; // angle, radius, y, lift
  private flat!: THREE.Quaternion[];
  private face!: THREE.Quaternion[];
  private torch = new THREE.PointLight(0xffa552, 0, 15, 1.6);
  private halo: THREE.Sprite;

  constructor(canvas: HTMLCanvasElement, onReady?: () => void) {
    super(canvas, 1.12);
    this.N = window.innerWidth < 760 ? 3000 : 5200;
    const { scene } = this;
    scene.fog = new THREE.FogExp2(0x0a0605, 0.055);

    const manager = new THREE.LoadingManager();
    const loader = new THREE.TextureLoader(manager);
    const tex = (f: string, color = true) => {
      const t = loader.load('/assets/tomb/red_sandstone_pavement_' + f);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const floor = new THREE.MeshStandardMaterial({ map: tex('diff.webp'), normalMap: tex('nor.webp', false), roughnessMap: tex('rough.webp', false), color: 0x7d6450 });
    scene.add(new THREE.Mesh(worldUV(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 2.4), floor));

    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff9a3c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    this.halo.position.set(0, 3.1, -2.4);
    const key = new THREE.SpotLight(0xffdca8, 150, 24, 0.5, 0.9, 1.6);
    key.position.set(-3.5, 9, 6);
    key.target.position.set(0, 2.4, 0);
    const rim = new THREE.SpotLight(0xff7a2a, 170, 24, 0.7, 1, 1.6);
    rim.position.set(5, 6, -5);
    rim.target.position.set(0, 3, 0);
    scene.add(this.halo, key, key.target, rim, rim.target, this.torch, this.queen, new THREE.HemisphereLight(0x4a3a52, 0x1a0c06, 0.5));

    const textures = new Promise<void>((r) => (manager.onLoad = () => r()));
    void Promise.all([loadStatue('nefertiti'), textures]).then(([geo]) => {
      if (this.dead) return;
      this.mint(geo, new THREE.MeshStandardMaterial({ color: 0xf0b030, metalness: 1, roughness: 0.2, envMap: fireEnv(this.renderer), envMapIntensity: 1.15 }));
      void this.start(onReady);
    });
  }

  /** Give every coin a place on the floor and a place on the queen. */
  private mint(geo: THREE.BufferGeometry, gold: THREE.Material) {
    const { N } = this;
    const S = 2.55;
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
    const at = new THREE.Vector3();
    const n = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const turn = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    this.from = new Float32Array(N * 4);
    this.goal = new Float32Array(N * 4);
    this.flat = [];
    this.face = [];
    const e = new THREE.Euler();
    for (let i = 0; i < N; i++) {
      sampler.sample(at, n);
      at.multiplyScalar(S).applyMatrix4(turn);
      n.transformDirection(turn);
      at.addScaledVector(n, Math.random() * 0.02);
      const y = at.y + 2.72;
      const a = Math.atan2(at.z, at.x);
      this.goal.set([a, Math.hypot(at.x, at.z), y, 0.5 + Math.random() * 1.3], i * 4);
      // loose on the floor, thicker near the middle
      const r = 0.4 + Math.pow(Math.random(), 0.75) * 6.6;
      const heap = Math.max(0, 1 - r / 3.4) * 0.42 * Math.random();
      this.from.set([a - 1.6 - Math.random() * 2.6, r, 0.02 + heap, (y / 5.4) * 0.62 + Math.random() * 0.38], i * 4);
      this.flat.push(new THREE.Quaternion().setFromEuler(e.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5)));
      n.x += (Math.random() - 0.5) * 0.28;
      n.y += (Math.random() - 0.5) * 0.28;
      this.face.push(new THREE.Quaternion().setFromUnitVectors(up, n.normalize()));
    }
    this.coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 12), gold, N);
    this.coins.frustumCulled = false;
    this.queen.add(this.coins);
  }

  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private spin = new THREE.Quaternion();
  private axis = new THREE.Vector3(0.6, 0.2, 0.77).normalize();
  private v = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1);

  private gather(p: number) {
    if (!this.coins || Math.abs(p - this.drawn) < 0.0002) return;
    this.drawn = p;
    const { from, goal } = this;
    for (let i = 0; i < this.N; i++) {
      const k = i * 4;
      const raw = Math.min(1, Math.max(0, (p * 1.5 - from[k + 3] * 1.0) / 0.5));
      const t = smooth(raw);
      const a = from[k] + (goal[k] - from[k]) * t;
      const mid = Math.sin(Math.PI * raw);
      const r = from[k + 1] + (goal[k + 1] - from[k + 1]) * t + mid * 0.7;
      this.v.set(Math.cos(a) * r, from[k + 2] + (goal[k + 2] - from[k + 2]) * t + mid * goal[k + 3], Math.sin(a) * r);
      this.q.slerpQuaternions(this.flat[i], this.face[i], t);
      if (raw > 0 && raw < 1) this.q.multiply(this.spin.setFromAxisAngle(this.axis, (1 - t) * 14));
      this.coins.setMatrixAt(i, this.m4.compose(this.v, this.q, this.one));
    }
    this.coins.instanceMatrix.needsUpdate = true;
  }

  protected shape(aspect: number) {
    this.camera.fov = aspect < 1 ? 46 : 32;
  }

  protected frame(dt: number, t: number) {
    this.p += ((this.still ? 1 : this.progress) - this.p) * (this.still ? 1 : this.follow(6, dt));
    const p = this.p;
    this.gather(p);
    this.queen.rotation.y = (1 - smooth(p)) * -1.3 + 0.12 + this.mouse.x * 0.24;
    // begins low among the coins, rises with them
    const s = smooth(p);
    // the whole queen fits between the nav and the bottom edge; on wide screens she stands right of the words
    const aspect = this.camera.aspect;
    const tall = aspect < 1;
    this.camera.position.set(this.mouse.x * 0.3, 1.6 + s * 1.1 + this.mouse.y * 0.2, tall ? 14.5 : 12.2 + s * 1.5);
    this.camera.lookAt(0, tall ? 1.1 : 1.2 + s * 1.5, 0);
    if (!tall) this.camera.position.x -= Math.min(aspect, 2.4) * 1.2 * s;
    this.camera.updateMatrixWorld();
    const flick = 1 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1.7);
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 8;
    this.torch.position.set(this.mouse.x * half * this.camera.aspect, 2.4 + this.mouse.y * half, 3.2);
    this.torch.intensity = 46 * flick;
    this.halo.scale.setScalar(9 + s * 3);
    (this.halo.material as THREE.SpriteMaterial).opacity = s * 0.34 * flick;
  }
}
