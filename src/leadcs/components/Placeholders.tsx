import { obelisk, palm, pyramid, ridge } from './hero/shapes';

/** Vector placeholder "photo", shown until a real image URL is supplied. */
export function PhotoArt({ palette, seed, label = true }: { palette: [string, string, string]; seed: number; label?: boolean }) {
  const [a, b, c] = palette;
  const id = `ph-${seed}`;
  const cx = 300 + ((seed * 137) % 400);
  const [ps, pl] = pyramid(cx, 470, 260 + (seed % 3) * 40, 150 + (seed % 2) * 30, cx > 500 ? 'left' : 'right');
  const palmX = cx > 500 ? 140 : 860;
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.65" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <rect width="1000" height="700" fill={`url(#${id}-s)`} />
      <circle cx={1000 - cx} cy={330} r={70 + (seed % 3) * 10} fill={c} opacity="0.95" />
      <g fill={a} opacity="0.55">
        <path d={ps} />
        <path d={obelisk(cx + 220, 480, 14, 110)} />
      </g>
      <path d={pl} fill={a} opacity="0.4" />
      <g fill={a}>
        {palm(palmX, 560, 180, palmX > 500 ? 10 : -10).map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={ridge([[-100, 520], [250, 490], [550, 540], [800, 505], [1100, 530]], 900)} />
      </g>
      {label && (
        <text x="500" y="56" textAnchor="middle" fill={c} opacity="0.45" fontFamily="Cinzel, serif" fontSize="18" letterSpacing="5">
          REPLACE WITH LEADCS 12.0 PHOTO
        </text>
      )}
    </svg>
  );
}

/** Vector placeholder portrait for team cards. */
export function AvatarArt({ seed }: { seed: number }) {
  const palettes: [string, string][] = [
    ['#8c5214', '#f3b75e'],
    ['#b63b24', '#f2e6cc'],
    ['#1c4e63', '#e8b243'],
    ['#6b2a14', '#e8b243'],
  ];
  const [top, bottom] = palettes[seed % palettes.length];
  const id = `av-${seed}`;
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${id})`} />
      <circle cx="150" cy="170" r="92" fill="#fff7df" opacity="0.35" />
      <g fill="#1e140d">
        <path d="M150 112c-30 0-50 22-50 54 0 22 9 40 22 50l-4 22h64l-4-22c13-10 22-28 22-50 0-32-20-54-50-54z" />
        <path d="M30 400c6-78 52-128 120-128s114 50 120 128z" />
      </g>
    </svg>
  );
}
