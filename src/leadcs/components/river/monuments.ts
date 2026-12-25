import * as THREE from 'three';
import { worldUV } from '../intro/TombScene';
import { cornice, panel, roll, type Carved } from './carved';
import { clamp01, live, smooth, type Kit, type Models } from '../world/kit';
import { advance, letterBody, letterFace, letterStone } from './letters';
import { canvasTexture } from './props';

/* By Dishan (github.com/Dishan-dev/LeadCS-13.0): the three facts of the event, and the painted veil of last year. */

/* ---------- the three facts of the event ---------- */

export type Monument = {
  group: THREE.Group;
  /** 0 asleep, 1 awake: the letters come out of the river, then fire runs down the signs and a beam goes up. */
  wake: (k: number, time: number) => void;
};

type MonumentMaterials = { kit: Kit; granite: THREE.Material; blocks: THREE.Material; gold: THREE.MeshStandardMaterial; relief: THREE.Texture | null; ridges: Models };

/** A dark granite obelisk with gold signs, and the fact itself at its foot, in the glowing stone of the title. */
export function buildMonument(lines: string[], m: MonumentMaterials): Monument {
  const group = live(new THREE.Group());
  const add = <T extends THREE.Object3D>(o: T) => (group.add(o), o);
  const box = (w: number, h: number, d: number, y: number, z: number, mat: THREE.Material) => add(new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, z), 3), mat));
  box(9.6, 2, 7, -1.7, -0.4, m.blocks);
  box(8.8, 0.45, 6.2, 0.3, -0.4, m.blocks);
  box(8.84, 0.07, 6.24, 0.75, -0.4, m.gold);

  // the obelisk stands behind the letters
  const OZ = -1.7;
  box(3.4, 0.9, 3.4, 0.7, OZ, m.granite);
  add(new THREE.Mesh(worldUV(new THREE.CylinderGeometry(1.08, 1.72, 12.4, 4, 1).rotateY(Math.PI / 4).translate(0, 7.8, OZ), 3), m.granite));
  const tip = m.gold.clone();
  add(new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.7, 4).rotateY(Math.PI / 4).translate(0, 14.85, OZ), tip));

  // a column of signs that catches fire from the top down
  const signs = canvasTexture(128, 1024, (k) => {
    k.fillStyle = '#fff';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.font = '92px "Noto Sans Egyptian Hieroglyphs", serif';
    /* the sun, then twice: life, stability, becoming */ [...'𓇳𓋹𓊽𓆣𓋹𓊽𓆣'].forEach((s, i) => k.fillText(s, 64, 84 + i * 142));
    k.fillRect(4, 0, 4, 1024);
    k.fillRect(120, 0, 4, 1024);
  });
  const burn = { value: 0 };
  const fire = new THREE.MeshBasicMaterial({ map: signs, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  fire.onBeforeCompile = (s) => {
    s.uniforms.burn = burn;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float burn;')
      .replace(
        '#include <map_fragment>',
        `float ink = texture2D(map, vMapUv).r;
        float front = vMapUv.y - (1.0 - burn * 1.15);
        vec3 cold = vec3(0.20, 0.11, 0.045);
        vec3 lit = vec3(1.5, 0.72, 0.2) + vec3(2.2, 1.3, 0.5) * exp(-front * 9.0);
        diffuseColor = vec4(mix(cold, lit, smoothstep(0.0, 0.05, front)), ink);`,
      );
  };
  const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(0.98, 7.9), fire));
  strip.position.set(0, 9.4, OZ + 1.03);
  strip.rotation.x = -0.0365;

  // light from the tip, up into the sky
  const ray = canvasTexture(64, 256, (k) => {
    const v = k.createLinearGradient(0, 256, 0, 0);
    v.addColorStop(0, 'rgba(255,150,60,0)');
    v.addColorStop(0.08, 'rgba(255,150,60,0.8)');
    v.addColorStop(1, 'rgba(255,150,70,0)');
    k.fillStyle = v;
    k.fillRect(0, 0, 64, 256);
    const h = k.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.5, 'rgba(0,0,0,1)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    k.globalCompositeOperation = 'destination-in';
    k.fillStyle = h;
    k.fillRect(0, 0, 64, 256);
  });
  const beam = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 34), new THREE.MeshBasicMaterial({ map: ray, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })));
  beam.position.set(0, 31.6, OZ - 0.2);

  // the fact: two lines, each as large as the platform allows
  const words = add(new THREE.Group());
  const { glow: edges, edge, body, worn } = letterStone(m.kit, m.relief);
  const face = edge(worn);
  let y = 0.92;
  const meshes = [...lines].reverse().map((text, i) => {
    const wide = advance(text);
    const size = Math.min(3.9, 7.9 / wide);
    const row = live(new THREE.Group());
    row.add(new THREE.Mesh(letterBody(text, size, 0.6, (-wide * size) / 2, 1.1), body));
    let x = (-wide * size) / 2;
    for (const ch of text) {
      row.add(new THREE.Mesh(letterFace(m.ridges, ch, size, x, 1.76, 1.15), face));
      x += advance(ch) * size;
    }
    row.userData = { live: true, y: y + size * 0.03, delay: i ? 0 : 0.14 };
    y += size * 0.76 + 0.22;
    words.add(row);
    return row;
  });

  return {
    group,
    wake(k, time) {
      for (const row of meshes) {
        const up = clamp01((k - row.userData.delay) / 0.62);
        row.position.y = row.userData.y - (1 - up) ** 3 * 7.5;
        row.visible = up > 0;
      }
      const glow = clamp01((k - 0.45) / 0.55);
      burn.value = smooth(glow);
      edges.value = glow;
      face.emissiveIntensity = 0.06 * k + Math.sin(glow * Math.PI) * 0.45 + glow * 0.34;
      tip.emissiveIntensity = 1 + glow * 6;
      beam.material.opacity = glow * (0.42 + 0.05 * Math.sin(time * 1.7));
    },
  };
}

/* ---------- the veil of last year ---------- */

const VEIL_W = 14;
const VEIL_H = 8;
const NX = 22;
const NY = 14;

/** Repaints a picture as old linen: warm ink on cloth, inside a woven border. */
function paintLinen(picture: CanvasImageSource & { width: number; height: number }) {
  const W = 1120;
  const H = 640;
  return canvasTexture(W, H, (k) => {
    k.fillStyle = '#d9b67c';
    k.fillRect(0, 0, W, H);
    const [x, y, w, h] = [77, 67, W - 154, H - 134];
    const fit = Math.max(w / picture.width, h / picture.height);
    k.save();
    k.beginPath();
    k.rect(x, y, w, h);
    k.clip();
    k.drawImage(picture, x + (w - picture.width * fit) / 2, y + (h - picture.height * fit) / 2, picture.width * fit, picture.height * fit);
    k.restore();
    const img = k.getImageData(x, y, w, h);
    const d = img.data;
    // half a million pixels: the powers and waves are worked out once, into tables, or the page stands still here
    const STEPS = 4096;
    const red = new Float64Array(STEPS + 1);
    const green = new Float64Array(STEPS + 1);
    const blue = new Float64Array(STEPS + 1);
    for (let n = 0; n <= STEPS; n++) {
      let l = clamp01((n / STEPS - 0.06) * 1.18);
      l = l * 0.2 + smooth(l) * 0.8;
      red[n] = 54 + 192 * l ** 0.8;
      green[n] = 24 + 178 * l ** 1.05;
      blue[n] = 12 + 118 * l ** 1.35;
    }
    const ragged = Float64Array.from({ length: Math.max(w, h) }, (_, a) => (Math.sin(a * 0.054) + Math.sin(a * 0.146) + Math.sin(a * 0.39) * 0.6) * 0.16);
    let i = 0;
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++, i += 4) {
        const lit = ((d[i] * 0.4 + d[i + 1] * 0.45 + d[i + 2] * 0.15) * (STEPS / 255) + 0.5) | 0;
        // the edges of the painting have worn away
        const near = Math.min(px, py, w - px, h - py);
        const along = Math.min(px, w - px) < Math.min(py, h - py) ? py : px;
        const worn = clamp01(near / 21 - 0.35 + ragged[along]);
        const weave = 0.95 + 0.05 * ((px >> 1) % 2 ^ (py >> 1) % 2);
        // ink on the linen, whose own colour is 217, 182, 124
        d[i] = (217 + (red[lit] * 0.86 + d[i] * 0.14 - 217) * worn) * weave;
        d[i + 1] = (182 + (green[lit] * 0.86 + d[i + 1] * 0.14 - 182) * worn) * weave;
        d[i + 2] = (124 + (blue[lit] * 0.86 + d[i + 2] * 0.14 - 124) * worn) * weave;
      }
    }
    k.putImageData(img, x, y);
    // border: lapis and red bands with gold signs
    const band = (o: number, t: number, color: string) => {
      k.strokeStyle = color;
      k.lineWidth = t;
      k.strokeRect(o, o, W - o * 2, H - o * 2);
    };
    band(11, 10, '#8a3a1c');
    band(37, 32, '#1d4a5c');
    band(58, 6, '#c98f35');
    band(19, 3, '#c98f35');
    k.fillStyle = '#ecc06a';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.font = '24px "Noto Sans Egyptian Hieroglyphs", serif';
    const signs = [...'𓋹𓊽𓆣𓋹𓊽𓆣'];
    for (let i = 0; i < 26; i++) for (const by of [37, H - 37]) k.fillText(signs[i % 6], 72 + (i * (W - 144)) / 25, by);
    for (let i = 1; i < 13; i++) for (const bx of [37, W - 37]) k.fillText(signs[(i + 2) % 6], bx, 37 + (i * (H - 74)) / 13);
  });
}

/** Two halves of linen between painted columns. The boat passes where they part. */
export function buildVeil(m: { carved: Carved; blocks: THREE.Material; gold: THREE.Material }) {
  const group = live(new THREE.Group());
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const o = new THREE.Mesh(geo, mat);
    group.add(o);
    return o;
  };
  const TOP = 9.3;
  const shaft = new THREE.LatheGeometry([[0.95, 0.6], [0.95, 1], [0.66, 1.12], [0.72, 2.2], [0.6, 8.2], [0.66, 8.6], [1.15, 9.7], [1.17, 9.85], [0.6, 9.9]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
  const turns = shaft.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < turns.count; i++) turns.setXY(i, turns.getX(i) * 2, turns.getY(i) * 4);
  for (const s of [-1, 1]) {
    const x = s * (VEIL_W / 2 + 1.1);
    add(worldUV(new THREE.BoxGeometry(3.4, 2.6, 3.4).translate(x, -0.7, 0), 3), m.blocks);
    add(shaft.clone().translate(x, 0, 0), m.carved.lime);
    for (const y of [7.75, 8.05]) add(new THREE.CylinderGeometry(0.72, 0.73, 0.1, 24).translate(x, y, 0), m.gold);
  }
  const wide = VEIL_W + 5.4;
  add(worldUV(new THREE.BoxGeometry(wide, 1.9, 2.1).translate(0, 10.85, 0), 4), m.carved.lime);
  add(panel('row', wide, 1.9, 0, 9.9, 1.07), m.carved.portal);
  add(roll([-wide / 2, 11.9, 1.05], [wide / 2, 11.9, 1.05], 0.17), m.carved.lime);
  add(cornice(wide, 2.1, 2.1, 0, 12, 0), m.carved.portal);
  add(new THREE.SphereGeometry(0.58, 24, 14).scale(1, 1, 0.4).translate(0, 13, 1.32), m.gold);
  add(new THREE.CylinderGeometry(0.09, 0.09, VEIL_W + 0.8, 10).rotateZ(Math.PI / 2).translate(0, TOP, 0.35), m.gold);

  const linen = new THREE.MeshStandardMaterial({ color: 0xe2dad2, side: THREE.DoubleSide, roughness: 0.95, emissive: 0xffc890, emissiveIntensity: 0 });
  const halves = [-1, 1].map((s) => {
    const geo = new THREE.PlaneGeometry(VEIL_W / 2, VEIL_H, NX, NY);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + (s > 0 ? 0.5 : 0));
    // covers every shape the cloth takes, so a click on it is always noticed
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -VEIL_H / 2, 0), VEIL_W);
    const cloth = new THREE.Mesh(geo, linen);
    cloth.position.set(0, TOP - 0.05, 0.35);
    cloth.frustumCulled = false;
    cloth.userData.keep = true;
    group.add(cloth);
    return { s, cloth, geo };
  });

  return {
    group,
    cloth: halves.map((h) => h.cloth),
    /** Where the button goes. */
    middle: new THREE.Vector3(0, TOP - VEIL_H * 0.63, 0.5),
    paint(picture: CanvasImageSource & { width: number; height: number }) {
      const map = paintLinen(picture);
      linen.map = linen.emissiveMap = map;
      linen.needsUpdate = true;
    },
    /** @param open 0 hanging closed, 1 drawn to both sides; @param shine dawn light coming through the cloth */
    move(open: number, shine: number, time: number) {
      linen.emissiveIntensity = shine;
      for (const { s, geo } of halves) {
        const p = geo.attributes.position as THREE.BufferAttribute;
        for (let j = 0; j <= NY; j++) {
          const v = j / NY;
          // the top is pulled first and the hem follows
          const o = smooth(clamp01(open * 1.35 - v * 0.35));
          for (let i = 0; i <= NX; i++) {
            const u = s < 0 ? i / NX : 1 - i / NX; // 0 at the column, 1 in the middle
            const x = s * (VEIL_W / 2) * (1 - u * (1 - 0.8 * o));
            const fold = Math.sin(u * 30) * (0.05 + 0.3 * o) * (0.5 + 0.5 * v);
            const wind = (Math.sin(time * 1.1 + u * 3 + s) * 0.16 + Math.sin(time * 1.9 + u * 7 + v * 4) * 0.06) * v * v;
            p.setXYZ(j * (NX + 1) + i, x, -v * VEIL_H + Math.abs(Math.sin(u * 30)) * 0.05, fold + wind);
          }
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
      }
    },
  };
}
