import { useEffect, useRef, useState } from 'react';
import { getLenis } from '../../lib/motion';
import { CARD_H, CARD_W, NAME_LIMIT, cleanName, drawRoyalCard } from './cardArt';

/** "Claim your royal card": type a name, download a picture. The name stays in this dialog and is forgotten when it closes. */
export default function RoyalCard({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`sticky-showcase__button ${className}`}>
        Claim your royal card
      </button>
      {open && <CardDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function CardDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(0);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const clean = cleanName(name);

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    getLenis()?.stop();
    // no close() here: it would fire onClose; removing the dialog from the page is enough
    return () => getLenis()?.start();
  }, []);

  const draw = () => {
    const turn = ++latest.current;
    return drawRoyalCard(canvas.current!, name, () => turn === latest.current);
  };
  useEffect(() => {
    const id = setTimeout(draw, 160);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const download = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clean) return setStatus('Type your name first.');
    await draw();
    const blob = await new Promise<Blob | null>((done) => canvas.current?.toBlob(done, 'image/png'));
    if (!blob) return setStatus('The picture could not be made. Please try again.');
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: 'leadcs-13-royal-card.png' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setStatus('Your card has been downloaded.');
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="royal-card-title"
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="royal-card"
    >
      <div className="grid items-center gap-6 p-5 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:gap-9 sm:p-8">
        <canvas ref={canvas} width={CARD_W} height={CARD_H} role="img" aria-label="Preview of your royal card" className="order-2 mx-auto block h-auto w-[min(46vw,240px)] bg-dusk-1 sm:order-1 sm:w-full" />
        <form onSubmit={download} className="order-1 text-left sm:order-2">
          <h2 id="royal-card-title" className="font-display text-[clamp(1.8rem,4vw,2.7rem)] uppercase leading-[1.02] tracking-[0.03em]">
            Claim your royal card
          </h2>
          <label htmlFor="royal-name" className="mt-6 block font-nav text-[13px] font-semibold text-gold">
            Your name
          </label>
          <input
            id="royal-name"
            autoFocus
            autoComplete="off"
            maxLength={NAME_LIMIT}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setStatus('');
            }}
            aria-describedby="royal-note"
            className="mt-2 h-12 w-full rounded-md border border-papyrus/35 bg-night px-4 font-body text-[17px] text-papyrus"
          />
          <p id="royal-note" className="mt-2 text-[14px] text-papyrus/75">
            Your name stays on this device and is not saved.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" className="inline-flex h-12 items-center rounded-full bg-gold px-7 font-nav text-[13px] font-bold text-night transition-colors hover:bg-papyrus">
              Download card
            </button>
            <button type="button" onClick={onClose} className="inline-flex h-12 items-center rounded-full border border-papyrus/35 px-7 font-nav text-[13px] font-semibold transition-colors hover:border-gold hover:text-gold">
              Close
            </button>
          </div>
          <p role="status" className="mt-4 min-h-6 text-[14px] text-papyrus/90">
            {status}
          </p>
        </form>
      </div>
    </dialog>
  );
}
