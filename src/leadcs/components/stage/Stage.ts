import * as THREE from 'three';
import { isCovered, isFinePointer, prefersReducedMotion } from '../../lib/motion';

/** This device can't draw the scene: show its still picture (data-still) in the canvas instead, if it has one. */
export function standStill(canvas: HTMLCanvasElement) {
  const still = canvas.dataset.still;
  if (still) canvas.style.background = `url(${still}) center / cover no-repeat`;
  canvas.style.opacity = still ? '1' : '0';
}

/** Phones can take graphics memory back at any time. Step aside then, and return if it comes back. */
export function guard(canvas: HTMLCanvasElement) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    standStill(canvas);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.style.background = '';
    canvas.style.opacity = '1';
  });
}

/** Phones get a sharper picture that never drops far; one saving its battery draws every 33 ms at any size, which is not slow. */
const coarse = window.matchMedia('(pointer: coarse)').matches;
const least = Math.min(window.devicePixelRatio || 1, coarse ? 1.3 : 0.75);

/** What every small 3D scene here shares: sizing, pausing off screen, a soft-following pointer, and lowering its resolution on slow machines. */
export abstract class Stage {
  protected renderer: THREE.WebGLRenderer;
  protected scene = new THREE.Scene();
  protected camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  protected mouse = new THREE.Vector2();
  private target = new THREE.Vector2();
  protected still = prefersReducedMotion();
  protected fine = isFinePointer();
  protected dead = false;
  private raf = 0;
  private onScreen = false;
  private ready = false;
  private last = 0;
  private slow = 0;
  private res = Math.min(window.devicePixelRatio || 1, coarse ? 2 : 1.5);
  private io: IntersectionObserver;

  constructor(
    protected canvas: HTMLCanvasElement,
    exposure = 1.1,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = exposure;
    this.scene.background = new THREE.Color(0x0a0605);
    guard(canvas);
    window.addEventListener('resize', this.onResize);
    if (this.fine && !this.still) window.addEventListener('pointermove', this.onMove, { passive: true });
    this.io = new IntersectionObserver(([en]) => {
      this.onScreen = en.isIntersecting;
      if (this.onScreen && !this.raf && !this.dead) this.raf = requestAnimationFrame(this.loop);
    });
    this.io.observe(canvas);
  }

  /** Move things for this frame. dt and t in seconds. */
  protected abstract frame(dt: number, t: number): void;
  /** The canvas changed shape. */
  protected abstract shape(aspect: number): void;

  /** Call once everything is loaded and in the scene. */
  protected async start(onReady?: () => void) {
    if (this.dead) return;
    this.onResize();
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.dead) return;
    this.ready = true;
    this.draw(performance.now());
    onReady?.();
  }

  protected follow(rate: number, dt: number) {
    return 1 - Math.exp(-dt * rate);
  }

  private onMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.target.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };

  private onResize = () => {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.res);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.shape(w / h);
    this.camera.updateProjectionMatrix();
    if (this.ready) this.draw(performance.now());
  };

  private loop = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.onScreen) return;
    if (this.ready && !document.hidden && !isCovered()) this.draw(now);
    this.raf = requestAnimationFrame(this.loop);
  };

  private draw(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const t = this.still ? 0 : now / 1000;
    if (!this.fine) this.target.set(Math.sin(t * 0.5) * 0.6, Math.sin(t * 0.33) * 0.3);
    this.mouse.lerp(this.target, this.follow(3.4, dt));
    this.frame(dt, t);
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
