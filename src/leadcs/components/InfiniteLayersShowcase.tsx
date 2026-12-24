import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X } from 'lucide-react';
import type { Photo } from '../data';

const ORIGINAL_SIZE = { w: 1522, h: 1238 };
const LAYOUT_DATA = [
  { x: 71, y: 58, w: 400, h: 270 },
  { x: 211, y: 255, w: 540, h: 360 },
  { x: 631, y: 158, w: 400, h: 270 },
  { x: 1191, y: 245, w: 260, h: 195 },
  { x: 351, y: 687, w: 260, h: 290 },
  { x: 751, y: 824, w: 205, h: 154 },
  { x: 911, y: 540, w: 260, h: 350 },
  { x: 1051, y: 803, w: 400, h: 300 },
  { x: 71, y: 922, w: 350, h: 260 },
];

type SourceItem = {
  photo: Photo;
  src: string;
  caption: string[];
};

type GridItem = {
  el: HTMLDivElement;
  container: HTMLDivElement;
  wrapper: HTMLDivElement;
  img: HTMLImageElement;
  x: number;
  y: number;
  w: number;
  h: number;
  extraX: number;
  extraY: number;
  rect: DOMRect;
  ease: number;
};

/**
 * Direct TypeScript port of jorgecapillo/infinite-layers-grid (src/js/components/infinite-grid.js).
 */
class InfiniteGrid {
  $container: HTMLElement;
  sources: SourceItem[];
  data: typeof LAYOUT_DATA;
  originalSize: typeof ORIGINAL_SIZE;
  onSelectPhoto: (photo: Photo) => void;

  scroll = {
    ease: 0.06,
    current: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    last: { x: 0, y: 0 },
    delta: { x: { c: 0, t: 0 }, y: { c: 0, t: 0 } },
  };

  isDragging = false;
  movedDist = 0;
  drag = { startX: 0, startY: 0, scrollX: 0, scrollY: 0 };

  mouse = {
    x: { t: 0.5, c: 0.5 },
    y: { t: 0.5, c: 0.5 },
    press: { t: 0, c: 0 },
  };

  items: GridItem[] = [];
  introItems: HTMLDivElement[] = [];
  winW = 0;
  winH = 0;
  tileSize = { w: 0, h: 0 };
  observer: IntersectionObserver;
  rafId = 0;
  destroyed = false;

  constructor({
    el,
    sources,
    data,
    originalSize,
    onSelectPhoto,
  }: {
    el: HTMLElement;
    sources: SourceItem[];
    data: typeof LAYOUT_DATA;
    originalSize: typeof ORIGINAL_SIZE;
    onSelectPhoto: (photo: Photo) => void;
  }) {
    this.$container = el;
    this.sources = sources;
    this.data = data;
    this.originalSize = originalSize;
    this.onSelectPhoto = onSelectPhoto;

    this.onResize = this.onResize.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.render = this.render.bind(this);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('pointermove', this.onMouseMove);
    this.$container.addEventListener('pointerdown', this.onMouseDown);
    window.addEventListener('pointerup', this.onMouseUp);
    window.addEventListener('pointercancel', this.onMouseUp);

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('visible', entry.isIntersecting);
      });
    });

    this.onResize();
    this.render();
    this.initIntro();
    this.intro();
  }

  initIntro() {
    this.introItems = [...this.$container.querySelectorAll<HTMLDivElement>('.item-wrapper')].filter((item) => {
      const rect = item.getBoundingClientRect();
      return (
        rect.x > -rect.width &&
        rect.x < window.innerWidth + rect.width &&
        rect.y > -rect.height &&
        rect.y < window.innerHeight + rect.height
      );
    });
    this.introItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const x = -rect.x + window.innerWidth * 0.5 - rect.width * 0.5;
      const y = -rect.y + window.innerHeight * 0.5 - rect.height * 0.5;
      gsap.set(item, { x, y });
    });
  }

  intro() {
    gsap.to(this.introItems.reverse(), {
      duration: 2,
      ease: 'expo.inOut',
      x: 0,
      y: 0,
      stagger: 0.05,
    });
  }

  onResize() {
    this.winH = window.innerHeight;
    // only the height changed (a phone's address bar): the layout stays as it is
    if (this.winW === window.innerWidth) return;
    this.winW = window.innerWidth;
    // on a phone the wall is larger than the screen, so the photos keep a good size and the captions fit
    const width = Math.max(this.winW, 900);

    this.tileSize = {
      w: width,
      h: width * (this.originalSize.h / this.originalSize.w),
    };

    this.scroll.current = { x: 0, y: 0 };
    this.scroll.target = { x: 0, y: 0 };
    this.scroll.last = { x: 0, y: 0 };

    this.$container.innerHTML = '';

    const baseItems = this.data.map((d, i) => {
      const scaleX = this.tileSize.w / this.originalSize.w;
      const scaleY = this.tileSize.h / this.originalSize.h;
      const source = this.sources[i % this.sources.length];
      return {
        photo: source.photo,
        src: source.src,
        caption: source.caption,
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
          el.classList.add('item');
          el.style.width = `${base.w}px`;

          const wrapper = document.createElement('div');
          wrapper.classList.add('item-wrapper');
          el.appendChild(wrapper);

          const itemImage = document.createElement('div');
          itemImage.classList.add('item-image');
          itemImage.setAttribute('data-cursor', 'view');
          itemImage.style.width = `${base.w}px`;
          itemImage.style.height = `${base.h}px`;
          wrapper.appendChild(itemImage);

          const img = new Image();
          img.src = base.src;
          img.alt = base.photo.caption;
          img.draggable = false;
          img.onerror = () => {
            if (!img.src.endsWith('/assets/prophecy-crowd.jpg')) img.src = '/assets/prophecy-crowd.jpg';
          };
          itemImage.appendChild(img);

          itemImage.addEventListener('click', () => {
            if (this.movedDist < 6) this.onSelectPhoto(base.photo);
          });

          const caption = document.createElement('small');
          base.caption.forEach((lineText, i) => {
            const mask = document.createElement('span');
            mask.className = 'line-mask';
            mask.style.transitionDelay = `${i * 0.15}s`;
            const line = document.createElement('span');
            line.className = 'line';
            line.textContent = lineText;
            line.style.transitionDelay = `${i * 0.15}s`;
            mask.appendChild(line);
            caption.appendChild(mask);
          });
          wrapper.appendChild(caption);
          this.$container.appendChild(el);
          this.observer.observe(caption);

          this.items.push({
            el,
            container: itemImage,
            wrapper,
            img,
            x: base.x + offsetX,
            y: base.y + offsetY,
            w: base.w,
            h: base.h,
            extraX: 0,
            extraY: 0,
            rect: el.getBoundingClientRect(),
            ease: Math.random() * 0.5 + 0.5,
          });
        });
      });
    });

    this.tileSize.w *= 2;
    this.tileSize.h *= 2;

    this.scroll.current.x = this.scroll.target.x = this.scroll.last.x = -this.winW * 0.1;
    this.scroll.current.y = this.scroll.target.y = this.scroll.last.y = -this.winH * 0.1;
  }

  onWheel(e: WheelEvent) {
    e.preventDefault();
    const factor = 0.4;
    this.scroll.target.x -= e.deltaX * factor;
    this.scroll.target.y -= e.deltaY * factor;
  }

  onMouseDown(e: PointerEvent) {
    e.preventDefault();
    this.isDragging = true;
    this.movedDist = 0;
    document.documentElement.classList.add('dragging');
    this.mouse.press.t = 1;
    this.drag.startX = e.clientX;
    this.drag.startY = e.clientY;
    this.drag.scrollX = this.scroll.target.x;
    this.drag.scrollY = this.scroll.target.y;
  }

  onMouseUp() {
    this.isDragging = false;
    document.documentElement.classList.remove('dragging');
    this.mouse.press.t = 0;
  }

  onMouseMove(e: PointerEvent) {
    if (e.pointerType !== 'touch') {
      this.mouse.x.t = e.clientX / this.winW;
      this.mouse.y.t = e.clientY / this.winH;
    }

    if (this.isDragging) {
      const dx = e.clientX - this.drag.startX;
      const dy = e.clientY - this.drag.startY;
      this.movedDist = Math.hypot(dx, dy);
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

    this.items.forEach((item) => {
      const newX = 5 * this.scroll.delta.x.c * item.ease + (this.mouse.x.c - 0.5) * item.rect.width * 0.6;
      const newY = 5 * this.scroll.delta.y.c * item.ease + (this.mouse.y.c - 0.5) * item.rect.height * 0.6;
      const scrollX = this.scroll.current.x;
      const scrollY = this.scroll.current.y;
      const posX = item.x + scrollX + item.extraX + newX;
      const posY = item.y + scrollY + item.extraY + newY;

      const beforeX = posX > this.winW;
      const afterX = posX + item.rect.width < 0;
      if (dirX === 'right' && beforeX) item.extraX -= this.tileSize.w;
      if (dirX === 'left' && afterX) item.extraX += this.tileSize.w;

      const beforeY = posY > this.winH;
      const afterY = posY + item.rect.height < 0;
      if (dirY === 'down' && beforeY) item.extraY -= this.tileSize.h;
      if (dirY === 'up' && afterY) item.extraY += this.tileSize.h;

      const fx = item.x + scrollX + item.extraX + newX;
      const fy = item.y + scrollY + item.extraY + newY;
      item.el.style.transform = `translate(${fx}px, ${fy}px)`;
      item.img.style.transform = `scale(${1.2 + 0.2 * this.mouse.press.c * item.ease}) translate(${-this.mouse.x.c * item.ease * 10}%, ${-this.mouse.y.c * item.ease * 10}%)`;
    });

    this.scroll.last.x = this.scroll.current.x;
    this.scroll.last.y = this.scroll.current.y;

    this.rafId = requestAnimationFrame(this.render);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    document.documentElement.classList.remove('dragging');
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointermove', this.onMouseMove);
    this.$container.removeEventListener('pointerdown', this.onMouseDown);
    window.removeEventListener('pointerup', this.onMouseUp);
    window.removeEventListener('pointercancel', this.onMouseUp);
    this.observer.disconnect();
  }
}

type Props = {
  photos: Photo[];
  onClose: () => void;
  onSelectPhoto: (photo: Photo) => void;
};

export default function InfiniteLayersShowcase({ photos, onClose, onSelectPhoto }: Props) {
  const imagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = imagesRef.current;
    if (!el || !photos.length) return;

    const sources: SourceItem[] = photos.map((photo) => ({
      photo,
      src: photo.src || '/assets/prophecy-crowd.jpg',
      caption: [photo.caption, photo.detail, 'LeadCS 12.0 · Archive'],
    }));

    const grid = new InfiniteGrid({
      el,
      sources,
      data: LAYOUT_DATA,
      originalSize: ORIGINAL_SIZE,
      onSelectPhoto,
    });

    return () => {
      grid.destroy();
    };
  }, [photos, onSelectPhoto]);

  return (
    <section id="ilg-hero" data-cursor="drag" role="dialog" aria-modal="true" aria-label="LeadCS 12.0 Full Showcase">
      <div className="ilg-frame">
        <div className="ilg-frame__left">
          <span className="ilg-frame__title">LeadCS 12.0 · Full Showcase</span>
          <span className="ilg-frame__hint">Drag or scroll to explore</span>
        </div>
        <button type="button" className="ilg-frame__close" onClick={onClose} aria-label="Close full showcase">
          <X size={14} />
          <span>Close<span className="max-md:hidden"> · Esc</span></span>
        </button>
      </div>
      <div id="ilg-images" ref={imagesRef} />
    </section>
  );
}
