import { useEffect, useRef, useState } from 'react';

type Props = {
  draw: (canvas: HTMLCanvasElement, isCurrent: () => boolean) => Promise<void>;
  /** Draw again when this changes. */
  subject: string;
  label: string;
  file: string;
  size: [number, number];
  noun: string;
  actions?: boolean;
  className?: string;
};

/** A picture drawn on the visitor's own device, which they can share or keep. */
export default function Picture({ draw, subject, label, file, size, noun, actions = true, className = '' }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    let current = true;
    void draw(canvas.current!, () => current).then(() => current && setDrawn(true));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject]);

  const picture = async () => {
    const blob = await new Promise<Blob | null>((done) => canvas.current!.toBlob(done, 'image/png'));
    if (!blob) setStatus('The picture could not be made. Please try again.');
    return blob && new File([blob], file, { type: 'image/png' });
  };
  const download = async () => {
    const made = await picture();
    if (!made) return;
    const url = URL.createObjectURL(made);
    Object.assign(document.createElement('a'), { href: url, download: file }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setStatus(`Your ${noun} has been downloaded.`);
  };
  const share = async () => {
    const made = await picture();
    if (!made) return;
    try {
      await navigator.share({ files: [made] });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') void download();
    }
  };
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] });

  return (
    <div className={`picture ${drawn ? 'is-drawn' : ''} ${className}`}>
      <canvas ref={canvas} width={size[0]} height={size[1]} role="img" aria-label={label} />
      {actions && (
        <div className="actions actions--center">
          {canShare && <button type="button" className="gold gold--small" onClick={share}>Share {noun}</button>}
          <button type="button" className={canShare ? 'quiet' : 'outline'} onClick={download}>Download {noun}</button>
        </div>
      )}
      <p role="status" className="hint text-center">{status}</p>
    </div>
  );
}
