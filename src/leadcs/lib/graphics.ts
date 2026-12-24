import { canRun3D } from '../components/walk';
import { GALLERY } from '../components/journey/path';
import { SITE } from '../data';
import { on } from './sceneBus';

/* ------------------------------------------------------------------
   Getting the 3D scenes ready. They are built one after another behind
   the loading screen (#veil in index.html), which lifts once everything
   is on the graphics chip, so nothing has to load while someone scrolls.
   Phones have less memory: they start with the gate and the river, and
   get the rest in the quiet moment at the end of the intro.
------------------------------------------------------------------- */

export type Part = 'gate' | 'river' | 'temple' | 'evening';
const ORDER: Part[] = ['gate', 'river', 'temple', 'evening'];
/** Roughly how long each takes, for the progress shown. */
const SHARE: Record<Part, number> = { gate: 3, river: 5, temple: 4, evening: 3 };
/** Never keep a visitor waiting longer than this; what is missing is finished in the background. */
const PATIENCE = 20000;

/** A scene that has got this far has sent everything off and leaves the page free. */
const HANDED_OVER = 0.78;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const phone = window.matchMedia('(pointer: coarse)').matches;
const first: Part[] = !canRun3D() ? [] : phone ? ['gate', 'river'] : ORDER;
const done: Record<Part, number> = { gate: 0, river: 0, temple: 0, evening: 0 };

let waiting: { ok: () => boolean; go: () => void }[] = [];
const when = (ok: () => boolean) =>
  new Promise<void>((go) => {
    waiting.push({ ok, go });
    settle();
  });
function settle() {
  const now = waiting.filter((w) => w.ok());
  waiting = waiting.filter((w) => !now.includes(w));
  for (const w of now) w.go();
}

/** A scene tells how far it is, 0..1. One that cannot be shown reports 1, so the others carry on. */
export function report(part: Part, amount: number) {
  done[part] = Math.max(done[part], amount);
  settle();
}

let calm = false;
const becalm = () => {
  calm = true;
  settle();
};
on('calm', becalm);
window.addEventListener('leadcs:landed', becalm, { once: true });

/** Resolves when it is this scene's turn to be built: once the ones before it are only waiting for the graphics chip. */
export const turn = (part: Part) => when(() => (calm || first.includes(part)) && ORDER.slice(0, ORDER.indexOf(part)).every((p) => done[p] >= HANDED_OVER));

/** Resolves when the web fonts can be drawn, also into the carvings of the 3D scenes. */
export const fontsReady = (async () => {
  const faces = [['700 40px Cinzel', 'A'], ['600 40px Cinzel', 'A'], ['40px "Caesar Dressing"', 'A'], ['40px "Noto Sans Egyptian Hieroglyphs"', '𓋹'], ['600 16px Cairo', 'A'], ['400 16px Cairo', 'A']];
  await Promise.race([Promise.allSettled(faces.map(([font, text]) => document.fonts.load(font, text))), wait(5000)]);
})();

// pictures from other websites take longest to arrive, so ask for them right away
if (first.length) {
  const id = SITE.aftermovieYoutubeId;
  for (const src of [id && `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, ...(phone ? [] : GALLERY.map((p) => p.src))]) {
    if (!src) continue;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
  }
}

/** Resolves when the loading screen starts to lift. */
export const veilLifted: Promise<void> = Promise.race([Promise.all([fontsReady, when(() => first.every((p) => done[p] >= 1))]), wait(PATIENCE)]).then(() => {
  const veil = document.getElementById('veil');
  document.getElementById('root')?.removeAttribute('inert');
  if (!veil) return;
  fill(1);
  setTimeout(() => {
    veil.classList.add('is-gone');
    setTimeout(() => veil.remove(), 1000);
  }, 260);
});

/**
 * Draws copies of parts of the page, invisibly, while the loading screen is up. Shapes and shadows also have to
 * be set up on the graphics chip once, and this keeps that out of the first scroll past them.
 */
export async function rehearse(parts: Element[], className: string) {
  if (!first.length || !document.getElementById('veil')) return;
  await fontsReady;
  const box = document.createElement('div');
  box.className = className;
  box.inert = true;
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;margin:0;padding:24px;z-index:1001;opacity:0.004;pointer-events:none;overflow:hidden;will-change:opacity';
  for (const part of parts) {
    const copy = part.cloneNode(true) as HTMLElement;
    for (const o of [copy, ...copy.querySelectorAll('[id]')]) o.removeAttribute('id');
    copy.style.opacity = '1';
    box.append(copy);
  }
  document.body.append(box);
  await veilLifted;
  box.remove();
}

function fill(p: number) {
  const veil = document.getElementById('veil');
  veil?.style.setProperty('--p', p.toFixed(3));
  const text = veil?.querySelector('[data-pct]');
  if (text) text.textContent = `${Math.round(p * 100)}%`;
}

if (document.getElementById('veil')) {
  const total = first.reduce((s, p) => s + SHARE[p], 0) || 1;
  const timer = setInterval(() => fill(0.06 + 0.92 * (first.reduce((s, p) => s + SHARE[p] * done[p], 0) / total)), 100);
  void veilLifted.then(() => clearInterval(timer));
}
