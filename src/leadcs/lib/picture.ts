import type { Texture } from 'three';

declare global {
  interface Window {
    __early?: Record<string, Promise<Blob | null>>;
  }
}

/**
 * Safari, and every browser on an iPhone or iPad. An unpacked picture (ImageBitmap) can reach the 3D black there,
 * so it gets an ordinary <img>, which always arrives.
 */
const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

/**
 * Phones show these scenes on a small screen: the stone, the paintings and the plants have a smaller copy in assets/phone,
 * which is half the download and a quarter of the memory. Other pictures are the same everywhere.
 */
const smallPhone = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
const forPhone = (url: string) =>
  smallPhone && /\/(tomb|river)\/(mural_\w+|\w+_(diff|nor|rough)|palms|reeds|night|map)\.webp$/.test(url) && !/(pots|boat)_/.test(url) ? url.replace(/\/(tomb|river)\//, '/phone/') : url;

/**
 * Fetches a picture into a texture, unpacked off the main thread so that nothing on the page stops for it.
 * `flip: false` keeps the first row at the top; `priority: 'low'` lets everything else have the connection first.
 */
export async function loadPicture(t: Texture, url: string, { flip = true, priority }: { flip?: boolean; priority?: RequestPriority } = {}) {
  url = forPhone(url);
  const early = window.__early?.[url]; // index.html asked for it before this script was here
  const plain = async () => {
    const img = new Image();
    if (priority) img.fetchPriority = priority;
    const blob = await early;
    const at = blob ? URL.createObjectURL(blob) : url;
    img.src = at;
    await img.decode();
    if (blob) URL.revokeObjectURL(at);
    t.image = img;
    t.flipY = flip;
  };
  const unpacked = async () => {
    const get = async () => {
      const r = await fetch(url, { priority });
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.blob();
    };
    const blob = (await early) ?? (await get().catch(get)); // a second try on a shaky connection
    t.image = await createImageBitmap(blob, {
      imageOrientation: flip ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });
    t.flipY = false;
  };
  if (webkit) await plain().catch(plain); // a second try on a shaky connection
  else await unpacked().catch(plain);
  t.needsUpdate = true;
}
