import type { Texture } from 'three';

const oldSafari = (() => {
  const ua = navigator.userAgent;
  const v = /Version\/(\d+).*Safari/.exec(ua);
  return Boolean(v) && !/Chrome|Android/.test(ua) && Number(v![1]) < 17;
})();

/** Fetches a picture into a texture, unpacked off the main thread so that nothing on the page stops for it. */
export async function loadPicture(t: Texture, url: string) {
  if (oldSafari) {
    const img = new Image();
    img.src = url;
    await img.decode();
    t.image = img;
  } else {
    const get = async () => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.blob();
    };
    const blob = await get().catch(get); // a second try on a shaky connection
    t.image = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    t.flipY = false;
  }
  t.needsUpdate = true;
}
