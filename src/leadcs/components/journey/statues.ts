import * as THREE from 'three';

/* Nefertiti: scan of the bust in the Neues Museum, Berlin (CC0).
   Bastet: Thingiverse 1548367 (CC BY 4.0), credited in public/credits.html. */

/** Stored as int16 positions, int8 normals and indices, about 2 units tall and centred; turned here to stand upright facing +z. */
export async function loadStatue(name: 'nefertiti' | 'bastet') {
  const res = await fetch(`/assets/statues/${name}.bin`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const b = await res.arrayBuffer();
  const [verts, count] = new Uint32Array(b, 0, 2);
  const packed = new Int16Array(b, 8, verts * 4);
  const turned = new Int8Array(b, 8 + verts * 8, verts * 4);
  const pos = new Float32Array(verts * 3);
  const nor = new Float32Array(verts * 3);
  for (let i = 0; i < verts; i++) {
    // z is up and it faces -y in the file
    pos.set([packed[i * 4] / 32767, packed[i * 4 + 2] / 32767, -packed[i * 4 + 1] / 32767], i * 3);
    nor.set([turned[i * 4] / 127, turned[i * 4 + 2] / 127, -turned[i * 4 + 1] / 127], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const at = 8 + verts * 12;
  g.setIndex(new THREE.BufferAttribute(verts < 65536 ? new Uint16Array(b, at, count) : new Uint32Array(b, at, count), 1));
  g.computeBoundingBox();
  return g;
}

/** A dark room lit by fire, for gold to mirror. */
export function fireEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x2a1408, side: THREE.BackSide })));
  for (const [x, y, z, c, r] of [
    [-7, 1, 5, 0xff9a3c, 1.7], [7, 3, 3, 0xffb055, 1.5], [0, 5.4, 4, 0xffe2b0, 1.5],
    [-8, 4, -5, 0xc24a14, 2], [8, -1, -6, 0xc24a14, 2], [0, -5.6, 3, 0xb06a1c, 3.4],
  ] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z);
    s.add(m);
  }
  const t = pmrem.fromScene(s, 0.05).texture;
  pmrem.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  return t;
}
