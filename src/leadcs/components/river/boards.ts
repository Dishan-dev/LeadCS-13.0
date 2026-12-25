import * as THREE from 'three';
import { HIGHLIGHTS, SITE } from '../../data';
import { live, type Kit, type Models } from '../world/kit';
import { advance, letterBody, letterFace, letterStone } from './letters';

/* What stands on the boards of the two kiosks by the river, in the glowing stone of the title:
   the time left until check-in, running, and what is waiting at the conference. */

/** Lower edge and middle of the board's face. */
const FOOT = 1.2;
const FACE = { body: 2.68, face: 2.84 };
const WIDE = 5.7;

export type Board = { update: (time: number) => void };
type Parts = { kit: Kit; ridges: Models; relief: THREE.Texture | null };

export const timeLeft = (now = Date.now()) => {
  const s = Math.max(0, Math.floor((Date.parse(SITE.starts) - now) / 1000));
  return { over: s <= 0, days: Math.floor(s / 86400), clock: [s % 86400 / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join('') };
};

const stoneFor = ({ kit, relief }: Parts) => {
  const words = letterStone(kit, relief);
  words.glow.value = 0.6;
  words.worn.emissiveIntensity = 0.42;
  return words;
};

/** A line of letters in the middle of the board. Returns the height it takes. */
function line(parent: THREE.Object3D, p: Parts, text: string, y: number, max: number, body: THREE.Material, face: THREE.Material) {
  const size = Math.min(max, WIDE / advance(text));
  let x = (-advance(text) * size) / 2;
  parent.add(new THREE.Mesh(letterBody(text, size, 0.12, x, FACE.body).translate(0, y, 0), body));
  for (const ch of text) {
    if (ch !== ' ') parent.add(new THREE.Mesh(letterFace(p.ridges, ch, size, x, FACE.face, 0.8).translate(0, y, 0), face));
    x += advance(ch) * size;
  }
  return size * 0.7;
}

/** Numbers that turn over like stones when they change. */
function numbers(parent: THREE.Object3D, p: Parts, text: string, y: number, size: number, body: THREE.Material, face: THREE.Material, colons = false) {
  // cut when it is first needed, so that nobody waits for numbers that are not shown yet
  const cut = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>();
  const digit = (ch: string) => {
    let d = cut.get(ch);
    if (!d) {
      const x = (-advance(ch) * size) / 2;
      d = [letterBody(ch, size, 0.12, x, 0).translate(0, -size * 0.35, 0), letterFace(p.ridges, ch, size, x, FACE.face - FACE.body, 0.8).translate(0, -size * 0.35, 0)];
      cut.set(ch, d);
    }
    return d;
  };
  const slot = Math.max(...[...'0123456789'].map(advance)) * size * 1.04;
  const gap = colons ? advance(':') * size * 1.1 : 0;
  const pairs = colons ? Math.ceil(text.length / 2) - 1 : 0;
  let x = -(slot * text.length + gap * pairs) / 2;
  const slots = [...text].map((ch, i) => {
    if (colons && i && i % 2 === 0) {
      const cx = x + (gap - advance(':') * size) / 2;
      parent.add(new THREE.Mesh(letterBody(':', size, 0.12, cx, FACE.body).translate(0, y, 0), body), new THREE.Mesh(letterFace(p.ridges, ':', size, cx, FACE.face, 0.8).translate(0, y, 0), face));
      x += gap;
    }
    const g = new THREE.Group();
    g.position.set(x + slot / 2, y + size * 0.35, FACE.body);
    const [b, f] = [new THREE.Mesh(digit(ch)[0], body), new THREE.Mesh(digit(ch)[1], face)];
    // each number keeps its own two pieces, which are swapped when it changes
    b.userData.keep = f.userData.keep = true;
    g.add(b, f);
    parent.add(g);
    x += slot;
    return { g, b, f, ch, since: -9 };
  });
  return (now: string, time: number) => {
    slots.forEach((s, i) => {
      const ch = now[i] ?? '0';
      if (ch !== s.ch) Object.assign(s, { ch, since: time });
      // away over the top, then up again from below as the next number
      const k = Math.min(1, (time - s.since) / 0.42);
      const next = k >= 0.5 || k < 0;
      if (next && s.b.geometry !== digit(s.ch)[0]) [s.b.geometry, s.f.geometry] = digit(s.ch);
      s.g.rotation.x = k >= 1 ? 0 : k < 0.5 ? -k * Math.PI : (1 - k) * Math.PI;
    });
  };
}

/** "50 days to go", and the clock under it. */
export function countdown(parent: THREE.Object3D, p: Parts): Board {
  const { body, worn } = stoneFor(p);
  const g = live(new THREE.Group());
  parent.add(g);
  const left = timeLeft();
  if (left.over) {
    const h = line(g, p, 'BEGUN', FOOT + 0.7, 1.7, body, worn);
    line(g, p, 'IT HAS', FOOT + 1.2 + h, 1.7, body, worn);
    return { update: () => {} };
  }
  const clock = numbers(g, p, left.clock, FOOT + 0.42, 1.02, body, worn, true);
  const h = line(g, p, left.days === 1 ? 'DAY TO GO' : 'DAYS TO GO', FOOT + 1.5, 0.86, body, worn);
  const days = numbers(g, p, String(left.days), FOOT + 1.86 + h, 2.45, body, worn);
  const width = String(left.days).length;
  return {
    update(time) {
      const now = timeLeft();
      clock(now.clock, time);
      days(String(now.days).padStart(width, '0'), time);
    },
  };
}

/** What is waiting, one line after another catching the light. */
export function highlights(parent: THREE.Object3D, p: Parts): Board {
  const { body, worn } = stoneFor(p);
  const g = live(new THREE.Group());
  parent.add(g);
  const row = 4.5 / HIGHLIGHTS.length;
  const faces = HIGHLIGHTS.map((text, i) => {
    const face = worn.clone();
    const size = Math.min(1.2, WIDE / advance(text.toUpperCase()));
    line(g, p, text.toUpperCase(), FOOT + 4.5 - (i + 0.5) * row - size * 0.35 + (1 - i) * -0.12, 1.2, body, face);
    return face;
  });
  return {
    update(time) {
      faces.forEach((f, i) => (f.emissiveIntensity = 0.34 + 0.6 * Math.max(0, Math.sin(time * 1.15 - i * 1.25)) ** 3));
    },
  };
}
