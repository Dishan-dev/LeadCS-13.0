import * as THREE from 'three';
import { buildBirds, buildBoat, buildEveningSky, buildWater, dawnSky, palms, pyramidStone } from '../components/river/props';
import { UNMIRRORED, builder, clamp01, live, placed, rnd, smooth, type Steps } from '../components/world/kit';
import { WorldScene, type Gear } from '../components/world/World';

/* ------------------------------------------------------------------
   The river the registration is written on: the evening of the home page, without its letters. The boat goes a little
   further with every answer, the sun sinks, and each answer leaves a lantern on the water.
   After an idea of Dishan's (github.com/Dishan-dev/LeadCS-13.0).
------------------------------------------------------------------- */

/** The light at sunset and at night. */
const shift = (sunset: number, night: number) => [new THREE.Color(sunset), new THREE.Color(night)] as const;
const FOG = shift(0xb04a22, 0x1a1532);
const ABOVE = shift(0xffa070, 0x5a6db0);
const BELOW = shift(0x6a2c1c, 0x2a1a18);
const WATER = shift(0x3a1210, 0x060c1c);
/** Seconds between two flights of birds. */
const FLIGHT = 21;

type Lantern = { home: THREE.Vector3; rise: number; size: number; seed: number; floats: boolean; on: number; age: number };

export class RiverDusk extends WorldScene {
  declare water: ReturnType<typeof buildWater>;
  /** How many of the lanterns burn, 0..1. The page sets it. */
  lit = 0;
  private lanterns: Lantern[] = [];
  private paper!: THREE.InstancedMesh;
  private glows!: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private birds!: ReturnType<typeof buildBirds>;
  private boat!: THREE.Group;
  private sky!: ReturnType<typeof buildEveningSky>;
  private sway!: { value: number };
  private fog = new THREE.FogExp2(0xb04a22, 0.0026);
  private ambient = new THREE.HemisphereLight(0xffa070, 0x6a2c1c, 1.25);
  private moon = new THREE.DirectionalLight(0x8ea4e8, 0);
  private sun = new THREE.DirectionalLight(0xff7a30, 7);

  constructor(gear: Gear) {
    super(gear);
    this.exposure = 1.12;
    this.bloom = 0.4;
    this.scene.fog = this.fog;
  }

  *build(): Steps {
    const { kit } = this.gear;
    const { add, mesh, many } = builder(this.scene);
    const nature = yield* kit.models('nature');

    this.sky = add(buildEveningSky(kit.tex(dawnSky(kit.phone)), kit.tex('/assets/river/night.webp')));
    add(this.ambient);
    add(this.moon).position.set(-40, 50, 30);
    add(this.sun).position.set(80, 26, -200);

    // the far bank
    const dark = pyramidStone(kit, 0x4a4660);
    for (const [x, z, h] of [[-92, -250, 68], [58, -290, 54], [140, -300, 36], [-175, -280, 40]]) {
      const p = mesh(nature.pyramid, dark);
      p.scale.setScalar(h);
      p.position.set(x, -1, z);
      p.rotation.y = 0.12;
    }
    mesh(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(330, 5, 60).translate(0, -1.5, -190), new THREE.MeshStandardMaterial({ color: 0x3a3040, roughness: 1 }));
    const spots = Array.from({ length: 56 }, () => placed(rnd(-120, 120), -0.4, rnd(-146, -128), 0, rnd(1.2, 2.2)));
    const trees = palms(kit);
    trees.light.setRGB(0.13, 0.13, 0.2);
    this.sway = trees.time;
    many(trees.geo, trees.mat, spots.sort((a, b) => a.elements[14] - b.elements[14]));
    yield;

    this.boat = add(live(buildBoat(kit, nature)));
    this.water = add(buildWater(this.gear, this.scene, this.camera, { sunColor: 0x000000, color: 0x3a1210, w: 420, d: 320, distortion: 1.7 }));
    this.water.position.z = -130;
    this.birds = add(live(buildBirds(9, 26, 7, -84)));
    yield;

    /* lanterns: on the water first, then in the air */
    const n = 90;
    for (let i = 0; i < n; i++) {
      const floats = i % 3 < 2;
      const home = floats ? new THREE.Vector3(rnd(-40, 40), 0.02, rnd(-88, -26)) : new THREE.Vector3(rnd(-60, 60), rnd(0, 4), rnd(-120, -48));
      if (floats && Math.abs(home.x) < 3) home.x += Math.sign(home.x || 1) * 3;
      this.lanterns.push({ home, floats, rise: rnd(0.35, 0.85), size: floats ? rnd(0.75, 1) : rnd(0.9, 1.4), seed: Math.random() * 40, on: 0, age: 0 });
    }
    const shape = new THREE.LatheGeometry([[0.2, 0], [0.27, 0.12], [0.31, 0.42], [0.24, 0.66], [0.12, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
    // the flame is low, so the paper is brightest there; darker at the ribs that hold it open
    const y = shape.attributes.position;
    const tone = (i: number) => (Math.floor(i / 5) % 4 === 0 ? 0.42 : 1) * (1.05 - 0.95 * clamp01(y.getY(i) / 0.72) ** 1.3);
    shape.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: y.count }, (_, i) => [tone(i), tone(i), tone(i)]).flat(), 3));
    this.paper = add(new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.7, 0.15), side: THREE.DoubleSide, vertexColors: true }), n));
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
            void main() { g = glow; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(scale * 0.3, scale * 3.4 * glow / -p.z); gl_Position = projectionMatrix * p; }`,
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
    this.camera.fov = this.tall ? 60 : 50;
  }

  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private axis = new THREE.Vector3(0, 0, 1);

  /** @param at 0 the first question, at sunset; 1 the last one, at night */
  frame(at: number, dt: number, t: number) {
    const { camera, mouse } = this;
    const dusk = clamp01(at) * 0.92;
    const dark = smooth(dusk);
    this.fog.color.lerpColors(FOG[0], FOG[1], dark);
    this.fog.density = THREE.MathUtils.lerp(0.0026, 0.004, dark);
    this.ambient.color.lerpColors(ABOVE[0], ABOVE[1], dark);
    this.ambient.groundColor.lerpColors(BELOW[0], BELOW[1], dark);
    this.ambient.intensity = THREE.MathUtils.lerp(1.25, 0.75, dark);
    this.moon.intensity = 0.55 * dark;
    this.sun.intensity = 7 * (1 - smooth(clamp01(dusk * 1.5)));
    this.water.material.uniforms.waterColor.value.lerpColors(WATER[0], WATER[1], dark);
    this.water.material.uniforms.time.value = t * 0.4;
    this.sky.material.uniforms.dusk.value = dusk;
    this.sky.material.uniforms.time.value = t;
    this.sway.value = t;
    // the last birds go home before it is dark
    this.birds.material.uniforms.t.value = dusk < 0.6 ? (t % FLIGHT) - 1.5 : -1;

    const lean = -mouse.x * 0.05 + Math.sin(t * 0.9) * 0.014;
    this.boat.position.set(0, Math.sin(t * 1.1) * 0.05, 2 - at * 22);
    this.boat.rotation.set(Math.sin(t * 0.8) * 0.012, 0, lean);
    camera.position.set(-lean * 3, 3.15 + Math.sin(t * 1.1 + 0.4) * 0.06, this.boat.position.z + 2.6);
    camera.lookAt(0, this.tall ? 24 : 15, camera.position.z - 70);
    camera.rotateY(-mouse.x * 0.045);
    camera.rotateX(mouse.y * 0.02);
    camera.rotateZ(lean * 0.4);
    camera.updateMatrixWorld();

    const pos = this.glows.geometry.attributes.position as THREE.BufferAttribute;
    const glow = this.glows.geometry.attributes.glow as THREE.BufferAttribute;
    this.glows.material.uniforms.scale.value = this.pixels / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const { p } = this;
    const n = this.lanterns.length;
    this.lanterns.forEach((l, i) => {
      // one after the other
      const want = clamp01(this.lit * n - i);
      l.on += (want - l.on) * (1 - Math.pow(0.3, dt));
      l.age = l.on > 0.01 ? l.age + dt : 0;
      if (l.floats) p.set(l.home.x + Math.sin(t * 0.13 + l.seed) * 0.9, 0.02 + Math.sin(t * 1.2 + l.seed) * 0.05, l.home.z + Math.sin(t * 0.1 + l.seed * 2) * 0.8);
      else {
        // rise, then start again from the water
        const h = (l.age * l.rise + l.home.y) % 40;
        p.set(l.home.x + Math.sin(t * 0.2 + l.seed) * 1.6, h, l.home.z);
      }
      const shown = l.on * (l.floats ? 1 : clamp01(p.y / 2) * clamp01((40 - p.y) / 10));
      this.s.setScalar(l.size * Math.max(0.0001, shown));
      this.paper.setMatrixAt(i, this.m.compose(p, this.q.setFromAxisAngle(this.axis, Math.sin(t * 0.8 + l.seed) * 0.08), this.s));
      pos.setXYZ(i, p.x, p.y + 0.35 * l.size, p.z);
      glow.setX(i, shown * l.size * (0.9 + 0.1 * Math.sin(t * 7 + l.seed)));
    });
    this.paper.instanceMatrix.needsUpdate = true;
    pos.needsUpdate = glow.needsUpdate = true;
  }
}
