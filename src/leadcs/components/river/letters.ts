import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font, type FontData } from 'three/examples/jsm/loaders/FontLoader.js';
import { SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { live, type Steps } from '../world/kit';
import { canvasTexture } from './props';
import outlines from './caesarDressing.json';

/* LEAD CS 13.0 as monuments: a carved stone body with a polished gold face, on plinths written with hieroglyphs. */

export type Letter = { rise: THREE.Group; face: THREE.MeshStandardMaterial; order: number };
export type Title = {
  group: THREE.Group;
  /** Middle of the opening the boat sails through. */
  gapX: number;
  letters: Letter[];
};

export function* buildTitle(stacked: boolean, stone: THREE.Material, blocks: THREE.Material, relief: THREE.Texture | null): Steps<Title> {
  const font = new Font(outlines as unknown as FontData);
  const group = new THREE.Group();
  const letters: Letter[] = [];
  const gold = new THREE.MeshStandardMaterial({
    color: 0xf0a040, metalness: 1, roughness: 0.3, normalMap: relief, normalScale: new THREE.Vector2(0.09, 0.09), envMapIntensity: 0.8, emissive: 0xff7a18, emissiveIntensity: 0,
  });
  const trim = new THREE.MeshStandardMaterial({ color: 0xffb53c, metalness: 1, roughness: 0.3, emissive: 0x3a1c04 });

  const block = (w: number, h: number, d: number, x: number, y: number, mat: THREE.Material, uv = 3) => {
    const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0), uv), mat);
    group.add(m);
  };
  const word = function* (text: string, size: number, order: number): Steps<{ g: THREE.Group; width: number }> {
    const g = new THREE.Group();
    let x = 0;
    for (const [i, ch] of [...text].entries()) {
      const adv = (outlines.glyphs[ch as keyof typeof outlines.glyphs].ha / 1000) * size;
      if (ch !== ' ') {
        const rise = live(new THREE.Group());
        const shape = (depth: number, bevelSize: number, bevelThickness: number, z: number, uv: number) =>
          worldUV(new TextGeometry(ch, { font, size, depth, curveSegments: 4, bevelEnabled: true, bevelSize, bevelThickness, bevelSegments: 3 }).translate(x, 0, z), uv);
        rise.add(new THREE.Mesh(shape(2.5, size * 0.026, 0.26, -1.6, 4), stone));
        const face = gold.clone();
        rise.add(new THREE.Mesh(shape(0.16, size * 0.004, 0.13, 1.12, 5), face));
        letters.push({ rise, face, order: order + i });
        g.add(rise);
      }
      x += adv;
      yield;
    }
    group.add(g);
    return { g, width: x };
  };
  /** A plinth in the water with a gold line and a band of hieroglyphs. */
  const plinth = (w: number, x: number) => {
    block(w + 2.4, 2.3, 7, x, -2, blocks);
    block(w + 1.2, 1.1, 5.2, x, 0.2, blocks);
    block(w + 1.24, 0.1, 5.24, x, 1.16, trim);
    const n = Math.round(w / 1.05);
    const map = canvasTexture(2048, 128, (k) => {
      k.fillStyle = '#fff';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.font = '88px "Noto Sans Egyptian Hieroglyphs", serif';
      const signs = [...'𓋹𓇳𓂀𓆣𓊽𓅓𓆓𓋴𓊹𓌀𓃭𓈖'];
      for (let i = 0; i < n; i++) k.fillText(signs[(i * 5) % signs.length], ((i + 0.5) / n) * 2048, 66);
    });
    const band = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, 0.78), new THREE.MeshStandardMaterial({ alphaMap: map, transparent: true, color: 0xffc04a, metalness: 0.8, roughness: 0.35, emissive: 0xb8651a, emissiveIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
    band.position.set(x, 0.68, 2.63);
    group.add(band);
  };

  let gapX: number;
  if (!stacked) {
    // one line across the water, with an opening for the boat before 13.0
    const a = yield* word('LEAD CS', 13.5, 0);
    const b = yield* word(SITE.edition, 13.5, 7);
    const GAP = 11;
    const left = -(a.width + GAP + b.width) / 2;
    a.g.position.set(left, 1.4, 0);
    b.g.position.set(left + a.width + GAP, 1.4, 0);
    plinth(a.width, left + a.width / 2 - 0.3);
    plinth(b.width, left + a.width + GAP + b.width / 2 - 0.3);
    gapX = left + a.width + GAP / 2;
  } else {
    // LEAD CS on a great lintel, 13.0 standing beneath it
    const a = yield* word('LEAD CS', 9.4, 0);
    const b = yield* word(SITE.edition, 12.3, 7);
    const span = a.width / 2 + 1.5;
    a.g.position.set(-a.width / 2, 14.8, 0);
    b.g.position.set(-span + 4.4, 1.4, 0);
    for (const s of [-1, 1]) block(3, 15, 3.4, s * span, -2, blocks);
    block(span * 2 + 4.4, 1.5, 4.2, 0, 13, blocks);
    block(span * 2 + 4.5, 0.12, 4.3, 0, 14.5, trim);
    plinth(b.width - 1, -span + 4.4 + b.width / 2);
    gapX = (span - 1.5 + (-span + 4.9 + b.width)) / 2;
  }
  return { group, gapX, letters };
}
