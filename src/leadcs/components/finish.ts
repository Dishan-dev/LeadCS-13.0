import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * The film look shared by the river, the temple and the lantern night, so they read as one place:
 * light that blooms, warm highlights over cool shadows, a soft vignette and a little grain.
 * Phones skip it and draw straight to the screen.
 */
export class Finish {
  private composer?: EffectComposer;
  private bloom?: UnrealBloomPass;
  private grade?: ShaderPass;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.Camera,
    on: boolean,
    bloom = 0.32,
  ) {
    if (!on) return;
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), bloom, 0.75, 1);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
        float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(c, c * vec3(0.93, 0.98, 1.09), (1.0 - smoothstep(0.0, 0.45, l)) * 0.6);
          c = mix(c, c * vec3(1.05, 1.0, 0.92), smoothstep(0.4, 1.0, l));
          c = mix(c, smoothstep(0.0, 1.0, c), 0.22);
          vec2 q = vUv - 0.5;
          c *= 1.0 - dot(q, q) * 0.62;
          c += (hash(vUv + fract(time)) - 0.5) * 0.035;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.composer.addPass(this.grade);
  }

  setSize(w: number, h: number, ratio: number) {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
  }

  render(time: number) {
    if (!this.composer) return this.renderer.render(this.scene, this.camera);
    this.grade!.uniforms.time.value = time % 10;
    this.composer.render();
  }

  dispose() {
    this.bloom?.dispose();
    this.composer?.dispose();
  }
}
