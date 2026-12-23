import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { SRI_LANKA_PATH } from '../sriLankaPath';

/* ------------------------------------------------------------------
   The venue, still sealed: Sri Lanka as a tablet of the temple's
   sandstone, edged in gold, lying in a dark sea at night. A gold seal
   hops between places on the island ("somewhere in Sri Lanka"), and the
   visitor's torch lights the stone where they point.

   Built from the same coastline (Natural Earth, public domain) and the
   same places as the flat map in VenueSealed, which stays as the
   fallback (no WebGL, reduced motion) and shows until this is ready.
------------------------------------------------------------------- */

/** Places on the island, in the coastline's 800x500 coordinates. Same as VenueSealed. */
export const SPOTS = {
  jaffna: [320.5, 67.4],
  trinco: [444.3, 177],
  anuradhapura: [360, 205.6],
  sigiriya: [396.6, 241.5],
  kandy: [384.4, 310.1],
  colombo: [305.2, 347],
  nuwara: [398.6, 342.9],
  galle: [341.8, 439.2],
} as const;

/** Where the seal stops, in order. */
const HOPS = [SPOTS.sigiriya, SPOTS.kandy, SPOTS.galle, SPOTS.colombo, SPOTS.trinco, SPOTS.jaffna];

/** World units per coastline unit. */
const S = 0.05;
/** Island thickness and bevel, in coastline units. */
const DEPTH = 10;
const BEVEL = 2.5;
/** Seconds the seal rests on a place, and spends in the air between two. */
const REST = 1.7;
const FLIGHT = 1.1;
/** Nudge the island right so the caption has room bottom-left. */
const SHIFT_X = 2.6;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** The flat map's dotted land, as a texture: gold dots on dark stone (or, for the glow, on black). */
function dotTexture(ground: string, dot: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = ground;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = dot;
  for (let y = 8; y < 256; y += 16)
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.arc(x, y, 2.1, 0, Math.PI * 2);
      g.fill();
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 144, 1 / 144); // a dot every 9 coastline units, as on the flat map
  return t;
}

export class VenueIsland {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1.6, 0.5, 200);
  private clock = new THREE.Clock();
  private raf = 0;
  private active = false;
  private disposed = false;
  private res = 1;
  private frameAvg = 16;
  private lastResCheck = 0;

  private center = new THREE.Vector2();
  private top = BEVEL * S;
  private torch: THREE.PointLight;
  private pin = new THREE.Group();
  private pinLight: THREE.PointLight;
  private rings: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  private motes: THREE.Points;

  private pointer = new THREE.Vector2(0, 0);
  private pointerTarget = new THREE.Vector2(0, 0);
  private hasPointer = false;
  private ray = new THREE.Raycaster();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(private canvas: HTMLCanvasElement, onReady: () => void) {
    const dpr = window.devicePixelRatio || 1;
    this.res = Math.min(dpr, 1.5);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, powerPreference: 'low-power' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.scene.background = new THREE.Color(0x120c08);
    this.scene.fog = new THREE.Fog(0x120c08, 34, 70);

    const manager = new THREE.LoadingManager(() => onReady());
    const loader = new THREE.TextureLoader(manager);
    const tex = (file: string, color = true) => {
      const t = loader.load(`/assets/tomb/${file}`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    /* ---------- the island ---------- */
    const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${SRI_LANKA_PATH}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: DEPTH,
      curveSegments: 4,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: 1.6,
      bevelSegments: 3,
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    this.center.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2);
    // lay the map flat: SVG x -> world x, SVG y (south is down) -> world z (toward the camera), extrusion -> down
    geo.translate(-this.center.x, -this.center.y, 0);
    geo.scale(S, S, S);
    geo.rotateX(Math.PI / 2);
    geo.translate(SHIFT_X, 0, 0);

    // caps (group 0): dark stone with the flat map's gold dots, faintly aglow, and the temple sandstone's grit
    const dots = dotTexture('#3a2614', 'rgba(232,178,67,0.75)');
    dots.colorSpace = THREE.SRGBColorSpace;
    const glow = dotTexture('#000', '#e8b243');
    const grit = tex('old_sandstone_02_nor.webp', false);
    grit.repeat.set(1 / 40, 1 / 40); // fine enough that the blocks read as grain
    const stone = new THREE.MeshStandardMaterial({
      map: dots,
      emissiveMap: glow,
      emissive: 0xe8b243,
      emissiveIntensity: 0.22,
      normalMap: grit,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.72,
      metalness: 0.15,
    });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9973a, metalness: 0.7, roughness: 0.32, emissive: 0x2a1604 });
    const island = new THREE.Mesh(geo, [stone, gold]);
    this.scene.add(island);

    // a gold line along the coast, on the island's top edge
    const edgeGeo = new THREE.EdgesGeometry(geo, 40);
    const edge = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0xe8b243, transparent: true, opacity: 0.6 }));
    this.scene.add(edge);

    /* ---------- the sea ---------- */
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x1a120b, roughness: 0.42, metalness: 0.35 }),
    );
    sea.position.y = -(DEPTH * S) * 0.55;
    this.scene.add(sea);

    /* ---------- the places, and the seal ---------- */
    const marker = new THREE.MeshStandardMaterial({ color: 0xe8b243, metalness: 0.6, roughness: 0.3, emissive: 0x6b3a08 });
    const dot = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20);
    Object.values(SPOTS).forEach(([x, y], i) => {
      const p = this.toWorld(x, y);
      const m = new THREE.Mesh(dot, marker);
      m.position.set(p.x, this.top + 0.02, p.z);
      this.scene.add(m);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.33, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xe8b243, transparent: true, opacity: 0, depthWrite: false }),
      );
      ring.position.set(p.x, this.top + 0.03, p.z);
      ring.userData.offset = i * 0.55;
      this.scene.add(ring);
      this.rings.push(ring);
    });

    // the seal: a gold disc on a thin staff, a diamond set in it, as on the flat map
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8).translate(0, 0.65, 0), gold);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 40).rotateX(Math.PI / 2), gold);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40).translate(0, 0, 0.061), new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.6 }));
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0).scale(1, 1, 0.35).translate(0, 0, 0.11), marker);
    // the camera looks down steeply: lean the seal back so it is seen face on, not edge on
    const head = new THREE.Group();
    head.add(seal, face, gem);
    head.position.y = 1.9;
    head.rotation.x = -0.85;
    this.pin.add(staff, head);
    this.scene.add(this.pin);
    this.pinLight = new THREE.PointLight(0xffc27a, 6, 6, 1.6);
    this.scene.add(this.pinLight);

    /* ---------- dust over the island ---------- */
    const n = 60;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26 + SHIFT_X;
      pos[i * 3 + 1] = Math.random() * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes = new THREE.Points(
      dg,
      new THREE.PointsMaterial({ size: 0.05, color: 0xffd9a0, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.motes);

    /* ---------- light ---------- */
    this.scene.add(new THREE.HemisphereLight(0x55628f, 0x1a1009, 1.0));
    // low warm light from the south, so the coast and the bevel catch gold
    const ember = new THREE.DirectionalLight(0xffc27a, 0.9);
    ember.position.set(6, 6, 20);
    this.scene.add(ember);
    const moon = new THREE.DirectionalLight(0xb4c2ff, 0.8);
    moon.position.set(-14, 20, -6);
    this.scene.add(moon);
    this.torch = new THREE.PointLight(0xffa552, 38, 16, 1.6);
    this.scene.add(this.torch);

    this.onResize();
    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('pointermove', this.onPointer, { passive: true });
    canvas.addEventListener('pointerleave', this.onLeave);
  }

  /** Coastline coordinates to a point on the island's top. */
  private toWorld(x: number, y: number) {
    return new THREE.Vector3((x - this.center.x) * S + SHIFT_X, this.top, (y - this.center.y) * S);
  }

  /** Draw only while the card is on screen. */
  setActive(on: boolean) {
    if (on === this.active || this.disposed) return;
    this.active = on;
    if (on) {
      this.clock.getDelta();
      this.raf = requestAnimationFrame(this.loop);
    } else cancelAnimationFrame(this.raf);
  }

  private onResize = () => {
    const w = this.canvas.clientWidth || 800;
    const h = this.canvas.clientHeight || 500;
    this.renderer.setPixelRatio(this.res);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // narrow cards: pull back so the whole island fits
    this.camera.fov = w / h < 1.3 ? 40 : 32;
    this.camera.updateProjectionMatrix();
  };

  private onPointer = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.hasPointer = true;
    this.pointerTarget.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  private onLeave = () => {
    this.hasPointer = false;
  };

  private loop = () => {
    if (this.disposed || !this.active) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    // with no pointer, the torch wanders over the island on its own
    if (!this.hasPointer) this.pointerTarget.set(Math.sin(t * 0.33) * 0.45 + 0.15, Math.sin(t * 0.21) * 0.35);
    this.pointer.lerp(this.pointerTarget, 1 - Math.pow(0.004, dt));

    /* camera: a slow drift, leaning a little with the pointer */
    const cx = Math.sin(t * 0.12) * 1.2 + this.pointer.x * 1.4;
    this.camera.position.set(cx + SHIFT_X * 0.6, 27 + this.pointer.y * 0.8, 21);
    this.camera.lookAt(SHIFT_X * 0.55, 0, 1.3);

    /* the torch: where the pointer meets the island, held above it */
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    if (this.ray.ray.intersectPlane(this.ground, hit)) this.torch.position.set(hit.x, 3.2, hit.z);
    this.torch.intensity = 38 * (1 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1.7) + (Math.random() - 0.5) * 0.05);

    /* the seal: rest on a place, then arc to the next */
    const leg = REST + FLIGHT;
    const k = Math.floor(t / leg) % HOPS.length;
    const local = t % leg;
    const a = this.toWorld(HOPS[k][0], HOPS[k][1]);
    const b = this.toWorld(HOPS[(k + 1) % HOPS.length][0], HOPS[(k + 1) % HOPS.length][1]);
    const f = easeInOut(clamp01((local - REST) / FLIGHT));
    const p = a.clone().lerp(b, f);
    p.y += Math.sin(f * Math.PI) * 2.2;
    this.pin.position.copy(p);
    this.pin.rotation.y = Math.sin(t * 0.8) * 0.35;
    this.pinLight.position.set(p.x, p.y + 1.2, p.z + 0.4);

    /* the places breathe out rings of light */
    for (const r of this.rings) {
      const q = ((t + r.userData.offset) % 4.4) / 4.4;
      const s = 0.4 + q * 1.8;
      r.scale.set(s, 1, s);
      r.material.opacity = q < 0.7 ? 0.7 * (1 - q / 0.7) : 0;
    }

    /* dust rises slowly */
    const arr = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < arr.count; i++) {
      let y = arr.getY(i) + dt * 0.12;
      if (y > 6) y = 0;
      arr.setY(i, y);
    }
    arr.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);

    // keep it smooth: lower the render scale on slow devices, raise it again when there is room
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    if (t > 2 && t - this.lastResCheck > 1.5) {
      this.lastResCheck = t;
      const cap = Math.min(window.devicePixelRatio || 1, 1.5);
      const next = this.frameAvg > 30 ? Math.max(0.5, this.res * 0.8) : this.frameAvg < 18 ? Math.min(cap, this.res * 1.1) : this.res;
      if (Math.abs(next - this.res) > 0.04) {
        this.res = next;
        this.onResize();
      }
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointermove', this.onPointer);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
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
