/* Procedural vector helpers for the Egyptian silhouettes (viewBox 1600 × 900). */

export type Pt = [number, number];

/** Smooth Catmull-Rom ridge line closed down to `bottom`. */
export function ridge(points: Pt[], bottom = 1400): string {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  const last = points[points.length - 1];
  d += ` L${last[0]} ${bottom} L${points[0][0]} ${bottom} Z`;
  return d;
}

/** Two-faced pyramid. Returns [shadowFace, litFace]. */
export function pyramid(cx: number, base: number, w: number, h: number, lit: 'left' | 'right'): [string, string] {
  const left = `M${cx - w / 2} ${base} L${cx} ${base - h} L${cx + w * 0.06} ${base} Z`;
  const right = `M${cx} ${base - h} L${cx + w / 2} ${base} L${cx + w * 0.06} ${base} Z`;
  return lit === 'left' ? [right, left] : [left, right];
}

export function obelisk(x: number, base: number, w: number, h: number): string {
  const tw = w * 0.62;
  const cap = w * 0.95;
  return `M${x - w / 2} ${base} L${x - tw / 2} ${base - h + cap} L${x} ${base - h} L${x + tw / 2} ${base - h + cap} L${x + w / 2} ${base} Z`;
}

/** Egyptian temple pylon gateway. Returns silhouette paths + glowing doorway rect. */
export function pylon(cx: number, base: number, w: number, h: number) {
  const tw = w * 0.36;
  const inset = tw * 0.13;
  const L0 = cx - w / 2;
  const R1 = cx + w / 2;
  const tower = (x0: number) =>
    `M${x0} ${base} L${x0 + inset} ${base - h} L${x0 + tw - inset} ${base - h} L${x0 + tw} ${base} Z ` +
    `M${x0 + inset - 5} ${base - h + 1} L${x0 + tw - inset + 5} ${base - h + 1} L${x0 + tw - inset + 5} ${base - h - 9} L${x0 + inset - 5} ${base - h - 9} Z`;
  const gw = w - 2 * tw + tw * 0.25;
  const gh = h * 0.6;
  const gate =
    `M${cx - gw / 2} ${base} L${cx - gw / 2} ${base - gh} L${cx - gw / 2 - 7} ${base - gh} L${cx - gw / 2 - 7} ${base - gh - 11} ` +
    `L${cx + gw / 2 + 7} ${base - gh - 11} L${cx + gw / 2 + 7} ${base - gh} L${cx + gw / 2} ${base - gh} L${cx + gw / 2} ${base} Z`;
  const dw = gw * 0.42;
  const dh = gh * 0.72;
  return {
    paths: [tower(L0), tower(R1 - tw), gate],
    door: { x: cx - dw / 2, y: base - dh, w: dw, h: dh },
  };
}

/** Palm tree: [trunk, ...fronds]. Render each as its own path. */
export function palm(x: number, base: number, h: number, lean = 0, frondScale = 0.42): string[] {
  const tx = x + lean;
  const ty = base - h;
  const wb = Math.max(3, h * 0.055);
  const wt = Math.max(2, h * 0.028);
  const cx = x + lean * 0.12;
  const cy = base - h * 0.5;
  const out: string[] = [
    `M${x - wb / 2} ${base} Q${cx - (wb + wt) / 4} ${cy} ${tx - wt / 2} ${ty} L${tx + wt / 2} ${ty} Q${cx + (wb + wt) / 4} ${cy} ${x + wb / 2} ${base} Z`,
  ];
  const frond = h * frondScale;
  const angles = [-170, -142, -114, -88, -62, -34, -6, 18];
  angles.forEach((a, i) => {
    const L = frond * (i % 2 ? 0.84 : 1);
    const r = (a * Math.PI) / 180;
    const horiz = Math.abs(Math.cos(r));
    const ex = tx + Math.cos(r) * L;
    const ey = ty + Math.sin(r) * L + L * 0.42 * horiz + L * 0.1;
    const mx = (tx + ex) / 2;
    const my = (ty + ey) / 2 - L * 0.3 * horiz - L * 0.05;
    const dx = ex - tx;
    const dy = ey - ty;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = dx / len;
    const w = L * 0.13;
    out.push(
      `M${tx.toFixed(1)} ${ty.toFixed(1)} Q${(mx + px * w).toFixed(1)} ${(my + py * w).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${(mx - px * w).toFixed(1)} ${(my - py * w).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} Z`
    );
  });
  return out;
}

/** Perched long-tailed bird (feet at 0,0), a nod to Alto's tower bird. */
export const PERCHED_BIRD =
  'M0 0 L-2 -5 Q-7 -14 -5 -24 Q-3 -32 3 -33 Q8 -33 10 -30 L16 -29 L10 -27 Q9 -20 6 -13 Q10 -4 18 10 Q24 22 30 40 Q20 24 12 12 Q6 6 3 2 Z';
