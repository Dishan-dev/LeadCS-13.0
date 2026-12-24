import * as THREE from 'three';
import type { Partner } from '../../data';

const W = 512;
const H = 640;

/** Cuts a flat shape into stone: a shadow on the upper edge, light on the lower one, worn gold inside. */
function carve(g: CanvasRenderingContext2D, draw: (g: CanvasRenderingContext2D) => void) {
  const layer = (color: string, dx: number, dy: number) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const l = c.getContext('2d')!;
    draw(l);
    l.globalCompositeOperation = 'source-in';
    l.fillStyle = color;
    l.fillRect(0, 0, W, H);
    g.drawImage(c, dx, dy);
  };
  layer('rgba(255,226,170,0.75)', 4, 5);
  layer('rgba(20,8,2,0.95)', -4, -5);
  layer('#e0a848', 0, 0);
}

/**
 * The carved face of a partner's column. Logos are used as a silhouette, so they need a transparent background.
 * Without a logo the partner's name is carved; without a partner, a clearly marked placeholder.
 */
export function carvedPartner(partner: Partner | null, index: number) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;

  const frame = (l: CanvasRenderingContext2D, dashed: boolean) => {
    l.lineWidth = 9;
    l.setLineDash(dashed ? [26, 18] : []);
    l.beginPath();
    l.roundRect(36, 40, W - 72, H - 110, 150);
    l.stroke();
    l.setLineDash([]);
    l.fillRect(110, H - 58, W - 220, 10);
  };
  const words = (l: CanvasRenderingContext2D, text: string, y: number, size: number) => {
    l.textAlign = 'center';
    l.textBaseline = 'middle';
    do l.font = `700 ${size}px Cinzel, "Noto Serif Sinhala", "Noto Serif Tamil", serif`;
    while (l.measureText(text).width > W - 130 && (size -= 3) > 16);
    l.fillText(text, W / 2, y);
  };
  const paint = (logo?: HTMLImageElement) => {
    g.clearRect(0, 0, W, H);
    carve(g, (l) => {
      frame(l, !partner);
      if (logo) {
        const k = Math.min((W - 150) / logo.width, 300 / logo.height);
        l.drawImage(logo, (W - logo.width * k) / 2, 295 - (logo.height * k) / 2, logo.width * k, logo.height * k);
      } else if (partner) words(l, partner.name, 295, 64);
      else {
        words(l, 'PARTNER', 235, 62);
        words(l, String(index + 1).padStart(2, '0'), 312, 78);
        words(l, 'LOGO TO COME', 390, 34);
      }
    });
    t.needsUpdate = true;
  };
  paint();
  if (partner?.logo) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = partner.logo;
  }
  return t;
}
