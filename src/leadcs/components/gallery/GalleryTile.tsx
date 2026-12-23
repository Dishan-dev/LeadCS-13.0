import { memo, useState } from 'react';
import type { GalleryPhoto } from '../../content/gallery';

type Props = {
  photo: GalleryPhoto;
  label: string;
  onOpen: (el: HTMLButtonElement) => void;
};

/** One photo in the masonry: reserved aspect ratio, shimmer + optional blurred thumb until the image decodes. */
function GalleryTile({ photo, label, onOpen }: Props) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      aria-label={`Open photo: ${photo.alt}`}
      data-cursor="view"
      className="gallery-tile group relative block w-full overflow-hidden rounded-[3px] text-left"
      style={{ aspectRatio: `${photo.width} / ${photo.height}`, backgroundColor: photo.tone ?? '#d9c39b' }}
    >
      {!loaded && <span aria-hidden="true" className="gallery-tile__shimmer absolute inset-0" />}
      {photo.thumb && (
        <img src={photo.thumb} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
      )}
      <img
        src={photo.src}
        alt=""
        loading="lazy"
        decoding="async"
        width={photo.width}
        height={photo.height}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`gallery-tile__img absolute inset-0 h-full w-full object-cover ${loaded ? 'is-loaded' : ''}`}
      />
      <span aria-hidden="true" className="gallery-tile__lamp pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/75 via-night/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 bottom-4 flex translate-y-2 items-end justify-between gap-3 opacity-0 transition-[opacity,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
        <span className="font-monument text-[15px] font-semibold text-papyrus">{photo.caption ?? label}</span>
        <span className="shrink-0 font-nav text-[10px] uppercase tracking-[0.22em] text-gold">{label}</span>
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute inset-2 border border-gold/0 transition-colors duration-500 group-hover:border-gold/45" />
    </button>
  );
}

export default memo(GalleryTile);
