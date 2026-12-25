import { SITE } from '../data';

/**
 * One shared ambient-music element, so the intro ENTER gate and the navbar
 * toggle stay in sync. Listen for `leadcs:audio` to react to changes.
 */
let audio: HTMLAudioElement | null = null;

const BASE_VOLUME = 0.45;
/** Below 1 while the river is heard, so the music makes room for the water. */
let duck = 1;
const volume = () => BASE_VOLUME * duck;

/** What the visitor chose, and where in the piece they are, kept from page to page. */
const CHOICE = 'leadcs-sound';
const PLACE = 'leadcs-sound-at';
const recall = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // private window: it just starts afresh on the next page
  }
};
/** False once the visitor has switched the sound off. */
export const soundWanted = () => recall(CHOICE) !== 'off';
let fadeRaf = 0;
/** Bumped on every fade request, so a slow `play()` can't override a newer fade. */
let fadeToken = 0;
/** True while the music is faded out for a video, and was playing before it. */
let resumeAfterVideo = false;

const emit = (on: boolean) => window.dispatchEvent(new CustomEvent('leadcs:audio', { detail: on }));

window.addEventListener('pagehide', () => audio && keep(PLACE, audio.currentTime.toFixed(1)));

function get() {
  if (!SITE.ambientAudioSrc) return null;
  if (!audio) {
    audio = new Audio(SITE.ambientAudioSrc);
    audio.loop = true;
    audio.volume = volume();
    audio.currentTime = Number(recall(PLACE)) || 0;
    audio.addEventListener('play', () => emit(true));
    audio.addEventListener('pause', () => emit(false));
  }
  return audio;
}

/** Smoothly ramp the volume to `to` over `ms`, then run `done`. */
function fadeTo(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  cancelAnimationFrame(fadeRaf);
  const from = a.volume;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const eased = t * t * (3 - 2 * t);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
    if (t < 1) fadeRaf = requestAnimationFrame(step);
    else done?.();
  };
  fadeRaf = requestAnimationFrame(step);
}

export const isMusicOn = () => Boolean(audio && !audio.paused);

export function playMusic() {
  const a = get();
  if (!a) return Promise.resolve(false);
  cancelAnimationFrame(fadeRaf);
  fadeToken++;
  resumeAfterVideo = false;
  a.volume = volume();
  return a.play().then(() => true).catch((e: DOMException) => {
    // the browser wants a touch first: until then nothing of the file is downloaded either
    if (e.name === 'NotAllowedError' && audio === a && a.paused) {
      audio = null;
      a.removeAttribute('src');
      a.load();
    }
    return false;
  });
}

export function pauseMusic() {
  cancelAnimationFrame(fadeRaf);
  fadeToken++;
  resumeAfterVideo = false;
  audio?.pause();
}

export function toggleMusic() {
  const on = !isMusicOn();
  keep(CHOICE, on ? 'on' : 'off');
  if (on) void playMusic();
  else pauseMusic();
}

/**
 * On the pages without a gate: the music goes on where it was, unless the visitor switched it off. Browsers only allow
 * sound after a first touch, click or key, so if it may not start at once it starts with that. It is the largest file
 * of the site: a visitor who has not heard it yet does not download it before that first touch.
 */
export function welcomeMusic() {
  if (!soundWanted()) return () => undefined;
  const signs = ['pointerup', 'keydown'] as const;
  const stop = () => signs.forEach((n) => window.removeEventListener(n, start, true));
  function start(e: Event) {
    // the sound button speaks for itself
    if ((e.target as Element | null)?.closest?.('[data-sound]')) return stop();
    void playMusic().then((ok) => ok && stop());
  }
  signs.forEach((n) => window.addEventListener(n, start, true));
  if (Number(recall(PLACE)) > 0) void playMusic().then((ok) => ok && stop());
  return stop;
}

/** Lower the music (1 = normal) while another sound is in front. */
export function duckMusic(to: number) {
  if (Math.abs(to - duck) < 0.01) return;
  duck = to;
  if (audio && !audio.paused && !resumeAfterVideo) fadeTo(audio, volume(), 1200);
}

/** Fade the music out (then pause) when a video starts playing. */
export function fadeOutForVideo(ms = 900) {
  const a = audio;
  fadeToken++;
  if (!a || a.paused) return;
  resumeAfterVideo = true;
  fadeTo(a, 0, ms, () => a.pause());
}

/** Fade the music back in after the video closes, if it was playing before. */
export function fadeInAfterVideo(ms = 1600) {
  const a = audio;
  if (!a || !resumeAfterVideo) return;
  resumeAfterVideo = false;
  const token = ++fadeToken;
  if (a.paused) a.volume = 0;
  a.play()
    .then(() => {
      if (token === fadeToken) fadeTo(a, volume(), ms);
    })
    .catch(() => {
      a.volume = volume();
    });
}
