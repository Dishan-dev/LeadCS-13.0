import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// the scenes share many pictures: fetch and decode each one once
THREE.Cache.enabled = true;

/**
 * Joins still meshes that share a material into a few big ones, so a frame takes far fewer draw calls.
 * They are grouped by stretches of `span` along z, so what is behind the camera can still be skipped.
 * Anything under `moving` is left alone, and so are meshes that carry userData.
 */
export function batchStatic(scene: THREE.Scene, moving: THREE.Object3D[], span = 40) {
  scene.updateMatrixWorld(true);
  const skip = new Set(moving);
  const groups = new Map<string, THREE.Mesh[]>();
  const walk = (o: THREE.Object3D) => {
    if (skip.has(o) || !o.visible) return;
    const m = o as THREE.Mesh;
    const mat = m.material as THREE.Material;
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && mat instanceof THREE.MeshStandardMaterial && !mat.transparent && !m.children.length && !Object.keys(m.userData).length && !m.geometry.attributes.color) {
      const box = new THREE.Box3().setFromObject(m);
      const key = `${mat.uuid}:${box.max.z - box.min.z > span * 1.5 ? 'long' : Math.floor((box.min.z + box.max.z) / 2 / span)}`;
      groups.set(key, [...(groups.get(key) ?? []), m]);
    }
    for (const c of o.children) walk(c);
  };
  walk(scene);

  const used = new Set<THREE.BufferGeometry>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const parts = list.map((m) => {
      const g = new THREE.BufferGeometry();
      const n = m.geometry.attributes.position.count;
      g.setAttribute('position', m.geometry.attributes.position.clone());
      g.setAttribute('normal', m.geometry.attributes.normal.clone());
      g.setAttribute('uv', m.geometry.attributes.uv?.clone() ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      g.setIndex(m.geometry.index ? Array.from(m.geometry.index.array) : Array.from({ length: n }, (_, i) => i));
      used.add(m.geometry);
      return g.applyMatrix4(m.matrixWorld);
    });
    const merged = mergeGeometries(parts);
    if (!merged) continue;
    for (const m of list) m.removeFromParent();
    scene.add(new THREE.Mesh(merged, list[0].material));
  }
  // geometry still used by a mesh that stayed must survive
  scene.traverse((o) => used.delete((o as THREE.Mesh).geometry));
  for (const g of used) g.dispose();
}

/** A loading manager for pictures from other websites: `main` waits for them, but not past the first few seconds of the visit. */
export function lateGuests(main: THREE.LoadingManager, until = 4500) {
  let waiting = true;
  const enough = () => {
    if (waiting) main.itemEnd('guests');
    waiting = false;
  };
  main.itemStart('guests');
  setTimeout(enough, Math.max(400, until - performance.now()));
  return new THREE.LoadingManager(enough);
}

type Prepare = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  /** Which kinds of drawing the scene does: straight to the screen, into textures (reflections, the finishing pass), or both. */
  into: 'screen' | 'texture' | 'both';
  draw: () => void;
  /** Things this screen shape never shows. */
  never?: THREE.Object3D[];
  stopped: () => boolean;
  onProgress?: (amount: number) => void;
};

const pause = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Gets a scene fully onto the graphics chip before anyone sees it: textures and shaders a little at a time,
 * then everything drawn once out of sight, also what is still hidden or behind the camera.
 * Without this each of those would freeze the page the first time it scrolls into view.
 */
export async function prepareScene({ renderer, scene, camera, into, draw, never = [], stopped, onProgress }: Prepare) {
  // asking whether each shader is fine makes the browser stop and wait for it
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const textures = new Set<THREE.Texture>();
  const kinds = new Map<string, THREE.Object3D>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
      const uniforms = Object.values((mat as THREE.ShaderMaterial).uniforms ?? {}).map((u) => u?.value);
      for (const v of [...Object.values(mat), ...uniforms]) if (v instanceof THREE.Texture && v.image && !(v as THREE.DataTexture).isRenderTargetTexture) textures.add(v);
      if (!m.children.length) kinds.set(`${mat.uuid}${(m as THREE.InstancedMesh).isInstancedMesh}${m.receiveShadow}`, m);
    }
  });
  const steps = textures.size + kinds.size;
  let n = 0;
  let rested = performance.now();
  const step = () => {
    onProgress?.((0.8 * ++n) / steps);
    if (performance.now() - rested < 12) return;
    return pause().then(() => (rested = performance.now()));
  };
  for (const t of textures) {
    if (stopped()) return;
    renderer.initTexture(t);
    await step();
  }

  // Shaders differ between drawing into a texture and to the screen, so ask for the kinds this scene really uses.
  // They compile in the background; one kind at a time keeps the page alive while they are handed over.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const jobs: Promise<unknown>[] = [];
  const compile = (o: THREE.Object3D) => {
    if (into !== 'screen') {
      renderer.setRenderTarget(target);
      jobs.push(renderer.compileAsync(o, camera, scene));
      renderer.setRenderTarget(null);
    }
    if (into !== 'texture') jobs.push(renderer.compileAsync(o, camera, scene));
  };
  for (const o of kinds.values()) {
    if (stopped()) return;
    compile(o);
    await step();
  }
  if (stopped()) return;
  compile(scene);
  onProgress?.(0.85);
  await Promise.race([Promise.all(jobs), pause(12000)]);
  target.dispose();
  if (stopped()) return;

  const culled: THREE.Object3D[] = [];
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.frustumCulled) culled.push(o);
    if (!o.visible && !never.includes(o)) hidden.push(o);
  });
  for (const o of culled) o.frustumCulled = false;
  for (const o of hidden) o.visible = true;
  renderer.shadowMap.needsUpdate = true;
  draw();
  for (const o of culled) o.frustumCulled = true;
  for (const o of hidden) o.visible = false;
  renderer.shadowMap.needsUpdate = true;
  onProgress?.(0.95);
  await pause();
}

/**
 * How much of the full resolution this device can draw smoothly, 0..1, from timing a few frames.
 * Deciding it before the scene is shown avoids changing the size, and a stutter, in the middle of a scroll.
 */
export function affordable(renderer: THREE.WebGLRenderer, draw: () => void) {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    const t = performance.now();
    draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits until the frame is really done
    if (i) best = Math.min(best, performance.now() - t);
  }
  return Math.min(1, Math.sqrt(20 / best));
}
