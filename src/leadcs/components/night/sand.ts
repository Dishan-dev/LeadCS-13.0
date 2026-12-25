import { clamp01 } from '../world/can';

/* Drifted sand over a carved answer. It is brushed away from the point that was pressed, and drifts back when closed. */

const SECONDS = 1.15;
type Blob = { x: number; y: number; r: number; delay: number; turn: number };
type Grain = { x: number; y: number; vx: number; vy: number; size: number; born: number; life: number; shade: number };

let tile: HTMLCanvasElement | null = null;
/** Wind-rippled sand, drawn once and shared by all tablets. */
function sandTile() {
  if (tile) return tile;
  const S = 384;
  tile = document.createElement('canvas');
  tile.width = tile.height = S;
  const k = tile.getContext('2d')!;
  const img = k.createImageData(S, S);
  const T = (Math.PI * 2) / S;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // everything repeats over the tile, so there is no seam
      const bend = Math.sin(x * T * 2 + 1) * 1.5 + Math.sin(x * T * 5 + y * T * 2) * 0.55;
      const ripple = Math.sin(y * T * 25 + bend * 2.6);
      const lit = 0.88 + 0.065 * ripple + 0.03 * Math.sin(y * T * 50 + bend * 5.2 + 1) + (Math.random() - 0.5) * 0.17 + (Math.random() < 0.015 ? 0.22 : 0);
      const i = (y * S + x) * 4;
      img.data[i] = 226 * lit;
      img.data[i + 1] = 158 * lit;
      img.data[i + 2] = 92 * lit;
      img.data[i + 3] = 255;
    }
  }
  k.putImageData(img, 0, 0);
  return tile;
}

let brush: HTMLCanvasElement | null = null;
/** One stroke of a dry brush: soft, with bristle marks. */
function brushMark() {
  if (brush) return brush;
  brush = document.createElement('canvas');
  brush.width = brush.height = 128;
  const k = brush.getContext('2d')!;
  const g = k.createRadialGradient(64, 64, 30, 64, 64, 62);
  g.addColorStop(0, '#000');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  k.fillStyle = g;
  k.fillRect(0, 0, 128, 128);
  k.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) {
    k.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`;
    k.fillRect(0, Math.random() * 128, 128, 1 + Math.random() * 1.6);
  }
  return brush;
}

export class Sand {
  private k: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private blobs: Blob[] = [];
  private grains: Grain[] = [];
  /** 0 covered, 1 brushed clean. */
  private p = 0;
  private goal = 0;
  private raf = 0;
  private last = 0;
  private watcher: ResizeObserver;
  /** The untouched sand, drawn once: its soft shadow is too slow to draw again for every frame of the brushing. */
  private cover = document.createElement('canvas');

  constructor(private canvas: HTMLCanvasElement, private hint: string, private seed: number) {
    this.k = canvas.getContext('2d')!;
    this.watcher = new ResizeObserver(() => this.resize());
    this.watcher.observe(canvas);
    void document.fonts.ready.then(() => (this.heap(), this.draw(0)));
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * dpr));
    this.k.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.heap();
    this.plan(this.w * 0.5, this.h * 0.5);
    this.draw(0);
  }

  /** Where the brush goes, spreading out from (x, y). */
  private plan(x: number, y: number) {
    const step = 40;
    const far = Math.hypot(Math.max(x, this.w - x), Math.max(y, this.h - y)) || 1;
    this.blobs = [];
    for (let gy = -step / 2; gy < this.h + step; gy += step) {
      for (let gx = -step / 2; gx < this.w + step; gx += step) {
        const bx = gx + (Math.random() - 0.5) * 18;
        const by = gy + (Math.random() - 0.5) * 18;
        this.blobs.push({ x: bx, y: by, r: 62 + Math.random() * 26, delay: (Math.hypot(bx - x, by - y) / far) * 0.52 + Math.random() * 0.07, turn: (Math.random() - 0.5) * 0.8 });
      }
    }
  }

  /** @param at where it was pressed, in px from the top left of the canvas */
  set(open: boolean, at?: { x: number; y: number }) {
    if (this.goal === (open ? 1 : 0)) return;
    this.goal = open ? 1 : 0;
    const x = Math.min(this.w, Math.max(0, at?.x ?? this.w * 0.2));
    const y = Math.min(this.h, Math.max(0, at?.y ?? this.h * 0.4));
    if (this.p === 0 || this.p === 1) this.plan(x, y);
    if (open) {
      const n = Math.min(240, Math.round((this.w * this.h) / 260));
      this.grains = Array.from({ length: n }, () => {
        const b = this.blobs[Math.floor(Math.random() * this.blobs.length)];
        const out = Math.atan2(b.y - y, b.x - x) + (Math.random() - 0.5);
        const speed = 40 + Math.random() * 190;
        return { x: b.x, y: b.y, vx: Math.cos(out) * speed + 40, vy: Math.sin(out) * speed - 40, size: 0.8 + Math.random() * 1.9, born: b.delay * SECONDS + 0.05, life: 0.45 + Math.random() * 0.6, shade: Math.random() };
      });
    } else this.grains = [];
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.step);
    }
  }

  private age = 0;
  private step = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.p = this.goal ? Math.min(1, this.p + dt / SECONDS) : Math.max(0, this.p - dt / SECONDS);
    this.age = this.goal ? this.age + dt : 0;
    this.draw(dt);
    this.raf = this.p !== this.goal || this.grains.length ? requestAnimationFrame(this.step) : 0;
  };

  private heap() {
    const { cover, canvas, w, h } = this;
    if (!w || !h) return;
    cover.width = canvas.width;
    cover.height = canvas.height;
    const k = cover.getContext('2d')!;
    k.setTransform(this.k.getTransform());
    // the drift, a little uneven along its edges
    const edge = (t: number, n: number) => 5 + 3 * Math.sin(t * 0.031 + this.seed * n) + 2 * Math.sin(t * 0.083 + this.seed * 2.1 * n);
    k.beginPath();
    for (let x = 0; x <= w; x += 6) k.lineTo(x, edge(x, 1));
    for (let y = 0; y <= h; y += 6) k.lineTo(w - edge(y, 2), y);
    for (let x = w; x >= 0; x -= 6) k.lineTo(x, h - edge(x, 3));
    for (let y = h; y >= 0; y -= 6) k.lineTo(edge(y, 4), y);
    k.closePath();
    k.save();
    k.translate(-this.seed * 53, -this.seed * 31);
    k.fillStyle = k.createPattern(sandTile(), 'repeat')!;
    k.shadowColor = 'rgba(56,18,6,0.65)';
    k.shadowBlur = 5;
    k.shadowOffsetY = 3;
    k.fill();
    k.restore();
    // heaped a little towards the bottom, as the wind left it
    const g = k.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, 'rgba(255,214,150,0.22)');
    g.addColorStop(0.55, 'rgba(120,52,18,0)');
    g.addColorStop(1, 'rgba(96,36,14,0.42)');
    k.globalCompositeOperation = 'source-atop';
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
    // written in the sand with a finger
    // it grows with the other words on a very large screen
    const size = Math.max(18, parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.15);
    k.font = `700 ${size.toFixed(1)}px ${getComputedStyle(this.canvas).fontFamily}`;
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillStyle = 'rgba(255,226,176,0.45)';
    k.fillText(this.hint, w / 2, h / 2 + 1);
    k.fillStyle = '#421605';
    k.fillText(this.hint, w / 2, h / 2);
  }

  private draw(dt: number) {
    const { k, w, h, p } = this;
    if (!w || !h) return;
    k.clearRect(0, 0, w, h);
    if (p < 1) {
      k.drawImage(this.cover, 0, 0, w, h);
      k.globalCompositeOperation = 'destination-out';
      const mark = brushMark();
      for (const b of this.blobs) {
        const s = clamp01((p - b.delay) / 0.4);
        if (!s) continue;
        const r = b.r * (1 - (1 - s) ** 2);
        k.save();
        k.translate(b.x, b.y);
        k.rotate(b.turn);
        k.drawImage(mark, -r, -r, r * 2, r * 2);
        k.restore();
      }
      k.globalCompositeOperation = 'source-over';
    }
    this.grains = this.grains.filter((g) => this.age < g.born + g.life);
    for (const g of this.grains) {
      const t = this.age - g.born;
      if (t < 0) continue;
      g.vy += 420 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      k.fillStyle = `rgba(${214 + g.shade * 40},${142 + g.shade * 50},${78 + g.shade * 44},${(1 - t / g.life).toFixed(2)})`;
      k.fillRect(g.x, g.y, g.size, g.size);
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.watcher.disconnect();
  }
}
