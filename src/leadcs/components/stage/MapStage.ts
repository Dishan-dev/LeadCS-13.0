import * as THREE from 'three';
import { fireEnv } from './StatueStage';
import { Stage } from './Stage';

const DEEP = 6; // length of the island north to south, in scene units

/**
 * Sri Lanka beaten in gold: true elevation (red channel: height, green: coastline) raised out of a black sea.
 * A light keeps wandering over it without settling, because nobody has been told where yet.
 */
export class MapStage extends Stage {
  /** 0..1 as the section scrolls past. */
  progress = 0;
  private island = new THREE.Group();
  private torch = new THREE.PointLight(0xffb066, 0, 9, 1.5);
  private seeker = new THREE.SpotLight(0xffe2a6, 0, 14, 0.17, 0.9, 1.2);
  private wide = 1;

  constructor(canvas: HTMLCanvasElement, onReady?: () => void) {
    super(canvas, 1.15);
    this.camera.fov = 30;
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

      const gold = new THREE.MeshStandardMaterial({ color: 0xe0a035, metalness: 1, roughness: 0.36, normalMap: normal, normalScale: new THREE.Vector2(0.5, 0.5), envMap: env, envMapIntensity: 0.85 });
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
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b0706, metalness: 0.7, roughness: 0.42, envMap: env, envMapIntensity: 0.12 }));
    scene.fog = new THREE.FogExp2(0x0a0605, 0.075);
    const low = new THREE.DirectionalLight(0xffb873, 1.7);
    low.position.set(-6, 2.2, 1.5);
    this.seeker.target = new THREE.Object3D();
    scene.add(sea, this.island, low, this.torch, this.seeker, this.seeker.target, new THREE.HemisphereLight(0x5a4660, 0x1a0c06, 0.35));
  }

  protected shape(aspect: number) {
    this.wide = aspect;
    this.camera.fov = aspect < 1 ? 40 : 30;
  }

  protected frame(_dt: number, t: number) {
    const { mouse } = this;
    const tall = this.wide < 1;
    const p = this.progress;
    this.island.rotation.y = 0.06 + mouse.x * 0.12 + (0.5 - p) * 0.3;
    // high enough that the whole island is in the picture, coast to coast
    this.camera.position.set(mouse.x * 0.3, 11.2 + (p - 0.5) * 2 + mouse.y * 0.3, 7.4 - (p - 0.5) * 2);
    const side = tall ? 0 : Math.min(this.wide, 2.4) * 1.35;
    this.camera.lookAt(0, 0, tall ? 2.1 : -0.15);
    this.camera.position.x += side;
    this.torch.position.set(side + mouse.x * 6.5, 1.15, -mouse.y * 3.6);
    this.torch.intensity = 17 * (1 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1));
    const sx = Math.sin(t * 0.43) * 1.15;
    const sz = Math.sin(t * 0.31 + 1.2) * 2.3;
    this.seeker.target.position.set(sx, 0, sz);
    this.seeker.position.set(sx + 1.2, 6, sz + 1.4);
    this.seeker.intensity = 74;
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
