import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
// inlined into the script, so the stand-in can never fail to load itself
import bust from '../assets/bust.webp?inline';

const RETRIES = [1200, 4000, 10000, 25000];

/** The portraits have a smaller copy: [where, its width, the width of the whole one]. With `sizes` the browser takes the one that is sharp enough. */
const COPIES: Record<string, [string, number, number]> = {
  '/assets/oc/': ['/assets/phone/oc/', 480, 720],
  '/assets/faci/': ['/assets/phone/faci/', 400, 640],
};
function copies(src: string) {
  const cut = src.lastIndexOf('/') + 1;
  const copy = COPIES[src.slice(0, cut)];
  return copy && `${copy[0]}${src.slice(cut)} ${copy[1]}w, ${src} ${copy[2]}w`;
}

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> & {
  src: string;
  /** 'figure': a cut-out person, a golden bust stands in. 'picture': a framed photo, warm stone with a passing light. */
  stand?: 'figure' | 'picture';
};

/**
 * A photo that is never seen missing. Until it arrives (or if it can't), a stand-in made for the place holds it, the
 * photo is asked for again a few times, and when it comes the stand-in gives way to it.
 */
export default function Portrait({ src, stand = 'figure', className = '', ...img }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<'wait' | 'here' | 'instant'>('wait');
  const [attempt, setAttempt] = useState(0);
  const timer = useRef(0);

  useEffect(() => {
    // already in the browser's cache: no stand-in, no fade
    if (ref.current?.complete && ref.current.naturalWidth) setState('instant');
    return () => window.clearTimeout(timer.current);
  }, []);

  return (
    <span className={`portrait portrait--${stand} ${className}`} data-state={state}>
      <img
        {...img}
        key={attempt}
        ref={ref}
        className="portrait__photo"
        srcSet={attempt || !img.sizes ? undefined : copies(src)}
        src={attempt ? `${src}${src.includes('?') ? '&' : '?'}try=${attempt}` : src}
        onLoad={() => setState((s) => (s === 'wait' ? 'here' : s))}
        onError={() => {
          setState('wait');
          if (attempt < RETRIES.length) timer.current = window.setTimeout(() => setAttempt(attempt + 1), RETRIES[attempt]);
        }}
      />
      {state !== 'instant' && (
        <span aria-hidden="true" className="portrait__stand" style={stand === 'figure' ? { backgroundImage: `url(${bust})` } : undefined} />
      )}
    </span>
  );
}
