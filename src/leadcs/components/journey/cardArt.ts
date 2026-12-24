import { SITE } from '../../data';

export const CARD_W = 1080;
export const CARD_H = 1920;
/** Long enough for any real name; keeps the lettering readable. */
export const NAME_LIMIT = 80;

const NAME_FONT = 'Cinzel, "Noto Serif Sinhala", "Noto Serif Tamil", "Iskoola Pota", "Nirmala UI", serif';
const SCRIPTS = [
  { test: /[\u0D80-\u0DFF]/, family: 'Noto Serif Sinhala' },
  { test: /[\u0B80-\u0BFF]/, family: 'Noto Serif Tamil' },
];

/** Tidy spacing and drop control characters. Joiners stay: Sinhala needs them for conjunct letters. */
export const cleanName = (raw: string) => raw.normalize('NFC').replace(/\s+/gu, ' ').replace(/\p{Cc}/gu, '').trim();

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
let art: Promise<(HTMLImageElement | null)[]> | null = null;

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

function drawCrown(g: CanvasRenderingContext2D, cx: number, cy: number) {
  g.save();
  g.translate(cx, cy);
  const metal = g.createLinearGradient(-250, 0, 250, 0);
  [['0', '#8a5516'], ['0.25', '#f2bd55'], ['0.5', '#fff0bd'], ['0.75', '#e8a93c'], ['1', '#7c4a12']].forEach(([o, c]) => metal.addColorStop(Number(o), c));
  g.shadowColor = 'rgba(255,170,70,0.75)';
  g.shadowBlur = 60;
  // thirteen points: seven in front, six behind
  const point = (a: number, back: boolean) => {
    const x = Math.sin(a) * 235;
    const base = (back ? -1 : 1) * Math.cos(a) * 30;
    const w = 14 + 26 * Math.abs(Math.cos(a));
    g.fillStyle = back ? '#8f5a1c' : metal;
    g.beginPath();
    g.moveTo(x - w, base);
    g.lineTo(x * 1.09, base - 190);
    g.lineTo(x + w, base);
    g.fill();
    g.beginPath();
    g.arc(x * 1.09, base - 196, 13, 0, 7);
    g.fill();
  };
  for (let i = 0; i < 6; i++) point(((i - 2.5) / 6) * Math.PI, true);
  g.shadowBlur = 0;
  for (let i = 0; i < 7; i++) point(((i - 3) / 7) * Math.PI, false);
  g.fillStyle = metal;
  g.beginPath();
  g.moveTo(-240, -6);
  g.quadraticCurveTo(0, 58, 240, -6);
  g.lineTo(228, 92);
  g.quadraticCurveTo(0, 158, -228, 92);
  g.fill();
  ['#b63b24', '#1c6e8c', '#2f8f6b', '#b63b24', '#1c6e8c'].forEach((c, i) => {
    const x = (i - 2) * 92;
    const y = 74 - (x / 184) ** 2 * 26;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y - 26);
    g.lineTo(x + 18, y);
    g.lineTo(x, y + 26);
    g.lineTo(x - 18, y);
    g.fill();
  });
  g.restore();
}

/** Draws the card. Everything happens on this canvas, in the visitor's browser. */
export async function drawRoyalCard(canvas: HTMLCanvasElement, rawName: string, isCurrent: () => boolean = () => true) {
  const name = cleanName(rawName) || 'Your name';
  art ??= Promise.all([image('/assets/tomb/old_sandstone_02_diff.webp'), image('/assets/tomb/mural_566408.webp')]);
  const [[stone, mural]] = await Promise.all([art, loadFonts(name)]);
  if (!isCurrent()) return; // a newer name is already being drawn

  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#6b3414';
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (stone) for (let y = 0; y < CARD_H; y += 1080) g.drawImage(stone, 0, y, 1080, 1080);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#d9793a';
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (mural) {
    g.globalAlpha = 0.3;
    g.drawImage(mural, 60, 250, 960, 960 / 0.796);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'source-over';
  const dark = g.createRadialGradient(540, 560, 120, 540, 900, 1250);
  dark.addColorStop(0, 'rgba(18,9,4,0.12)');
  dark.addColorStop(0.45, 'rgba(18,9,4,0.72)');
  dark.addColorStop(1, 'rgba(10,5,3,0.95)');
  g.fillStyle = dark;
  g.fillRect(0, 0, CARD_W, CARD_H);

  g.strokeStyle = '#e8b243';
  g.lineWidth = 8;
  g.strokeRect(44, 44, CARD_W - 88, CARD_H - 88);
  g.lineWidth = 2;
  g.strokeRect(62, 62, CARD_W - 124, CARD_H - 124);

  const glow = g.createRadialGradient(540, 500, 20, 540, 500, 460);
  glow.addColorStop(0, 'rgba(255,190,96,0.6)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, CARD_W, 1000);
  drawCrown(g, 540, 520);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(8,4,2,0.9)';
  g.shadowBlur = 18;
  const { lines, lead } = fitName(g, name, 860, 420);
  g.fillStyle = '#fbeccb';
  const middle = 985;
  lines.forEach((l, i) => g.fillText(l, 540, middle + (i - (lines.length - 1) / 2) * lead));

  g.fillStyle = '#f2e6cc';
  g.font = '600 56px Cinzel, serif';
  g.fillText('has entered the kingdom.', 540, 1290);
  g.fillStyle = '#e8b243';
  g.fillRect(420, 1376, 240, 3);
  g.font = '150px "Caesar Dressing", Cinzel, serif';
  g.fillText(`LEAD CS ${SITE.edition}`, 540, 1510);
  g.fillStyle = 'rgba(242,230,204,0.9)';
  g.font = '600 36px Cinzel, serif';
  g.fillText(SITE.tagline, 540, 1650);
  g.fillText(SITE.dates, 540, 1716);
  g.shadowBlur = 0;
}
