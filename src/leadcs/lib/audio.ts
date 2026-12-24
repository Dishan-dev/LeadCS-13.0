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

function get() {
  if (!SITE.ambientAudioSrc) return null;
  if (!audio) {
    audio = new Audio(SITE.ambientAudioSrc);
    audio.loop = true;
    audio.volume = volume();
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
  return a.play().then(() => true).catch(() => false);
}

export function pauseMusic() {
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

/** Lower the music (1 = normal) while another sound is in front. */
export function duckMusic(to: number) {
  if (Math.abs(to - duck) < 0.01) return;
  duck = to;
  if (audio && !audio.paused && !resumeAfterVideo) fadeTo(audio, volume(), 1200);
}
