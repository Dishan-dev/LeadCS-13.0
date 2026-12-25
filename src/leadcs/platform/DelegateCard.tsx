import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CARD_H, CARD_W, SUN, drawDelegateCard, type Place } from '../components/journey/cardArt';

const FILE = 'leadcs-13-delegate.jpg';
const MIDDLE: Place = { x: 0, y: 0, zoom: 1 };

/** The delegate's card, drawn on their own device. They can put their photo into the sun, share it and keep it. Nothing is uploaded. */
export default function DelegateCard({ name }: { name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hold = useRef<{ x: number; y: number; from: Place } | null>(null);
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [place, setPlace] = useState(MIDDLE);
  const [drawn, setDrawn] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let current = true;
    void drawDelegateCard(canvas.current!, { name, photo, place }, () => current).then(() => current && setDrawn(true));
    return () => {
      current = false;
    };
  }, [name, photo, place]);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
      // faces are more often in the upper half; the drawing keeps it inside its own edges
      setPlace({ ...MIDDLE, y: Math.max(0, (picture.height / picture.width - 1) * SUN.r * 0.35) });
      setPhoto(picture);
      setStatus('');
    } catch {
      setStatus('This photo could not be opened. Please try another one.');
    }
  };

  const made = async () => {
    const blob = await new Promise<Blob | null>((done) => canvas.current!.toBlob(done, 'image/jpeg', 0.93));
    if (!blob) setStatus('The card could not be made. Please try again.');
    return blob && new File([blob], FILE, { type: 'image/jpeg' });
  };
  const download = async () => {
    const file = await made();
    if (!file) return;
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement('a'), { href: url, download: FILE }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setStatus('Your card has been downloaded.');
  };
  const share = async () => {
    const file = await made();
    if (!file) return;
    try {
      // apps that take a caption get the way to the form along with the picture
      const withWords = { files: [file], text: `I'm on my way to LeadCS 13.0, 13 & 14 February. Come with me: ${location.origin}/register` };
      await navigator.share(navigator.canShare(withWords) ? withWords : { files: [file] });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') void download();
    }
  };
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.jpg', { type: 'image/jpeg' })] });

  /** The card leans towards the pointer and the light runs over its gold; with a photo in it, dragging moves the photo. */
  const onMove = (e: React.PointerEvent) => {
    const r = card.current!.getBoundingClientRect();
    if (hold.current) {
      const k = CARD_W / canvas.current!.offsetWidth;
      const { x, y, from } = hold.current;
      return setPlace({ ...from, x: from.x + (e.clientX - x) * k, y: from.y + (e.clientY - y) * k });
    }
    card.current!.style.setProperty('--x', ((e.clientX - r.left) / r.width).toFixed(3));
    card.current!.style.setProperty('--y', ((e.clientY - r.top) / r.height).toFixed(3));
  };
  const rest = () => {
    hold.current = null;
    card.current!.style.removeProperty('--x');
    card.current!.style.removeProperty('--y');
  };

  return (
    <div className={`prize ${drawn ? 'is-drawn' : ''}`}>
      <div
        ref={card}
        className="prize__card"
        data-photo={photo ? '' : undefined}
        style={{ '--sun': `${((SUN.r * 2) / CARD_W) * 100}%`, '--sun-top': `${((SUN.y - SUN.r) / CARD_H) * 100}%` } as CSSProperties}
        onPointerMove={onMove}
        onPointerLeave={rest}
      >
        <canvas ref={canvas} width={CARD_W} height={CARD_H} role="img" aria-label={`${name} has begun the journey to LeadCS 13.0, 13 and 14 February 2027`} />
        <span aria-hidden="true" className="prize__glint" />
        {photo && (
          <span
            aria-hidden="true"
            className="prize__grab"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              hold.current = { x: e.clientX, y: e.clientY, from: place };
            }}
            onPointerUp={() => (hold.current = null)}
            onPointerCancel={() => (hold.current = null)}
          />
        )}
      </div>

      {photo && (
        <label className="prize__zoom">
          <span>Drag your photo to move it</span>
          <input type="range" min={1} max={3} step={0.02} value={place.zoom} aria-label="Size of your photo" onChange={(e) => setPlace((p) => ({ ...p, zoom: Number(e.target.value) }))} />
        </label>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (void pick(e.target.files?.[0]), (e.target.value = ''))} />
      <div className="actions actions--center">
        {canShare && (
          <button type="button" className="gold" onClick={share}>
            Share my card
          </button>
        )}
        <button type="button" className={canShare ? 'outline' : 'gold'} onClick={download}>
          Download
        </button>
      </div>
      <div className="actions actions--center prize__photo">
        <button type="button" className="quiet" onClick={() => input.current!.click()}>
          {photo ? 'Choose another photo' : 'Put my photo in the sun'}
        </button>
        {photo && (
          <button type="button" className="quiet" onClick={() => setPhoto(null)}>
            Bring back the queen
          </button>
        )}
      </div>
      <p role="status" className="hint text-center">
        {status || (photo ? 'Your photo stays on your device.' : '')}
      </p>
    </div>
  );
}
