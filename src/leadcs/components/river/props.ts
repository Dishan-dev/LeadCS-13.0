import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { worldUV } from '../intro/TombScene';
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
  const waves = Array.from({ length: 26 }, (_, i) => {
    const a = i * 2.4;
    const f = 2 + ((i * 5) % 17);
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

/** A wooden river boat about 11 long, bow toward -z, waterline at y = 0. */
export function buildBoat(wood: THREE.Material, gold: THREE.Material) {
  const boat = new THREE.Group();
  const L = 11;
  const NU = 40;
  const NV = 14;
  const half = (u: number) => 1.45 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 3), 0.75);
  const sheer = (u: number) => 0.85 + 1.05 * Math.abs(u) ** 4;
  const keel = (u: number) => -0.55 + (sheer(u) + 0.5) * Math.abs(u) ** 7;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= NU; i++) {
    const u = (i / NU) * 2 - 1;
    for (let j = 0; j <= NV; j++) {
      const a = (j / NV) * Math.PI;
      const k = Math.pow(Math.sin(a), 0.7);
      pos.push(Math.cos(a) * half(u), sheer(u) + (keel(u) - sheer(u)) * k, (u * L) / 2);
      if (i && j) {
        const p = i * (NV + 1) + j;
        idx.push(p, p - 1, p - NV - 1, p - 1, p - NV - 2, p - NV - 1);
      }
    }
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();
  const planks = (wood as THREE.MeshStandardMaterial).clone();
  planks.side = THREE.DoubleSide;
  boat.add(new THREE.Mesh(worldUV(hull, 1.6), planks));

  const outline: THREE.Vector2[] = [];
  for (let i = 0; i <= NU; i++) outline.push(new THREE.Vector2(half((i / NU) * 2 - 1) * 0.99, -((i / NU) * L - L / 2)));
  for (let i = NU; i >= 0; i--) outline.push(new THREE.Vector2(-half((i / NU) * 2 - 1) * 0.99, -((i / NU) * L - L / 2)));
  boat.add(new THREE.Mesh(worldUV(new THREE.ShapeGeometry(new THREE.Shape(outline)).rotateX(-Math.PI / 2).translate(0, 0.42, 0), 1.6), planks));

  for (const s of [-1, 1]) {
    const rail = Array.from({ length: 21 }, (_, i) => {
      const u = i / 10 - 1;
      return new THREE.Vector3(s * half(u), sheer(u) + 0.03, (u * L) / 2);
    });
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 50, 0.055, 6), gold));
  }
  // lotus posts at both ends, curling inward
  for (const s of [-1, 1]) {
    const curl = new THREE.CatmullRomCurve3([[1.7, 5.35], [2.05, 5.8], [2.5, 5.85], [2.72, 5.5]].map(([y, z]) => new THREE.Vector3(0, y, s * z)));
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(curl, 18, 0.1, 8), wood));
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.09, 0.42, 14, 1, true), (gold as THREE.MeshStandardMaterial).clone());
    (bell.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    bell.position.set(0, 2.72, s * 5.3);
    bell.rotation.x = -s * 1.25;
    boat.add(bell);
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10).scale(1, 0.6, 1), gold);
    seed.position.y = 0.1;
    bell.add(seed);
  }
  // two jars in the bow
  const jar = new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.27, 0.3], [0.22, 0.52], [0.1, 0.64], [0.14, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const clay = new THREE.MeshStandardMaterial({ color: 0xa4562e, roughness: 0.85, side: THREE.DoubleSide });
  for (const [x, z] of [[-0.3, -3.5], [0.28, -3.2]]) {
    const m = new THREE.Mesh(jar, clay);
    m.position.set(x, 0.42, z);
    boat.add(m);
  }
  return boat;
}

/** Date palm, about 7 tall: [trunk, crown]. */
export function palmGeometry() {
  const trunk = new THREE.CylinderGeometry(0.15, 0.26, 6, 7, 6).translate(0, 3, 0);
  const bend = (y: number) => (y / 6) ** 2 * 0.9;
  const p = trunk.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend(p.getY(i)));
  trunk.computeVertexNormals();
  const fronds = Array.from({ length: 13 }, (_, i) => {
    const leaf = new THREE.PlaneGeometry(3.1, 1.05, 6, 1).rotateX(-Math.PI / 2).translate(1.55, 0, 0);
    const q = leaf.attributes.position as THREE.BufferAttribute;
    const rise = i % 3 === 0 ? 1.7 : i % 3 === 1 ? 0.95 : 0.3;
    for (let k = 0; k < q.count; k++) {
      const t = q.getX(k) / 3.1;
      q.setY(k, rise * t - 2.1 * t * t);
      q.setX(k, q.getX(k) * (1 - 0.16 * t));
    }
    return leaf.rotateY((i / 13) * Math.PI * 2 + (i % 2) * 0.2);
  });
  const crown = mergeGeometries(fronds).translate(bend(6), 6, 0);
  crown.computeVertexNormals();
  return [trunk, crown] as const;
}

export const frondTexture = () =>
  canvasTexture(256, 96, (g) => {
    g.lineCap = 'round';
    for (let x = 6; x < 246; x += 5) {
      const len = 44 * Math.sin(Math.min(1, (x + 30) / 150) * 1.57) * (1 - (x / 256) ** 3 * 0.75);
      for (const s of [-1, 1]) {
        g.strokeStyle = ['#6f8238', '#5a6f2e', '#83913f'][(x + s + 1) % 3];
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(x, 48);
        g.lineTo(x + 17, 48 + s * len);
        g.stroke();
      }
    }
    g.strokeStyle = '#a08a4c';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 48);
    g.lineTo(250, 48);
    g.stroke();
  });

/** A clump of papyrus reeds, as two crossed planes. */
export function reedGeometry() {
  const a = new THREE.PlaneGeometry(1.9, 2.6).translate(0, 1.2, 0);
  return mergeGeometries([a, a.clone().rotateY(Math.PI / 2)]);
}
export const reedTexture = () =>
  canvasTexture(192, 256, (g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 17; i++) {
      const x = 14 + i * 10;
      const top = 24 + ((i * 53) % 90);
      const lean = ((i * 31) % 25) - 12;
      g.strokeStyle = ['#5d7434', '#74843a', '#4c6330'][i % 3];
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(x, 256);
      g.quadraticCurveTo(x, 150, x + lean, top);
      g.stroke();
      if (i % 2) continue;
      g.lineWidth = 1.8;
      for (let k = -4; k <= 4; k++) {
        g.beginPath();
        g.moveTo(x + lean, top);
        g.lineTo(x + lean + k * 4.6, top - 20 + Math.abs(k) * 3.6);
        g.stroke();
      }
    }
  });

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
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0.2, 0, 0, -0.4, 0, 0, 0.35, 1, 0, 0.2, 0, 0, 0.35, 0, 0, -0.4], 3));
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
        vec3 p = position * (0.75 + seed * 0.5);
        p.y += abs(position.x) * sin(k * (13.0 - seed * 4.0) + seed * 40.0) * 0.75;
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

/**
 * A photographed sky on a dome. The picture covers the half in front and is mirrored behind.
 * Dawn: "The sky is on fire" by Greg Zaal; night: "Qwantani Night" by Greg Zaal and Jarod Guest. Poly Haven, CC0.
 */
export function buildSky(map: THREE.Texture, sunAngle: number, night = false) {
  map.wrapS = THREE.MirroredRepeatWrapping;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { map: { value: map }, angle: { value: sunAngle }, day: { value: night ? 1 : 0 }, time: { value: 0 } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map; uniform float angle; uniform float day; uniform float time; varying vec3 d;
      void main() {
        vec3 v = normalize(d);
        float up = asin(clamp(v.y, 0.0, 1.0)) / 1.5708;
        float side = (atan(v.x, -v.z) - angle) / 2.75;
        ${night ? `
        vec3 c = texture2D(map, vec2(side + 0.5, 0.02 + up * 1.1)).rgb * 1.2;
        c += vec3(0.16, 0.055, 0.02) * exp(-up * 14.0);` : `
        vec2 at = vec2(side + 0.5, 0.012 + min(up * 1.45, 0.98));
        at.x += time * 0.00035 * up;
        vec3 c = texture2D(map, at).rgb;
        float l = dot(c, vec3(0.3, 0.6, 0.1));
        // give the bright clouds back the light the photo clipped
        c *= 0.75 + 2.1 * smoothstep(0.32, 1.0, l);
        c.g *= 0.9;
        // deepen the pale upper sky, and bring everything up out of the night
        c *= mix(vec3(1.0), vec3(0.17, 0.17, 0.30), smoothstep(0.08, 0.7, up));
        vec3 dark = l * mix(vec3(0.40, 0.17, 0.13), vec3(0.05, 0.07, 0.17), smoothstep(0.0, 0.3, up));
        float near = exp(-abs(side) * 5.0 - up * 5.0);
        c = mix(dark, c, clamp(day * 1.25 + near * 0.4, 0.0, 1.0));
        c += vec3(1.0, 0.42, 0.1) * exp(-abs(side) * 16.0 - up * 24.0) * (0.35 + day * 2.4);`}
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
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

/** A pyramid built course by course, weathered at the edges, with smooth casing stones left near the top. */
export function pyramidGeometry(h: number, casing = 0) {
  const courses = Math.round(20 + h * 0.45);
  const base = h * 1.52;
  const rows: THREE.BufferGeometry[] = [];
  for (let i = 0; i < courses; i++) {
    const t = i / courses;
    const w = base * (1 - t) + 0.3;
    const wear = () => (Math.random() - 0.5) * h * 0.013;
    rows.push(new THREE.BoxGeometry(w + wear(), h / courses + 0.02, w + wear()).translate(wear() * 0.5, (i + 0.5) * (h / courses), wear() * 0.5));
  }
  const cone = (from: number, grow: number) => new THREE.ConeGeometry(((base * (1 - from)) / 2) * Math.SQRT2 * grow, h * (1 - from) * grow, 4, 1).rotateY(Math.PI / 4).toNonIndexed().translate(0, h * from + (h * (1 - from) * grow) / 2, 0);
  const all = rows.map((r) => r.toNonIndexed());
  if (casing) all.push(cone(1 - casing, 1.045));
  return { body: worldUV(mergeGeometries(all), 9), tip: cone(0.955, 1.35) };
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
    distortionScale: o.distortion ?? 1.9,
    fog: true,
  });
  // less grey veil over the reflection
  water.material.fragmentShader = water.material.fragmentShader.replace('vec3( 0.1 ) + reflectionSample * 0.9', 'vec3( 0.006 ) + reflectionSample * vec3( 0.97, 0.7, 0.76 )');
  water.material.uniforms.size.value = 5.5;
  water.rotation.x = -Math.PI / 2;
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

/** Makes instanced leaves sway in the wind; set `.value` of the result to the time. */
export function sway(mat: THREE.Material, amount: number) {
  const time = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.windTime = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float windTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed.x += sin(windTime * 1.1 + instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.3 + position.z) * ${amount.toFixed(3)} * position.y;
        #endif`);
  };
  return time;
}
