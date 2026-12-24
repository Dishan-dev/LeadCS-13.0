import type { Photo } from '../data';

/** One photo, full screen. Click anywhere outside it to close. */
export default function PhotoLightbox({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  return (
    <div className="showcase-lightbox" role="dialog" aria-modal="true" aria-label={photo.caption} onClick={onClose}>
      <button type="button" className="showcase-lightbox__close" onClick={onClose} aria-label="Close photo">
        Close<span className="max-md:hidden"> · Esc</span>
      </button>
      <figure className="showcase-lightbox__figure" onClick={(e) => e.stopPropagation()}>
        <img src={photo.src || '/assets/prophecy-crowd.jpg'} alt={photo.caption} className="showcase-lightbox__img" />
        <figcaption className="showcase-lightbox__caption">
          <strong className="font-monument text-xl text-papyrus md:text-2xl">{photo.caption}</strong>
          <span className="font-nav text-xs uppercase tracking-[0.2em] text-gold">{photo.detail}</span>
        </figcaption>
      </figure>
    </div>
  );
}
