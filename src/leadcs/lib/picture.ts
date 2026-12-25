import type { Texture } from 'three';

const oldSafari = (() => {
  const ua = navigator.userAgent;
  const v = /Version\/(\d+).*Safari/.exec(ua);
  return Boolean(v) && !/Chrome|Android/.test(ua) && Number(v![1]) < 17;
})();

const smallPhone = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
/**
 * A phone draws these scenes less than 600 pixels wide: stone and paintings of half the size look the same there and take
 * a quarter of its memory. Skies, plants, photos and cloth stay whole.
 */
const phoneWidth = (url: string) => (!smallPhone ? 0 : /\/(mural|portal)_/.test(url) ? 640 : /_(diff|nor|rough)\.webp$/.test(url) ? 512 : 0);

/**
 * Fetches a picture into a texture, unpacked off the main thread so that nothing on the page stops for it.
 * `flip: false` keeps the first row at the top; `priority: 'low'` lets everything else have the connection first.
 */
export async function loadPicture(t: Texture, url: string, { flip = true, priority }: { flip?: boolean; priority?: RequestPriority } = {}) {
  if (oldSafari) {
    const img = new Image();
    img.src = url;
    await img.decode();
    t.image = img;
    t.flipY = flip;
  } else {
    const get = async () => {
      const r = await fetch(url, { priority });
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.blob();
    };
    const blob = await get().catch(get); // a second try on a shaky connection
    const width = phoneWidth(url);
    t.image = await createImageBitmap(blob, {
      imageOrientation: flip ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      ...(width && { resizeWidth: width, resizeQuality: 'medium' as const }),
    });
    t.flipY = false;
  }
  t.needsUpdate = true;
}
