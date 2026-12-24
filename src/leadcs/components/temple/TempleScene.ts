import * as THREE from 'three';
import { TEMPLE_CHAMBERS, photoIndex } from '../../content/gallery';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const HALF = 4;
const H = 4.8;
const DOOR = 1.25;
const DOOR_H = 2.9;
const STEP = 12;
/** Scroll progress where the walk ends, in front of the last photo. The rest of the scroll is the daylight. */
const WALK_END = 0.92;

type FlameItem = {
  p: THREE.Vector3;
  sp: THREE.Sprite;
  s: number;
};

type PickableMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> & {
  userData: {
    galleryIndex: number;
    lit: number;
  };
};

export type TempleSceneCallbacks = {
  onReady?: () => void;
  onRoomChange?: (roomIndex: number) => void;
  onOpenPhoto?: (galleryIndex: number) => void;
  onDaylight?: (amount: number) => void;
};

export class TempleScene {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private callbacks: TempleSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private resizeObserver: ResizeObserver;

  private curvePos!: THREE.CatmullRomCurve3;
  private curveLook!: THREE.CatmullRomCurve3;
  private posCount = 1;
  private pickable: PickableMesh[] = [];
  private flames: FlameItem[] = [];
  private torch!: THREE.PointLight;
  private flameLights: THREE.PointLight[] = [];
  private dust!: THREE.Points;

  private disposed = false;
  private ready = false;
  private active = false;
  private held = false;
  private rafId: number | null = null;
  private lastTime = 0;

  private goal = 0;
  private progress = 0;
  private currentRoom = -1;

  private pointer = new THREE.Vector2(0, 0);
  private pointerTarget = new THREE.Vector2(0, 0);
  private pointerOver = false;
  private hovered: PickableMesh | null = null;
  private raycaster = new THREE.Raycaster();
  private downPos: { x: number; y: number } | null = null;

  private tmpA = V();
  private tmpB = V();
  private tmpD = V();
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(canvas: HTMLCanvasElement, container: HTMLElement, callbacks: TempleSceneCallbacks = {}) {
    this.canvas = canvas;
    this.container = container;
    this.callbacks = callbacks;

    const isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0604);
    this.scene.fog = new THREE.FogExp2(0x0a0604, 0.032);

    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 80);

    this.resizeObserver = new ResizeObserver(() => this.fit());
    this.resizeObserver.observe(this.container);
    this.fit();

    this.bindEvents();
    void this.build(isMobile);
  }

  private fit() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 72 : 58;
    this.camera.updateProjectionMatrix();
    if (this.ready && !this.rafId) {
      this.renderOnce();
    }
  }

  private bindEvents() {
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private aim(e: PointerEvent) {
    const r = this.container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.pointerTarget.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -(((e.clientY - r.top) / r.height) * 2 - 1),
    );
    this.pointerOver = true;
  }

  private onPointerMove = (e: PointerEvent) => {
    this.aim(e);
  };

  private onPointerLeave = () => {
    this.pointerOver = false;
    this.canvas.style.cursor = '';
  };

  private onPointerDown = (e: PointerEvent) => {
    this.aim(e);
    this.downPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.downPos || !this.ready) return;
    const dx = Math.abs(e.clientX - this.downPos.x);
    const dy = Math.abs(e.clientY - this.downPos.y);
    this.downPos = null;
    if (dx > 8 || dy > 8) return;

    this.aim(e);
    this.raycaster.setFromCamera(this.pointerTarget, this.camera);
    const hit = this.raycaster.intersectObjects(this.pickable, false)[0];
    if (hit && hit.distance < 12) {
      const mesh = hit.object as PickableMesh;
      if (mesh.userData.galleryIndex >= 0) {
        this.callbacks.onOpenPhoto?.(mesh.userData.galleryIndex);
      }
    }
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.stopLoop();
    } else if (this.active && !this.held && this.ready) {
      this.startLoop();
    }
  };

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private async build(isMobile: boolean) {
    try {
      await Promise.race([
        document.fonts.load('700 80px Cinzel'),
        new Promise((r) => setTimeout(r, 1500)),
      ]).catch(() => {});

      const loader = new THREE.TextureLoader();
      const loadTex = async (url: string, color = true) => {
        const t = await loader.loadAsync(url);
        if (color) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = isMobile ? 2 : 4;
        return this.track(t);
      };

      const photoNames = Array.from(new Set(TEMPLE_CHAMBERS.flatMap((c) => c.photos)));
      const [stoneD, stoneN, floorD, ceilD, ...loadedPhotos] = await Promise.all([
        loadTex('/assets/tomb/old_sandstone_02_diff.webp'),
        loadTex('/assets/tomb/old_sandstone_02_nor.webp', false),
        loadTex('/assets/tomb/red_sandstone_pavement_diff.webp'),
        loadTex('/assets/tomb/mural_557737.webp'),
        ...photoNames.map((name) => loadTex(`/assets/leadcs-12/${name}.webp`)),
      ]);

      if (this.disposed) return;

      const photoTex: Record<string, THREE.Texture> = {};
      photoNames.forEach((n, i) => {
        photoTex[n] = loadedPhotos[i];
      });

      for (const t of [stoneD, stoneN, floorD, ceilD]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
      }

      const stone = this.track(
        new THREE.MeshStandardMaterial({
          map: stoneD,
          normalMap: stoneN,
          normalScale: new THREE.Vector2(1.3, 1.3),
          roughness: 0.95,
          color: 0xe0c49c,
        }),
      );
      const floor = this.track(
        new THREE.MeshStandardMaterial({ map: floorD, roughness: 0.8, color: 0xb59a7c }),
      );
      const ceil = this.track(
        new THREE.MeshStandardMaterial({ map: ceilD, roughness: 0.95, color: 0x9c8f7c }),
      );
      const trim = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xc9973a,
          metalness: 0.5,
          roughness: 0.4,
          emissive: 0x3a1f05,
        }),
      );
      const surround = this.track(
        new THREE.MeshStandardMaterial({
          map: stoneD,
          normalMap: stoneN,
          roughness: 0.9,
          color: 0xffe2b4,
        }),
      );

      const slab = (
        x0: number,
        y0: number,
        z0: number,
        x1: number,
        y1: number,
        z1: number,
        mat: THREE.Material,
        size = 2.4,
      ) => {
        const g = this.track(
          new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate(
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            (z0 + z1) / 2,
          ),
        );
        const p = g.attributes.position;
        const n = g.attributes.normal;
        const uv = g.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          const ax = Math.abs(n.getX(i)) > 0.5;
          const ay = Math.abs(n.getY(i)) > 0.5;
          uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / size, (ay ? p.getZ(i) : p.getY(i)) / size);
        }
        const m = new THREE.Mesh(g, mat);
        this.scene.add(m);
        return m;
      };

      const glowCanvas = document.createElement('canvas');
      glowCanvas.width = glowCanvas.height = 64;
      const gctx = glowCanvas.getContext('2d')!;
      const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,214,130,1)');
      grad.addColorStop(0.25, 'rgba(255,140,45,.75)');
      grad.addColorStop(1, 'rgba(220,80,20,0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 64, 64);
      const glow = this.track(new THREE.CanvasTexture(glowCanvas));
      glow.colorSpace = THREE.SRGBColorSpace;

      const addPhoto = (name: string, at: THREE.Vector3, normal: THREE.Vector3, w: number, h: number) => {
        const baseTex = photoTex[name];
        if (!baseTex) return;
        const t = this.track(baseTex.clone());
        t.needsUpdate = true;
        const img = t.image as HTMLImageElement | undefined;
        const ia = img && img.height ? img.width / img.height : w / h;
        const a = w / h;
        if (ia > a) {
          t.repeat.set(a / ia, 1);
          t.offset.set((1 - a / ia) / 2, 0);
        } else {
          t.repeat.set(1, ia / a);
          t.offset.set(0, (1 - ia / a) / 2);
        }

        const mat = this.track(
          new THREE.MeshStandardMaterial({
            map: t,
            emissiveMap: t,
            emissive: 0xffffff,
            emissiveIntensity: 0.3,
            roughness: 0.8,
          }),
        );
        const group = new THREE.Group();
        const fr = 0.15;
        const bars: [number, number, number, number][] = [
          [w + 2 * fr, fr, 0, (h + fr) / 2],
          [w + 2 * fr, fr, 0, -(h + fr) / 2],
          [fr, h, (w + fr) / 2, 0],
          [fr, h, -(w + fr) / 2, 0],
        ];
        for (const [bw, bh, bx, by] of bars) {
          const b = new THREE.Mesh(this.track(new THREE.BoxGeometry(bw, bh, 0.2)), surround);
          b.position.set(bx, by, 0.08);
          group.add(b);
        }

        const mesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), mat) as PickableMesh;
        mesh.position.z = 0.03;
        mesh.userData = { galleryIndex: photoIndex(name), lit: 0 };
        group.add(mesh);

        group.position.copy(at).addScaledVector(normal, 0.02);
        group.lookAt(group.position.clone().add(normal));
        this.pickable.push(mesh);
        this.scene.add(group);
      };

      const addSign = (text: string, at: THREE.Vector3, normal: THREE.Vector3, w: number) => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 200;
        const g = c.getContext('2d')!;
        g.font = '700 118px Cinzel, Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const upper = text.toUpperCase();
        const scale = Math.min(1, 960 / Math.max(1, g.measureText(upper).width));
        g.translate(512, 104);
        g.scale(scale, scale);
        g.fillStyle = '#2a1608';
        g.fillText(upper, 0, -4);
        g.fillStyle = '#f0bd55';
        g.fillText(upper, 0, 2);

        const t = this.track(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(
          this.track(new THREE.PlaneGeometry(w, (w * 200) / 1024)),
          this.track(new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: true })),
        );
        m.position.copy(at).addScaledVector(normal, 0.03);
        m.lookAt(m.position.clone().add(normal));
        this.scene.add(m);
      };

      const addWall = (center: THREE.Vector3, inwardNormal: THREE.Vector3, hasDoor: boolean) => {
        const side = V(-inwardNormal.z, 0, inwardNormal.x);
        const origin = center.clone().addScaledVector(inwardNormal, -HALF);
        const seg = (a: number, b: number, y0: number, y1: number) => {
          const p = origin.clone().addScaledVector(side, a);
          const q = origin.clone().addScaledVector(side, b).addScaledVector(inwardNormal, -0.4);
          slab(
            Math.min(p.x, q.x),
            y0,
            Math.min(p.z, q.z),
            Math.max(p.x, q.x),
            y1,
            Math.max(p.z, q.z),
            stone,
          );
        };
        if (!hasDoor) {
          seg(-HALF, HALF, 0, H);
          return;
        }
        seg(-HALF, -DOOR, 0, H);
        seg(DOOR, HALF, 0, H);
        seg(-DOOR, DOOR, DOOR_H, H);
      };

      const bowlGeo = this.track(new THREE.CylinderGeometry(0.22, 0.1, 0.24, 14));
      const addFlame = (pos: THREE.Vector3) => {
        const sp = new THREE.Sprite(
          this.track(
            new THREE.SpriteMaterial({
              map: glow,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          ),
        );
        sp.position.copy(pos).add(V(0, 0.3, 0));
        this.scene.add(sp);
        const bowl = new THREE.Mesh(bowlGeo, trim);
        bowl.position.copy(pos);
        this.scene.add(bowl);
        this.flames.push({ p: sp.position, sp, s: Math.random() * 99 });
      };

      const posPts: THREE.Vector3[] = [];
      const lookPts: THREE.Vector3[] = [];
      let center = V(0, 0, 0);

      TEMPLE_CHAMBERS.forEach((room, i) => {
        const even = i % 2 === 0;
        const last = i === TEMPLE_CHAMBERS.length - 1;
        const f = even ? V(0, 0, -1) : V(1, 0, 0);
        const e = even ? V(1, 0, 0) : V(0, 0, -1);
        const back = f.clone().negate();
        const eb = e.clone().negate();
        const at = (a: number, b: number, y = 0) =>
          center.clone().addScaledVector(f, a).addScaledVector(e, b).setY(y);

        slab(center.x - HALF, -0.3, center.z - HALF, center.x + HALF, 0, center.z + HALF, floor, 3);
        slab(center.x - HALF, H, center.z - HALF, center.x + HALF, H + 0.3, center.z + HALF, ceil, 4);
        addWall(center, f, true);
        addWall(center, back, false);
        addWall(center, e, false);
        addWall(center, eb, !last);

        // Passage leading into this chamber
        const L = STEP - 2 * HALF;
        const p0 = at(-HALF - L, -DOOR);
        const p1 = at(-HALF, DOOR);
        const x0 = Math.min(p0.x, p1.x);
        const x1 = Math.max(p0.x, p1.x);
        const z0 = Math.min(p0.z, p1.z);
        const z1 = Math.max(p0.z, p1.z);
        const PH = 3.9;
        slab(x0, -0.3, z0, x1, 0, z1, floor, 3);
        slab(x0, PH, z0, x1, PH + 0.3, z1, ceil, 4);
        if (even) {
          slab(x0 - 0.3, 0, z0, x0, PH, z1, stone);
          slab(x1, 0, z0, x1 + 0.3, PH, z1, stone);
        } else {
          slab(x0, 0, z0 - 0.3, x1, PH, z0, stone);
          slab(x0, 0, z1, x1, PH, z1 + 0.3, stone);
        }
        addSign(room.title, at(-HALF - 0.4, 0, (DOOR_H + PH) / 2), back, 2.3);

        if (room.photos.length === 1) {
          addPhoto(room.photos[0], at(HALF, 0, 2.3), back, 5.9, 3.7);
        } else {
          if (room.photos[0]) addPhoto(room.photos[0], at(HALF, 0, 2.2), back, 4.9, 2.95);
          if (room.photos[1]) addPhoto(room.photos[1], at(0.4, -HALF, 2.1), e, 4.2, 2.5);
          if (room.photos[2]) addPhoto(room.photos[2], at(2.6, HALF, 2.1), eb, 1.9, 2.6);
        }

        addFlame(at(3.6, -3.6, 2.5));
        addFlame(at(-3.6, last ? 3.6 : -3.6, 2.5));
        if (!last) addFlame(at(-3.6, 3.6, 2.5));
        else addFlame(at(3.6, 3.6, 2.5));

        const key = (a: number, b: number, la: number, lb: number, y = 1.95) => {
          posPts.push(at(a, b, 1.8));
          lookPts.push(at(la, lb, y));
        };
        if (i === 0) key(-7.8, 0, 4, 0, 2.3);
        key(-4.4, 0, 4, 0);
        if (last) {
          key(-2.6, 0, 4, 0, 2.2);
          key(-0.6, 0, 4, 0, 2.3);
        } else {
          key(-2.0, 0.7, 2.4, -4);
          key(-1.3, 0.2, 4, 0.1);
          key(-0.5, -0.6, 3.2, 4);
          key(-0.1, 1.6, 0.0, 9);
        }

        if (!last) center = center.clone().addScaledVector(e, STEP);
      });

      this.posCount = posPts.length - 1;
      this.curvePos = new THREE.CatmullRomCurve3(posPts, false, 'centripetal');
      this.curveLook = new THREE.CatmullRomCurve3(lookPts, false, 'centripetal');

      this.scene.add(new THREE.HemisphereLight(0xffe6cc, 0x6a4a30, 1.5));
      this.torch = new THREE.PointLight(0xffd2a0, 15, 16, 1.4);
      this.scene.add(this.torch);
      this.flameLights = [0, 1].map(() => {
        const l = new THREE.PointLight(0xffb570, 9, 12, 1.5);
        this.scene.add(l);
        return l;
      });

      const dn = isMobile ? 90 : 240;
      const da = new Float32Array(dn * 3);
      for (let i = 0; i < dn; i++) {
        da[i * 3] = (Math.random() - 0.5) * 8;
        da[i * 3 + 1] = Math.random() * 4;
        da[i * 3 + 2] = (Math.random() - 0.5) * 8;
      }
      const dustGeo = this.track(new THREE.BufferGeometry());
      dustGeo.setAttribute('position', new THREE.BufferAttribute(da, 3));
      const dustMat = this.track(
        new THREE.PointsMaterial({
          map: glow,
          size: 0.03,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      this.dust = new THREE.Points(dustGeo, dustMat);
      this.dust.frustumCulled = false;
      this.scene.add(this.dust);

      this.ready = true;
      this.callbacks.onReady?.();
      this.renderOnce();
      if (this.active && !this.held && !document.hidden) {
        this.startLoop();
      }
    } catch (err) {
      console.error('TempleScene failed to build:', err);
    }
  }

  public roomProgress(index: number) {
    if (index >= TEMPLE_CHAMBERS.length - 1) return WALK_END;
    return clamp((index * 5 + 3) / Math.max(1, this.posCount)) * WALK_END;
  }

  public setProgress(p: number) {
    this.goal = clamp(p);
    if (this.ready && !this.rafId) {
      this.progress = this.goal;
      this.renderOnce();
    }
  }

  public setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active && !this.held && this.ready && !document.hidden) {
      this.startLoop();
    } else if (!active) {
      this.stopLoop();
    }
  }

  public setHeld(held: boolean) {
    if (this.held === held) return;
    this.held = held;
    if (held) {
      this.stopLoop();
    } else if (this.active && this.ready && !document.hidden) {
      this.startLoop();
    }
  }

  private startLoop() {
    if (this.rafId !== null || this.disposed) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private renderOnce() {
    this.updateFrame(0.016, performance.now() / 1000);
  }

  private tick = (now: number) => {
    if (this.disposed || !this.active || this.held || document.hidden) {
      this.rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.updateFrame(dt, now / 1000);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private updateFrame(dt: number, t: number) {
    if (!this.ready) return;

    this.progress += (this.goal - this.progress) * (1 - Math.exp(-dt * 8));
    const p = clamp(this.progress / WALK_END);

    if (!this.pointerOver) {
      this.pointerTarget.set(Math.sin(t * 0.5) * 0.25, Math.sin(t * 0.33) * 0.12);
    }
    this.pointer.lerp(this.pointerTarget, 1 - Math.exp(-dt * 6));

    this.curvePos.getPoint(p, this.tmpA);
    this.curveLook.getPoint(p, this.tmpB);
    this.camera.position.copy(this.tmpA);
    this.camera.position.y += Math.sin(p * 150) * 0.02;
    this.camera.lookAt(this.tmpB);
    this.camera.rotateY(-this.pointer.x * 0.12);
    this.camera.rotateX(this.pointer.y * 0.06);
    this.camera.updateMatrixWorld();

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.pickable, false)[0];
    const h = hit && hit.distance < 11 ? (hit.object as PickableMesh) : null;
    if (this.pointerOver && h !== this.hovered) {
      this.canvas.style.cursor = h ? 'pointer' : '';
    }
    this.hovered = this.pointerOver ? h : null;

    for (const q of this.pickable) {
      q.userData.lit += ((q === this.hovered ? 1 : 0) - q.userData.lit) * (1 - Math.exp(-dt * 7));
      q.material.emissiveIntensity = 0.3 + q.userData.lit * 0.42;
    }

    const fk = 1 + 0.07 * Math.sin(t * 8) + 0.05 * Math.sin(t * 19 + 1);
    this.torch.position
      .copy(this.camera.position)
      .addScaledVector(this.raycaster.ray.direction, Math.min(2.4, hit ? hit.distance * 0.55 : 2.4));
    this.torch.intensity = 13 * fk;

    this.camera.getWorldDirection(this.tmpD);
    this.tmpD.multiplyScalar(3).add(this.camera.position);
    const near = [...this.flames].sort(
      (x, y) => x.p.distanceToSquared(this.tmpD) - y.p.distanceToSquared(this.tmpD),
    );
    this.flameLights.forEach((l, i) => {
      if (!near[i]) return;
      l.position.copy(near[i].p);
      l.intensity = 9 * (1 + 0.1 * Math.sin(t * 11 + near[i].s));
    });
    for (const q of this.flames) {
      const k = 1 + 0.12 * Math.sin(t * 9 + q.s);
      q.sp.scale.set(0.75, 0.95 * k, 1);
    }

    this.dust.position.set(this.camera.position.x, Math.sin(t * 0.2) * 0.3, this.camera.position.z);

    // the exit: once the walk is over, daylight swells and hands over to the pale page below
    const dayRaw = clamp((this.progress - WALK_END - 0.01) / 0.06);
    const daylight = dayRaw * dayRaw * (3 - 2 * dayRaw);
    this.callbacks.onDaylight?.(daylight);

    const n = Math.min(
      TEMPLE_CHAMBERS.length - 1,
      Math.max(0, Math.floor((p * this.posCount - 0.4) / 5)),
    );
    if (n !== this.currentRoom) {
      this.currentRoom = n;
      this.callbacks.onRoomChange?.(n);
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
    this.renderer.dispose();
  }
}
