import { useEffect, useRef, useState } from 'react';
import { SITE } from '../../data';
import { isFinePointer } from '../../lib/motion';

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = no;
    img.src = src;
  });

/** The visitor's photo in a gold frame, lit like the temple, with the conference under it. */
async function paint(canvas: HTMLCanvasElement, file: File) {
  const url = URL.createObjectURL(file);
  try {
    const [photo, leaf] = await Promise.all([load(url), load('/assets/gold-leaf.webp'), document.fonts.load('800 80px Cinzel'), document.fonts.load('600 54px Cairo')]);
    // the card stands or lies like the photo, so little of it is cut off
    const lying = photo.naturalWidth > photo.naturalHeight * 1.1;
    const [w, h] = lying ? [1440, 1080] : [1080, 1350];
    const rim = 34;
    canvas.width = w;
    canvas.height = h;
    const k = canvas.getContext('2d')!;

    k.fillStyle = k.createPattern(leaf, 'repeat')!;
    k.fillRect(0, 0, w, h);
    const shine = k.createLinearGradient(0, 0, w, h);
    shine.addColorStop(0, 'rgba(255,246,205,0.7)');
    shine.addColorStop(0.45, 'rgba(120,66,8,0.35)');
    shine.addColorStop(1, 'rgba(255,226,150,0.5)');
    k.fillStyle = shine;
    k.fillRect(0, 0, w, h);

    const pw = w - rim * 2;
    const ph = h - rim * 2;
    k.save();
    k.beginPath();
    k.rect(rim, rim, pw, ph);
    k.clip();
    const s = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
    const iw = photo.naturalWidth * s;
    const ih = photo.naturalHeight * s;
    // faces are more often in the upper half
    k.drawImage(photo, rim + (pw - iw) / 2, rim + (ph - ih) * 0.35, iw, ih);
    k.globalCompositeOperation = 'soft-light';
    k.fillStyle = 'rgba(255,150,50,0.32)';
    k.fillRect(rim, rim, pw, ph);
    k.globalCompositeOperation = 'source-over';
    const dark = k.createLinearGradient(0, h - rim - 430, 0, h - rim);
    dark.addColorStop(0, 'rgba(14,6,2,0)');
    dark.addColorStop(0.6, 'rgba(14,6,2,0.68)');
    dark.addColorStop(1, 'rgba(14,6,2,0.92)');
    k.fillStyle = dark;
    k.fillRect(rim, rim, pw, ph);
    k.restore();
    k.strokeStyle = 'rgba(50,22,4,0.75)';
    k.lineWidth = 4;
    k.strokeRect(rim, rim, pw, ph);

    k.textAlign = 'center';
    k.shadowColor = 'rgba(8,4,2,0.9)';
    k.shadowBlur = 22;
    k.font = '800 104px Cinzel, Georgia, serif';
    const gold = k.createLinearGradient(0, h - 256, 0, h - 166);
    gold.addColorStop(0, '#fff0bd');
    gold.addColorStop(0.55, '#f0bd55');
    gold.addColorStop(1, '#c98a2b');
    k.fillStyle = gold;
    k.fillText(`LeadCS ${SITE.edition}`, w / 2, h - 172);
    k.font = '600 54px Cairo, system-ui, sans-serif';
    k.fillStyle = '#fff0d2';
    k.fillText(`${SITE.dates} · ${SITE.org}`, w / 2, h - 90);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The last frame of the gallery is for the visitor: their own photo goes in, and they can keep the card. Nothing is uploaded. */
export default function YourPicture({ far = false }: { /** Not in reach yet: its picture can wait. */ far?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'empty' | 'busy' | 'full' | 'failed'>('empty');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const pick = async (file?: File) => {
    if (!file) return;
    setState('busy');
    const ok = await paint(canvas.current!, file).then(() => true, () => false);
    if (alive.current) setState(ok ? 'full' : 'failed');
  };
  const save = () =>
    canvas.current!.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'leadcs-13.jpg', { type: 'image/jpeg' });
      // on a phone the share sheet can save it, or send it on
      if (!isFinePointer() && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/jpeg', 0.92);
  const full = state === 'full';

  return (
    <div className="yours" data-full={full ? '' : undefined}>
      {!full && <i style={far ? { backgroundImage: 'none' } : undefined} role="img" aria-label="The delegates of LeadCS 12.0 at the theme party" />}
      <canvas ref={canvas} role="img" aria-label={`Your photo in a gold frame, with LeadCS ${SITE.edition} under it`} hidden={!full} />
      <p>This year, you are in the picture.</p>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
      <div className="yours__do">
        {full && (
          <button type="button" className="stone-btn" onClick={save}>
            Keep the picture
          </button>
        )}
        <button type="button" className={full ? 'yours__again' : 'stone-btn'} disabled={state === 'busy'} onClick={() => input.current!.click()}>
          {full ? 'Another photo' : state === 'busy' ? 'Framing it' : 'Put your photo in'}
        </button>
      </div>
      <small role="status">{state === 'failed' ? 'That photo could not be opened. Try a JPG or a PNG.' : 'Your photo stays on your device.'}</small>
    </div>
  );
}
