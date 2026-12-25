/* Lays a name in gold into the black stone of the registration page, by the light the stone was made in: the sun over its right shoulder. */

export type Stone = { src: string; w: number; h: number; box: { x: number; y: number; w: number; h: number; size: number } };
/** The two stones: the tall tablet beside the questions, and the lintel a phone has room for. `box`: where the name goes. */
export const TABLET: Stone = { src: '/assets/register/tablet.webp', w: 840, h: 1400, box: { x: 420, y: 725, w: 500, h: 600, size: 124 } };
export const LINTEL: Stone = { src: '/assets/register/lintel.webp', w: 860, h: 370, box: { x: 430, y: 189, w: 690, h: 236, size: 118 } };

const FONT = 'Cinzel, "Noto Serif Sinhala", "Noto Serif Tamil", "Iskoola Pota", "Nirmala UI", serif';
/** Tidy spacing and drop control characters. Joiners stay: Sinhala needs them for conjunct letters. */
const clean = (raw: string) => raw.normalize('NFC').replace(/\s+/gu, ' ').replace(/\p{Cc}/gu, '').trim();

const sheet = (w: number, h: number) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  return [c, c.getContext('2d')!] as const;
};

/** The largest lettering at which the name fits its place, and its lines. */
function fit(g: CanvasRenderingContext2D, name: string, { w, h, size: most }: Stone['box']) {
  const tall = /[\u0B80-\u0DFF]/.test(name) ? 1.4 : 1.1;
  for (let size = most; ; size -= 4) {
    g.font = `800 ${size}px ${FONT}`;
    const lines: string[] = [];
    // a line may also break after a hyphen, as in a double-barrelled surname
    for (const word of name.match(/[^\s-]*-|[^\s-]+/g) ?? [name]) {
      const line = lines[lines.length - 1] ?? '';
      const longer = !line || line.endsWith('-') ? line + word : `${line} ${word}`;
      if (lines.length && g.measureText(longer).width <= w) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    // a word too long for the smallest letters is squeezed when it is drawn
    if (size <= 40 || (lines.length * size * tall <= h && lines.every((l) => g.measureText(l).width <= w))) return { size, lines, lead: size * tall };
  }
}

const leaf = new Image();

/**
 * Draws only the letters; the stone is a picture beneath the canvas.
 * Returns where the last letter ends, as a share of the stone.
 */
export async function carve(canvas: HTMLCanvasElement, raw: string, { w, h, box }: Stone, isCurrent: () => boolean) {
  if (!leaf.src) leaf.src = '/assets/gold-leaf.webp';
  await Promise.race([Promise.all([document.fonts.load('800 100px Cinzel', 'A'), leaf.decode()]).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
  if (!isCurrent()) return null;
  const name = clean(raw);
  const [k, c] = [canvas.width / w, canvas.getContext('2d')!];
  const [mask, m] = sheet(canvas.width, canvas.height);
  m.scale(k, k);
  const { size, lines, lead } = fit(m, name || 'Your name', box);
  m.textAlign = 'center';
  m.textBaseline = 'middle';
  const lineAt = (i: number) => box.y + (i - (lines.length - 1) / 2) * lead;
  lines.forEach((l, i) => m.fillText(l, box.x, lineAt(i), box.w));
  const last = Math.min(box.w, m.measureText(lines[lines.length - 1]).width);
  const end = { x: (box.x + last / 2) / w, y: (box.y + ((lines.length - 1) / 2) * lead) / h };

  /** The letters filled with something. */
  const filled = (paint: (g: CanvasRenderingContext2D) => void) => {
    const [out, g] = sheet(canvas.width, canvas.height);
    paint(g);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    return out;
  };
  const [top, foot] = [(box.y - (lines.length * lead) / 2) * k, (box.y + (lines.length * lead) / 2) * k];
  /** Shade that falls into the letters from their upper right edges. */
  const [rest, r] = sheet(canvas.width, canvas.height);
  r.fillRect(0, 0, canvas.width, canvas.height);
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(mask, 0, 0);
  const deep = size * k * 0.045;
  const shade = (color: string, by: number, blur: number) =>
    filled((g) => {
      g.shadowColor = color;
      g.shadowBlur = blur;
      // the stone round the letters is drawn far outside, so that only its shadow is seen
      g.shadowOffsetX = canvas.width * 2 - by;
      g.shadowOffsetY = by * 1.3;
      g.drawImage(rest, -canvas.width * 2, 0);
    });

  c.clearRect(0, 0, canvas.width, canvas.height);
  c.globalAlpha = name ? 1 : 0.34;
  c.save();
  // the dark edge of the cut, and the glow of the gold on the stone
  c.scale(k, k);
  Object.assign(c, { font: m.font, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: size * 0.1, strokeStyle: '#2a0e03', shadowColor: 'rgba(255,150,40,0.95)', shadowBlur: 46 * k });
  lines.forEach((l, i) => c.strokeText(l, box.x, lineAt(i), box.w));
  c.restore();
  c.drawImage(
    filled((g) => {
      if (leaf.naturalWidth) {
        g.fillStyle = g.createPattern(leaf, 'repeat')!;
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
      const metal = g.createLinearGradient(0, top, 0, foot);
      for (const [at, color] of [[0, '#ffeaa0'], [0.3, '#ffc338'], [0.5, '#ea9a1e'], [0.56, '#ffe184'], [0.8, '#f8b02a'], [1, '#c06f0e']] as const) metal.addColorStop(at, color);
      g.globalAlpha = leaf.naturalWidth ? 0.8 : 1;
      g.fillStyle = metal;
      g.fillRect(0, 0, canvas.width, canvas.height);
    }),
    0,
    0,
  );
  c.drawImage(shade('rgba(110,46,4,0.5)', deep * 0.35, deep * 0.45), 0, 0);
  return end;
}
