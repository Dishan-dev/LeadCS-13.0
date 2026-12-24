import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font, type FontData } from 'three/examples/jsm/loaders/FontLoader.js';
import { SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { live, type Models, type Steps } from '../world/kit';
import { canvasTexture } from './props';
import outlines from './cinzel.json';

/* LEAD CS 13.0 as monuments: black granite capitals with a chiselled face of polished gold, on plinths written with hieroglyphs.
   The letters are Cinzel by Natanael Gama (SIL Open Font License), cut like the inscriptions it was drawn from. */

const font = new Font(outlines as unknown as FontData);
export const advance = (text: string) => [...text].reduce((n, ch) => n + outlines.glyphs[ch as keyof typeof outlines.glyphs].ha / 1000, 0);

/** The stone behind a letter, a little wider than its gold. */
export const letterBody = (text: string, size: number, depth: number, x: number, z: number) =>
  worldUV(new TextGeometry(text, { font, size, depth, curveSegments: 4, bevelEnabled: true, bevelSize: size * 0.022, bevelThickness: size * 0.018, bevelSegments: 2 }).translate(x, 0, z), 3);
/** The gold: every stroke rises to a ridge, so each side of it catches another part of the sky. */
export const letterFace = (ridges: Models, ch: string, size: number, x: number, z: number, relief = 1) => worldUV(ridges[ch].clone().scale(size, size, size * relief).translate(x, 0, z), 5);
export const granite = (relief: THREE.Texture | null) =>
  new THREE.MeshStandardMaterial({ color: 0x2e2622, roughness: 0.36, metalness: 0.25, normalMap: relief, normalScale: new THREE.Vector2(0.16, 0.16) });
export const letterGold = (relief: THREE.Texture | null) =>
  new THREE.MeshStandardMaterial({ color: 0xf0c48e, metalness: 1, roughness: 0.3, normalMap: relief, normalScale: new THREE.Vector2(0.07, 0.07), emissive: 0xff7a18, emissiveIntensity: 0 });

export type Letter = { rise: THREE.Group; face: THREE.MeshStandardMaterial; order: number };
export type Title = {
  group: THREE.Group;
  /** Middle of the opening the boat sails through. */
  gapX: number;
  letters: Letter[];
};

export function* buildTitle(stacked: boolean, blocks: THREE.Material, relief: THREE.Texture | null, ridges: Models): Steps<Title> {
  const group = new THREE.Group();
  const letters: Letter[] = [];
  const stone = granite(relief);
  const gold = letterGold(relief);
  // on phones the letters are small against the brightest part of the sky, so their gold is deeper
  if (stacked) gold.color.set(0xcb8a40);
  const trim = new THREE.MeshStandardMaterial({ color: 0xeec08a, metalness: 1, roughness: 0.34, emissive: 0x1c0f06 });

  const block = (w: number, h: number, d: number, x: number, y: number, mat: THREE.Material, uv = 3) => {
    const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0), uv), mat);
    group.add(m);
  };
  const word = function* (text: string, size: number, order: number): Steps<{ g: THREE.Group; width: number }> {
    const g = new THREE.Group();
    let x = 0;
    for (const [i, ch] of [...text].entries()) {
      const adv = advance(ch) * size;
      if (ch !== ' ') {
        const rise = live(new THREE.Group());
        const face = gold.clone();
        rise.add(new THREE.Mesh(letterBody(ch, size, 2.5, x, -1.6), stone), new THREE.Mesh(letterFace(ridges, ch, size, x, 1.13), face));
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
    const band = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, 0.78), new THREE.MeshStandardMaterial({ alphaMap: map, transparent: true, color: 0xf0c48e, metalness: 0.9, roughness: 0.35, emissive: 0x9a6034, emissiveIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }));
    band.position.set(x, 0.68, 2.63);
    group.add(band);
  };

  let gapX: number;
  if (!stacked) {
    // one line across the water, with an opening for the boat before 13.0
    const a = yield* word('LEAD CS', 13.4, 0);
    const b = yield* word(SITE.edition, 13.4, 7);
    const GAP = 11;
    const left = -(a.width + GAP + b.width) / 2;
    a.g.position.set(left, 1.4, 0);
    b.g.position.set(left + a.width + GAP, 1.4, 0);
    plinth(a.width, left + a.width / 2 - 0.3);
    plinth(b.width, left + a.width + GAP + b.width / 2 - 0.3);
    gapX = left + a.width + GAP / 2;
  } else {
    // LEAD CS on a great lintel, 13.0 standing beneath it
    const a = yield* word('LEAD CS', 8.7, 0);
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
