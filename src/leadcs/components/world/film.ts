import * as THREE from 'three';

/**
 * The film look the whole 3D world shares: light that blooms, warm highlights over cool shadows, a soft vignette, a little grain.
 * Everything happens in one full-screen pass plus five tiny ones, and the picture can be drawn smaller at any moment without
 * allocating anything, which is what keeps slow laptops smooth.
 */
const quad = `out vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (uniforms: Record<string, THREE.IUniform>, body: string, blending: THREE.Blending = THREE.NoBlending) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, blending,
    vertexShader: `in vec3 position; ${quad}`,
    fragmentShader: `precision highp float; in vec2 v; out vec4 o; ${body}`,
  });

export class Film {
  readonly target: THREE.WebGLRenderTarget;
  private small: THREE.WebGLRenderTarget[];
  private before: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private screen: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>;
  private bright = pass(
    { t: { value: null }, s: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } },
    `uniform sampler2D t; uniform vec2 s, px;
     vec3 g(vec2 d) { vec3 c = max(vec3(0.0), min(texture(t, min(v * s + d * px, s - px)).rgb, vec3(12.0))); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 1.35, l); }
     void main() { o = vec4((g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) * 0.25, 1.0); }`,
  );
  private down = pass(
    { t: { value: null }, px: { value: new THREE.Vector2() } },
    `uniform sampler2D t; uniform vec2 px;
     void main() { o = vec4(texture(t, v).rgb * 0.5 + (texture(t, v + px).rgb + texture(t, v - px).rgb + texture(t, v + vec2(px.x, -px.y)).rgb + texture(t, v - vec2(px.x, -px.y)).rgb) * 0.125, 1.0); }`,
  );
  private up = pass(
    { t: { value: null }, px: { value: new THREE.Vector2() } },
    `uniform sampler2D t; uniform vec2 px;
     void main() {
       vec3 c = (texture(t, v + vec2(px.x, px.y)).rgb + texture(t, v + vec2(-px.x, px.y)).rgb + texture(t, v + vec2(px.x, -px.y)).rgb + texture(t, v - px).rgb) * 2.0;
       c += texture(t, v + vec2(px.x * 2.0, 0.0)).rgb + texture(t, v - vec2(px.x * 2.0, 0.0)).rgb + texture(t, v + vec2(0.0, px.y * 2.0)).rgb + texture(t, v - vec2(0.0, px.y * 2.0)).rgb;
       o = vec4(c / 12.0, 1.0);
     }`,
    THREE.AdditiveBlending,
  );
  private grade = pass(
    {
      t: { value: null }, b: { value: null }, before: { value: null }, s: { value: new THREE.Vector2() }, edge: { value: new THREE.Vector2() },
      px: { value: new THREE.Vector2() }, bloom: { value: 0.3 }, exposure: { value: 1 }, old: { value: 0 }, time: { value: 0 },
    },
    `uniform sampler2D t, b, before; uniform vec2 s, edge, px; uniform float bloom, exposure, old, time;
     float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
     // ACES, as in three.js
     vec3 film(vec3 c) {
       c *= exposure / 0.6;
       c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
       c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
       c = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c;
       return clamp(c, 0.0, 1.0);
     }
     // squeezed into 0..1, so that a flame next to a dark wall still gets a soft edge
     vec3 at(vec2 p) { vec3 c = texture(t, clamp(p, edge, s - edge)).rgb * exposure; return c / (1.0 + max(c.r, max(c.g, c.b))); }
     float lum(vec3 c) { return sqrt(dot(c, vec3(0.299, 0.587, 0.114))); }
     vec3 smoothed(vec2 p) {
       vec3 m = at(p);
       #ifdef SMOOTH
       float a = lum(at(p + px * vec2(-0.5, -0.5))), b = lum(at(p + px * vec2(0.5, -0.5))), c = lum(at(p + px * vec2(-0.5, 0.5))), d = lum(at(p + px * 0.5)), l = lum(m);
       float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d)));
       if (hi - lo > max(0.035, hi * 0.1)) {
         vec2 dir = vec2(c + d - a - b, a + c - b - d);
         dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -8.0, 8.0) * px;
         vec3 near = (at(p - dir / 6.0) + at(p + dir / 6.0)) * 0.5;
         vec3 far = near * 0.5 + (at(p - dir * 0.5) + at(p + dir * 0.5)) * 0.25;
         float f = lum(far);
         m = f < lo || f > hi ? near : far;
       }
       #endif
       #ifdef SHARP
       vec3 n = at(p - vec2(0.0, px.y)), u = at(p + vec2(0.0, px.y)), w = at(p - vec2(px.x, 0.0)), e = at(p + vec2(px.x, 0.0));
       vec3 dim = min(m, min(min(n, u), min(w, e))), lit = max(m, max(max(n, u), max(w, e)));
       m = clamp(m + (m * 4.0 - n - u - w - e) * 0.2, dim * 0.97, min(lit * 1.03, 0.98));
       #endif
       return m / (max(1.0 - max(m.r, max(m.g, m.b)), 0.02) * exposure);
     }
     void main() {
       vec3 c = film(smoothed(v * s) + texture(b, v).rgb * bloom);
       c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
       float l = dot(c, vec3(0.299, 0.587, 0.114));
       c = mix(c, c * vec3(0.93, 0.98, 1.09), (1.0 - smoothstep(0.0, 0.45, l)) * 0.6);
       c = mix(c, c * vec3(1.05, 1.0, 0.92), smoothstep(0.4, 1.0, l));
       c = mix(c, smoothstep(0.0, 1.0, c), 0.22);
       vec2 q = v - 0.5;
       c *= 1.0 - dot(q, q) * 0.62;
       if (old > 0.0) c = mix(c, texture(before, v).rgb, old);
       c += (hash(v + fract(time)) - 0.5) * 0.018;
       o = vec4(c, 1.0);
     }`,
  );

  constructor(private renderer: THREE.WebGLRenderer) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    // 4 bytes a pixel instead of 8: half the memory traffic, the usual limit of built-in graphics
    const packed = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const hdr = (samples = 0) => {
      const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: packed ? THREE.RGBFormat : THREE.RGBAFormat, samples, depthBuffer: samples > 0, generateMipmaps: false });
      if (packed) t.texture.internalFormat = 'R11F_G11F_B10F';
      return t;
    };
    // Phones smooth edges in their tile memory almost for free. Everywhere else that costs a third of the frame, so the
    // last pass does it instead (see `smoothed`).
    const tiles = window.matchMedia('(pointer: coarse)').matches;
    this.target = hdr(tiles ? 4 : 0);
    this.target.depthBuffer = true;
    this.target.resolveDepthBuffer = false; // nobody reads the depth: not copying it saves a phone work every frame
    // and there the picture is drawn a little smaller than the screen, so its edges are sharpened again
    this.grade.defines = tiles ? { SHARP: '' } : { SMOOTH: '' };
    this.small = [hdr(), hdr(), hdr()];
    this.before = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.screen = new THREE.Mesh(geo, this.grade);
    this.screen.frustumCulled = false;
    this.scene.add(this.screen);
  }

  /** Size of the picture at full quality, in real pixels. */
  setSize(w: number, h: number) {
    this.target.setSize(w, h);
    this.small.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2))));
    this.before.setSize(w >> 1, h >> 1);
  }

  private run(mat: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.screen.material = mat;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.camera);
  }
  private px(mat: THREE.RawShaderMaterial, t: THREE.WebGLRenderTarget, k = 1) {
    mat.uniforms.t.value = t.texture;
    mat.uniforms.px.value.set(k / t.width, k / t.height);
  }

  /** @param scale the part of the target that was drawn, 0..1  @param old 1 = still the last picture of the scene before */
  develop(scale: number, exposure: number, bloom: number, time: number, old: number) {
    const { target, small, bright, down, up, grade, renderer } = this;
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    this.px(bright, target);
    bright.uniforms.s.value.set(scale, scale);
    this.run(bright, small[0]);
    this.px(down, small[0], 1.5);
    this.run(down, small[1]);
    this.px(down, small[1], 1.5);
    this.run(down, small[2]);
    this.px(up, small[2]);
    this.run(up, small[1]);
    this.px(up, small[1]);
    this.run(up, small[0]);
    const u = grade.uniforms;
    u.t.value = target.texture;
    u.b.value = small[0].texture;
    u.before.value = this.before.texture;
    u.s.value.set(scale, scale);
    u.edge.value.set(0.5 / target.width, 0.5 / target.height);
    u.px.value.set(1 / target.width, 1 / target.height);
    u.bloom.value = bloom;
    u.exposure.value = exposure;
    u.time.value = time % 10;
    u.old.value = old;
    this.run(grade, null);
    renderer.autoClear = clear;
  }

  /** Keep the picture on screen, to fade out of it. */
  remember() {
    const u = this.grade.uniforms;
    if (!u.t.value) return;
    const clear = this.renderer.autoClear;
    this.renderer.autoClear = false;
    u.old.value = 0;
    u.before.value = null;
    this.run(this.grade, this.before);
    this.renderer.autoClear = clear;
    this.renderer.setRenderTarget(null);
  }
}
