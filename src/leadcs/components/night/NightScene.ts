import * as THREE from 'three';
import { buildTitle, type Title } from '../river/letters';
import { buildBoat, buildSky, buildWater, frondTexture, palmGeometry, pyramidGeometry } from '../river/props';
import { UNMIRRORED, builder, clamp01, live, placed, rnd, smooth, type Steps } from '../world/kit';
import { WorldScene, type Gear } from '../world/World';

/* ------------------------------------------------------------------
   Lantern night: the last scene. The same river, the same boat and the
   same letters as at dawn, now lit by lanterns. The first one is lit
   from the boat; the light then spreads across the water and the sky.
   Designed and built by Dishan (github.com/Dishan-dev/LeadCS-13.0);
   rebuilt here on the shared world so it runs light.
------------------------------------------------------------------- */

const LETTERS_Z = -66;

type Lantern = { home: THREE.Vector3; drift: THREE.Vector3; delay: number; size: number; seed: number; floats: boolean };

export class NightScene extends WorldScene {
  declare water: ReturnType<typeof buildWater>;
  /** Seconds since the first lantern was lit, or -1. */
  private lit = -1;
  private wide?: Title;
  private stacked?: Title;
  private stones!: [THREE.Material, THREE.Material];
  private boat!: THREE.Group;
  private lanterns: Lantern[] = [];
  private paper!: THREE.InstancedMesh;
  private glows!: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private shore = [-24, 0, 24].map(() => new THREE.PointLight(0xff8a3a, 0, 80, 1));
  private near = new THREE.PointLight(0xffa552, 0, 16, 1.6);

  constructor(gear: Gear) {
    super(gear);
    this.exposure = 1.15;
    this.bloom = 0.42;
    this.scene.fog = new THREE.FogExp2(0x141430, 0.0042);
  }

  *build(): Steps {
    const { kit } = this.gear;
    const { phone } = kit;
    const { add, mesh, many } = builder(this.scene);
    const blocks = kit.pbr('sandstone_blocks_08', 0xc49a70);
    const stone = kit.pbr('old_sandstone_02', 0xa67a55);
    this.stones = [stone, blocks];
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a640, metalness: 0.5, roughness: 0.32, emissive: 0x4a2606 });

    add(buildSky(kit.tex('/assets/river/night.webp'), 0, true));
    add(new THREE.HemisphereLight(0x5a6db0, 0x2a1a18, 0.75));
    add(new THREE.DirectionalLight(0x8ea4e8, 0.55)).position.set(-40, 50, 30);
    this.shore.forEach((l, i) => add(l).position.set((i - 1) * 27, 5, LETTERS_Z + 26));
    add(this.near);

    const title = yield* buildTitle(this.tall, stone, blocks, null);
    title.group.position.z = LETTERS_Z;
    add(title.group);
    if (this.tall) this.stacked = title;
    else this.wide = title;
    yield;

    // the far bank
    const dark = blocks.clone();
    dark.color.set(0x3c3a52);
    for (const [x, z, h] of [[-92, -250, 68], [64, -290, 54], [140, -300, 36], [-175, -280, 40]]) {
      const p = mesh(pyramidGeometry(h).body, dark);
      p.position.set(x, -1, z);
      p.rotation.y = 0.12;
    }
    mesh(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(330, 5, 60).translate(0, -1.5, -190), new THREE.MeshStandardMaterial({ color: 0x3a3040, roughness: 1 }));
    const [trunk, crown] = palmGeometry();
    const spots = Array.from({ length: phone ? 26 : 60 }, () => placed(rnd(-120, 120), -0.4, rnd(-142, -128), rnd(0, 6), rnd(1.1, 1.9)));
    many(trunk, new THREE.MeshStandardMaterial({ color: 0x33261f, roughness: 1 }), spots);
    many(crown, new THREE.MeshStandardMaterial({ map: frondTexture(), color: 0x55606a, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 }), spots);
    yield;

    this.boat = add(live(buildBoat(kit.pbr('dark_wooden_planks', 0xb88358), gold)));
    this.water = add(buildWater(this.gear, this.scene, this.camera, { sunColor: 0x000000, color: 0x050c1c, w: 420, d: 320, distortion: 1.7 }));
    this.water.position.z = -130;
    yield;

    /* lanterns: number 0 is the one lit from the boat, the rest follow by distance */
    const n = phone ? 70 : 160;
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
    this.paper = add(new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 0.85, 0.2), side: THREE.DoubleSide }), n));
    this.paper.frustumCulled = false;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.glows = add(
      new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { map: { value: kit.glow }, scale: { value: 1 } },
          vertexShader: `attribute float glow; varying float g; uniform float scale;
            void main() { g = glow; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(scale * 0.36, scale * 3.4 * glow / -p.z); gl_Position = projectionMatrix * p; }`,
          fragmentShader: `uniform sampler2D map; varying float g;
            void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * t.r * t.a * 0.4 * min(g, 1.0), 1.0); }`,
        }),
      ),
    );
    this.glows.frustumCulled = false;
  }

  finish() {
    this.boat.traverse((o) => o.layers.set(UNMIRRORED));
  }

  resize(aspect: number) {
    super.resize(aspect);
    this.camera.fov = this.tall ? 62 : 50;
    if (!this.wide && !this.stacked) return; // still building
    if (!(this.tall ? this.stacked : this.wide)) {
      const steps = buildTitle(this.tall, this.stones[0], this.stones[1], null);
      let s = steps.next();
      while (!s.done) s = steps.next();
      s.value.group.position.z = LETTERS_Z;
      this.scene.add(s.value.group);
      if (this.tall) this.stacked = s.value;
      else this.wide = s.value;
    }
    if (this.wide) this.wide.group.visible = !this.tall;
    if (this.stacked) this.stacked.group.visible = this.tall;
  }

  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private axis = new THREE.Vector3(0, 0, 1);

  /** @param at how far the last screen has been scrolled, 0..1 */
  frame(at: number, dt: number, t: number) {
    const { camera, mouse } = this;
    if (at > 0.02 && this.lit < 0) this.lit = 0;
    if (this.lit >= 0) this.lit += dt;

    /* the boat drifts on; at the very end the view lifts to follow the lanterns */
    const e = smooth(clamp01(at));
    const lean = -mouse.x * 0.06 + Math.sin(t * 0.9) * 0.014;
    this.boat.position.set(0, Math.sin(t * 1.1) * 0.05, 2 - e * 5);
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.012, 0, lean);
    camera.position.set(-lean * 3, 3.15 + Math.sin(t * 1.1 + 0.4) * 0.06 + e * 1.1, this.boat.position.z + 2.6);
    camera.lookAt(0, (this.tall ? 29 : 21) - e * (this.tall ? 31 : 20.5), LETTERS_Z);
    camera.rotateY(-mouse.x * 0.045);
    camera.rotateX(mouse.y * 0.02);
    camera.rotateZ(lean * 0.4);
    camera.updateMatrixWorld();

    /* lanterns */
    const pos = this.glows.geometry.attributes.position as THREE.BufferAttribute;
    const glow = this.glows.geometry.attributes.glow as THREE.BufferAttribute;
    this.glows.material.uniforms.scale.value = this.pixels / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const { p } = this;
    let sum = 0;
    this.lanterns.forEach((l, i) => {
      const age = Math.max(0, this.lit - l.delay);
      const on = this.lit < 0 ? 0 : smooth(clamp01(age / 1.4));
      sum += on;
      if (l.floats) p.set(l.home.x + Math.sin(t * 0.13 + l.seed) * 0.9, 0.02 + Math.sin(t * 1.2 + l.seed) * 0.05, l.home.z + Math.sin(t * 0.1 + l.seed * 2) * 0.8);
      else {
        // rise, then start again from the water
        const h = (age * l.drift.y + l.home.y) % 46;
        p.set(l.home.x + Math.sin(t * 0.2 + l.seed) * 1.6 + l.drift.x * h, h, l.home.z + l.drift.z * h);
      }
      const edge = l.floats ? 1 : clamp01(p.y / 2) * clamp01((46 - p.y) / 10);
      this.s.setScalar(l.size * Math.max(0.0001, on * edge));
      this.m.compose(p, this.q.setFromAxisAngle(this.axis, Math.sin(t * 0.8 + l.seed) * 0.08), this.s);
      this.paper.setMatrixAt(i, this.m);
      pos.setXYZ(i, p.x, p.y + 0.35 * l.size, p.z);
      glow.setX(i, on * edge * l.size * (0.9 + 0.1 * Math.sin(t * 7 + l.seed)));
    });
    this.paper.instanceMatrix.needsUpdate = true;
    pos.needsUpdate = glow.needsUpdate = true;

    const all = sum / this.lanterns.length;
    this.shore.forEach((l, i) => (l.intensity = 34 * all * (1 + 0.05 * Math.sin(t * 3 + i * 2))));
    this.near.position.set(1.9, 1.2, -1.6);
    this.near.intensity = 16 * clamp01(this.lit / 1.5) * (1 + 0.08 * Math.sin(t * 8));
    for (const l of (this.tall ? this.stacked : this.wide)!.letters) l.face.emissiveIntensity = smooth(clamp01((this.lit - 2 - l.order * 0.16) / 1.6)) * (0.34 + 0.03 * Math.sin(t * 1.6 + l.order));
    this.water.material.uniforms.time.value = t * 0.4;
  }
}
