import * as THREE from 'three';
import { CLIMB, EYE, FLOORS, RINGS, SCROLL, TILES, TOP, TOWER, loadGallery, placeOf, takeTiles, thumbSrc, type GalleryData } from '../../gallery';
import { loadPicture } from '../../lib/picture';
import { Stage } from '../stage/Stage';
import { fireEnv, glowTexture } from '../stage/fire';

const { R, W, H } = TOWER;
const FACE = R - 0.14; // the photos hang just in front of the stone
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const short = (a: number) => a - TAU * Math.round(a / TAU); // the short way round

/** Shared by the tiny tiles and the sharp photos laid over them: firelight, a gold frame, the dark further off. */
const LIGHT = /* glsl */ `
  uniform vec3 uTorch;
  uniform float uFlick;
  uniform float uAmbient;
  vec3 firelit(vec3 photo, vec3 world, float hot) {
    float d = distance(world, uTorch);
    float l = 1.0 / (1.0 + d * d * 0.085);
    vec3 fire = vec3(1.0, 0.62, 0.34) * uAmbient + vec3(1.12, 0.96, 0.78) * l * uFlick * 1.25;
    return photo * mix(min(fire, vec3(1.12)), vec3(1.04), hot * 0.85);
  }
  vec3 framed(vec3 c, vec2 uv, vec2 size, vec3 world, float hot, float on) {
    vec2 e = min(uv, 1.0 - uv) * size;
    float m = min(e.x, e.y);
    float d = distance(world, uTorch);
    float l = 1.0 / (1.0 + d * d * 0.07);
    float bevel = 0.62 + 0.38 * step(uv.y, 0.5) + 0.35 * sin(uv.x * 9.0 + uv.y * 5.0 + world.y);
    vec3 gold = vec3(0.95, 0.56, 0.16) * bevel * (0.2 + l * 1.5 + hot * 0.8);
    float line = 1.0 - smoothstep(0.052, 0.062, m);
    float gap = smoothstep(0.052, 0.062, m) * (1.0 - smoothstep(0.075, 0.085, m));
    return mix(mix(c, c * 0.25, gap * on), gold, line * on);
  }
  vec3 distant(vec3 c, float dist) { return mix(vec3(0.0030, 0.0018, 0.0015), c, exp(-max(0.0, dist - 13.0) * 0.075)); }
`;

const TILES_VERT = /* glsl */ `
  attribute float aId;
  attribute vec2 aCell;
  attribute vec3 aQueen;
  attribute vec3 aWall; // angle, height, when it leaves
  attribute vec3 aTint;
  attribute float aMean;
  attribute float aRand;
  attribute float aReal; // 0: a repeat, which burns away when she comes apart
  uniform vec2 uGrid;
  uniform vec2 uSize;
  uniform float uSmall;
  uniform float uMorph;
  uniform float uGather;
  uniform vec3 uQueen;
  uniform float uTurn;
  uniform vec3 uPoint;
  uniform float uLens;
  uniform vec4 uHot;
  varying vec2 vUv;
  varying vec2 vMap;
  varying vec3 vWorld;
  varying vec3 vTint;
  varying float vMean;
  varying float vT;
  varying float vHot;
  varying float vLens;
  varying float vDist;
  varying float vBurn;
  vec3 facing(float a) { return vec3(-sin(a), 0.0, cos(a)); }
  void main() {
    vUv = uv;
    vMap = (aCell + vec2(uv.x, 1.0 - uv.y) * vec2(0.985, 0.975) + vec2(0.0075, 0.0125)) / uGrid;
    vTint = aTint;
    vMean = aMean;

    // on the queen
    float c = cos(uTurn), s = sin(uTurn);
    vec3 q = uQueen + vec3(aQueen.x * c + aQueen.z * s, aQueen.y, -aQueen.x * s + aQueen.z * c);
    vec2 away = q.xy - uPoint.xy;
    float lens = exp(-dot(away, away) / 0.5) * uLens * (1.0 - smoothstep(0.0, 0.08, uMorph));
    vLens = lens;
    q.xy += away * lens * 1.15;
    q.z += lens * 1.7;
    // first of all they come out of the dark and find their places
    float g = clamp(uGather * 1.6 - aRand * 0.6, 0.0, 1.0);
    g = 1.0 - pow(1.0 - g, 3.0);
    q += (1.0 - g) * vec3(sin(aRand * 40.0) * 9.0, cos(aRand * 71.0) * 6.0, -3.0 + sin(aRand * 97.0) * 5.0);

    // off she goes: every photo swings round and up to its own nail
    float raw = clamp((uMorph * 1.55 - aWall.z * 0.55), 0.0, 1.0);
    float t = raw * raw * (3.0 - 2.0 * raw);
    vT = t;
    float aq = atan(q.x, -q.z);
    float rq = length(q.xz);
    float d = aWall.x - aq;
    d -= 6.2831853 * floor(d / 6.2831853 + 0.5);
    float mid = sin(raw * 3.14159);
    float a = aq + d * t + mid * (0.5 + aRand * 1.1) * (fract(aRand * 37.0) < 0.5 ? -1.0 : 1.0);
    float r = mix(rq, ${FACE.toFixed(2)}, t) - mid * 1.2 * aRand;
    float y = mix(q.y, aWall.y, t * t * (1.6 - 0.6 * t)) + mid * 0.6;
    vec3 at = mix(q, vec3(sin(a) * r, y, -cos(a) * r), smoothstep(0.0, 0.12, raw));

    vBurn = (1.0 - aReal) * smoothstep(0.02, 0.4, raw);
    float hot = 0.0;
    if (abs(aId - uHot.x) < 0.5) hot = uHot.y;
    if (abs(aId - uHot.z) < 0.5) hot = max(hot, uHot.w);
    hot *= step(0.999, t);
    vHot = hot;

    float phi = mix(-uTurn, aWall.x, t);
    if (abs(aWall.x) > 3.14159) phi = mix(-uTurn, aWall.x - 6.2831853 * sign(aWall.x), t);
    phi += mid * (aRand - 0.5) * 5.0;
    vec3 n = facing(phi);
    vec3 right = vec3(cos(phi), 0.0, sin(phi));
    float roll = mid * (aRand * 7.0 - 3.0) + (1.0 - g) * aRand * 8.0;
    vec3 up = vec3(0.0, cos(roll), 0.0) + n * sin(roll);
    float grow = mix(uSmall * (1.0 + lens * 4.2) * (0.25 + 0.75 * g), 1.0, smoothstep(0.15, 0.95, t)) * (1.0 + hot * 0.1);
    grow *= 1.0 - (1.0 - aReal) * smoothstep(0.1, 0.62, raw);
    // nothing flies into the visitor's face
    grow *= mix(smoothstep(1.4, 5.0, distance(at, cameraPosition)), 1.0, max(step(0.999, t), step(raw, 0.001)));
    at += n * hot * 0.4;
    vWorld = at + right * position.x * uSize.x * grow + up * position.y * uSize.y * grow;
    vec4 view = viewMatrix * vec4(vWorld, 1.0);
    vDist = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const TILES_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uSize;
  uniform float uGather;
  ${LIGHT}
  varying vec2 vUv;
  varying vec2 vMap;
  varying vec3 vWorld;
  varying vec3 vTint;
  varying float vMean;
  varying float vT;
  varying float vHot;
  varying float vLens;
  varying float vDist;
  varying float vBurn;
  void main() {
    vec3 photo = texture2D(uMap, vMap).rgb;
    float lum = dot(photo, vec3(0.2126, 0.7152, 0.0722));
    // as part of her, a photo gives its light and shade and takes her gold
    vec3 gold = vTint * (0.16 + 0.92 * min(lum / max(vMean * vMean, 0.03), 1.7)) + photo * vTint.r * 0.22;
    float d = distance(vWorld, uTorch);
    gold *= 0.86 + 0.5 / (1.0 + d * d * 0.2) * uFlick;
    gold = mix(gold, photo * 1.05, clamp(vLens * 1.25, 0.0, 1.0));
    float own = smoothstep(0.02, 0.6, vT);
    vec3 c = mix(gold, firelit(photo, vWorld, vHot), own);
    c = framed(c, vUv, uSize, vWorld, vHot, own);
    c = mix(c, vec3(1.5, 0.4, 0.05) * (0.12 + lum * 1.3), vBurn);
    c = distant(c, vDist);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

const SHARP_VERT = /* glsl */ `
  uniform vec3 uAt; // angle, height, lift
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vDist;
  void main() {
    vUv = uv;
    vec3 n = vec3(-sin(uAt.x), 0.0, cos(uAt.x));
    vec3 right = vec3(cos(uAt.x), 0.0, sin(uAt.x));
    float grow = 1.0 + uAt.z * 0.1;
    vWorld = -n * ${FACE.toFixed(2)} + vec3(0.0, uAt.y, 0.0) + n * (uAt.z * 0.4 + 0.015) + right * position.x * uSize.x * grow + vec3(0.0, position.y * uSize.y * grow, 0.0);
    vec4 view = viewMatrix * vec4(vWorld, 1.0);
    vDist = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const SHARP_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uSize;
  uniform vec2 uCrop;
  uniform float uFade;
  uniform vec3 uAt;
  ${LIGHT}
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vDist;
  void main() {
    vec2 m = vec2(0.5, 0.5 + (1.0 - uCrop.y) * 0.08) + (vUv - 0.5) * uCrop;
    vec3 c = firelit(texture2D(uMap, m).rgb, vWorld, uAt.z);
    c = framed(c, vUv, uSize, vWorld, uAt.z, 1.0);
    gl_FragColor = vec4(distant(c, vDist), uFade);
    #include <colorspace_fragment>
  }
`;

/** Done with a picture: its memory on the graphics chip and the unpacked photo itself. */
const drop = (t: THREE.Texture | null) => {
  t?.dispose();
  (t?.image as Partial<ImageBitmap> | undefined)?.close?.();
};

type Sharp = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; n: number; tex: THREE.Texture | null; busy: boolean };

/**
 * The photos of LeadCS 12.0. Together, over and over, they are the golden queen; scrolling sets them free: the repeats
 * burn away, and each photo flies up to hang in a round stone tower that the visitor climbs by torchlight.
 */
export class GalleryStage extends Stage {
  /** How far down the page, in screens. */
  screens = 0;
  onHot?: (n: number) => void;
  /** A photo number that is open on top of the wall: it stays lit where it hangs. */
  held = 0;

  private s = -1;
  private data!: GalleryData;
  private tiles!: THREE.ShaderMaterial;
  private light = { uTorch: { value: new THREE.Vector3(0, EYE, -6) }, uFlick: { value: 1 }, uAmbient: { value: 0.4 } };
  private sharp: Sharp[] = [];
  private torch = new THREE.PointLight(0xffb672, 0, 17, 1.5);
  private glow: THREE.Sprite;
  private halo: THREE.Sprite;
  private sky: THREE.Sprite;
  private names: THREE.MeshStandardMaterial[] = [];
  private gather = 0;
  private yaw = 0; // where the visitor has turned to, on top of the slow turn of the climb
  private yawTo = 0;
  private yawPush = 0;
  private ptr = new THREE.Vector2(0, 0);
  private inside = false;
  private hot = 0;
  private hotAmt = 0;
  private was = 0;
  private wasAmt = 0;
  private nextSharp = 0;
  private ray = new THREE.Raycaster();
  private hit = new THREE.Vector3();
  private qSize = 8;
  private qx = 0;
  private qy = 0;
  private speed = 0;
  private tall = false;

  constructor(canvas: HTMLCanvasElement, onReady?: () => void, onFail?: () => void) {
    super(canvas, 1.05);
    const { scene } = this;
    scene.fog = new THREE.FogExp2(0x0a0605, 0.052);

    const stone = (f: string, color: boolean, u: number, v: number) => {
      const t = new THREE.Texture();
      loadPicture(t, '/assets/tomb/' + f, { priority: 'low' }).catch(() => {});
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(u, v);
      t.anisotropy = 4;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const tall = TOP + 30;
    const u = 13;
    const v = tall / ((TAU * R) / u);
    const b = 'sandstone_blocks_08_';
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, tall, 72, 1, true),
      new THREE.MeshStandardMaterial({ map: stone(b + 'diff.webp', true, u, v), normalMap: stone(b + 'nor.webp', false, u, v), roughnessMap: stone(b + 'rough.webp', false, u, v), color: 0x9c8a76, side: THREE.BackSide }),
    );
    wall.position.y = tall / 2 - 6;
    const p = 'red_sandstone_pavement_';
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: stone(p + 'diff.webp', true, 7, 7), normalMap: stone(p + 'nor.webp', false, 7, 7), roughnessMap: stone(p + 'rough.webp', false, 7, 7), color: 0x9a7a5c }));
    floor.position.y = -2.2;

    const sprite = (color: number, opacity: number) => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity, fog: false }));
    this.halo = sprite(0xff8a30, 0.4);
    this.glow = sprite(0xff9a44, 0.2);
    this.sky = sprite(0xffd9a0, 0);
    this.halo.renderOrder = -1;
    this.sky.position.set(0, TOP + 17, 0);
    this.sky.scale.setScalar(26);
    scene.add(wall, floor, this.halo, this.glow, this.sky, this.torch, new THREE.HemisphereLight(0xe0b48c, 0x1c120c, 0.34));

    canvas.addEventListener('pointermove', this.onPoint);
    canvas.addEventListener('pointerleave', this.onOut);
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.build(onReady).catch(() => !this.dead && onFail?.());
  }

  private async build(onReady?: () => void) {
    const map = async (src: string, here?: Promise<Partial<THREE.Texture>> | null) => {
      const t = new THREE.Texture();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const early = await here?.catch(() => null);
      if (early) Object.assign(t, early);
      else await loadPicture(t, src, { flip: false });
      return t;
    };
    const [data, small] = await Promise.all([loadGallery(), map(TILES, takeTiles()), document.fonts?.load('700 100px Cinzel')]);
    if (this.dead) return drop(small);
    this.data = data;
    this.hang(small);
    this.signs();
    await this.start(onReady);
    if (this.dead || !this.fine) return;
    // a sharper copy for bigger screens, once everything is up
    const big = await map('/gallery/tiles.webp').catch(() => null);
    if (!big) return;
    if (this.dead) return drop(big);
    this.renderer.initTexture(big);
    this.tiles.uniforms.uMap.value = big;
    drop(small);
  }

  /** One small plane per photo, all drawn in a single call. */
  private hang(map: THREE.Texture) {
    const { photos, queen, cell, cols, rows } = this.data;
    const N = queen.length;
    const g = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    g.setAttribute('uv', plane.attributes.uv);
    g.instanceCount = N;
    const a = { aId: new Float32Array(N), aCell: new Float32Array(N * 2), aQueen: new Float32Array(N * 3), aWall: new Float32Array(N * 3), aTint: new Float32Array(N * 3), aMean: new Float32Array(N), aRand: new Float32Array(N), aReal: new Float32Array(N) };
    const c = new THREE.Color();
    queen.forEach(([n, , y, , hex, real], i) => {
      const r = Math.abs(Math.sin((i + 1) * 127.1) * 43758.5453) % 1;
      const at = real ? placeOf(n) : { angle: r * TAU * 7, y: EYE - 3 + ((r * 91) % 1) * 11 };
      a.aId[i] = real ? n : 0;
      a.aReal[i] = real;
      a.aCell.set([(n - 1) % cols, Math.floor((n - 1) / cols)], i * 2);
      // the lowest rings fill first, and her crown leaves before her shoulders
      a.aWall.set([at.angle % TAU, at.y, clamp((real ? (at.y / TOP) * 0.45 : 0.1) + (0.5 - y) * 0.35 + r * 0.2)], i * 3);
      c.set('#' + hex);
      a.aTint.set([c.r, c.g, c.b], i * 3);
      a.aMean[i] = Math.sqrt(photos[n - 1][1]);
      a.aRand[i] = r;
    });
    for (const [k, arr] of Object.entries(a)) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, arr.length / N));
    this.tiles = new THREE.ShaderMaterial({
      vertexShader: TILES_VERT,
      fragmentShader: TILES_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        ...this.light,
        uMap: { value: map },
        uGrid: { value: new THREE.Vector2(cols, rows) },
        uSize: { value: new THREE.Vector2(W, H) },
        uSmall: { value: 1 },
        uMorph: { value: 0 },
        uGather: { value: 0 },
        uQueen: { value: new THREE.Vector3() },
        uTurn: { value: 0 },
        uPoint: { value: new THREE.Vector3(99, 99, 0) },
        uLens: { value: 0 },
        uHot: { value: new THREE.Vector4() },
      },
    });
    const mesh = new THREE.Mesh(g, this.tiles);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    // aQueen is in heights of the queen: scale it with her
    this.qScale = (h: number) => {
      const q = g.getAttribute('aQueen') as THREE.InstancedBufferAttribute;
      queen.forEach(([, x, y, z], i) => q.setXYZ(i, x * h, y * h, z * h * 0.62));
      q.needsUpdate = true;
      this.tiles.uniforms.uSmall.value = (cell[0] * h * 0.97) / W;
    };
    this.qScale(this.qSize);

    // sharp photos for whatever is close enough to look at
    const plane1 = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < (this.fine ? 32 : 14); i++) {
      const m = new THREE.ShaderMaterial({
        vertexShader: SHARP_VERT,
        fragmentShader: SHARP_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: { ...this.light, uMap: { value: null }, uSize: { value: new THREE.Vector2(W, H) }, uCrop: { value: new THREE.Vector2(1, 1) }, uFade: { value: 0 }, uAt: { value: new THREE.Vector3() } },
      });
      const s = new THREE.Mesh(plane1, m);
      s.visible = false;
      s.frustumCulled = false;
      s.renderOrder = 2;
      this.scene.add(s);
      this.sharp.push({ mesh: s, n: 0, tex: null, busy: false });
    }
  }
  private qScale: (h: number) => void = () => {};

  /** The name of each part of the event, in gold round the tower, between two gold ledges. */
  private signs() {
    const env = fireEnv(this.renderer);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a040, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 0.8 });
    const ledge = new THREE.TorusGeometry(R - 0.05, 0.075, 8, 90).rotateX(Math.PI / 2);
    const leaf = new Image();
    leaf.src = '/assets/gold-leaf.webp';
    const narrow = this.canvas.clientWidth < this.canvas.clientHeight;
    // a phone sees little of the wall at once, so there the names stand closer together
    const times = narrow ? 6 : 4;
    const paint = FLOORS.map((f) => {
      for (const y of [f.sign - 0.78, f.sign + 0.86]) {
        const m = new THREE.Mesh(ledge, gold);
        m.position.y = y;
        this.scene.add(m);
      }
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 256;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.set(-times, 1); // seen from the inside
      t.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.09, R - 0.09, 1.96, 72, 1, true), new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.BackSide, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }));
      m.position.y = f.sign + 0.04;
      // it stands several times round the wall: one of them straight ahead where the climb passes it
      m.rotation.y = Math.PI * (1 - 1 / times) - this.turnAt(clamp((f.sign - 1.6 - EYE) / (TOP - EYE)));
      this.names.push(m.material);
      this.scene.add(m);
      return () => {
        const g = c.getContext('2d')!;
        g.clearRect(0, 0, 2048, 256);
        // on a phone the whole word has to fit between the edges
        let size = narrow ? 116 : 132;
        do g.font = `700 ${size}px Cinzel, serif`;
        while (narrow && g.measureText(f.chapter.label).width > 780 && (size -= 6) > 60);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = leaf.naturalWidth ? g.createPattern(leaf, 'repeat')! : '#e8b243';
        g.setTransform(times / 4, 0, 0, 1, 1024, 138);
        g.fillText(f.chapter.label, 0, 0);
        // carved signs fill the wall between one name and the next: life, stability, becoming
        const half = g.measureText(f.chapter.label).width / 2 + 90;
        const edge = (1024 * 4) / times;
        const n = Math.floor((edge - half) / 118);
        g.font = '92px "Noto Sans Egyptian Hieroglyphs", serif';
        g.fillStyle = 'rgba(190, 138, 66, 0.34)';
        const signs = [...'𓋹𓊽𓆣'];
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) g.fillText(signs[i % 3], s * (half + ((edge - half) * (i + 0.5)) / n), 4);
        g.resetTransform();
        t.needsUpdate = true;
      };
    });
    paint.forEach((p) => p());
    document.fonts.load('92px "Noto Sans Egyptian Hieroglyphs"', '𓋹').then(() => !this.dead && paint.forEach((p) => p()), () => {});
    leaf.onload = () => !this.dead && paint.forEach((p) => p());
  }

  /* ---------- the visitor's hand ---------- */
  private down: { x: number; yaw: number; moved: number; id: number } | null = null;
  private onPoint = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    this.inside = e.pointerType !== 'touch';
    if (!this.down) return;
    const dx = e.clientX - this.down.x;
    this.down.moved = Math.max(this.down.moved, Math.abs(dx));
    if (this.morph > 0.6) {
      if (Math.abs(dx) > 60) this.turned = true;
      const to = this.down.yaw - (dx / r.width) * (this.tall ? 1.1 : 1.9);
      this.yawPush = to - this.yawTo;
      this.yawTo = to;
    }
  };
  private onOut = () => (this.inside = false);
  private onDown = (e: PointerEvent) => {
    if (e.button) return;
    this.onPoint(e);
    this.down = { x: e.clientX, yaw: this.yawTo, moved: 0, id: e.pointerId };
    this.yawPush = 0;
  };
  private onUp = () => {
    if (this.down && this.down.moved > 6) this.yawTo += this.yawPush * 7; // a turn carries on a little
    this.lastMoved = this.down?.moved ?? 0;
    if (this.down) this.restUntil = performance.now() + 1200;
    this.down = null;
  };
  /** Has the visitor found out that the tower turns? */
  turned = false;
  /** The tower turns by itself while the visitor stays on a floor, and waits while they use it. */
  private drift = 0;
  private restUntil = 0;
  turn(way: number) {
    this.yawTo += way * 0.62;
    this.turned = true;
    this.restUntil = performance.now() + 1200;
  }
  /** How far the pointer travelled during the last press: a drag is not a click. */
  lastMoved = 0;

  get morph() {
    return clamp((this.s - SCROLL.queen) / SCROLL.flight);
  }
  private get climb() {
    return clamp((this.s - SCROLL.queen - SCROLL.flight) / CLIMB);
  }
  /** The slow turn of the staircase. */
  private turnAt(climb: number) {
    return climb * TAU * 1.25;
  }

  /** The photo under a point of the screen (0 = none). */
  pick(at = this.ptr): number {
    if (!this.data) return 0;
    this.ray.setFromCamera(at, this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    if (this.morph < 0.03) {
      const k = (this.tiles.uniforms.uQueen.value.z + 1 - o.z) / d.z;
      const x = o.x + d.x * k;
      const y = o.y + d.y * k;
      const q = this.tiles.uniforms.uQueen.value as THREE.Vector3;
      let best = 0;
      let near = 0.03;
      for (const [n, px, py] of this.data.queen) {
        const dist = (px * this.qSize + q.x - x) ** 2 + (py * this.qSize + q.y - y) ** 2;
        if (dist < near) {
          near = dist;
          best = n;
        }
      }
      return best;
    }
    if (this.morph < 0.97) return 0;
    const a = d.x * d.x + d.z * d.z;
    const b = o.x * d.x + o.z * d.z;
    const k = (-b + Math.sqrt(Math.max(0, b * b - a * (o.x * o.x + o.z * o.z - FACE * FACE)))) / a;
    this.hit.copy(o).addScaledVector(d, k);
    const ring = RINGS.find((r) => Math.abs(r.y - this.hit.y) < H / 2);
    if (!ring) return 0;
    const step = TAU / ring.count;
    const angle = Math.atan2(this.hit.x, -this.hit.z);
    const i = Math.round(angle / step - ring.turn);
    if (Math.abs(angle - (i + ring.turn) * step) * FACE > W / 2) return 0;
    return ring.first + (((i % ring.count) + ring.count) % ring.count);
  }

  /** Where a photo is on the screen now, in CSS pixels, or null if it is out of sight. */
  rectOf(n: number) {
    if (this.morph < 0.97) return null;
    const { angle, y } = placeOf(n);
    const v = new THREE.Vector3();
    const r = this.canvas.getBoundingClientRect();
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      v.set(Math.sin(angle) * FACE + Math.cos(angle) * i * W, y + j * H, -Math.cos(angle) * FACE + Math.sin(angle) * i * W).project(this.camera);
      if (v.z > 1) return null;
      xs.push(r.left + ((v.x + 1) / 2) * r.width);
      ys.push(r.top + ((1 - v.y) / 2) * r.height);
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const width = Math.max(...xs) - left;
    const height = Math.max(...ys) - top;
    if (left > r.right || top > r.bottom || left + width < 0 || top + height < 0) return null;
    return { left, top, width, height };
  }

  /** Turn so that a photo will be straight ahead once the page has scrolled to its height. */
  face(n: number) {
    const { angle, y } = placeOf(n);
    const climb = clamp((y - EYE) / (TOP - EYE));
    this.yawPush = 0;
    this.yawTo = this.yaw + short(angle - this.turnAt(climb) - this.yaw);
  }

  /** Back to the way the names face, by the shortest turn. */
  straighten() {
    this.yawPush = 0;
    this.yawTo = Math.round(this.yaw / (TAU / 4)) * (TAU / 4);
  }

  /* ---------- every frame ---------- */
  protected shape(aspect: number) {
    this.tall = aspect < 1;
    this.camera.fov = this.tall ? 58 : 46;
    // the queen stands right of the words, or above them on a phone
    this.qSize = this.tall ? Math.min(6.2, aspect * 11.6) : 6.95;
    this.qx = this.tall ? 0 : Math.min(aspect, 2.4) * 1.3;
    this.qy = this.tall ? 1.55 : -0.78;
    this.qScale(this.qSize);
  }

  protected frame(dt: number, t: number) {
    const before = this.s;
    this.s = this.s < 0 ? this.screens : this.s + (this.screens - this.s) * this.follow(9, dt);
    this.speed += ((dt ? (this.s - before) / dt : 0) - this.speed) * this.follow(5, dt);
    const m = this.morph;
    const climb = this.climb;
    const end = clamp((this.s - SCROLL.queen - SCROLL.flight - CLIMB) / SCROLL.end);
    const u = this.tiles.uniforms;
    this.gather = Math.min(1, this.gather + dt / 2.6);
    const flick = 1 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1.7);

    // by itself, also with the pointer on a photo: only a pressed finger, an open photo or climbing holds it
    const free = m > 0.97 && end < 0.05 && !this.down && !this.held && Math.abs(this.speed) < 0.35 && performance.now() > this.restUntil;
    this.drift += ((free ? 1 : 0) - this.drift) * this.follow(free ? 1.4 : 5, dt);
    this.yawTo += this.drift * 0.085 * dt;

    // the visitor
    this.yaw += (this.yawTo - this.yaw) * this.follow(7, dt);
    const look = this.fine ? 1 : 0.35;
    const settle = smooth(clamp(m * 1.2));
    const yaw = settle * (this.turnAt(climb) + this.yaw) + this.mouse.x * 0.1 * look * (0.3 + 0.7 * settle);
    const back = THREE.MathUtils.lerp(7.1, this.tall ? 2.4 : 3.6, settle);
    const e = smooth(end);
    const y = EYE + climb * (TOP - EYE) + e * 5;
    const cam = this.camera;
    cam.position.set(-Math.sin(yaw) * back, y - (1 - settle) * 0.2 - settle * 0.7, Math.cos(yaw) * back);
    const pitch = settle * 0.055 + this.mouse.y * 0.07 * look * (0.2 + 0.8 * settle) + clamp(this.speed * 0.05, -0.16, 0.16) * settle + e * 0.62;
    cam.rotation.set(pitch, -yaw, 0, 'YXZ');
    cam.updateMatrixWorld();

    // the queen
    u.uGather.value = this.still ? 1 : this.gather;
    u.uMorph.value = m;
    (u.uQueen.value as THREE.Vector3).set(this.qx, EYE + this.qy, -3);
    u.uTurn.value = this.mouse.x * 0.16 * (1 - settle);
    this.ray.setFromCamera(this.ptr, cam);
    const { origin: o, direction: d } = this.ray.ray;
    const k = (-2 - o.z) / d.z;
    const over = this.inside && m < 0.05;
    u.uLens.value += ((over ? 1 : 0) - u.uLens.value) * this.follow(5, dt);
    if (over) (u.uPoint.value as THREE.Vector3).lerp(this.hit.set(o.x + d.x * k, o.y + d.y * k, 0), u.uLens.value < 0.05 ? 1 : this.follow(11, dt));

    // which photo is under the hand
    const now = this.held || (this.inside && !this.down && Math.abs(this.speed) < 1.2 ? this.pick() : 0);
    if (now !== this.hot) {
      this.was = this.hot;
      this.wasAmt = this.hotAmt;
      this.hot = now;
      this.hotAmt = 0;
      this.onHot?.(now);
    }
    this.hotAmt += (1 - this.hotAmt) * this.follow(8, dt);
    this.wasAmt += -this.wasAmt * this.follow(8, dt);
    const wallHot = m > 0.97;
    (u.uHot.value as THREE.Vector4).set(this.hot, wallHot ? this.hotAmt : 0, this.was, wallHot ? this.wasAmt : 0);

    // the torch goes where the visitor points
    const aim = this.inside ? this.ptr : this.hit.set(this.mouse.x * 0.3, 0.05, 0);
    this.ray.setFromCamera(aim as THREE.Vector2, cam);
    const D = this.ray.ray.direction;
    const reach = THREE.MathUtils.lerp(9, back + R - 2.2, settle);
    this.hit.copy(this.ray.ray.origin).addScaledVector(D, reach);
    const flat = Math.hypot(this.hit.x, this.hit.z);
    if (flat > R - 1.7) {
      this.hit.x *= (R - 1.7) / flat;
      this.hit.z *= (R - 1.7) / flat;
    }
    const L = this.light.uTorch.value;
    L.lerp(this.hit, L.distanceTo(this.hit) > 12 ? 1 : this.follow(7, dt));
    this.light.uFlick.value = flick;
    this.light.uAmbient.value = 0.4 + e * 0.3;
    this.torch.position.copy(L);
    for (const n of this.names) n.opacity = smooth(clamp((m - 0.35) / 0.5));
    this.torch.intensity = (16 + settle * 20) * flick;
    this.glow.position.copy(L);
    this.glow.scale.setScalar(5);
    (this.glow.material as THREE.SpriteMaterial).opacity = 0.07 * settle * flick;
    this.halo.position.set(this.qx, EYE + this.qy + 0.6, -5.6);
    this.halo.scale.setScalar(15);
    (this.halo.material as THREE.SpriteMaterial).opacity = 0.3 * (1 - settle) * flick * (this.still ? 1 : this.gather);
    (this.sky.material as THREE.SpriteMaterial).opacity = smooth(clamp((climb - 0.86) / 0.14)) * (0.35 + e * 0.6);

    this.sharpen(dt, t, yaw, y);
  }

  /** Swap in sharp photos for the ones nearest to the middle of the view, a few at a time. */
  private sharpen(dt: number, t: number, yaw: number, eye: number) {
    const up = this.morph > 0.985;
    for (const s of this.sharp) {
      const m = s.mesh.material.uniforms;
      s.mesh.visible = up && s.n > 0 && s.tex !== null;
      if (!s.mesh.visible) {
        m.uFade.value = 0;
        continue;
      }
      m.uFade.value = Math.min(1, m.uFade.value + dt * 3.2);
      m.uAt.value.z = s.n === this.hot ? this.hotAmt : s.n === this.was ? this.wasAmt : 0;
    }
    // the first of them are asked for while the photos are still flying, so that they are there when the wall is
    if (this.morph < 0.55 || t < this.nextSharp || Math.abs(this.speed) > 2.4) return;
    this.nextSharp = t + 0.14;
    const want: [number, number][] = [];
    const wide = this.tall ? 0.6 : 1.3;
    for (const r of RINGS) {
      const dy = Math.abs(r.y - eye);
      if (dy > 7) continue;
      for (let i = 0; i < r.count; i++) {
        const da = Math.abs(short(((i + r.turn) / r.count) * TAU - yaw));
        if (da < wide) want.push([r.first + i, dy / 5 + da / wide]);
      }
    }
    want.sort((a, b) => a[1] - b[1]);
    want.length = Math.min(want.length, this.sharp.length);
    const keep = new Set(want.map((w) => w[0]));
    const have = new Set<number>();
    const free: Sharp[] = [];
    let busy = 0;
    for (const s of this.sharp) {
      if (s.busy) busy++;
      if (s.n && keep.has(s.n)) have.add(s.n);
      else if (!s.busy) free.push(s);
    }
    for (const [n] of want) {
      if (busy >= (this.fine ? 7 : 4) || !free.length) break;
      if (have.has(n)) continue;
      this.sharpOne(free.pop()!, n);
      busy++;
    }
  }

  private turnstile: Promise<void> = Promise.resolve();
  private sharpOne(s: Sharp, n: number) {
    s.busy = true;
    s.mesh.visible = false;
    drop(s.tex);
    s.tex = null;
    s.n = n;
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    loadPicture(tex, thumbSrc(n))
      // several may arrive at once: one goes to the graphics chip per frame
      .then(() => (this.turnstile = this.turnstile.then(() => new Promise((next) => requestAnimationFrame(() => next())))))
      .then(() => {
        if (this.dead) return drop(tex);
        s.tex = tex;
        const m = s.mesh.material.uniforms;
        const { angle, y } = placeOf(n);
        const shape = this.data.photos[n - 1][0];
        const wall = W / H;
        m.uCrop.value.set(shape > wall ? wall / shape : 1, shape > wall ? 1 : shape / wall);
        m.uMap.value = tex;
        m.uAt.value.set(angle, y, 0);
        m.uFade.value = 0;
      })
      .catch(() => (s.n = 0))
      .finally(() => (s.busy = false));
  }

  dispose() {
    this.canvas.removeEventListener('pointermove', this.onPoint);
    this.canvas.removeEventListener('pointerleave', this.onOut);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.sharp.forEach((s) => drop(s.tex));
    super.dispose();
  }
}
