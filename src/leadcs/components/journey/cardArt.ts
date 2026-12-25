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
let art: Promise<(HTMLImageElement | null)[]> | null = null;
/** The sandstone and the winged Maat, fetched once. */
const cardImages = () => (art ??= Promise.all([image('/assets/tomb/old_sandstone_02_diff.webp'), image('/assets/tomb/mural_566408.webp')]));

/** Fetches a Sinhala or Tamil typeface only when a name needs one. The name itself is never sent anywhere. */
async function loadFonts(name: string) {
  const wanted = SCRIPTS.filter((s) => s.test.test(name));
  const load = Promise.all([
    document.fonts.load('700 100px Cinzel', 'A'),
    document.fonts.load('100px "Caesar Dressing"', 'A'),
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
  const tall = SCRIPTS.some((s) => s.test.test(name)) ? 1.45 : 1.14;
  for (let size = 136; ; size -= 4) {
    g.font = `700 ${size}px ${NAME_FONT}`;
    const last = size <= 48;
    const lines = wrap(g, name, maxW, last);
    const fits = lines.every((l) => g.measureText(l).width <= maxW) && lines.length * size * tall <= maxH;
    if (fits || last) return { size, lines, lead: size * tall };
  }
}

/** The crown at the end of the walk: the sun between golden horns, two plumes, a ring of cobras. */
function drawCrown(g: CanvasRenderingContext2D, cx: number, cy: number) {
  const metal = (x0: number, x1: number) => {
    const m = g.createLinearGradient(x0, 0, x1, 0);
    ['#8a5516', '#f2bd55', '#fff0bd', '#e8a93c', '#7c4a12'].forEach((c, i) => m.addColorStop(i / 4, c));
    return m;
  };
  g.save();
  g.translate(cx, cy);
  g.shadowColor = 'rgba(255,170,70,0.75)';
  g.shadowBlur = 50;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    // a plume with its rib and barbs
    g.fillStyle = metal(0, 112);
    g.beginPath();
    g.moveTo(16, 60);
    g.bezierCurveTo(2, -90, 2, -210, 8, -270);
    g.quadraticCurveTo(20, -330, 62, -334);
    g.quadraticCurveTo(110, -326, 114, -260);
    g.bezierCurveTo(118, -180, 108, -60, 92, 60);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(90,46,12,0.75)';
    g.lineWidth = 3;
    for (let y = -286; y < 40; y += 15) {
      g.beginPath();
      g.moveTo(16, y - 18);
      g.lineTo(59, y + 8);
      g.lineTo(104, y - 18);
      g.stroke();
    }
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(59, -320);
    g.lineTo(56, 60);
    g.stroke();
    // a horn
    g.fillStyle = metal(20, 190);
    g.beginPath();
    g.moveTo(0, 116);
    g.bezierCurveTo(110, 110, 176, 40, 168, -56);
    g.bezierCurveTo(164, -106, 142, -140, 122, -164);
    g.bezierCurveTo(132, -120, 140, -90, 138, -48);
    g.bezierCurveTo(134, 30, 80, 78, 0, 84);
    g.fill();
    g.restore();
    g.shadowBlur = 50;
  }
  // the sun
  const sun = g.createRadialGradient(-34, -62, 8, 0, -20, 118);
  [['0', '#ffb27a'], ['0.35', '#d9481c'], ['1', '#7d1a08']].forEach(([o, c]) => sun.addColorStop(Number(o), c));
  g.fillStyle = sun;
  g.beginPath();
  g.arc(0, -20, 108, 0, 7);
  g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = metal(-108, 108);
  g.lineWidth = 12;
  g.stroke();
  // the cobras that stand on the band
  for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
    const x = Math.sin(i * 0.46) * 132;
    const w = 7 + 13 * Math.cos(i * 0.46);
    const y = 134 + Math.cos(i * 0.46) * 16;
    g.fillStyle = metal(x - w, x + w);
    g.beginPath();
    g.moveTo(x - w * 0.3, y);
    g.bezierCurveTo(x - w * 0.4, y - 20, x - w * 1.1, y - 26, x - w, y - 46);
    g.quadraticCurveTo(x, y - 84, x + w, y - 46);
    g.bezierCurveTo(x + w * 1.1, y - 26, x + w * 0.4, y - 20, x + w * 0.3, y);
    g.fill();
    g.fillStyle = '#a8290e';
    g.beginPath();
    g.ellipse(x, y - 76, w * 0.55, 10, 0, 0, 7);
    g.fill();
  }
  // the band with its inlay
  g.fillStyle = metal(-142, 142);
  g.beginPath();
  g.moveTo(-142, 128);
  g.quadraticCurveTo(0, 168, 142, 128);
  g.lineTo(136, 192);
  g.quadraticCurveTo(0, 234, -136, 192);
  g.fill();
  for (let i = -5; i <= 5; i++) {
    const x = Math.sin(i * 0.27) * 132;
    g.fillStyle = ['#9c2410', '#2a8f8a', '#173f7a'][(i + 6) % 3];
    g.fillRect(x - 8, 164 - (x / 142) ** 2 * 20, 16, 34);
  }
  g.restore();
}

/** The crown cut into sandstone: its shape in the colour of the stone. */
function carvedCrown() {
  const make = () => Object.assign(document.createElement('canvas'), { width: 420, height: 620 });
  const shape = make();
  const s = shape.getContext('2d')!;
  drawCrown(s, 210, 360);
  const grey = make();
  const g = grey.getContext('2d')!;
  g.drawImage(shape, 0, 0);
  g.globalCompositeOperation = 'color';
  g.fillStyle = '#a2673a';
  g.fillRect(0, 0, 420, 620);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(shape, 0, 0);
  return grey;
}

/** The delegate's card. Theirs from the moment they register. */
export async function drawDelegateCard(canvas: HTMLCanvasElement, who: { name: string; number: string }, isCurrent: () => boolean = () => true) {
  const name = cleanName(who.name);
  const [[stone, mural]] = await Promise.all([cardImages(), loadFonts(name)]);
  if (!isCurrent()) return;

  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#c08a58';
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (stone) for (let y = 0; y < CARD_H; y += 1080) g.drawImage(stone, 0, y, 1080, 1080);
  // lit from the top, as a slab standing by a doorway
  const light = g.createRadialGradient(540, 420, 80, 540, 760, 1350);
  light.addColorStop(0, 'rgba(255,226,170,0.62)');
  light.addColorStop(0.5, 'rgba(226,160,98,0.22)');
  light.addColorStop(1, 'rgba(58,24,10,0.62)');
  g.fillStyle = light;
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (mural) {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.2;
    g.drawImage(mural, 60, 200, 960, 960 / 0.796);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // cut lines: dark, with the light caught on their lower edge
  const frame = (inset: number, width: number) => {
    g.lineWidth = width;
    g.strokeStyle = 'rgba(255,228,178,0.6)';
    g.strokeRect(inset + 2, inset + 3, CARD_W - inset * 2, CARD_H - inset * 2);
    g.strokeStyle = 'rgba(62,26,10,0.85)';
    g.strokeRect(inset, inset, CARD_W - inset * 2, CARD_H - inset * 2);
  };
  frame(44, 9);
  frame(66, 3);

  const crown = carvedCrown();
  g.globalAlpha = 0.5;
  g.globalCompositeOperation = 'screen';
  g.drawImage(crown, 333, 125);
  g.globalAlpha = 0.95;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(crown, 330, 120);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const carve = (text: string, y: number, small = false, ink = '#3a180a') => {
    g.fillStyle = `rgba(255,232,188,${small ? 0.4 : 0.75})`;
    g.fillText(text, small ? 541 : 542, y + (small ? 1.5 : 3));
    g.fillStyle = ink;
    g.fillText(text, 540, y);
  };
  const { lines, lead } = fitName(g, name, 860, 400);
  lines.forEach((l, i) => carve(l, 985 + (i - (lines.length - 1) / 2) * lead));
  g.font = '600 50px Cinzel, serif';
  carve('has begun the journey', 1262, true);
  g.fillStyle = 'rgba(62,26,10,0.8)';
  g.fillRect(420, 1338, 240, 4);
  g.font = '150px "Caesar Dressing", Cinzel, serif';
  carve(`LEAD CS ${SITE.edition}`, 1462);
  g.font = '700 64px Cinzel, serif';
  carve(who.number, 1624);
  g.font = '700 44px Cinzel, serif';
  carve('Registered delegate', 1702, true, '#5c200c');
  g.font = '700 38px Cinzel, serif';
  carve('13 & 14 February 2027', 1778, true);
}
