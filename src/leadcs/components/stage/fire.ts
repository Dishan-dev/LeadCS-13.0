import * as THREE from 'three';

/** A soft ball of firelight, drawn once. */
export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,244,214,1)');
  r.addColorStop(0.18, 'rgba(255,196,110,0.9)');
  r.addColorStop(0.45, 'rgba(240,120,40,0.35)');
  r.addColorStop(1, 'rgba(200,60,20,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Something for gold to mirror: a dark room lit by fire. */
export function fireEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x2a1408, side: THREE.BackSide })));
  for (const [x, y, z, c, r] of [
    [-7, 1, 5, 0xff9a3c, 1.7],
    [7, 3, 3, 0xffb055, 1.5],
    [0, 5.4, 4, 0xffe2b0, 1.5],
    [-8, 4, -5, 0xc24a14, 2],
    [8, -1, -6, 0xc24a14, 2],
    [0, -5.6, 3, 0xb06a1c, 3.4],
  ] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z);
    s.add(m);
  }
  const t = pmrem.fromScene(s, 0.05).texture;
  pmrem.dispose();
  return t;
}
