import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font, type FontData } from 'three/examples/jsm/loaders/FontLoader.js';
import { SITE } from '../../data';
import { worldUV } from '../intro/TombScene';
import { clamp01, ramp, smooth, type Kit, type Models, type Steps } from '../world/kit';
import { SAND, canvasTexture, sandGround } from './props';
import outlines from './cinzel.json';

/* The logo of the conference as an old monument, its L a papyrus column, its A a pyramid and its S a cobra: weathered letters of the same sandstone as everything else here, on a half buried base written
   with hieroglyphs. They stand on two sandbanks that reach out from the shores, with room for the boat between them.
   LEADCS is traced from the logo itself; it is kept in cinzel.json and letters.bin under small letters. The numbers and every other
   word are Cinzel by Natanael Gama (SIL Open Font License), cut like the inscriptions it was drawn from. */

const font = new Font(outlines as unknown as FontData);
export const advance = (text: string) => [...text].reduce((n, ch) => n + outlines.glyphs[ch as keyof typeof outlines.glyphs].ha / 1000, 0);

/** The letters of the logo, see above. */
const LOGO = 'leadcs';

/** The stone behind a letter, a little wider than its face. */
export const letterBody = (text: string, size: number, depth: number, x: number, z: number) =>
  worldUV(new TextGeometry(text, { font, size, depth, curveSegments: 4, bevelEnabled: true, bevelSize: size * 0.022, bevelThickness: size * 0.018, bevelSegments: 2 }).translate(x, 0, z), 3);
/** Its face: every stroke rises to a ridge, so each side of it catches another part of the sky. */
export const letterFace = (ridges: Models, ch: string, size: number, x: number, z: number, relief = 1) => worldUV(ridges[ch].clone().scale(size, size, size * relief).translate(x, 0, z), 5);
export const granite = (relief: THREE.Texture | null) =>
  new THREE.MeshStandardMaterial({ color: 0x2e2622, roughness: 0.36, metalness: 0.25, normalMap: relief, normalScale: new THREE.Vector2(0.16, 0.16) });

/** Limestone in the colours of the sand, for letters: a darker body and worn, paler faces that can glow from within. */
export function letterStone(kit: Kit, relief: THREE.Texture | null) {
  // the low sun burns along every edge that turns away from the visitor
  const glow = { value: 0 };
  const edge = (m: THREE.MeshStandardMaterial) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.sunrise = glow;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float sunrise;').replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += sunrise * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2) * vec3(1.5, 0.72, 0.2);`,
      );
    };
    return m;
  };
  const rubble = new THREE.MeshStandardMaterial({ map: kit.tex('/assets/river/limestone_diff.webp', true), normalMap: relief, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.95, color: 0xb39670 });
  const worn = rubble.clone();
  worn.color.set(0xffdfae);
  worn.emissive.set(0xffa04a);
  worn.emissiveMap = rubble.map;
  worn.emissiveIntensity = 0;
  return { glow, edge, body: edge(rubble.clone()), worn, rubble };
}

export type Letter = { face: THREE.MeshStandardMaterial; /** Its colour once the sun is on it. */ lit: THREE.Color; order: number; /** Where it stands in the title, for a hand that touches it. */ box: THREE.Box2; /** 1 just after a touch, fading to 0. */ hot: number };
export type Title = {
  group: THREE.Group;
  /** Middle of the opening the boat sails through. */
  gapX: number;
  letters: Letter[];
  /** How strongly the edges burn, 0..1, and the light that spills around the words. */
  glow: { value: number };
  halos: THREE.Sprite[];
  /** What it is made of, for whatever else stands there. */
  stone: THREE.Material;
};
/** Top of the base the letters stand on. */
export const BASE_Y = 1.95;

/** The materials and shapes of the title, shared by dawn and night. */
export type TitleParts = { kit: Kit; blocks: THREE.Material; stone: THREE.MeshStandardMaterial; ridges: Models };

export function* buildTitle(stacked: boolean, { kit, blocks, stone, ridges }: TitleParts): Steps<Title> {
  const group = new THREE.Group();
  const letters: Letter[] = [];
  const { glow, edge, body, worn, rubble } = letterStone(kit, stone.normalMap);

  const block = (w: number, h: number, d: number, x: number, y: number, mat: THREE.Material, uv = 3) => {
    const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0), uv), mat);
    group.add(m);
  };
  const word = function* (text: string, size: number, order: number, sunk = true): Steps<{ at: (x: number, y: number) => void; width: number }> {
    const g = new THREE.Group();
    const mine: Letter[] = [];
    let x = 0;
    for (const [i, ch] of [...text].entries()) {
      const adv = advance(ch) * size;
      if (ch !== ' ') {
        const face = edge(worn.clone());
        const old = new THREE.Group();
        old.add(new THREE.Mesh(letterBody(ch, size, 2.5, -adv / 2, -1.6), body), new THREE.Mesh(letterFace(ridges, ch, size, -adv / 2, 1.13), face));
        // after all this time none of them stands quite straight
        const n = order + i;
        old.position.set(x + adv / 2, sunk ? -0.12 - 0.3 * Math.abs(Math.sin(n * 2.4)) : 0, 0);
        old.rotation.set(0, Math.sin(n * 5.3) * 0.035, Math.sin(n * 3.7) * (sunk ? 0.011 : 0.004));
        g.add(old);
        const letter = { face, lit: worn.color, order: n, box: new THREE.Box2(new THREE.Vector2(x, 0), new THREE.Vector2(x + adv, size * 0.72)), hot: 0 };
        letters.push(letter);
        mine.push(letter);
      }
      x += adv;
      yield;
    }
    group.add(g);
    /** Sets the word down in the title. */
    const at = (px: number, y: number) => {
      g.position.set(px, y, 0);
      for (const l of mine) l.box.translate(new THREE.Vector2(px, y));
    };
    return { at, width: x };
  };
  /** A sandbank from the shore to the boat channel, which it slopes into; it dives under the shore at its other end. */
  const sand = sandGround(kit);
  const dune = (side: number, channel: number) => {
    const inner = channel - side * 2.6;
    const width = 80 - inner * side;
    const geo = new THREE.PlaneGeometry(width, 32, kit.phone ? 44 : 90, kit.phone ? 14 : 26).rotateX(-Math.PI / 2).translate(side * (80 - width / 2), 0, 0.8);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const colors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const half = 12 + 1.9 * Math.sin(x * 0.13 + side) + 1.1 * Math.sin(x * 0.37 + z * 0.1);
      const across = smooth(clamp01((1 - Math.abs(z - 0.8) / half) * 1.35));
      const top = 1.3 + 0.26 * Math.sin(x * 0.21 + z * 0.3) + 0.18 * Math.sin(x * 0.52 - z * 0.17);
      const y = -1.2 + (top + 1.2) * across * smooth(clamp01(Math.abs(x - inner) / 4)) * (1 - smooth(clamp01((Math.abs(x) - 54) / 24)));
      p.setY(i, y);
      uv.setXY(i, x / 10, z / 11.19);
      c.set(0x4a3524).lerp(SAND, ramp(y, 0.05, 0.75)).toArray(colors, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, sand);
    m.receiveShadow = true;
    m.userData.keep = true;
    group.add(m);
  };
  /** What a word stands on, half under the sand, with the hieroglyphs cut into it. */
  const plinth = (w: number, x: number) => {
    block(w + 1.4, 2.4, 5, x, BASE_Y - 2.4, blocks);
    const n = Math.round(w / 1.05);
    const map = canvasTexture(2048, 128, (k) => {
      k.fillStyle = '#fff';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.font = '88px "Noto Sans Egyptian Hieroglyphs", serif';
      // life, stability, becoming
      const signs = [...'𓋹𓊽𓆣'];
      for (let i = 0; i < n; i++) k.fillText(signs[i % signs.length], ((i + 0.5) / n) * 2048, 66);
    });
    const band = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, 0.62), new THREE.MeshStandardMaterial({ alphaMap: map, transparent: true, opacity: 0.8, color: 0x3a2415, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    band.position.set(x, BASE_Y - 0.36, 2.52);
    group.add(band);
  };
  /** Blocks that have come down over the years. */
  const fallen = (spots: [x: number, z: number, size: number][]) => {
    for (const [x, z, size] of spots) {
      const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(size * 1.7, size, size * 1.15), 3), rubble);
      m.position.set(x, 1.05 + size * 0.12, z);
      m.rotation.set(Math.sin(x * 3.1) * 0.24, x * 1.7, Math.sin(x * 5.7) * 0.32);
      group.add(m);
    }
  };

  const halos: THREE.Sprite[] = [];
  /** Warm light around a word, from behind it. */
  const spill = (x: number, y: number, w: number, h: number) => {
    const s = kit.halo(1, 0);
    s.scale.set(w, h, 1);
    s.position.set(x, y, -3);
    halos.push(s);
    group.add(s);
  };

  let gapX: number;
  if (!stacked) {
    // one line across the water, with an opening for the boat before 13.0
    const a = yield* word(LOGO, 14.6, 0);
    const b = yield* word(SITE.edition, 13.4, 7);
    const GAP = 11;
    const left = -(a.width + GAP + b.width) / 2;
    a.at(left, BASE_Y);
    b.at(left + a.width + GAP, BASE_Y);
    plinth(a.width, left + a.width / 2 - 0.3);
    plinth(b.width, left + a.width + GAP + b.width / 2 - 0.3);
    gapX = left + a.width + GAP / 2;
    spill(left + a.width / 2, 8, a.width * 1.55, 44);
    spill(left + a.width + GAP + b.width / 2, 8, b.width * 1.8, 44);
    dune(-1, gapX - GAP / 2 + 0.5);
    dune(1, gapX + GAP / 2 - 0.7);
    fallen([[left - 4.5, 3.4, 1.7], [left - 7.4, 5.6, 1.1], [left + 9, 6.4, 0.9], [left + a.width - 9, 6, 1.3], [-left + 3.8, 2.6, 1.9], [-left + 7, 5.2, 1.2], [-left - 8, 6.6, 1]]);
  } else {
    // LEAD CS on a great lintel, 13.0 standing beneath it
    const a = yield* word(LOGO, 8.8, 0, false);
    const b = yield* word(SITE.edition, 11.6, 7);
    const span = a.width / 2 + 0.7;
    a.at(-a.width / 2, 14.4);
    b.at(-span + 4.4, BASE_Y);
    // two columns with open capitals carry it
    const column = worldUV(new THREE.LatheGeometry([[1.5, 0], [1.5, 0.9], [1.05, 1.15], [1.12, 3.2], [0.9, 12.4], [0.96, 12.6], [0.96, 13], [1.1, 13.3], [1.72, 14.7], [1.72, 14.95], [0.9, 15]].map(([x, y]) => new THREE.Vector2(x, y)), 26), 3.2);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(column, blocks);
      m.position.set(s * span, -2, 0);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    }
    block(span * 2 + 3, 0.85, 3.4, 0, 13, blocks);
    block(span * 2 + 3.7, 0.32, 4, 0, 13.85, blocks);
    plinth(b.width - 1, -span + 4.4 + b.width / 2);
    gapX = (span - 1.5 + (-span + 4.9 + b.width)) / 2;
    spill(0, 12, span * 3.2, 46);
    dune(-1, -span + 5 + b.width);
    dune(1, span - 1.7);
    fallen([[-span - 3.6, 3.2, 1.3], [span + 3.4, 3.6, 1.5]]);
  }
  return { group, gapX, letters, glow, halos, stone: body };
}
