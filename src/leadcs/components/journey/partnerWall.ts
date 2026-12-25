import * as THREE from 'three';
import { PARTNERS, PARTNER_SLOTS, type Partner } from '../../data';
import { worldUV } from '../intro/TombScene';
import type { Kit, Steps } from '../world/kit';

/* ------------------------------------------------------------------
   The wall of the partners: one great slab with a gold-framed stone
   for each of them, all in view at once. A logo is shown in its own
   colours on pale limestone; without a logo the name is carved.
   Free stones carry the signs of the temple, and one is an invitation.
------------------------------------------------------------------- */

const SERIF = 'Cinzel, "Noto Serif Sinhala", "Noto Serif Tamil", serif';
/** Life, the sun, the watching eye, the scarab, stability: all in the small hieroglyph font. */
const SIGNS = [...'𓋹𓇳𓂀𓆣𓊽'];

/** Cuts a flat shape into stone: a shadow on the upper edge, light on the lower one, gold inside. */
function carve(g: CanvasRenderingContext2D, gold: string, draw: (l: CanvasRenderingContext2D) => void) {
  const { width, height } = g.canvas;
  for (const [color, d] of [['rgba(255,226,170,0.7)', 3], ['rgba(16,6,2,0.95)', -4], [gold, 0]] as const) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const l = c.getContext('2d')!;
    l.textAlign = 'center';
    l.textBaseline = 'middle';
    draw(l);
    l.globalCompositeOperation = 'source-in';
    l.fillStyle = color;
    l.fillRect(0, 0, width, height);
    g.drawImage(c, d, d);
  }
}

/** What is on one stone, as a see-through picture. */
function face(partner: Partner | undefined, i: number, aspect: number) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = Math.round(640 / aspect);
  const g = c.getContext('2d')!;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const line = (l: CanvasRenderingContext2D, text: string, y: number, size: number) => {
    do l.font = `700 ${size}px ${SERIF}`;
    while (l.measureText(text).width > c.width * 0.86 && (size -= 3) > 18);
    l.fillText(text, c.width / 2, y * c.height);
  };
  if (partner?.logo) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min((c.width * 0.84) / img.width, (c.height * 0.8) / img.height);
      g.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
      t.needsUpdate = true;
    };
    img.src = partner.logo;
  } else if (partner) carve(g, '#f0b850', (l) => line(l, partner.name, 0.52, 92));
  else if (!i) {
    carve(g, '#ffc85e', (l) => {
      line(l, 'YOUR LOGO', 0.36, 96);
      line(l, 'HERE', 0.68, 96);
    });
  } else {
    carve(g, '#a87832', (l) => {
      l.font = `${Math.round(c.height * 0.78)}px "Noto Sans Egyptian Hieroglyphs", serif`;
      l.fillText(SIGNS[(i - 1) % SIGNS.length], c.width / 2, c.height * 0.54);
    });
  }
  return t;
}

function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** The wall, standing on y = 0 and facing +z. `tall` is the narrow layout for upright screens. Carved a stone at a time. */
export function* buildPartnerWall(kit: Kit, stone: THREE.Material, gold: THREE.Material, tall: boolean): Steps<THREE.Group> {
  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => group.add(new THREE.Mesh(geo, mat));
  const n = PARTNERS.length || PARTNER_SLOTS;
  const cols = tall ? (n <= 3 ? 1 : n <= 10 ? 2 : 3) : n <= 3 ? n : n <= 10 ? Math.ceil(n / 2) : Math.ceil(n / 3);
  const rows = Math.ceil(n / cols);
  const [W, H, foot, pad, gap] = tall ? [4, 4.5, 1.2, 0.26, 0.2] : [10.2, 4.3, 1.15, 0.42, 0.34];

  const block = (w: number, h: number, d: number, y: number, mat = stone) => add(worldUV(new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, d / 2), 1.7), mat);
  block(W, H, 0.22, foot);
  block(W + 0.36, foot, 0.5, 0);
  block(W + 0.36, 0.34, 0.5, foot + H);
  block(W + 0.4, 0.06, 0.54, foot + H + 0.04, gold);
  block(W + 0.4, 0.06, 0.54, foot - 0.1, gold);

  const w = Math.min((W - pad * 2 - gap * (cols - 1)) / cols, tall ? 3 : 4.2);
  const h = Math.min((H - pad * 2 - gap * (rows - 1)) / rows, w * 0.62);
  const r = Math.min(w, h) * 0.22;
  const dark = new THREE.MeshStandardMaterial({ map: kit.tex('/assets/tomb/old_sandstone_02_diff.webp', true), color: 0x5a3c28, roughness: 0.85 });
  const pale = new THREE.MeshStandardMaterial({ map: kit.tex('/assets/river/limestone_diff.webp', true), color: 0xf0e2c8, roughness: 0.85 });
  const plate = worldUV(new THREE.ExtrudeGeometry(rounded(w - 0.1, h - 0.1, r), { depth: 0.08, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 }), 1.4);
  const ring = rounded(w, h, r);
  ring.holes.push(rounded(w - 0.13, h - 0.13, r * 0.9));
  const rim = new THREE.ExtrudeGeometry(ring, { depth: 0.13, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 12 });
  // old gold, or the torches burn white streaks into the frames
  const old = new THREE.MeshStandardMaterial({ map: kit.tex('/assets/gold-leaf.webp', true), color: 0xffcf78, metalness: 0.4, roughness: 0.56, emissive: 0x5a3a10 });
  const print = new THREE.PlaneGeometry(w - 0.3, h - 0.26);

  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const partner = PARTNERS[i];
    const map = face(partner, i, (w - 0.3) / (h - 0.26));
    const cell = new THREE.Group();
    cell.position.set(((i % cols) - (inRow - 1) / 2) * (w + gap), foot + H / 2 + ((rows - 1) / 2 - row) * (h + gap), 0.2);
    const front = new THREE.Mesh(print, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: partner ? 0.3 : i ? 0.12 : 0.55 }));
    front.position.z = 0.118;
    cell.add(new THREE.Mesh(plate, partner?.logo ? pale : dark), new THREE.Mesh(rim, old), front);
    group.add(cell);
    yield;
  }
  return group;
}
