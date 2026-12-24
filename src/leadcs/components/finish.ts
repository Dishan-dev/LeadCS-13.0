import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { isModestGpu } from '../lib/quality';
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
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: isModestGpu(renderer) ? 0 : 4 }));
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), bloom, 0.75, 1);
    // One infinitely bright sparkle on the gold would be blurred across the whole screen as a black flash.
    const high = this.bloom.materialHighPassFilter;
    const read = 'vec4 texel = texture2D( tDiffuse, vUv );';
    if (!high.fragmentShader.includes(read)) console.warn('finish.ts: bloom shader changed, sparkles are not clamped');
    high.fragmentShader = high.fragmentShader.replace(
      read,
      `${read}
      texel = all(lessThan(abs(texel.rgb), vec3(1.0e4))) ? min(texel, vec4(12.0)) : vec4(0.0, 0.0, 0.0, 1.0); // false for infinities and NaN`,
    );
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, time: { value: 0 }, px: { value: new THREE.Vector2(1, 1) } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float time; uniform vec2 px; varying vec2 vUv;
        #define T(o) texture2D(tDiffuse, vUv + (o) * px).rgb
        // smooths jagged edges (FXAA, after Timothy Lottes)
        vec3 smoothed() {
          const vec3 w = vec3(0.299, 0.587, 0.114);
          vec3 m = T(vec2(0.0));
          float nw = dot(T(vec2(-1.0, 1.0)), w), ne = dot(T(vec2(1.0, 1.0)), w), sw = dot(T(vec2(-1.0, -1.0)), w), se = dot(T(vec2(1.0, -1.0)), w), c = dot(m, w);
          float lo = min(c, min(min(nw, ne), min(sw, se))), hi = max(c, max(max(nw, ne), max(sw, se)));
          if (hi - lo < max(0.03, hi * 0.09)) return m;
          vec2 d = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
          d = clamp(d / (min(abs(d.x), abs(d.y)) + max((nw + ne + sw + se) * 0.03, 0.008)), -8.0, 8.0);
          d.x = -d.x;
          vec3 a = 0.5 * (T(d * -0.16667) + T(d * 0.16667));
          vec3 b = a * 0.5 + 0.25 * (T(d * -0.5) + T(d * 0.5));
          float l = dot(b, w);
          return l < lo || l > hi ? a : b;
        }
        float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        void main() {
          vec3 c = smoothed();
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(c, c * vec3(0.93, 0.98, 1.09), (1.0 - smoothstep(0.0, 0.45, l)) * 0.6);
          c = mix(c, c * vec3(1.05, 1.0, 0.92), smoothstep(0.4, 1.0, l));
          c = mix(c, smoothstep(0.0, 1.0, c), 0.22);
          vec2 q = vUv - 0.5;
          c *= 1.0 - dot(q, q) * 0.62;
          c += (hash(vUv + floor(time * 18.0) * 0.0137) - 0.5) * 0.02;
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
    this.grade?.uniforms.px.value.set(1 / (w * ratio), 1 / (h * ratio));
    // the glow is soft anyway: a quarter of the size looks the same and costs far less
    this.bloom?.setSize((w * ratio) / 2, (h * ratio) / 2);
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
