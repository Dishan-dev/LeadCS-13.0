import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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

/**
 * Sends textures and shaders to the graphics chip ahead of time, a little per frame, so nothing
 * freezes the first time it scrolls into view.
 */
export async function warmUp(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, toScreen: boolean, stopped: () => boolean) {
  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mats = (o as THREE.Mesh).material;
    for (const mat of Array.isArray(mats) ? mats : mats ? [mats] : []) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture && v.image && !(v as THREE.DataTexture).isRenderTargetTexture) textures.add(v);
    }
  });
  for (const t of textures) {
    if (stopped()) return;
    renderer.initTexture(t);
    await new Promise((r) => setTimeout(r, 24));
  }
  if (stopped()) return;
  // Shaders differ between drawing into a texture (reflections, the finishing pass) and straight to the
  // screen (phones), so ask for the kinds this scene really uses. They compile in the background.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const jobs = [renderer.compileAsync(scene, camera)];
  renderer.setRenderTarget(before);
  if (toScreen) jobs.push(renderer.compileAsync(scene, camera));
  await Promise.all(jobs);
  target.dispose();
}
