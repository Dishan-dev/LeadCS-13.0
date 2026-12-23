import * as THREE from 'three';
import { fireEnv } from './StatueStage';
import { Stage } from './Stage';

const DEEP = 6; // length of the island north to south, in scene units

/**
 * Sri Lanka beaten in gold: true elevation (red channel: height, green: coastline) raised out of a black sea.
 * A light keeps wandering over it without settling, because nobody has been told where yet. Drag to turn it.
 */
export class MapStage extends Stage {
  /** 0 = coming into view, 1 = fills the screen. */
  progress = 0;
  private island = new THREE.Group();
  private torch = new THREE.PointLight(0xffb066, 0, 9, 1.5);
  private seeker = new THREE.SpotLight(0xffe2a6, 0, 14, 0.17, 0.9, 1.2);
  private wide = 1;
  private held = false;
  private yaw = 0.06;
  private lift = 0.98; // how high the camera stands: 0 = at the shore, PI/2 = straight above
  private spin = 0;

  constructor(canvas: HTMLCanvasElement, onReady?: () => void) {
    super(canvas, 1.15);
    canvas.addEventListener('pointerdown', this.grab);
    window.addEventListener('pointermove', this.turn, { passive: true });
    window.addEventListener('pointerup', this.drop);
    window.addEventListener('pointercancel', this.drop);
    const { scene } = this;
    const env = fireEnv(this.renderer);
    const loader = new THREE.TextureLoader();
    void Promise.all([loader.loadAsync('/assets/sri-lanka-relief.webp'), loader.loadAsync('/assets/sri-lanka-normal.webp')]).then(([relief, normal]) => {
      if (this.dead) return;
      const img = relief.image as HTMLImageElement;
      const w = (DEEP * img.width) / img.height;
      const nx = 220;
      const ny = Math.round((nx * img.height) / img.width);
      const c = document.createElement('canvas');
      c.width = nx + 1;
      c.height = ny + 1;
      const x = c.getContext('2d', { willReadFrequently: true })!;
      x.drawImage(img, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height).data;
      const geo = new THREE.PlaneGeometry(w, DEEP, nx, ny);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, (px[i * 4 + 1] / 255) * 0.1 + Math.pow(px[i * 4] / 255, 1.5) * 0.62);
      geo.computeVertexNormals();
      geo.rotateX(-Math.PI / 2);

      const gold = new THREE.MeshStandardMaterial({ fog: false, color: 0xf0a92e, metalness: 0.6, roughness: 0.4, normalMap: normal, normalScale: new THREE.Vector2(0.5, 0.5), envMap: env, envMapIntensity: 1.1 });
      // cut along the coast with the picture's own green channel
      gold.onBeforeCompile = (s) => {
        s.uniforms.relief = { value: relief };
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D relief;\nvoid main() {\n  if (texture2D(relief, vNormalMapUv).g < 0.5) discard;');
      };
      this.island.add(new THREE.Mesh(geo, gold));
      // the light it throws on the water round the coast
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, DEEP * 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo(), color: 0xff8f2e, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.y = 0.012;
      this.island.add(glow);
      void this.start(onReady);
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b0706, metalness: 0.2, roughness: 0.95 }));
    scene.fog = new THREE.FogExp2(0x0a0605, 0.06);
    const low = new THREE.DirectionalLight(0xffb765, 2.1);
    low.position.set(-6, 3.4, -3);
    this.seeker.target = new THREE.Object3D();
    scene.add(sea, this.island, low, this.torch, this.seeker, this.seeker.target, new THREE.HemisphereLight(0xffcf96, 0x3a1c0a, 0.5));
  }

  protected shape(aspect: number) {
    this.wide = aspect;
    this.camera.fov = aspect < 1 ? 40 : 30;
  }

  private grab = (e: PointerEvent) => {
    this.held = true;
    this.spin = 0;
    this.canvas.style.cursor = 'grabbing';
    e.preventDefault();
  };
  private turn = (e: PointerEvent) => {
    if (!this.held) return;
    this.spin = e.movementX * 0.0075;
    this.yaw += this.spin;
    this.lift = THREE.MathUtils.clamp(this.lift + e.movementY * 0.004, 0.42, 1.45);
  };
  private drop = () => {
    this.held = false;
  };

  dispose() {
    this.canvas.removeEventListener('pointerdown', this.grab);
    window.removeEventListener('pointermove', this.turn);
    window.removeEventListener('pointerup', this.drop);
    window.removeEventListener('pointercancel', this.drop);
    super.dispose();
  }

  protected frame(dt: number, t: number) {
    const { mouse } = this;
    const tall = this.wide < 1;
    // let go and it keeps turning, slower and slower
    if (!this.held) {
      this.yaw += this.spin;
      this.spin *= Math.exp(-dt * 2.6);
    }
    const enter = 1 - this.progress;
    this.island.rotation.y = this.yaw + Math.sin(t * 0.25) * 0.05 + mouse.x * 0.06 - enter * 0.9;
    const up = this.lift - enter * 0.45;
    const far = tall ? 14.2 : 13.2;
    this.camera.position.set(0, Math.sin(up) * far, Math.cos(up) * far);
    const side = tall ? 0 : Math.min(this.wide, 2.4) * 1.35;
    this.camera.lookAt(0, 0, tall ? 2.1 : 0.1);
    this.camera.position.x += side;
    this.torch.position.set(side + mouse.x * 6.5, 1.15, -mouse.y * 3.6);
    this.torch.intensity = 20 * (1 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1));
    const sx = Math.sin(t * 0.43) * 1.15;
    const sz = Math.sin(t * 0.31 + 1.2) * 2.3;
    this.seeker.target.position.set(sx, 0, sz);
    this.seeker.position.set(sx + 1.2, 6, sz + 1.4);
    this.seeker.intensity = 95;
  }
}

function halo() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.8)');
  g.addColorStop(0.45, 'rgba(255,255,255,.34)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
