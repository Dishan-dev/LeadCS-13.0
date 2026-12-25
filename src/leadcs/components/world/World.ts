import * as THREE from 'three';
import gsap from 'gsap';
import { isCovered } from '../../lib/motion';
import { emit, on } from '../../lib/sceneBus';
import { Film } from './film';
import './shaders';
import { Kit, UNMIRRORED, alike, clamp01, compact, type Steps } from './kit';

/* ------------------------------------------------------------------
   One 3D world for the whole page: a single WebGL context, a single canvas that moves to whichever section is on screen,
   one set of textures, and only ever one scene drawn at a time.
   Scenes are built, compiled, uploaded and drawn once behind the loading screen, as fast as possible. If the visitor is
   let in before that is done (a slow connection), the rest follows in small steps while they are busy with the intro.
------------------------------------------------------------------- */

export type Gear = { renderer: THREE.WebGLRenderer; kit: Kit };

export abstract class WorldScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 700);
  exposure = 1.1;
  bloom = 0.3;
  /** Taller than wide: a phone held upright. */
  tall = false;
  /** Height of the picture in real pixels, for things sized in pixels. */
  pixels = 1;
  /** Mirror-like water, drawn separately so it can be skipped now and then. */
  water?: { visible: boolean; mirror(): void };
  mouse = new THREE.Vector2();
  hasPointer = false;

  constructor(protected gear: Gear) {
    this.camera.layers.enable(UNMIRRORED);
  }
  abstract build(): Steps;
  /** After every texture has arrived, before shaders are compiled. */
  finish() {}
  resize(aspect: number) {
    this.tall = aspect < 0.8;
    this.camera.aspect = aspect;
  }
  abstract frame(at: number, dt: number, t: number): void;
}

export type Part = {
  name: string;
  /** Scenes are built one at a time, lowest first. */
  order: number;
  /** Element the canvas is put in while this part is on screen. */
  host: HTMLElement;
  make: () => Promise<new (gear: Gear) => WorldScene>;
  /** Models it will need (public/assets/models), asked for side by side before the building starts. */
  packs?: string[];
  /** Is this part what the visitor sees, and how far along it are they? */
  locate: (vh: number) => { on: boolean; at: number };
  /** Share of the way still to go after one second; smaller = quicker to follow. */
  ease: number;
  /** Every frame it is on screen, 3D or not. `at` follows the scroll softly. */
  onFrame: (at: number, scene: WorldScene | null) => void;
  /** It has just left the screen. */
  onAway?: () => void;
  onReady?: (scene: WorldScene) => void;
  onFail?: () => void;
};
type Member = { part: Part; at: number; scene: WorldScene | null; ready: boolean };

const BUDGET = 12.5; // ms of graphics work per frame we aim to stay under
const FADE = 0.9;
/** Not on this part of the page. A stop in front of the first one is -1, so it is less than that. */
const AWAY = -9;

class World {
  private members = new Map<string, Member>();
  private scenes = new Map<string, Promise<WorldScene>>();
  private canvas = document.createElement('canvas');
  private renderer!: THREE.WebGLRenderer;
  private film!: Film;
  private kit!: Kit;
  private started = false;
  private broken = false;
  private queue: { name: string; order: number; go: () => Promise<unknown> }[] = [];
  private building = false;
  /** Nobody can see a hiccup yet: the loading screen is up. */
  private hurry = (() => {
    const boot = document.getElementById('boot');
    return Boolean(boot && !('open' in boot.dataset));
  })();
  private scrolled = 0;
  /** Nothing is ready yet: the first scene may not keep anyone waiting. */
  private first = true;
  /** The visitor has reached a scene that is not built yet. */
  private waited = false;
  /** The place that shows a still picture, because its scene is not there yet or the graphics chip has gone. */
  private waitingIn: HTMLElement | null = null;

  private w = 0;
  private h = 0;
  private cap = 1;
  /** The part of full resolution actually drawn: goes down when the graphics chip is late, up when it has time to spare. */
  quality = 1;
  private gpu = 0;
  private slow = 0;
  private quick = 0;
  /** How long a frame takes, evened out. */
  private pace = 16;
  private tried: { quality: number; pace: number; until: number } | null = null;
  private patient = 0;
  private timer: { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; waiting: WebGLQuery[]; free: WebGLQuery[] } = { ext: null, waiting: [], free: [] };

  private timing = false;
  private last = 0;
  private time = 0;
  private count = 0;
  private busy = false;
  private shown: string | null = null;
  private fading = 0;
  private mouse = new THREE.Vector2();
  private target = new THREE.Vector2();
  private hasPointer = false;

  /** Take part in the world. Returns how to leave it again. */
  join(part: Part) {
    const m: Member = { part, at: AWAY, scene: null, ready: false };
    this.members.set(part.name, m);
    this.start();
    if (this.broken) {
      emit('built', { part: part.name, share: 1 });
      queueMicrotask(() => part.onFail?.());
    }
    else void this.scene(part).then(
      (scene) => {
        if (this.members.get(part.name) !== m) return;
        m.scene = scene;
        m.ready = true;
        this.first = false;
        // there is something to see: the others must not make it stutter (behind the loading screen nobody would notice)
        if (!document.getElementById('boot')) this.hurry = false;
        part.onReady?.(scene);
      },
      (e) => {
        console.warn(e);
        emit('built', { part: part.name, share: 1 });
        part.onFail?.();
      },
    );
    return () => {
      if (this.members.get(part.name) === m) this.members.delete(part.name);
      part.onAway?.();
    };
  }

  /** The visitor is here already: build as fast as possible, until the first scene is there. */
  rush() {
    if (this.first) this.hurry = true;
  }

  private start() {
    if (this.started) return;
    this.started = true;
    // start modestly on a phone: going up later is not seen, a stutter is
    if (this.phone) this.quality = 0.85;
    on('calm', () => (this.hurry = false));
    const { canvas } = this;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'world__canvas';
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance' });
    } catch {
      this.broken = true;
      gsap.ticker.add(this.tick);
      return;
    }
    const { renderer } = this;
    renderer.info.autoReset = false;
    this.kit = new Kit(Math.min(this.phone ? 2 : 4, renderer.capabilities.getMaxAnisotropy()));
    renderer.toneMapping = THREE.NoToneMapping; // the film does it
    renderer.shadowMap.enabled = !this.phone;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.film = new Film(renderer);
    this.timer.ext = renderer.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
    let giveUp = 0;
    let lost = false;
    // a phone takes the graphics chip from a hidden tab and hands it back on return: only time that is looked at counts
    const countDown = () => {
      clearTimeout(giveUp);
      if (lost && !document.hidden) giveUp = window.setTimeout(() => this.members.forEach((m) => m.part.onFail?.()), 2500);
    };
    document.addEventListener('visibilitychange', countDown);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.broken = true;
      canvas.style.visibility = 'hidden';
      lost = true;
      countDown();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      lost = false;
      clearTimeout(giveUp);
      this.broken = false;
      this.timer.waiting = [];
      this.timer.free = [];
      canvas.style.visibility = '';
      this.size(true);
    });
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    window.addEventListener('scroll', () => (this.scrolled = performance.now()), { passive: true });
    renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking stalls the graphics chip
    window.addEventListener('resize', () => this.size());
    this.size();
    gsap.ticker.add(this.tick);
  }

  private get phone() {
    return window.matchMedia('(pointer: coarse)').matches;
  }

  private onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return; // a finger is scrolling; the view drifts by itself
    this.hasPointer = true;
    this.target.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };

  private size(force = false) {
    const w = window.innerWidth;
    const host = (this.shown ? this.members.get(this.shown) : [...this.members.values()][0])?.part.host;
    const h = host?.clientHeight || window.innerHeight;
    if (!force && w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    // a 4K screen does not need 8 million lit pixels
    this.cap = Math.min(window.devicePixelRatio || 1, this.phone ? 2 : 1.5, Math.sqrt((this.phone ? 1.4e6 : 2.4e6) / (w * h)));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(w * this.cap), Math.round(h * this.cap), false);
    this.film.setSize(Math.round(w * this.cap), Math.round(h * this.cap));
    this.members.forEach((m) => m.scene && this.fit(m.scene));
  }
  private fit(s: WorldScene) {
    s.resize(this.w / this.h);
    s.camera.updateProjectionMatrix();
  }

  /* ---------- building, in the background ---------- */

  private breath = 0;
  /** Pictures already on the graphics chip: a later scene that shares them has nothing to wait for. */
  private uploaded = new WeakSet<THREE.Texture>();
  /** Nobody is scrolling: a longer frame is not seen, so more gets done. */
  private get calm() {
    return performance.now() - this.scrolled > 500;
  }
  private rest() {
    if (this.hurry) return new Promise<void>((r) => setTimeout(r));
    if (this.first || this.calm) return new Promise<void>((r) => setTimeout(r, 9)); // the visitor is on the way to it, or stands still
    return new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 70 }) : setTimeout(r, 24)));
  }
  /** Heavy work for the graphics chip shows as a hiccup, so it waits for a moment when nobody is scrolling; but not forever. */
  private async lull() {
    if (this.hurry) {
      if (performance.now() - this.breath < 24) return;
      await this.rest();
      this.breath = performance.now();
      return;
    }
    const until = performance.now() + (this.first ? 160 : 700);
    while (!this.waited && performance.now() - this.scrolled < 180 && performance.now() < until) await new Promise((r) => setTimeout(r, 40));
    await this.rest();
  }
  private async work(steps: Steps) {
    let t = performance.now();
    for (;;) {
      const s = steps.next();
      if (s.done) return;
      if (s.value) {
        await s.value;
        t = performance.now();
      }
      if (performance.now() - t > (this.hurry ? 30 : this.first || this.calm ? 12 : 5)) {
        await this.rest();
        t = performance.now();
      }
    }
  }

  /** One scene after the other, each only once, however often its section mounts. */
  private scene(part: Part) {
    let s = this.scenes.get(part.name);
    if (!s) {
      s = new Promise<WorldScene>((done, fail) => {
        this.queue.push({
          name: part.name,
          order: part.order,
          go: () =>
            new Promise((next) => {
              // behind the loading screen the next scene is built while the shaders of this one are being made
              this.prepare(part, () => this.hurry && next(0)).then(done, fail).finally(() => next(0));
            }),
        });
      });
      this.scenes.set(part.name, s);
      // a moment for the others to queue up too
      setTimeout(() => void this.next(), 30);
    }
    return s;
  }

  private async next() {
    if (this.building) return;
    this.building = true;
    while (this.queue.length) {
      // what the visitor is looking at comes first, if they were quicker than us
      const here = (name: string) => Number(this.members.get(name)?.part.locate(window.innerHeight).on ?? false);
      this.queue.sort((a, b) => here(b.name) - here(a.name) || a.order - b.order);
      await this.queue.shift()!.go();
    }
    this.building = false;
  }

  private async prepare(part: Part, built: () => void) {
    const mark = (what: string, share = 0) => {
      performance.mark(`world ${part.name} ${what}`);
      emit('built', { part: part.name, share });
    };
    mark('start');
    for (const name of part.packs ?? []) this.kit.fetchModels(name);
    const Scene = await part.make();
    const { renderer, kit } = this;
    const s = new Scene({ renderer, kit });
    this.fit(s);
    await this.work(s.build());
    mark('built', 0.2);
    await this.work(compact(s.scene));
    mark('merged', 0.25);
    const textures = await kit.take();
    mark('loaded', 0.4);
    await this.rest();
    s.finish();
    alike(s.scene);
    mark('finished', 0.42);
    built();
    await this.compile(s, (k) => emit('built', { part: part.name, share: 0.42 + k * 0.4 }));
    mark('compiled', 0.82);
    for (const t of textures) {
      if (this.uploaded.has(t)) continue;
      renderer.initTexture(t);
      this.uploaded.add(t);
      await this.lull();
    }
    mark('uploaded', 0.9);
    await this.warm(s);
    mark('warm', 1);
    return s;
  }

  /** Shaders, material by material, a few under way at once: all together would hold up the page for seconds. */
  private async compile(s: WorldScene, tell: (share: number) => void) {
    const { renderer } = this;
    const things = new Map<string, THREE.Mesh>();
    s.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.material) things.set(`${(m.material as THREE.Material).uuid} ${o.type} ${m.receiveShadow} ${Boolean((o as THREE.InstancedMesh).isInstancedMesh)}`, m);
    });
    const under = new Set<Promise<unknown>>();
    let done = 0;
    for (const m of things.values()) {
      renderer.setRenderTarget(this.film.target);
      const one: Promise<unknown> = renderer.compileAsync(m, s.camera, s.scene).then(() => {
        under.delete(one);
        tell(++done / things.size);
      });
      renderer.setRenderTarget(null);
      under.add(one);
      if (under.size > (this.hurry ? 7 : this.waited ? 1 : this.busy && performance.now() - this.scrolled < 600 ? 0 : 2)) await Promise.race(under);
      await this.lull();
    }
    await Promise.all(under);
  }

  /** Draw everything once, a few things at a time and too small to see, so nothing stutters when it first comes into view. */
  private async warm(s: WorldScene) {
    const { type, format, internalFormat } = this.film.target.texture;
    const tiny = new THREE.WebGLRenderTarget(8, 8, { type, format, internalFormat });
    const hidden: THREE.Object3D[] = [];
    s.scene.traverse((o) => !o.visible && hidden.push(o));
    const things: THREE.Object3D[] = [];
    s.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) things.push(o);
    });
    const layer = 5;
    const eye = s.camera.clone();
    eye.layers.set(layer);
    s.scene.traverse((o) => (o as THREE.Light).isLight && o.layers.enable(layer));
    for (let i = 0; i < things.length; i += 6) {
      const some = things.slice(i, i + 6);
      const culled = some.map((o) => o.frustumCulled);
      some.forEach((o) => {
        o.layers.enable(layer);
        o.frustumCulled = false;
      });
      hidden.forEach((o) => (o.visible = true));
      this.renderer.setRenderTarget(tiny);
      this.renderer.render(s.scene, eye);
      this.renderer.setRenderTarget(null);
      hidden.forEach((o) => (o.visible = false));
      some.forEach((o, k) => {
        o.layers.disable(layer);
        o.frustumCulled = culled[k];
      });
      await this.lull();
    }
    tiny.dispose();
  }

  /* ---------- every frame ---------- */

  private settled = 0;

  private tick = () => {
    const now = performance.now();
    const raw = now - this.last;
    this.last = now;
    if (document.hidden) return;
    const dt = Math.min(0.05, raw / 1000);
    const vh = window.innerHeight;
    let active: Member | null = null;
    for (const m of this.members.values()) {
      const { on, at } = m.part.locate(vh);
      if (!on) {
        if (m.at !== AWAY) m.part.onAway?.();
        m.at = AWAY;
        continue;
      }
      m.at = m.at === AWAY ? at : m.at + (at - m.at) * (1 - Math.pow(m.part.ease, dt));
      active = m;
    }
    this.waited = Boolean(active && !active.ready);
    const waiting = active && (!active.ready || this.broken) ? active.part.host : null;
    if (waiting !== this.waitingIn) {
      this.waitingIn?.removeAttribute('data-waiting');
      waiting?.setAttribute('data-waiting', '');
      this.waitingIn = waiting;
    }
    // the page's own embers rest while the world has fire of its own
    if (Boolean(active) !== this.busy) document.documentElement.toggleAttribute('data-world', (this.busy = Boolean(active)));
    if (active && !isCovered()) this.show(active, dt, raw);
    if (active) active.part.onFrame(active.at, active.scene);
  };

  private show(m: Member, dt: number, raw: number) {
    if (!m.scene || this.broken) return;
    const { renderer, film, canvas } = this;
    const s = m.scene;
    renderer.info.reset();
    if (this.shown !== m.part.name) {
      if (this.shown && canvas.isConnected) {
        film.remember();
        this.fading = 1;
      }
      this.shown = m.part.name;
      m.part.host.append(canvas);
      this.size();
      this.fit(s);
    } else if (canvas.parentElement !== m.part.host) m.part.host.append(canvas);

    this.time += dt;
    this.count++;
    const t = this.time;
    if (!this.hasPointer) this.target.set(Math.sin(t * 0.4) * 0.3, Math.sin(t * 0.27) * 0.2);
    this.mouse.lerp(this.target, 1 - Math.pow(0.01, dt));
    s.mouse.copy(this.mouse);
    s.hasPointer = this.hasPointer;
    s.pixels = film.target.height * this.quality;
    s.frame(m.at, dt, t);

    this.begin();
    if (s.water?.visible && this.count % (this.quality < 0.72 || this.phone ? 3 : 2) === 0) s.water.mirror();
    const q = this.quality;
    const W = Math.round(film.target.width * q);
    const H = Math.round(film.target.height * q);
    film.target.viewport.set(0, 0, W, H);
    renderer.setRenderTarget(film.target);
    renderer.render(s.scene, s.camera);
    this.fading = Math.max(0, this.fading - dt / FADE);
    film.develop(q, s.exposure, s.bloom, t, this.fading * this.fading * (3 - 2 * this.fading));
    this.end();
    this.steer(raw);
  }

  private begin() {
    const { ext, waiting, free } = this.timer;
    if (!ext || waiting.length > 3) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const q = free.pop() ?? gl.createQuery()!;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    waiting.push(q);
    this.timing = true;
  }
  private end() {
    const { ext, waiting, free } = this.timer;
    if (!ext) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (this.timing) gl.endQuery(ext.TIME_ELAPSED_EXT);
    this.timing = false;
    const q = waiting[0];
    if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return;
    waiting.shift();
    free.push(q);
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) return;
    const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
    if (ms > 0 && ms < 200) this.gpu = this.gpu ? this.gpu + (ms - this.gpu) * 0.12 : ms;
  }

  /** Resolution follows the load. Changing it costs nothing: a smaller part of the same picture is drawn. */
  private steer(raw: number) {
    // back from another window: the first second is always slow and says nothing about this computer
    if (raw > 500) this.settled = this.count + 60;
    if (this.count < this.settled) {
      this.gpu = 0;
      return;
    }
    const { phone } = this;
    const low = phone ? 0.64 : 0.62;
    const budget = phone ? 15 : BUDGET;
    if (this.timer.ext && this.gpu) {
      if (this.count % 10) return;
      const want = clamp01(this.quality * Math.sqrt(budget / this.gpu));
      // down at once, up only when it is clearly worth it, and slowly
      if (this.gpu > budget * 1.12) this.quality = Math.max(low, want);
      else if (this.gpu < budget * 0.8 && this.quality < 1) this.quality = Math.min(1, want, this.quality + 0.03);
      return;
    }
    if (raw > 200) return;
    this.pace += (raw - this.pace) * 0.08;
    // did drawing less make it any quicker? If not, something else sets the pace (a phone saving its battery draws 30 a second): back to sharp
    if (this.tried && this.count > this.tried.until) {
      if (this.pace > this.tried.pace * 0.92) {
        this.quality = this.tried.quality;
        this.patient = this.count + 1800;
      }
      this.tried = null;
    }
    this.slow = raw > (phone ? 26 : 20.5) ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    this.quick = raw < 18 ? this.quick + 1 : 0;
    if (this.slow > (phone ? 12 : 14)) {
      if (this.count < this.patient || this.quality <= low) return void (this.slow = 0);
      this.tried ??= { quality: this.quality, pace: this.pace, until: this.count + 70 };
      this.quality = Math.max(low, this.quality * 0.88);
      this.slow = 0;
      this.quick = -600; // it was too much a moment ago: wait before trying again
    } else if (this.quick > 420 && this.quality < 1) {
      this.quality = Math.min(1, this.quality * 1.06);
      this.quick = 0;
    }
  }

  /** For the console and the tests: how hard is this machine working? */
  stats() {
    return { scene: this.shown, quality: +this.quality.toFixed(2), gpu: +this.gpu.toFixed(1), size: this.film && [this.film.target.width, this.film.target.height], calls: this.renderer?.info.render.calls, triangles: this.renderer?.info.render.triangles, programs: this.renderer?.info.programs?.length, ready: [...this.members.values()].filter((m) => m.ready).map((m) => m.part.name) };
  }
}

export const world = new World();
if (import.meta.env.DEV || location.hash === '#stats') (window as unknown as { world: World }).world = world;
