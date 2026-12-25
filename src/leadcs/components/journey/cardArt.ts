import { SITE } from '../../data';

export const CARD_W = 1080;
export const CARD_H = 1920;

const NAME_FONT = 'Cinzel, "Noto Serif Sinhala", "Noto Serif Tamil", "Iskoola Pota", "Nirmala UI", serif';
const SCRIPTS = [
  { test: /[\u0D80-\u0DFF]/, family: 'Noto Serif Sinhala' },
  { test: /[\u0B80-\u0BFF]/, family: 'Noto Serif Tamil' },
];

/** Tidy spacing and drop control characters. Joiners stay: Sinhala needs them for conjunct letters. */
const cleanName = (raw: string) => raw.normalize('NFC').replace(/\s+/gu, ' ').replace(/\p{Cc}/gu, '').trim();

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
const kept = new Map<string, Promise<HTMLImageElement | null>>();
/** Each picture is fetched once, however often the card is drawn. */
const art = (src: string) => {
  if (!kept.has(src)) kept.set(src, image(src));
  return kept.get(src)!;
};

/** Fetches a Sinhala or Tamil typeface only when a name needs one. The name itself is never sent anywhere. */
async function loadFonts(name: string) {
  const wanted = SCRIPTS.filter((s) => s.test.test(name));
  const load = Promise.all([
    document.fonts.load('700 100px Cinzel', 'A'),
    ...wanted.map(async ({ family }) => {
      const id = `font-${family.replace(/\s/g, '-')}`;
      if (!document.getElementById(id)) {
        await new Promise((done) => {
          const link = Object.assign(document.createElement('link'), { id, rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${family.replace(/\s/g, '+')}:wght@700&display=swap` });
          link.onload = link.onerror = done;
          document.head.append(link);
        });
      }
      await document.fonts.load(`700 100px "${family}"`, name);
    }),
  ]);
  // offline or blocked: carry on with the device's own fonts
  await Promise.race([load.catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
}

/** Whole visible letters, so a break never splits a vowel sign from its consonant. */
function letters(word: string) {
  if ('Segmenter' in Intl) return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word), (s) => s.segment);
  return Array.from(word);
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number, breakWords: boolean) {
  const lines: string[] = [];
  let line = '';
  // a line may also break after a hyphen, as in a double-barrelled surname
  for (const word of text.match(/[^\s-]*-|[^\s-]+/g) ?? []) {
    const next = line ? (line.endsWith('-') ? line + word : `${line} ${word}`) : word;
    if (g.measureText(next).width <= max) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    if (breakWords && g.measureText(word).width > max) {
      line = '';
      for (const ch of letters(word)) {
        if (line && g.measureText(line + ch).width > max) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest lettering at which the name fits its space. */
function fitName(g: CanvasRenderingContext2D, name: string, maxW: number, maxH: number) {
  const tall = SCRIPTS.some((s) => s.test.test(name)) ? 1.4 : 1.02;
  for (let size = 190; ; size -= 4) {
    g.font = `800 ${size}px ${NAME_FONT}`;
    const last = size <= 48;
    const lines = wrap(g, name, maxW, last);
    const fits = lines.every((l) => g.measureText(l).width <= maxW) && lines.length * size * tall <= maxH;
    if (fits || last) return { size, lines, lead: size * tall };
  }
}

const sheet = () => {
  const c = Object.assign(document.createElement('canvas'), { width: CARD_W, height: CARD_H });
  return [c, c.getContext('2d')!] as const;
};

/** Letters of thick polished gold, cut from real gold leaf, standing in the light of the fires. */
function goldLetters(g: CanvasRenderingContext2D, lines: { text: string; y: number }[], size: number, leaf: HTMLImageElement | null) {
  const [mask, m] = sheet();
  m.font = `800 ${size}px ${NAME_FONT}`;
  m.textAlign = 'center';
  m.textBaseline = 'middle';
  for (const l of lines) m.fillText(l.text, 540, l.y);
  const tint = (fill: string) => {
    const [c, k] = sheet();
    k.drawImage(mask, 0, 0);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = fill;
    k.fillRect(0, 0, CARD_W, CARD_H);
    return c;
  };
  // the glow of the fire around them, then their thickness
  g.save();
  g.shadowColor = 'rgba(255,140,40,0.75)';
  g.shadowBlur = 60;
  g.drawImage(tint('#5a2606'), 0, 6);
  g.restore();
  const depth = Math.max(5, Math.round(size / 13));
  const side = tint('#7a3f0a');
  for (let i = depth; i > 0; i--) g.drawImage(side, 0, i);
  // the light on their upper edge
  g.drawImage(tint('#fff6d0'), 0, -2);

  const [face, f] = sheet();
  f.drawImage(mask, 0, 0);
  f.globalCompositeOperation = 'source-in';
  if (leaf) {
    f.fillStyle = f.createPattern(leaf, 'repeat')!;
    f.fillRect(0, 0, CARD_W, CARD_H);
  }
  f.globalCompositeOperation = leaf ? 'source-atop' : 'source-in';
  for (const l of lines) {
    const metal = f.createLinearGradient(0, l.y - size * 0.4, 0, l.y + size * 0.4);
    const a = leaf ? 0.86 : 1;
    for (const [at, c] of [[0, `rgba(255,246,204,${a})`], [0.28, `rgba(255,205,84,${a})`], [0.5, `rgba(190,104,16,${a})`], [0.55, `rgba(255,234,158,${a})`], [0.78, `rgba(236,156,40,${a})`], [1, `rgba(122,60,6,${a})`]] as const) metal.addColorStop(at, c);
    f.fillStyle = metal;
    f.fillRect(0, l.y - size * 0.7, CARD_W, size * 1.4);
  }
  g.drawImage(face, 0, 0);

  // a few glints where the light catches a corner
  m.textAlign = 'left';
  g.save();
  g.globalCompositeOperation = 'lighter';
  const glint = (x: number, y: number, r: number) => {
    for (const [w, h] of [[r, r * 0.07], [r * 0.07, r], [r * 0.34, r * 0.34]]) {
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, 'rgba(255,250,226,0.95)');
      light.addColorStop(0.3, 'rgba(255,206,110,0.5)');
      light.addColorStop(1, 'rgba(255,150,40,0)');
      g.save();
      g.translate(x, y);
      g.scale(w, h);
      g.fillStyle = light;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  };
  const [first, end] = [lines[0], lines[lines.length - 1]];
  const half = (text: string) => m.measureText(text).width / 2;
  glint(540 - half(first.text) + size * 0.1, first.y - size * 0.32, size * 0.62);
  glint(540 + half(end.text) - size * 0.12, end.y + size * 0.3, size * 0.5);
  glint(540 + half(first.text) * 0.34, first.y - size * 0.34, size * 0.34);
  g.restore();
}

/** Where the sun stands on the picture, in pixels of the card. */
export const SUN = { x: 540, y: 531, r: 364 };
/** How the visitor's photo lies in the sun: moved by these pixels, enlarged this many times. */
export type Place = { x: number; y: number; zoom: number };

function drawPhoto(g: CanvasRenderingContext2D, photo: ImageBitmap, place: Place) {
  const { x, y, r } = SUN;
  const s = (Math.max((r * 2) / photo.width, (r * 2) / photo.height) + 0.001) * place.zoom;
  const [w, h] = [photo.width * s, photo.height * s];
  // never past its own edge
  const keep = (v: number, over: number) => Math.max(-over, Math.min(over, v));
  const [mx, my] = [keep(place.x, w / 2 - r), keep(place.y, h / 2 - r)];
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.clip();
  g.drawImage(photo, x - w / 2 + mx, y - h / 2 + my, w, h);
  // the warmth of the hall, and the shade of the rim it is set in
  g.globalCompositeOperation = 'soft-light';
  g.fillStyle = 'rgba(255,150,50,0.34)';
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
  const rim = g.createRadialGradient(x, y, r * 0.7, x, y, r);
  rim.addColorStop(0, 'rgba(40,12,2,0)');
  rim.addColorStop(0.8, 'rgba(40,12,2,0.22)');
  rim.addColorStop(1, 'rgba(24,6,0,0.82)');
  g.fillStyle = rim;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}

/**
 * The delegate's card, as tall as a phone's story: the golden queen in front of the sun, or the visitor themselves in it,
 * and their name in gold over the hoard. What matters stays clear of the edges, where apps lay their own buttons.
 */
export async function drawDelegateCard(canvas: HTMLCanvasElement, who: { name: string; photo?: ImageBitmap | null; place?: Place }, isCurrent: () => boolean = () => true) {
  const name = cleanName(who.name);
  const [scene, leaf, logo] = await Promise.all([art(`/assets/card/${who.photo ? 'sun' : 'queen'}.webp`), art('/assets/gold-leaf.webp'), art(SITE.logoLarge), loadFonts(name)]);
  if (!isCurrent()) return;

  if (canvas.width !== CARD_W || canvas.height !== CARD_H) Object.assign(canvas, { width: CARD_W, height: CARD_H });
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#1a0803';
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (scene) g.drawImage(scene, 0, 0, CARD_W, CARD_H);
  if (who.photo) drawPhoto(g, who.photo, who.place ?? { x: 0, y: 0, zoom: 1 });

  const dark = g.createLinearGradient(0, 960, 0, CARD_H);
  for (const [at, a] of [[0, 0], [0.2, 0.52], [0.34, 0.78], [0.5, 0.88], [1, 0.96]]) dark.addColorStop(at, `rgba(12,4,1,${a})`);
  g.fillStyle = dark;
  g.fillRect(0, 960, CARD_W, CARD_H - 960);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const { size, lines, lead } = fitName(g, name, 980, 300);
  goldLetters(g, lines.map((text, i) => ({ text, y: 1240 + (i - (lines.length - 1) / 2) * lead })), size, leaf);

  g.shadowColor = 'rgba(8,2,0,0.95)';
  g.shadowBlur = 18;
  g.fillStyle = '#fff0d2';
  g.font = '700 47px Cinzel, serif';
  g.fillText('has begun the journey to', 540, 1428);
  if (logo) {
    const w = 560;
    const h = (w * SITE.logo.height) / SITE.logo.width;
    g.shadowColor = 'rgba(255,140,40,0.55)';
    g.shadowBlur = 34;
    g.drawImage(logo, 540 - w / 2, 1470, w, h);
  }
  g.shadowColor = 'rgba(8,2,0,0.95)';
  g.shadowBlur = 14;
  g.fillStyle = '#ffd98a';
  g.font = '700 44px Cinzel, serif';
  g.fillText('13 & 14 February 2027', 540, 1712);
  // where to follow, once the site has a short address of its own
  const { host } = location;
  if (!/^(localhost|[\d.]+)(:|$)/.test(host) && host.length <= 26) {
    g.fillStyle = '#fff0d2';
    g.font = '700 38px Cairo, system-ui, sans-serif';
    g.fillText(`${host}/register`, 540, 1776);
  }
  g.shadowBlur = 0;

  // a fine gold line round it all
  g.strokeStyle = 'rgba(255,206,110,0.75)';
  g.lineWidth = 3;
  g.strokeRect(24, 24, CARD_W - 48, CARD_H - 48);
}
