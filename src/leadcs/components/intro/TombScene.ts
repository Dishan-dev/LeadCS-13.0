import * as THREE from 'three';
import { emit } from '../../lib/sceneBus';
import gsap from 'gsap';
import { loadPicture } from '../../lib/picture';
import '../world/shaders';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/* ------------------------------------------------------------------
   The temple, in real 3D.
     Gate:     a pylon gateway at night, two sloped towers, a portal and
               cedar doors banded in gold. The visitor's cursor carries a
               torch (a real point light) across the stone. Light leaks
               through the seam of the doors as the site loads.
     open():   the doors swing in, light pours out, the camera steps to
               the threshold.
     walk(p):  scrolling carries the camera down a corridor lined with
               tomb paintings, lit by sconces.
     finale(t): into the chamber of the winged Isis; the light swells.

   Materials: Poly Haven (CC0) stone, pavement and wood.
   Treasure: Poly Haven (CC0) models, compressed to GLB.
   Paintings: The Metropolitan Museum of Art, Open Access (public domain)
   facsimiles of tomb paintings from Thebes (Nakht, Nebamun, Rekhmire,
   Khnumhotep, Menkheperraseneb, Siptah).
------------------------------------------------------------------- */

const A = '/assets/tomb/';

/** Corridor walls: [file id, aspect]. Left and right walls, front to back. */
const LEFT = [
  ['548438', 1.349],
  ['545114', 1.302],
  ['544600', 0.889],
  ['566417', 1.881],
  ['548575', 1.561],
] as const;
const RIGHT = [
  ['557735', 1.4],
  ['544614', 1.582],
  ['548582', 0.974],
  ['545140', 2.158],
  ['548576', 1.562],
  ['548568', 3.034],
] as const;

const DOOR_H = 6.9;
const LEAF_W = 1.6;
const CORRIDOR_START = -5.1;
const CORRIDOR_END = -60;
const CHAMBER_END = -72;

const CAM_GATE = new THREE.Vector3(0, 2.4, 19);
const LOOK_GATE = new THREE.Vector3(0, 6.2, 0);
const CAM_THRESHOLD = new THREE.Vector3(0, 2.5, -0.5);
const WALK_END_Z = -57;
const CAM_CHAMBER = new THREE.Vector3(0, 2.9, -66.5);
const LOOK_ISIS = new THREE.Vector3(0, 3.1, CHAMBER_END);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/** Box-project UVs in world units, so a texture keeps one real-world scale on any geometry. Call after placing the geometry. */
export function worldUV(geo: THREE.BufferGeometry, size: number) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u: number;
    let v: number;
    if (ax >= ay && ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else if (ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv[i * 2] = u / size;
    uv[i * 2 + 1] = v / size;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** A soft-edged mask, so a painting on the temple face fades into the stone instead of ending in a hard line. */
function featherTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  g.filter = 'blur(14px)';
  g.fillStyle = '#fff';
  g.fillRect(26, 26, 204, 204);
  return new THREE.CanvasTexture(c);
}

/** A soft round glow, used for flames and dust. */
export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,244,214,1)');
  r.addColorStop(0.18, 'rgba(255,196,110,0.9)');
  r.addColorStop(0.45, 'rgba(240,120,40,0.35)');
  r.addColorStop(1, 'rgba(200,60,20,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const picturesOf = (root: THREE.Object3D) => {
  const pictures = new Set<THREE.Texture>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && !Array.isArray(m)) for (const v of Object.values(m)) if (v instanceof THREE.Texture && v.image) pictures.add(v);
  });
  return pictures;
};

type Flame = { pos: THREE.Vector3; sprite: THREE.Sprite; base: number; seed: number; size: number };

/** Real lights are expensive per pixel: only this many flames cast light at once, the ones nearest the camera. */
const FLAME_LIGHTS = 2;

export class TombScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raf = 0;
  private disposed = false;
  private resting = false;
  private drawn = false;
  private odd = false;
  private sized = '';
  private begun = false;
  /** Brings the gold and the vessels of the chamber, and the paintings on the way there. */
  private furnish?: () => Promise<void>;
  /** The gold and the vessels: not drawn while the doors are shut. */
  private treasure = new THREE.Group();
  /** Something new has joined them: one picture with it, so the graphics card has it before the doors move. */
  private fresh = false;
  /** The doors are moving: the gold is not kept waiting any longer. */
  private hurry?: () => void;
  private clock = new THREE.Clock();

  private torch: THREE.PointLight;
  private inner: THREE.PointLight;
  private seam: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private leafL = new THREE.Group();
  private leafR = new THREE.Group();
  private flames: Flame[] = [];
  private flameLights: THREE.PointLight[] = [];
  private glints: THREE.Points[] = [];
  /** Render scale, lowered on slow devices to keep the frame rate up. */
  private res = 1;
  /** Never blurrier than this. */
  private least = 0.75;
  private phone = window.matchMedia('(pointer: coarse)').matches;
  private frameAvg = 16;
  private lastResCheck = 0;
  private dust!: THREE.Points;

  private mouse = new THREE.Vector2(0, 0);
  private mouseTarget = new THREE.Vector2(0, 0);
  private hasPointer = false;

  /** 'gate' | 'opening' | 'walk' | 'finale' */
  private mode: 'gate' | 'opening' | 'walk' | 'finale' = 'gate';
  private load = 0;
  private hot = 0;
  private hotTarget = 0;
  private camPos = CAM_GATE.clone();
  private camLook = LOOK_GATE.clone();
  private walkP = 0;
  private finaleT = 0;
  private openT = 0;

  constructor(private canvas: HTMLCanvasElement, onReady: () => void) {
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5 || this.phone, powerPreference: 'high-performance' });
    this.res = Math.min(dpr, this.phone ? 2 : 1.5);
    this.least = Math.min(dpr, this.phone ? 1.3 : 0.75);
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking stalls the graphics chip
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    this.scene.background = new THREE.Color(0x07060b);
    this.scene.fog = new THREE.FogExp2(0x07060b, 0.03);

    const manager = new THREE.LoadingManager(
      () => void this.begin(onReady),
      (_url, done, total) => emit('loaded', done / total),
    );
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    /** What is behind the doors comes once the gate is open, nearest first. */
    const later: (() => Promise<void>)[] = [];
    const tex = (file: string, color = true, behind?: THREE.Object3D) => {
      const t = new THREE.Texture();
      if (behind) {
        behind.visible = false;
        later.push(async () => {
          await loadPicture(t, A + file);
          if (this.disposed) return;
          this.renderer.initTexture(t);
          behind.visible = true;
        });
      } else {
        manager.itemStart(file);
        void loadPicture(t, A + file)
          .catch((e) => console.warn(e))
          .finally(() => manager.itemEnd(file));
      }
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, aniso);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const pbr = (id: string, tint = 0xffffff, normalScale = 1) =>
      new THREE.MeshStandardMaterial({
        map: tex(`${id}_diff.webp`),
        normalMap: tex(`${id}_nor.webp`, false),
        roughnessMap: tex(`${id}_rough.webp`, false),
        normalScale: new THREE.Vector2(normalScale, normalScale),
        color: tint,
      });

    const blocks = pbr('sandstone_blocks_08', 0xd9c2a0, 1.2);
    const frame = pbr('old_sandstone_02', 0xc9a983, 1.1);
    const floor = pbr('red_sandstone_pavement', 0x9c8268);
    const wood = pbr('dark_wooden_planks', 0x8a6446);
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9973a, metalness: 0.55, roughness: 0.38, emissive: 0x2a1604 });
    const plasterNormal = frame.normalMap!;

    const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.Mesh(geo, mat);
      this.scene.add(m);
      return m;
    };
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, uv = 2.2) =>
      add(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y, z), uv), mat);

    /* ---------- ground ---------- */
    add(worldUV(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2).translate(0, 0, -20), 3), floor);

    /* ---------- pylon towers ---------- */
    const tower = (pts: [number, number][]) => {
      const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }).translate(0, 0, -5);
      add(worldUV(g, 2.2), blocks);
    };
    tower([
      [-12.6, 0],
      [-2.7, 0],
      [-2.7, 13],
      [-11, 13],
    ]);
    tower([
      [2.7, 0],
      [12.6, 0],
      [11, 13],
      [2.7, 13],
    ]);
    // stepped cornices on the towers
    for (const sx of [-1, 1]) {
      const cx = sx * 6.85;
      box(8.9, 0.42, 5.5, cx, 13.21, -2.5, frame);
      box(9.6, 0.8, 6.0, cx, 13.82, -2.5, frame);
    }

    /* ---------- painted reliefs on the tower faces ---------- */
    const relief = (file: string, aspect: number, h: number, x: number, y: number, z: number, rotY = 0) => {
      const mat = new THREE.MeshStandardMaterial({ normalMap: plasterNormal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, color: 0xe6d6bd });
      const m = add(new THREE.PlaneGeometry(h * aspect, h), mat);
      mat.map = tex(file, true, z < -1 ? m : undefined);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      return m;
    };
    // on the towers the paint is old and worn into the blocks: soft edges, the stone's own relief showing through
    const feather = featherTexture();
    for (const [file, aspect, x] of [
      ['mural_548575.webp', 1.561, -7.1],
      ['mural_557735.webp', 1.4, 7.1],
    ] as const) {
      const m = relief(file, aspect, 5.4, x, 6.6, 0.03);
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.alphaMap = feather;
      mat.transparent = true;
      mat.opacity = 0.78;
      // the blocks' relief, scaled and offset so its joints line up with the tower behind
      const w = 5.4 * aspect;
      const n = blocks.normalMap!.clone();
      n.repeat.set(w / 2.2, 5.4 / 2.2);
      n.offset.set((x - w / 2) / 2.2, (6.6 - 5.4 / 2) / 2.2);
      n.needsUpdate = true;
      mat.normalMap = n;
      mat.normalScale.set(1.4, 1.4);
      mat.color.set(0xc8b294);
      mat.depthWrite = false;
    }

    /* ---------- the portal ---------- */
    for (const sx of [-1, 1]) box(1.1, 8.2, 5.6, sx * 2.15, 4.1, -2.3, frame, 1.6);
    box(5.4, 1.3, 5.6, 0, DOOR_H + 0.65, -2.3, frame, 1.6);
    box(6.2, 0.45, 6.0, 0, 8.43, -2.3, frame, 1.6);
    box(6.8, 0.75, 6.3, 0, 9.0, -2.3, frame, 1.6);
    // gilded band across the lintel, dulled by weather
    const old = gold.clone();
    old.color.set(0x8f6524);
    old.roughness = 0.75;
    old.metalness = 0.3;
    box(4.9, 0.14, 0.06, 0, DOOR_H + 0.95, 0.52, old);
    box(4.9, 0.14, 0.06, 0, DOOR_H + 0.3, 0.52, old);

    /* ---------- the doors ---------- */
    const leaf = (g: THREE.Group, sx: number) => {
      const body = new THREE.Mesh(worldUV(new THREE.BoxGeometry(LEAF_W - 0.02, DOOR_H, 0.24).translate((-sx * (LEAF_W - 0.02)) / 2, DOOR_H / 2, 0), 1.4), wood);
      g.add(body);
      for (const y of [0.55, 2.3, 4.6, 6.35]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(LEAF_W - 0.02, 0.13, 0.28).translate((-sx * (LEAF_W - 0.02)) / 2, y, 0), gold);
        g.add(band);
      }
      // a column of gilt studs along the meeting edge
      for (let i = 0; i < 9; i++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), gold);
        stud.position.set(-sx * (LEAF_W - 0.22), 0.9 + i * 0.68, 0.14);
        g.add(stud);
      }
      g.position.set(sx * LEAF_W, 0, -1.2);
      this.scene.add(g);
    };
    leaf(this.leafL, -1);
    leaf(this.leafR, 1);

    // light leaking through the seam between the leaves
    this.seam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, DOOR_H - 0.1),
      new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.seam.position.set(0, DOOR_H / 2, -1.36);
    this.scene.add(this.seam);

    /* ---------- the corridor ---------- */
    box(3.4, DOOR_H - 5.2, 0.4, 0, 5.2 + (DOOR_H - 5.2) / 2, CORRIDOR_START + 0.2, frame, 1.6);
    const len = CORRIDOR_START - CORRIDOR_END;
    const midZ = (CORRIDOR_START + CORRIDOR_END) / 2;
    for (const sx of [-1, 1]) box(0.4, 5.2, len, sx * 2.2, 2.6, midZ, frame, 1.8);
    box(4.8, 0.4, len, 0, 5.4, midZ, frame, 1.8);
    // a dark painted dado under the paintings
    const dado = new THREE.MeshStandardMaterial({ color: 0x3a2014, roughness: 0.95, normalMap: plasterNormal });
    for (const sx of [-1, 1]) {
      const d = add(new THREE.PlaneGeometry(len, 0.9), dado);
      d.rotation.y = sx * -Math.PI / 2;
      d.position.set(sx * 1.99, 0.45, midZ);
    }
    // heavy beams carry the roof
    const beams = Math.floor((len - 2) / 4.2);
    const beam = new THREE.InstancedMesh(worldUV(new THREE.BoxGeometry(4, 0.42, 0.6).translate(0, 5, 0), 1.6), frame, beams);
    for (let i = 0; i < beams; i++) beam.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, CORRIDOR_START - 2.4 - i * 4.2));
    this.scene.add(beam);

    // the paintings
    // spread each wall's paintings evenly from startZ to endZ
    const hang = (list: readonly (readonly [string, number])[], sx: number, startZ: number, endZ = -56.5) => {
      const H = 2.8;
      const widths = list.map(([, a]) => Math.min(5.8, H * a));
      const gap = (startZ - endZ - widths.reduce((s, w) => s + w, 0)) / (list.length - 1);
      let z = startZ;
      for (const [id, aspect] of list) {
        const w = Math.min(5.8, H * aspect);
        const h = w / aspect;
        // a red ochre border, then the painting
        const border = add(new THREE.PlaneGeometry(w + 0.16, h + 0.16), new THREE.MeshStandardMaterial({ color: 0x6b2a16, roughness: 0.9 }));
        const m = relief(`mural_${id}.webp`, aspect, h, sx * 1.985, 1.05 + h / 2, z - w / 2, (sx * -Math.PI) / 2);
        border.rotation.y = m.rotation.y;
        border.position.set(sx * 1.99, m.position.y, m.position.z);
        z -= w + gap;
      }
    };
    hang(LEFT, -1, -7.5, -54);
    hang(RIGHT, 1, -9, -57);

    /* ---------- the chamber ---------- */
    const cLen = CORRIDOR_END - CHAMBER_END;
    const cMid = (CORRIDOR_END + CHAMBER_END) / 2;
    for (const sx of [-1, 1]) {
      box(0.4, 7.4, cLen, sx * 4.7, 3.7, cMid, frame, 1.8);
      box(2.7, 7.4, 0.4, sx * 3.35, 3.7, CORRIDOR_END - 0.2, frame, 1.8);
    }
    box(9.8, 0.4, cLen + 0.4, 0, 7.6, cMid, frame, 1.8);
    box(9.8, 2.2, 0.4, 0, 6.3, CORRIDOR_END - 0.2, frame, 1.8);
    box(9.8, 7.4, 0.4, 0, 3.7, CHAMBER_END - 0.2, frame, 1.8);
    relief('mural_566408.webp', 0.796, 4.9, 0, 3.25, CHAMBER_END + 0.02);

    /* ---------- the treasure ---------- */
    const glow = glowTexture();
    /** What the gold mirrors; made with the gold, once the gate is open. */
    let env: THREE.Texture | null = null;
    // a low stone offering table before Isis, and a plinth for the Apis bull
    box(1.9, 0.62, 0.8, 0, 0.31, CHAMBER_END + 1.05, frame, 1.2);
    box(0.8, 1.1, 0.8, 3.55, 0.55, -70.6, frame, 1.2);
    // the vessels stand at the far end of the corridor: they come once the gate is open, so nobody waits for them outside
    const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const vessel = (file: string, gild: boolean) =>
      gltf.loadAsync(A + 'models/' + file + '.glb').then((g) => {
        g.scene.traverse((c) => {
          const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (!m || !('envMap' in m)) return;
          m.envMap = env;
          m.envMapIntensity = gild ? 1.5 : 0.4;
          if (gild && m.metalness > 0.5) m.roughness = Math.min(m.roughness, 0.3);
          // push brass and copper toward gold
          if (gild && m.metalness > 0.5) m.color.multiply(new THREE.Color(1.18, 1.0, 0.62));
        });
        return g.scene;
      });
    type Spot = { at: [number, number, number]; turn: number; scale: number };
    const wanted = new Map<string, { gild: boolean; spots: Spot[] }>();
    const place = (file: string, x: number, y: number, z: number, turn: number, scale: number, gild = true) => {
      if (!wanted.has(file)) wanted.set(file, { gild, spots: [] });
      wanted.get(file)!.spots.push({ at: [x, y, z], turn, scale });
    };
    // each is loaded once, however often it stands here; one that is missing only leaves its places empty
    this.furnish = async () => {
      // the gold needs no download: it is made beside the paintings, after a pause that leaves the logo its flight
      const gathered = new Promise<void>((r) => {
        this.hurry = r;
        setTimeout(r, 1600);
      }).then(async () => {
        if (this.disposed) return;
        try {
          heapUp();
          await this.renderer.compileAsync(this.treasure, this.camera, this.scene);
        } catch (e) {
          console.warn(e);
        }
        if (this.disposed) return;
        this.scene.add(this.treasure);
        this.fresh = true;
      });
      for (const get of later) {
        if (this.disposed) return;
        await get().catch((e) => console.warn(e));
      }
      await gathered; // the vessels mirror the same room as the gold
      for (const [file, { gild, spots }] of wanted) {
        try {
          const v = await vessel(file, gild);
          if (this.disposed) return;
          await this.renderer.compileAsync(v, this.camera, this.scene);
          for (const t of picturesOf(v)) {
            await new Promise((r) => setTimeout(r));
            if (this.disposed) return;
            this.renderer.initTexture(t);
          }
          for (const { at, turn, scale } of spots) {
            const o = v.clone();
            o.position.set(...at);
            o.rotation.y = turn;
            o.scale.setScalar(scale);
            this.treasure.add(o);
          }
          this.fresh = true;
        } catch (e) {
          console.warn(e);
        }
      }
    };
    // left of Isis: the chest, with brass and glazed jars heaped around it
    place('treasure_chest', -3.25, 0, -70.35, 0.5, 2.1, false);
    place('brass_vase_03', -4.05, 0, -68.6, 0.4, 3.4);
    place('brass_pot_01', -2.6, 0, -68.9, 0, 3.0);
    place('ceramic_pot', -3.95, 0, -67.0, 1.1, 3.2, false);
    place('brass_vase_02', -2.35, 0, -70.6, -0.3, 3.2);
    place('brass_pot_02', -3.3, 0, -67.9, 0.9, 2.6);
    place('brass_goblets', -2.9, 0, -66.6, 0.8, 2.4);
    // right of Isis: the bull of Apis on his plinth, and vessels at his feet
    place('bull_head', 3.55, 1.1, -70.6, -0.55, 2.3);
    place('brass_vase_01', 2.0, 0, -69.9, 0, 3.0); // clear of the fire on its pedestal
    place('brass_pot_02', 4.0, 0, -68.6, 0.7, 3.0);
    place('brass_vase_03', 3.2, 0, -67.6, -0.6, 2.9);
    place('ceramic_pot', 4.05, 0, -66.8, -0.4, 2.8, false);
    place('brass_pot_01', 2.6, 0, -66.5, 0.5, 2.4);
    // offerings on the table
    place('brass_goblets', 0, 0.62, CHAMBER_END + 1.05, 0.2, 2.6);
    // more vessels crowding the walls
    place('brass_vase_01', -4.2, 0, -71.3, 0.3, 3.0);
    place('brass_vase_02', 4.25, 0, -71.4, 2.4, 3.1);
    place('brass_goblets', 1.15, 0.62, CHAMBER_END + 1.0, -0.6, 2.2);
    place('brass_goblets', -1.2, 0.62, CHAMBER_END + 1.1, 1.4, 2.2);
    place('brass_vase_03', 1.6, 0, -66.9, 0.9, 2.6);
    place('brass_vase_01', -1.0, 0, -71.4, 0.5, 2.7);
    place('brass_vase_01', 1.05, 0, -71.4, -0.5, 2.7);
    place('brass_pot_01', -4.25, 0, -69.6, 0.3, 2.6);
    place('brass_pot_02', 4.3, 0, -70.6, 0.1, 2.4);
    place('brass_vase_02', 3.5, 0, -66.0, 1.9, 2.8);
    place('brass_vase_02', -3.6, 0, -66.0, -1.2, 2.8);
    place('brass_goblets', 2.0, 0, -66.5, 0.3, 2.2);
    place('brass_goblets', -2.2, 0.5, -67.55, 1.0, 1.6);

    /* ---------- heaps of gold ---------- */
    const heapUp = () => {
      // metal needs something to reflect: a dark stone room lit by fire, so gold mirrors amber flames, never a white studio
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: 0x6a3a16, side: THREE.BackSide })));
      for (const [x, y, z, c, s] of [
        [-5, 1, -6, 0xffa040, 2.2],
        [5, 1, -6, 0xffa040, 2.2],
        [0, 3.5, 7, 0xffd08a, 3.2],
        [-7, 2, 4, 0xe0702a, 1.8],
        [7, 2, 4, 0xe0702a, 1.8],
        [0, 4.6, 0, 0xffc070, 2.6],
        [0, -4.4, 0, 0x8a4a1c, 4],
      ] as const) {
        const flameBall = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), new THREE.MeshBasicMaterial({ color: c }));
        flameBall.position.set(x, y, z);
        envScene.add(flameBall);
      }
      env = pmrem.fromScene(envScene, 0.06).texture;
      pmrem.dispose();
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b030, metalness: 1, roughness: 0.14, envMap: env, envMapIntensity: 1.6, emissive: 0x2a1400 });
      // coins: one instanced mesh, heaped into piles that slump from a peak, a few tipped on edge
      const heaps: [number, number, number, number, number][] = [
        // x, z, radius, height, coins
        [-1.75, -68.3, 1.15, 0.85, 900],
        [1.85, -68.1, 1.05, 0.75, 800],
        [-3.15, -69.45, 0.75, 0.45, 380], // spilling from the chest
        [0, -69.75, 1.45, 0.34, 700], // a spill before the offering table
        [-4.05, -70.9, 0.85, 0.6, 450],
        [3.9, -69.75, 0.8, 0.5, 420],
        [0.2, -67.2, 0.75, 0.3, 300],
        [-0.95, -66.2, 0.6, 0.22, 200],
        [2.95, -71.25, 0.8, 0.55, 420],
        [-2.3, -71.35, 0.7, 0.45, 340],
        [4.0, -67.6, 0.6, 0.35, 240],
        [-4.1, -68.0, 0.55, 0.3, 200],
      ];
      const LOOSE = 500;
      const coinCount = heaps.reduce((n, h) => n + h[4], 0) + LOOSE;
      const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 14), goldMat, coinCount);
      const mounds = new THREE.MeshStandardMaterial({ color: 0xb07a18, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 1.0 });
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const mtx = new THREE.Matrix4();
      const one = new THREE.Vector3(1, 1, 1);
      let ci = 0;
      for (const [hx, hz, R, H, n] of heaps) {
        // a solid core so the heap is not hollow under its coins
        const core = new THREE.Mesh(new THREE.ConeGeometry(R * 0.92, H * 0.92, 28, 1, true), mounds);
        core.position.set(hx, (H * 0.92) / 2, hz);
        this.treasure.add(core);
        for (let i = 0; i < n; i++) {
          const r = R * Math.sqrt(Math.random());
          const a = Math.random() * Math.PI * 2;
          const y = H * Math.pow(1 - r / R, 1.25) + Math.random() * 0.02;
          const edge = Math.random() < 0.08;
          e.set(edge ? Math.PI / 2 : (Math.random() - 0.5) * 0.9, Math.random() * Math.PI, (Math.random() - 0.5) * 0.9);
          q.setFromEuler(e);
          mtx.compose(new THREE.Vector3(hx + Math.cos(a) * r, y + 0.006, hz + Math.sin(a) * r), q, one);
          coins.setMatrixAt(ci++, mtx);
        }
      }
      for (let i = 0; i < LOOSE; i++) {
        e.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
        q.setFromEuler(e);
        mtx.compose(new THREE.Vector3((Math.random() - 0.5) * 8.6, 0.007, -65.4 - Math.random() * 6.3), q, one);
        coins.setMatrixAt(ci++, mtx);
      }
      this.treasure.add(coins);

      // glints: tiny stars of light that wink across the gold
      for (let g = 0; g < 5; g++) {
        const n = 70;
        const gp = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const [hx, hz, R, H] = heaps[Math.floor(Math.random() * heaps.length)];
          const r = R * Math.sqrt(Math.random());
          const a = Math.random() * Math.PI * 2;
          gp[i * 3] = hx + Math.cos(a) * r;
          gp[i * 3 + 1] = H * Math.pow(1 - r / R, 1.25) + 0.03;
          gp[i * 3 + 2] = hz + Math.sin(a) * r;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
        const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glow, size: 0.16, color: 0xfff1c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        this.treasure.add(pts);
        this.glints.push(pts);
      }
      // gold bars stacked in a small pyramid beside the bull, and another by the chest
      const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.1, 0.15), goldMat, 26);
      let bi = 0;
      const stack = (sx: number, sz: number, rot: number, rows: number[]) => {
        rows.forEach((count, level) => {
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.17;
            const lx = Math.cos(rot) * 0 - Math.sin(rot) * off;
            const lz = Math.sin(rot) * 0 + Math.cos(rot) * off;
            e.set(0, rot + (level % 2 ? Math.PI / 2 : 0), 0);
            q.setFromEuler(e);
            mtx.compose(new THREE.Vector3(sx + lx, 0.05 + level * 0.1, sz + lz), q, one);
            if (bi < 26) bars.setMatrixAt(bi++, mtx);
          }
        });
      };
      stack(2.75, -70.8, 0.3, [5, 4, 3, 2, 1]);
      stack(-2.2, -67.55, -0.5, [4, 3, 2, 1, 1]);
      bars.count = bi;
      this.treasure.add(bars);
    };

    // a warm light hanging over the hoard, so the gold has something to catch
    const hoard = new THREE.PointLight(0xffb347, 24, 9, 1.6);
    hoard.position.set(0, 2.6, -68.6);
    this.scene.add(hoard);

    /* ---------- lights ---------- */
    this.scene.add(new THREE.HemisphereLight(0x33406a, 0x140d08, 0.35));
    const moon = new THREE.DirectionalLight(0x9fb2ff, 0.5);
    moon.position.set(-20, 30, 25);
    this.scene.add(moon);

    // the torch the visitor carries
    this.torch = new THREE.PointLight(0xffa552, 60, 24, 1.7);
    this.scene.add(this.torch);

    // the glow inside the temple, behind the doors
    this.inner = new THREE.PointLight(0xffc27a, 0, 40, 1.4);
    this.inner.position.set(0, 3.2, -4.5);
    this.scene.add(this.inner);

    const flame = (x: number, y: number, z: number, base: number, size: number, withBowl = true) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      sprite.position.set(x, y + 0.3, z);
      sprite.scale.setScalar(size);
      this.scene.add(sprite);
      if (withBowl) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.18, 0.28, 18), gold);
        bowl.position.set(x, y, z);
        this.scene.add(bowl);
      }
      this.flames.push({ pos: new THREE.Vector3(x, y + 0.35, z), sprite, base, seed: Math.random() * 100, size });
    };
    for (let i = 0; i < FLAME_LIGHTS; i++) {
      const l = new THREE.PointLight(0xff9a48, 0, 12, 1.8);
      this.scene.add(l);
      this.flameLights.push(l);
    }
    // braziers flanking the gate, on stone stands
    for (const sx of [-1, 1]) {
      box(0.5, 1.9, 0.5, sx * 3.7, 0.95, 2.4, frame, 1.2);
      flame(sx * 3.7, 2.05, 2.4, 22, 1.5);
    }
    // sconces down the corridor, alternating sides
    for (let i = 0; i < 5; i++) {
      const sx = i % 2 ? 1 : -1;
      flame(sx * 1.75, 3.95, -9 - i * 10.5, 10, 0.9);
    }
    // braziers in the chamber, either side of Isis
    for (const sx of [-1, 1]) {
      box(0.55, 1.6, 0.55, sx * 2.7, 0.8, -69.2, frame, 1.2);
      flame(sx * 2.7, 1.75, -69.2, 20, 1.4);
    }

    /* ---------- dust in the air ---------- */
    const n = 700;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - 0.5) * 4;
      p[i * 3 + 1] = Math.random() * 5;
      p[i * 3 + 2] = 6 - Math.random() * 78;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dust = new THREE.Points(
      dg,
      new THREE.PointsMaterial({ map: glow, size: 0.05, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.dust);

    this.onResize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  /** Everything has arrived: build the shaders without freezing the page, draw once behind the loading screen, then start. */
  private async begin(onReady: () => void) {
    if (this.begun || this.disposed) return;
    this.begun = true;
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => undefined);
    if (this.disposed) return;
    // hand every picture to the graphics card now, so walking in never stutters
    for (const t of picturesOf(this.scene)) {
      await new Promise((r) => setTimeout(r));
      if (this.disposed) return;
      this.renderer.initTexture(t);
    }
    this.clock.start();
    this.loop();
    onReady();
  }

  /* ---------- inputs ---------- */

  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const size = `${w} ${h} ${this.res}`;
    if (size === this.sized) return; // only the address bar moved
    this.sized = size;
    this.renderer.setPixelRatio(this.res);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // narrow screens: widen the lens so the gate still fits
    this.camera.fov = w / h < 0.8 ? 68 : 50;
    this.camera.updateProjectionMatrix();
  };

  private onPointer = (e: PointerEvent) => {
    // a finger points at the gate; after that it is scrolling
    if (e.pointerType === 'touch' && this.mode !== 'gate') return void (this.hasPointer = false);
    this.hasPointer = true;
    this.mouseTarget.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };

  /** 0..100 while the site loads: the seam and the light behind the doors grow with it. */
  setLoad(pct: number) {
    this.load = clamp01(pct / 100);
    if (this.load === 1 && this.furnish) {
      void this.furnish();
      this.furnish = undefined;
    }
  }

  /** The visitor is reaching for Enter: the doors breathe brighter. */
  setHot(on: boolean) {
    this.hotTarget = on ? 1 : 0;
  }

  /** Swing the doors in and step to the threshold. */
  open(): Promise<void> {
    this.mode = 'opening';
    this.hurry?.();
    return new Promise((resolve) => {
      const s = { t: 0 };
      gsap.to(s, {
        t: 1,
        duration: 2.6,
        ease: 'power2.inOut',
        onUpdate: () => (this.openT = s.t),
        onComplete: () => {
          this.mode = 'walk';
          resolve();
        },
      });
    });
  }

  /** Scroll progress down the corridor, 0..1. */
  walk(p: number) {
    this.walkP = clamp01(p);
    if (this.mode === 'gate' || this.mode === 'opening') return;
    this.mode = 'walk';
  }

  /** Into the chamber, 0..1. */
  finale(t: number) {
    this.finaleT = clamp01(t);
    this.mode = 'finale';
  }

  /* ---------- the frame ---------- */

  private loop = () => {
    if (this.disposed || this.resting) return;
    this.raf = requestAnimationFrame(this.loop);
    // behind the loading screen one picture is enough: the graphics chip has the rest of the site to prepare
    if (document.hidden || (this.drawn && this.load < 1)) return;
    // at the gate a phone draws every other picture: only the torch moves, and the river behind it is being made
    if (this.phone && this.mode === 'gate' && (this.odd = !this.odd)) return;
    this.drawn = true;
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    // the pointer, eased; with no pointer the torch drifts on its own
    if (!this.hasPointer) this.mouseTarget.set(Math.sin(t * 0.4) * 0.35, Math.sin(t * 0.27) * 0.2 - 0.05);
    this.mouse.lerp(this.mouseTarget, 1 - Math.pow(0.0015, dt));
    this.hot += (this.hotTarget - this.hot) * (1 - Math.pow(0.02, dt));

    /* camera */
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    const o = easeInOut(this.openT);
    if (this.mode === 'gate' || this.mode === 'opening') {
      pos.lerpVectors(CAM_GATE, CAM_THRESHOLD, o);
      look.lerpVectors(LOOK_GATE, new THREE.Vector3(0, 2.5, -12), o);
      // lean with the pointer at the gate
      pos.x += this.mouse.x * 0.9 * (1 - o);
      pos.y += this.mouse.y * 0.45 * (1 - o);
    } else {
      // nearly even: with a slow start and end it felt as if the walk got stuck there
      const w = this.walkP * 0.75 + easeInOut(this.walkP) * 0.25;
      const z = THREE.MathUtils.lerp(CAM_THRESHOLD.z, WALK_END_Z, w);
      pos.set(0, 2.5 + Math.sin(z * 1.3) * 0.025, z);
      look.set(this.mouse.x * 1.4, 2.4 + this.mouse.y * 0.6, z - 10);
      if (this.mode === 'finale') {
        pos.lerp(CAM_CHAMBER, this.finaleT);
        look.lerp(LOOK_ISIS, easeInOut(this.finaleT));
      }
    }
    this.camPos.lerp(pos, 1 - Math.pow(0.002, dt));
    this.camLook.lerp(look, 1 - Math.pow(0.002, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    /* the doors */
    this.leafL.rotation.y = o * 1.62;
    this.leafR.rotation.y = -o * 1.62;
    const seamGlow = (0.15 + 0.85 * this.load) * (1 + 0.35 * this.hot) * (1 - o) ** 5; // gone as soon as the leaves part
    this.seam.material.opacity = Math.min(1, seamGlow);
    this.seam.scale.x = 1 + this.hot * 0.8;
    this.inner.intensity = (8 + 30 * this.load) * (1 + 0.6 * this.hot) * (1 - o) + o * 70 * (1 - this.walkP * 0.6);
    if (this.mode === 'walk' || this.mode === 'finale') {
      // a warm glow always a little ahead, so the corridor beckons
      this.inner.position.set(0, 3.6, this.camera.position.z - 9);
      this.inner.intensity = 26;
    }

    /* the torch: a real light carried just in front of the camera, toward the pointer */
    const dir = new THREE.Vector3(this.mouse.x, this.mouse.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    let d = 2.6;
    if (this.mode === 'gate' || this.mode === 'opening') {
      // reach out to just in front of the temple face
      d = dir.z < -0.01 ? THREE.MathUtils.clamp((this.camera.position.z - 1.6) / -dir.z, 3, 22) : 6;
    }
    this.torch.position.copy(this.camera.position).addScaledVector(dir, d);
    const flick = 1 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1.7) + 0.05 * Math.sin(t * 23.7 + 0.4) + (Math.random() - 0.5) * 0.06;
    this.torch.intensity = (this.mode === 'gate' ? 70 : this.mode === 'opening' ? THREE.MathUtils.lerp(70, 9, o) : 9) * flick;

    /* flames */
    const ahead = this.camera.position.clone().add(new THREE.Vector3(0, 0, -4));
    const near = [...this.flames].sort((a, b) => a.pos.distanceToSquared(ahead) - b.pos.distanceToSquared(ahead));
    for (const f of this.flames) {
      const k = 1 + 0.12 * Math.sin(t * 9 + f.seed) + 0.08 * Math.sin(t * 17.3 + f.seed * 2) + (Math.random() - 0.5) * 0.08;
      f.sprite.scale.set(f.size * (0.9 + 0.1 * k), f.size * 1.25 * k, 1);
      const li = near.indexOf(f);
      if (li < FLAME_LIGHTS) {
        const l = this.flameLights[li];
        l.position.copy(f.pos);
        l.intensity = f.base * k * 1.3;
      }
    }

    /* the gold winks */
    this.glints.forEach((g, i) => {
      const s = Math.sin(t * (1.7 + i * 0.37) + i * 1.9);
      (g.material as THREE.PointsMaterial).opacity = Math.pow(Math.max(0, s), 5);
    });

    /* dust drifts upward slowly */
    const arr = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < arr.count; i++) {
      let y = arr.getY(i) + dt * 0.08;
      if (y > 5) y = 0;
      arr.setY(i, y);
      arr.setX(i, arr.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.02);
    }
    arr.needsUpdate = true;

    /* the light swells in the chamber */
    this.renderer.toneMappingExposure = 1.05 + (this.mode === 'finale' ? easeInOut(this.finaleT) * 1.6 : 0);

    // the gold stands behind shut doors, unseen: there it is left out of the picture
    this.treasure.visible = this.mode !== 'gate' || this.fresh;
    this.fresh = false;
    this.renderer.render(this.scene, this.camera);

    // Keep it smooth: drop the render scale on slow devices. A new size makes the browser wait for the graphics chip,
    // which is seen as a pause, so it is done in one or two big steps, and never raised again.
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    if (t > 2 && t - this.lastResCheck > 1.5) {
      this.lastResCheck = t;
      // a phone saving its battery draws 30 pictures a second (33 ms) at any size: that is not slow
      const next = this.frameAvg > (this.phone ? 37 : 30) ? Math.max(this.least, this.res * 0.72) : this.res;
      if (Math.abs(next - this.res) > 0.04) {
        this.res = next;
        this.onResize();
      }
    }
  };

  /** Stop drawing: the light covers everything now. */
  rest() {
    this.resting = true;
    cancelAnimationFrame(this.raf);
  }

  /** Dispose, and hand the graphics memory back at once. The canvas cannot be drawn on again after this. */
  retire() {
    this.dispose();
    this.renderer.forceContextLoss();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    this.renderer.dispose();
  }
}
