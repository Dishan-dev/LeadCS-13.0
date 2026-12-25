import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { worldUV } from '../intro/TombScene';
import type { Kit, Models } from '../world/kit';
import type { Gear } from '../world/World';

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Ripples for the water: a tiling normal map made of overlapping sine waves. Made once for all three waters. */
let ripples: THREE.DataTexture | null = null;
export function rippleTexture() {
  if (ripples) return ripples;
  const N = 256;
  const waves = Array.from({ length: 44 }, (_, i) => {
    const a = i * 2.4;
    const f = 3 + ((i * 7) % 41);
    const h = 1 / (2 + f);
    return { x: Math.round(Math.cos(a) * f), y: Math.round(Math.sin(a) * f), row: Float32Array.from({ length: N }, (_, k) => Math.cos((k / N) * Math.PI * 2 + i * 1.7) * h) };
  });
  const px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let dx = 0;
      let dy = 0;
      for (const w of waves) {
        const c = w.row[(w.x * x + w.y * y) & (N - 1)];
        dx -= c * w.x * 0.16;
        dy -= c * w.y * 0.16;
      }
      const k = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      px.set([dx * k + 127.5, dy * k + 127.5, k + 127.5, 255], (y * N + x) * 4);
    }
  }
  ripples = new THREE.DataTexture(px, N, N);
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.magFilter = THREE.LinearFilter;
  ripples.minFilter = THREE.LinearMipmapLinearFilter;
  ripples.generateMipmaps = true;
  ripples.needsUpdate = true;
  return ripples;
}

const picture = (kit: Kit, name: string, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map: kit.tex(`/assets/river/${name}.webp`), roughness: 0.9, ...more });

/* The boat, the palms, the papyrus, the jars and the pyramids are models of real ones; their makers are named in credits.html. */

/** A wooden river boat about 11 long, bow toward -z, waterline at y = 0. */
export function buildBoat(kit: Kit, models: Models) {
  const boat = new THREE.Group();
  const wood = picture(kit, 'boat', { normalMap: kit.tex('/assets/river/boat_nor.webp', false), roughness: 0.68, color: 0xffe2c0, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(models.boat, wood);
  hull.scale.set(0.84, 0.94, 1);
  hull.position.y = 0.72;
  boat.add(hull);
  const clay = pottery(kit);
  for (const [name, x, z, h, turn] of [['jarTall', -0.34, -3.15, 0.95, 0], ['jarHandles', 0.36, -3, 0.74, 1], ['jarSmall', 0.02, -3.7, 0.55, 2]] as const) {
    const m = new THREE.Mesh(models[name], clay);
    m.scale.setScalar(h);
    m.position.set(x, 0.24, z);
    m.rotation.y = turn;
    boat.add(m);
  }
  return boat;
}
export const pottery = (kit: Kit) => picture(kit, 'pots', { normalMap: kit.tex('/assets/river/pots_nor.webp', false), side: THREE.DoubleSide, color: 0xffdcc0 });

/**
 * Plants as pictures of the full models, each turned to face the visitor. The leaves keep every point they have,
 * and a whole grove costs less than one modelled tree. Lit by the dawn already; `light` dims them for other hours.
 * Give the places from far to near: the pictures are blended in that order.
 */
function cutouts(kit: Kit, name: string, cols: number, rows: number, w: number, h: number, sway: number, tone = [1, 1, 1]) {
  const map = kit.tex(`/assets/river/${name}.webp`);
  const light = { value: new THREE.Color(1, 1, 1) };
  const time = { value: 0 };
  const vertex = (facing: string) => `
    uniform float time; varying vec2 at;
    #include <common>
    #include <fog_pars_vertex>
    void main() {
      vec3 root = instanceMatrix[3].xyz;
      float size = length(instanceMatrix[1].xyz);
      float pick = floor(fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453) * ${(cols * rows).toFixed(1)});
      float flip = step(0.0, sin(root.x * 7.0 + root.z * 3.0));
      at = vec2((mod(pick, ${cols.toFixed(1)}) + mix(uv.x, 1.0 - uv.x, flip)) / ${cols.toFixed(1)}, 1.0 - (floor(pick / ${cols.toFixed(1)}) + 1.0 - uv.y * 0.985) / ${rows.toFixed(1)});
      vec2 toward = normalize(${facing});
      float lean = sin(time * 1.1 + root.x * 0.4 + root.z * 0.3) * ${sway.toFixed(3)} * uv.y * uv.y;
      vec3 p = root + vec3(toward.y, 0.0, -toward.x) * (position.x + lean) * size + vec3(0.0, position.y * size, 0.0);
      vec4 mvPosition = viewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, light, time },
    vertexShader: vertex('cameraPosition.xz - root.xz'),
    fragmentShader: `
      uniform sampler2D map; uniform vec3 light; varying vec2 at;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        vec4 c = texture2D(map, at);
        if (c.a < 0.02) discard;
        gl_FragColor = vec4(c.rgb * light * vec3(${tone.map((v) => v.toFixed(3)).join()}), smoothstep(0.08, 0.72, c.a));
        #include <fog_fragment>
      }`,
  });
  const shadow = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { map: { value: map }, time },
    vertexShader: vertex('vec2(-62.0, 86.0)').replace(/#include <fog\w+>/g, ''),
    fragmentShader: `
      uniform sampler2D map; varying vec2 at;
      #include <packing>
      void main() { if (texture2D(map, at).a < 0.45) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }`,
  });
  return { geo: new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), mat, shadow, light: light.value, time };
}

/** Date palms and two of their cousins, about 7.5 tall: twelve pictures. */
export const palms = (kit: Kit) => cutouts(kit, 'palms', 4, 3, 5.7, 7.6, 0.14);
/** Papyrus, about 3 tall: two pictures. */
export const papyrus = (kit: Kit) => cutouts(kit, 'reeds', 2, 1, 2.5, 3.1, 0.12, [1.2, 0.8, 0.46]);

export const SAND = new THREE.Color(0xc4b090);
/** The ground; its geometry brings the colours. */
export function sandGround(kit: Kit) {
  // the photo of the sand is grey: it brings the grain, the colours below bring the warmth
  const ground = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, map: kit.tex('/assets/river/sand.webp'), normalMap: kit.tex('/assets/river/sand_nor.webp', false), normalScale: new THREE.Vector2(1.5, 1.5),
  });
  ground.color.setScalar(4);
  return ground;
}

/** The Great Pyramid as it stands today, from a scan. */
export function pyramidStone(kit: Kit, color: number) {
  const m = picture(kit, 'pyramid', { normalMap: kit.tex('/assets/river/pyramid_nor.webp', false), normalScale: new THREE.Vector2(0.55, 0.55), color });
  for (const t of [m.map!, m.normalMap!]) t.repeat.set(4, 4);
  return m;
}

/** A sheet of cloth, w by h, hanging from its top edge. Call `blow` to fill it with wind. */
export function cloth(w: number, h: number) {
  const nx = 16;
  const ny = 9;
  const geo = new THREE.PlaneGeometry(w, h, nx, ny);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const n = geo.attributes.normal as THREE.BufferAttribute;
  const rest = Float32Array.from(p.array);
  const blow = (fill: number, time: number) => {
    for (let i = 0; i < p.count; i++) {
      const x = rest[i * 3];
      const u = x / w + 0.5;
      const v = 0.5 - rest[i * 3 + 1] / h;
      const belly = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.92);
      const slack = (1 - fill) * Math.sin(u * 13 + time * 1.6 + v * 3) * 0.16 * v;
      p.setX(i, x * (1 - (1 - fill) * 0.1 * v));
      p.setZ(i, belly * fill * 1.15 + slack + Math.sin(time * 2.3 + u * 6) * 0.03 * v);
    }
    // it is a grid: the slope is the difference between neighbours
    const row = nx + 1;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const k = j * row + i;
        const dx = (p.getZ(k + (i < nx ? 1 : 0)) - p.getZ(k - (i ? 1 : 0))) / ((w / nx) * (i && i < nx ? 2 : 1));
        const dy = (p.getZ(k - (j ? row : 0)) - p.getZ(k + (j < ny ? row : 0))) / ((h / ny) * (j && j < ny ? 2 : 1));
        const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        n.setXYZ(k, -dx * l, -dy * l, l);
      }
    }
    p.needsUpdate = n.needsUpdate = true;
  };
  blow(0.3, 0);
  return { geo, blow };
}

/** Birds that burst out from behind the letters. The whole flight lives in the vertex shader. */
export function buildBirds(count: number, spread: number, y0: number, z: number) {
  const geo = new THREE.InstancedBufferGeometry();
// a slim body with a neck, and on each side an arm and a swept, pointed hand
  const wing = (k: number) => [
    [0, 0, -0.16], [0.42 * k, 0, -0.24], [0, 0, 0.14], [0.42 * k, 0, -0.24], [0.42 * k, 0, 0.06], [0, 0, 0.14],
    [0.42 * k, 0, -0.24], [1.08 * k, 0, 0.12], [0.42 * k, 0, 0.06],
  ];
  const body = [[0, 0, -0.62], [0.07, 0, -0.08], [-0.07, 0, -0.08], [-0.07, 0, -0.08], [0.07, 0, -0.08], [0, 0, 0.42]];
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...wing(1), ...wing(-1), ...body].flat(), 3));
  const start: number[] = [];
  const fly: number[] = [];
  const seed: number[] = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() * 2 - 1) * spread;
    start.push(x, y0 + Math.random() * 7, z - 3);
    fly.push(x * 0.09 + (Math.random() - 0.5) * 9, 2.4 + Math.random() * 4, 3 + Math.random() * 8);
    seed.push(Math.random());
  }
  geo.setAttribute('start', new THREE.InstancedBufferAttribute(new Float32Array(start), 3));
  geo.setAttribute('fly', new THREE.InstancedBufferAttribute(new Float32Array(fly), 3));
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 1));
  geo.instanceCount = count;
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: { t: { value: -1 } },
    vertexShader: `
      uniform float t; attribute vec3 start; attribute vec3 fly; attribute float seed; varying float a;
      void main() {
        float k = t - seed * 0.9;
        float size = 0.7 + seed * 0.4;
        vec3 p = position * size;
        float beat = k * (9.0 - seed * 3.0) + seed * 40.0;
        float far = abs(position.x);
        float strength = 0.35 + 0.65 * smoothstep(-0.3, 0.5, sin(k * 0.8 + seed * 30.0));
        p.y += size * strength * (min(far, 0.42) * (0.25 + sin(beat)) + max(far - 0.42, 0.0) * 1.25 * sin(beat - 0.9));
        vec3 f = normalize(vec3(fly.x, 0.0, fly.z));
        p = vec3(p.x * f.z - p.z * f.x, p.y, -p.x * f.x - p.z * f.z);
        vec3 at = start + fly * k * (0.6 + 0.4 * smoothstep(0.0, 2.0, k));
        at.x += sin(k * 0.9 + seed * 20.0) * min(k, 4.0);
        at.y += sin(k * 1.3 + seed * 9.0) * 0.8;
        a = step(0.0, k) * (1.0 - smoothstep(11.0, 15.0, k));
        gl_Position = projectionMatrix * viewMatrix * vec4(at + p * a, 1.0);
      }`,
    fragmentShader: `varying float a; void main() { gl_FragColor = vec4(0.13, 0.07, 0.07, a); }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** The photo of the dawn: the size of the original on computers, half of it on phones. */
export const dawnSky = (phone: boolean) => `/assets/river/${phone ? 'dawn' : 'dawn-large'}.webp`;

/**
 * A photographed sky on a dome. The picture covers the half in front and is mirrored behind.
 * Dawn: "The sky is on fire" by Greg Zaal; night: "Qwantani Night" by Greg Zaal and Jarod Guest. Poly Haven, CC0.
 */
export function buildSky(map: THREE.Texture, sunAngle: number) {
  map.wrapS = THREE.MirroredRepeatWrapping;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { map: { value: map }, angle: { value: sunAngle }, day: { value: 0 }, dusk: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map; uniform float angle; uniform float day; uniform float dusk; uniform float time; varying vec3 d;
      void main() {
        vec3 v = normalize(d);
        float up = asin(clamp(v.y, 0.0, 1.0)) / 1.5708;
        float side = (atan(v.x, -v.z) - angle) / 2.75;
        vec2 at = vec2(side + 0.5, 0.012 + min(up * 1.45, 0.98));
        at.x += time * 0.00035 * up;
        vec3 c = texture2D(map, at).rgb;
        float l = dot(c, vec3(0.3, 0.6, 0.1));
        // give the bright clouds back the light the photo clipped
        c *= 0.8 + 1.1 * smoothstep(0.45, 1.0, l);
        // the pale violet upper sky becomes the deep blue it has before sunrise
        c *= mix(vec3(1.0, 0.97, 0.9), vec3(0.30, 0.42, 0.56), smoothstep(0.04, 0.62, up));
        vec3 dark = l * mix(vec3(0.40, 0.17, 0.13), vec3(0.05, 0.07, 0.17), smoothstep(0.0, 0.3, up));
        float near = exp(-abs(side) * 5.0 - up * 5.0);
        c = mix(dark, c, clamp(day * 1.25 + near * 0.4, 0.0, 1.0));
        c += vec3(1.0, 0.42, 0.1) * exp(-abs(side) * 16.0 - up * 24.0) * (0.35 + day * 2.4);
        // before the voyage: the same clouds in dusty violet and gold, and the sun low over the water
        if (dusk > 0.0) {
          vec3 e = mix(vec3(0.036, 0.031, 0.060), vec3(0.135, 0.096, 0.128), smoothstep(0.08, 0.42, l));
          e = mix(e, vec3(0.70, 0.46, 0.29), smoothstep(0.40, 0.95, l));
          e *= mix(vec3(1.0), vec3(0.42, 0.42, 0.66), smoothstep(0.06, 0.42, up));
          float a = acos(clamp(dot(v, normalize(vec3(sin(angle), 0.066, -cos(angle)))), -1.0, 1.0));
          e += vec3(1.0, 0.50, 0.17) * (exp(-a * 5.5) * 0.46 + exp(-a * 22.0) * 0.75) + vec3(1.0, 0.52, 0.28) * exp(-up * 16.0) * 0.1;
          e = mix(e, vec3(2.6, 1.55, 0.50), 1.0 - smoothstep(0.027, 0.031, a));
          c = mix(c, e, dusk);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), mat);
  mesh.frustumCulled = false;
  // after everything solid, so that only the sky that is really seen is worked out; nothing solid may stand farther off than the dome
  mesh.renderOrder = 2;
  return mesh;
}

/** The evening sky: the dawn photo graded into a burning sunset with the sun going down in it, turning into the starry night. */
export function buildEveningSky(sunset: THREE.Texture, night: THREE.Texture) {
  for (const map of [sunset, night]) {
    map.wrapS = THREE.MirroredRepeatWrapping;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.colorSpace = THREE.SRGBColorSpace;
  }
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sunset: { value: sunset }, night: { value: night }, dusk: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D sunset; uniform sampler2D night; uniform float dusk; uniform float time; varying vec3 d;
      void main() {
        vec3 v = normalize(d);
        float up = asin(clamp(v.y, 0.0, 1.0)) / 1.5708;
        float side = atan(v.x, -v.z);
        vec3 dark = texture2D(night, vec2(side / 2.75 + 0.5, 0.02 + up * 1.1)).rgb * 1.2;
        dark += vec3(0.16, 0.055, 0.02) * exp(-up * 14.0);

        // the clouds of the photo, seen from its other side, in the colours of fire
        float px = 0.5 - (side - 0.17) / 2.75 + time * 0.0003 * up;
        float l = dot(texture2D(sunset, vec2(px, 0.012 + min(up * 1.45, 0.98))).rgb, vec3(0.3, 0.6, 0.1));
        vec3 c = mix(vec3(0.10, 0.02, 0.05), vec3(0.74, 0.13, 0.05), smoothstep(0.03, 0.34, l));
        c = mix(c, vec3(1.25, 0.50, 0.12), smoothstep(0.28, 0.72, l));
        c = mix(c, vec3(1.7, 1.1, 0.5), smoothstep(0.7, 1.0, l));
        c *= mix(vec3(1.0), vec3(0.30, 0.20, 0.42), smoothstep(0.08, 0.62, up));
        // the sun sinks as it gets late
        float sink = dusk * 0.4;
        vec3 s = normalize(vec3(0.42, 0.25 - sink, -1.0));
        float a = acos(clamp(dot(v, s), -1.0, 1.0));
        c += vec3(1.0, 0.36, 0.08) * (exp(-a * 5.0) * 0.55 + exp(-a * 18.0) * 0.9);
        c = mix(c, vec3(4.2, 2.3, 0.85), smoothstep(0.052, 0.047, a));

        // night comes from above and reaches the horizon last
        float k = smoothstep(0.0, 1.0, clamp(dusk * 1.7 - 0.7 + up * 0.9 * min(1.0, dusk * 3.0), 0.0, 1.0));
        c *= 1.0 - 0.35 * dusk;
        gl_FragColor = vec4(mix(c, dark, k), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 48, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2; // last of the solid things, as the sky of the dawn
  return mesh;
}

/** Shafts of light fanning out from the rising sun. */
export function buildRays(size: number) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { power: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float power; uniform float time; varying vec2 p;
      void main() {
        float r = length(p);
        float a = atan(p.y, p.x);
        float s = 0.5 + 0.5 * sin(a * 17.0 + time * 0.10) * sin(a * 7.0 - time * 0.07 + 1.3);
        s *= 0.6 + 0.4 * sin(a * 41.0 - time * 0.13);
        float k = pow(max(0.0, 1.0 - r), 2.2) * smoothstep(0.0, 0.12, r);
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * s * k * power, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
}

type WaterOptions = { sun?: THREE.Vector3; sunColor: number; color: number; w: number; d: number; distortion?: number; size?: number };
/** Mirror-like water. Call mirror() before drawing the scene to refresh the reflection; between two calls the old one still fits. */
export function buildWater({ renderer, kit }: Gear, scene: THREE.Scene, camera: THREE.Camera, o: WaterOptions) {
  const px = o.size ?? (kit.phone ? 256 : 512);
  const water = new Water(new THREE.PlaneGeometry(o.w, o.d), {
    textureWidth: px,
    textureHeight: px >> 1,
    waterNormals: rippleTexture(),
    sunDirection: (o.sun ?? new THREE.Vector3(0, 1, 0)).clone(),
    sunColor: o.sunColor,
    waterColor: o.color,
    distortionScale: o.distortion ?? 1.05,
    fog: true,
  });
  // less grey veil over the reflection
  water.material.fragmentShader = water.material.fragmentShader.replace('vec3( 0.1 ) + reflectionSample * 0.9', 'vec3( 0.006 ) + reflectionSample * vec3( 0.93, 0.76, 0.82 )');
  // small ripples blur what they mirror, mostly up and down
  water.material.fragmentShader = water.material.fragmentShader.replace(
    /vec3 reflectionSample = vec3\( texture2D\( mirrorSampler, mirrorCoord\.xy \/ mirrorCoord\.w \+ distortion \) \);/,
    `vec2 mid = mirrorCoord.xy / mirrorCoord.w + distortion;
     vec2 soft = vec2( 0.0022, 0.011 );
     vec3 reflectionSample = 0.25 * ( texture2D( mirrorSampler, mid + soft * vec2( 0.4, 1.0 ) ).rgb + texture2D( mirrorSampler, mid + soft * vec2( -1.0, 0.33 ) ).rgb
       + texture2D( mirrorSampler, mid + soft * vec2( 1.0, -0.33 ) ).rgb + texture2D( mirrorSampler, mid - soft * vec2( 0.4, 1.0 ) ).rgb );`,
  );
  water.material.uniforms.size.value = 3.6;
  water.rotation.x = -Math.PI / 2;
  water.renderOrder = 1; // after the banks and whatever stands on them: what they hide is not worked out
  const reflect = water.onBeforeRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void;
  water.onBeforeRender = () => undefined;
  const mirror = () => {
    water.updateMatrixWorld();
    camera.updateMatrixWorld();
    reflect.call(water, renderer, scene, camera);
  };
  return Object.assign(water, { mirror });
}

/** Lily pads and open lotus flowers: [pads, flowers]. */
export function lotusGeometry() {
  const pad = new THREE.CircleGeometry(0.42, 14, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2);
  const petals = [0, 1].flatMap((ring) =>
    Array.from({ length: 8 }, (_, i) =>
      new THREE.ConeGeometry(0.075, 0.4 - ring * 0.08, 5).scale(1, 1, 0.45).translate(0, 0.2, 0).rotateX(ring ? 0.4 : 0.95).rotateY((i / 8) * Math.PI * 2 + ring * 0.4),
    ),
  );
  return [pad, mergeGeometries(petals)] as const;
}
