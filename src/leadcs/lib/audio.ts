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
let fadeRaf = 0;
/** Bumped on every fade request, so a slow `play()` can't override a newer fade. */
let fadeToken = 0;
/** True while the music is faded out for a video, and was playing before it. */
let resumeAfterVideo = false;

const emit = (on: boolean) => window.dispatchEvent(new CustomEvent('leadcs:audio', { detail: on }));

/* The site is several HTML pages, so the music element restarts on every page load. We remember
   (per tab) whether the visitor chose sound and where the track was, and pick it up on the next page. */
const WANT_KEY = 'leadcs:music';
const TIME_KEY = 'leadcs:music-time';
const store = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode etc. */
  }
};
const read = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

function get() {
  if (!SITE.ambientAudioSrc) return null;
  if (!audio) {
    audio = new Audio(SITE.ambientAudioSrc);
    audio.loop = true;
    audio.volume = volume();
    audio.addEventListener('play', () => emit(true));
    audio.addEventListener('pause', () => emit(false));
    const t = Number(read(TIME_KEY));
    if (t > 0) audio.currentTime = t;
    window.addEventListener('pagehide', () => {
      if (audio) store(TIME_KEY, String(audio.currentTime));
    });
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
  store(WANT_KEY, 'on');
  const a = get();
  if (!a) return Promise.resolve(false);
  cancelAnimationFrame(fadeRaf);
  fadeToken++;
  resumeAfterVideo = false;
  a.volume = volume();
  return a.play().then(() => true).catch(() => false);
}

/** Pause. `remember: false` pauses without recording the visitor's choice (e.g. on unmount). */
export function pauseMusic({ remember = true }: { remember?: boolean } = {}) {
  if (remember) store(WANT_KEY, 'off');
  cancelAnimationFrame(fadeRaf);
  fadeToken++;
  resumeAfterVideo = false;
  audio?.pause();
}

export function toggleMusic() {
  if (isMusicOn()) pauseMusic();
  else void playMusic();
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

/**
 * If the visitor turned sound on earlier in this tab, resume it on this page. Browsers may block
 * playback until the first interaction, so we retry once on the first pointer/key press.
 */
export function resumeMusicIfWanted() {
  if (read(WANT_KEY) !== 'on' || isMusicOn()) return () => {};
  const events = ['pointerdown', 'keydown'] as const;
  const retry = () => {
    detach();
    if (read(WANT_KEY) === 'on' && !isMusicOn()) void playMusic();
  };
  const detach = () => events.forEach((e) => window.removeEventListener(e, retry));
  void playMusic().then((ok) => {
    if (!ok) events.forEach((e) => window.addEventListener(e, retry, { once: true }));
  });
  return detach;
}

/** Lower the music (1 = normal) while another sound is in front. */
export function duckMusic(to: number) {
  if (Math.abs(to - duck) < 0.01) return;
  duck = to;
  if (audio && !audio.paused && !resumeAfterVideo) fadeTo(audio, volume(), 1200);
}
