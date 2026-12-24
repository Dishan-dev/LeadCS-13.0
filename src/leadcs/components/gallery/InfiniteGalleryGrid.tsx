import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { GalleryPhoto } from '../../content/gallery';
import { prefersReducedMotion } from '../../lib/motion';

const ORIGINAL_SIZE = { w: 1920, h: 1480 };
const LAYOUT_DATA = [
  { x: 70, y: 60, w: 420, h: 280 },
  { x: 560, y: 120, w: 380, h: 255 },
  { x: 1030, y: 50, w: 460, h: 305 },
  { x: 1560, y: 150, w: 290, h: 215 },
  { x: 240, y: 410, w: 500, h: 330 },
  { x: 830, y: 430, w: 270, h: 360 },
  { x: 1190, y: 420, w: 410, h: 275 },
  { x: 60, y: 810, w: 360, h: 245 },
  { x: 490, y: 810, w: 260, h: 350 },
  { x: 840, y: 860, w: 430, h: 285 },
  { x: 1360, y: 780, w: 440, h: 295 },
  { x: 180, y: 1130, w: 400, h: 265 },
  { x: 1140, y: 1170, w: 390, h: 260 },
];

type SourceItem = {
  photo: GalleryPhoto;
  index: number;
  caption: string[];
};

type GridItem = {
  el: HTMLDivElement;
  wrapper: HTMLDivElement;
  img: HTMLImageElement;
  x: number;
  y: number;
  w: number;
  h: number;
  extraX: number;
  extraY: number;
  ease: number;
  index: number;
  tall: boolean;
  box: HTMLDivElement;
  lines: HTMLSpanElement[];
};

/** Photos wait in two queues, so upright ones land in upright frames; each frame takes the next one whenever it comes around. */
class Queue {
  private at = 0;
  constructor(private list: SourceItem[]) {}
  next() {
    return this.list[this.at++ % this.list.length];
  }
}

class InfiniteGrid {
  $container: HTMLElement;
  sources: SourceItem[];
  onSelect: (index: number, el: HTMLElement) => void;
  onInteract?: () => void;
  hasInteracted = false;
  reducedMotion: boolean;
  captureVerticalWheel: boolean;

  scroll = {
    ease: 0.06,
    current: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    last: { x: 0, y: 0 },
    delta: { x: { c: 0, t: 0 }, y: { c: 0, t: 0 } },
  };

  isDragging = false;
  activePointerId: number | null = null;
  movedDist = 0;
  drag = { startX: 0, startY: 0, scrollX: 0, scrollY: 0 };

  mouse = {
    x: { t: 0.5, c: 0.5 },
    y: { t: 0.5, c: 0.5 },
    press: { t: 0, c: 0 },
  };

  items: GridItem[] = [];
  wide: Queue;
  upright: Queue;
  winW = 0;
  winH = 0;
  tileSize = { w: 0, h: 0 };
  observer: IntersectionObserver;
  resizeObserver: ResizeObserver;
  rafId = 0;
  destroyed = false;

  constructor({
    el,
    sources,
    onSelect,
    onInteract,
    captureVerticalWheel,
  }: {
    el: HTMLElement;
    sources: SourceItem[];
    onSelect: (index: number, el: HTMLElement) => void;
    onInteract?: () => void;
    captureVerticalWheel: boolean;
  }) {
    this.$container = el;
    this.sources = sources;
    const isTall = (s: SourceItem) => s.photo.height > s.photo.width;
    const wide = sources.filter((s) => !isTall(s));
    const tall = sources.filter(isTall);
    this.wide = new Queue(wide.length ? wide : sources);
    this.upright = new Queue(tall.length ? tall : sources);
    this.onSelect = onSelect;
    this.onInteract = onInteract;
    this.reducedMotion = prefersReducedMotion();
    this.captureVerticalWheel = captureVerticalWheel;

    this.onResize = this.onResize.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.render = this.render.bind(this);

    this.$container.addEventListener('wheel', this.onWheel, { passive: false });
    this.$container.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('visible', entry.isIntersecting);
        });
      },
      { root: this.$container },
    );

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.$container);

    this.onResize();
    this.render();
    if (!this.reducedMotion) this.intro();
  }

  intro() {
    const introItems = [...this.$container.querySelectorAll<HTMLDivElement>('.item-wrapper')].filter((item) => {
      const rect = item.getBoundingClientRect();
      const box = this.$container.getBoundingClientRect();
      return (
        rect.right > box.left &&
        rect.left < box.right &&
        rect.bottom > box.top &&
        rect.top < box.bottom
      );
    });
    const box = this.$container.getBoundingClientRect();
    introItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const x = box.left + box.width * 0.5 - (rect.left + rect.width * 0.5);
      const y = box.top + box.height * 0.5 - (rect.top + rect.height * 0.5);
      gsap.set(item, { x, y, opacity: 0.4 });
    });
    gsap.to(introItems.reverse(), {
      duration: 1.5,
      ease: 'expo.inOut',
      x: 0,
      y: 0,
      opacity: 1,
      stagger: 0.035,
    });
  }

  onResize() {
    const w = this.$container.clientWidth || window.innerWidth;
    const h = this.$container.clientHeight || window.innerHeight;
    if (w === this.winW && h === this.winH && this.items.length) return;
    this.winW = w;
    this.winH = h;

    // On narrower screens, keep cards large enough to appreciate instead of shrinking them to postage stamps.
    const baseW = Math.max(w, 1080);
    this.tileSize = {
      w: baseW,
      h: baseW * (ORIGINAL_SIZE.h / ORIGINAL_SIZE.w),
    };

    this.$container.innerHTML = '';
    this.observer.disconnect();

    const scaleX = this.tileSize.w / ORIGINAL_SIZE.w;
    const scaleY = this.tileSize.h / ORIGINAL_SIZE.h;

    const baseItems = LAYOUT_DATA.map((d) => {
      return {
        x: d.x * scaleX,
        y: d.y * scaleY,
        w: d.w * scaleX,
        h: d.h * scaleY,
      };
    });

    this.items = [];
    const repsX = [0, this.tileSize.w];
    const repsY = [0, this.tileSize.h];

    baseItems.forEach((base) => {
      repsX.forEach((offsetX) => {
        repsY.forEach((offsetY) => {
          const el = document.createElement('div');
          el.className = 'item';
          el.style.width = `${base.w}px`;

          const wrapper = document.createElement('div');
          wrapper.className = 'item-wrapper';
          el.appendChild(wrapper);

          const itemImage = document.createElement('div');
          itemImage.className = 'item-image shadow-[0_14px_32px_-14px_rgba(30,20,13,0.4)] ring-1 ring-ink/10';
          itemImage.setAttribute('data-cursor', 'view');
          itemImage.style.width = `${base.w}px`;
          itemImage.style.height = `${base.h}px`;
          wrapper.appendChild(itemImage);

          const img = new Image();
          img.loading = 'eager';
          img.decoding = 'async';
          img.draggable = false;
          itemImage.appendChild(img);

          itemImage.addEventListener('click', () => {
            if (this.movedDist < 6) this.onSelect(item.index, itemImage);
          });

          const caption = document.createElement('small');
          caption.className = 'font-nav uppercase tracking-[0.14em] text-ink/80';
          const lines = [0, 1].map((idx) => {
            const mask = document.createElement('span');
            mask.className = 'line-mask';
            mask.style.transitionDelay = `${idx * 0.12}s`;
            const line = document.createElement('span');
            line.className = idx === 0 ? 'line font-semibold text-ink' : 'line text-ink-muted';
            line.style.transitionDelay = `${idx * 0.12}s`;
            mask.appendChild(line);
            caption.appendChild(mask);
            return line;
          });
          wrapper.appendChild(caption);
          this.$container.appendChild(el);
          this.observer.observe(caption);

          const item: GridItem = {
            el,
            wrapper,
            img,
            x: base.x + offsetX,
            y: base.y + offsetY,
            w: base.w,
            h: base.h,
            extraX: 0,
            extraY: 0,
            ease: Math.random() * 0.5 + 0.5,
            index: 0,
            tall: base.h > base.w,
            box: itemImage,
            lines,
          };
          this.hang(item);
          this.items.push(item);
        });
      });
    });

    this.tileSize.w *= 2;
    this.tileSize.h *= 2;

    this.scroll.current.x = this.scroll.target.x = this.scroll.last.x = -w * 0.06;
    this.scroll.current.y = this.scroll.target.y = this.scroll.last.y = -h * 0.05;
  }

  /** Puts the next photo in a frame. Called while the frame is off screen, so nobody sees it change. */
  hang(item: GridItem) {
    const { photo, index, caption } = (item.tall ? this.upright : this.wide).next();
    item.index = index;
    item.box.style.backgroundColor = photo.tone ?? '#d4b483';
    item.img.src = photo.wall ?? photo.src;
    item.img.alt = photo.alt;
    item.lines.forEach((line, i) => (line.textContent = caption[i] ?? ''));
  }

  onWheel(e: WheelEvent) {
    if (!this.captureVerticalWheel && Math.abs(e.deltaX) < Math.abs(e.deltaY) && !e.shiftKey) {
      return;
    }
    e.preventDefault();
    if (!this.hasInteracted && (Math.abs(e.deltaX) > 2 || Math.abs(e.deltaY) > 2)) {
      this.hasInteracted = true;
      this.onInteract?.();
    }
    const factor = 0.45;
    if (e.shiftKey && Math.abs(e.deltaX) === 0) {
      this.scroll.target.x -= e.deltaY * factor;
    } else {
      this.scroll.target.x -= e.deltaX * factor;
      this.scroll.target.y -= e.deltaY * factor;
    }
  }

  onPointerDown(e: PointerEvent) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.isDragging = true;
    this.activePointerId = e.pointerId;
    this.movedDist = 0;
    document.documentElement.classList.add('dragging');
    this.mouse.press.t = 1;
    this.drag.startX = e.clientX;
    this.drag.startY = e.clientY;
    this.drag.scrollX = this.scroll.target.x;
    this.drag.scrollY = this.scroll.target.y;
  }

  onPointerUp(e: PointerEvent) {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.isDragging = false;
    this.activePointerId = null;
    document.documentElement.classList.remove('dragging');
    this.mouse.press.t = 0;
  }

  onPointerMove(e: PointerEvent) {
    const box = this.$container.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      this.mouse.x.t = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
      this.mouse.y.t = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    }

    if (this.isDragging && (this.activePointerId === null || e.pointerId === this.activePointerId)) {
      const dx = e.clientX - this.drag.startX;
      const dy = e.clientY - this.drag.startY;
      this.movedDist = Math.hypot(dx, dy);
      if (!this.hasInteracted && this.movedDist > 4) {
        this.hasInteracted = true;
        this.onInteract?.();
      }
      this.scroll.target.x = this.drag.scrollX + dx;
      this.scroll.target.y = this.drag.scrollY + dy;
    }
  }

  render() {
    if (this.destroyed) return;
    this.scroll.current.x += (this.scroll.target.x - this.scroll.current.x) * this.scroll.ease;
    this.scroll.current.y += (this.scroll.target.y - this.scroll.current.y) * this.scroll.ease;

    this.scroll.delta.x.t = this.scroll.current.x - this.scroll.last.x;
    this.scroll.delta.y.t = this.scroll.current.y - this.scroll.last.y;
    this.scroll.delta.x.c += (this.scroll.delta.x.t - this.scroll.delta.x.c) * 0.04;
    this.scroll.delta.y.c += (this.scroll.delta.y.t - this.scroll.delta.y.c) * 0.04;
    this.mouse.x.c += (this.mouse.x.t - this.mouse.x.c) * 0.04;
    this.mouse.y.c += (this.mouse.y.t - this.mouse.y.c) * 0.04;
    this.mouse.press.c += (this.mouse.press.t - this.mouse.press.c) * 0.04;

    const dirX = this.scroll.current.x > this.scroll.last.x ? 'right' : 'left';
    const dirY = this.scroll.current.y > this.scroll.last.y ? 'down' : 'up';
    const parallax = this.reducedMotion ? 0 : 1;

    this.items.forEach((item) => {
      const newX = parallax * (5 * this.scroll.delta.x.c * item.ease + (this.mouse.x.c - 0.5) * item.w * 0.45);
      const newY = parallax * (5 * this.scroll.delta.y.c * item.ease + (this.mouse.y.c - 0.5) * item.h * 0.45);
      const scrollX = this.scroll.current.x;
      const scrollY = this.scroll.current.y;
      const posX = item.x + scrollX + item.extraX + newX;
      const posY = item.y + scrollY + item.extraY + newY;

      const before = item.extraX + item.extraY * 7;
      if (dirX === 'right' && posX > this.winW) item.extraX -= this.tileSize.w;
      if (dirX === 'left' && posX + item.w < 0) item.extraX += this.tileSize.w;

      if (dirY === 'down' && posY > this.winH) item.extraY -= this.tileSize.h;
      if (dirY === 'up' && posY + item.h < 0) item.extraY += this.tileSize.h;
      if (item.extraX + item.extraY * 7 !== before) this.hang(item);

      const fx = item.x + scrollX + item.extraX + newX;
      const fy = item.y + scrollY + item.extraY + newY;
      item.el.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
      item.img.style.transform = `scale(${1.14 + 0.16 * this.mouse.press.c * item.ease}) translate3d(${-this.mouse.x.c * item.ease * 8 * parallax}%, ${-this.mouse.y.c * item.ease * 8 * parallax}%, 0)`;
    });

    this.scroll.last.x = this.scroll.current.x;
    this.scroll.last.y = this.scroll.current.y;

    this.rafId = requestAnimationFrame(this.render);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    document.documentElement.classList.remove('dragging');
    this.$container.removeEventListener('wheel', this.onWheel);
    this.$container.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.observer.disconnect();
    this.resizeObserver.disconnect();
  }
}

type Props = {
  photos: GalleryPhoto[];
  labelFor: (photo: GalleryPhoto) => string;
  onSelect: (index: number, el: HTMLElement) => void;
  onInteract?: () => void;
  captureVerticalWheel?: boolean;
};

export default function InfiniteGalleryGrid({ photos, labelFor, onSelect, onInteract, captureVerticalWheel = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !photos.length) return;

    const sources: SourceItem[] = photos.map((photo, index) => ({
      photo,
      index,
      caption: [photo.caption ?? labelFor(photo), `${photo.caption ? `${labelFor(photo)} · ` : ''}${photo.edition ?? 'LeadCS 12.0'}`],
    }));

    const grid = new InfiniteGrid({ el, sources, onSelect, onInteract, captureVerticalWheel });
    return () => grid.destroy();
  }, [photos, labelFor, onSelect, onInteract, captureVerticalWheel]);

  return (
    <div
      id="ilg-images"
      ref={containerRef}
      data-cursor="drag"
      className="h-full w-full touch-none select-none overflow-hidden cursor-grab active:cursor-grabbing"
    />
  );
}
