import type { CSSProperties } from 'react';

/** The signs of the Egyptian alphabet that stand closest to our letters. */
const SIGN: Record<string, string> = {
  a: '𓄿', b: '𓃀', c: '𓎡', d: '𓂧', e: '𓇋', f: '𓆑', g: '𓎼', h: '𓉔', i: '𓇋', j: '𓎼', k: '𓎡', l: '𓃭', m: '𓅓',
  n: '𓈖', o: '𓍯', p: '𓊪', q: '𓈎', r: '𓂋', s: '𓋴', t: '𓏏', u: '𓅱', v: '𓆑', w: '𓅱', x: '𓎡', y: '𓏭', z: '𓊃',
};

/** A line that stands there in hieroglyphs and turns into English, letter by letter, once a parent has the class is-read. */
export default function Inscription({ text }: { text: string }) {
  let n = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inscription">
        {text.split(' ').map((word, w) => {
          const letters = [...word].map((c) => ({ c, sign: SIGN[c.toLowerCase()] ?? '', at: { '--at': n++ / text.length } as CSSProperties }));
          return (
            <span key={w} className="inscription__word">
              <span className="inscription__signs">
                {letters.map((l, i) => l.sign && <i key={i} style={l.at}>{l.sign}</i>)}
              </span>
              {letters.map((l, i) => (
                <b key={i} style={l.at}>{l.c}</b>
              ))}
            </span>
          );
        })}
      </span>
    </>
  );
}
