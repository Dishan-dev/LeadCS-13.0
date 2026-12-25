import { useEffect, useState } from 'react';
import { CHAPTERS, lastOf, loadGallery, thumbSrc, type GalleryData } from '../../gallery';
import Portrait from '../Portrait';

/** The address of a part on the page. */
export const partId = (i: number) => `part-${i + 1}`;

/** Every photo laid out flat, part by part: the quick way to look through, and what devices without 3D get. */
export default function PhotoWall({ onOpen }: { onOpen: (n: number, el: HTMLElement) => void }) {
  const [data, setData] = useState<GalleryData | null>(null);
  useEffect(() => {
    let on = true;
    loadGallery().then((d) => on && setData(d), () => {});
    return () => {
      on = false;
    };
  }, []);
  return (
    <div className="flat">
      {CHAPTERS.map((c, i) => (
        <section key={c.label} id={partId(i)} aria-label={c.label}>
          <h2 className="flat__title metal-gold">{c.label}</h2>
          <div className="flat__rows">
            {Array.from({ length: lastOf(c) - c.from + 1 }, (_, i) => c.from + i).map((n) => (
              <button
                key={n}
                id={`photo-${n}`}
                type="button"
                className="flat__photo"
                style={{ '--ratio': data?.photos[n - 1][0] ?? 1.667 } as React.CSSProperties}
                onClick={(e) => onOpen(n, e.currentTarget)}
                aria-label={`Open photo ${n}, ${c.label}`}
              >
                <Portrait stand="picture" src={thumbSrc(n)} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
