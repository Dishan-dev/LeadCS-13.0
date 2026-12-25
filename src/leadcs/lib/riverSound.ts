import { duckMusic, isMusicOn } from './audio';

/* ------------------------------------------------------------------
   The sound of the Nile, made in the browser, so there is nothing to
   download or license: a soft current, water lapping at the hull and
   small bubbles. It belongs to the same sound button as the music.
   Made by Dishan (github.com/Dishan-dev/LeadCS-13.0).
------------------------------------------------------------------- */

const LOUDNESS = 0.5;
type Place = { level: number; inside: number };
const places = new Map<string, Place>();

let ctx: AudioContext | null = null;
let master: GainNode;
let tone: BiquadFilterNode;
let hull: GainNode;
let timer = 0;
let shown: Place = { level: 0, inside: 0 };

/** Samples worked out between two looks at the clock. */
const STRETCH = 4096;

function* noise(seconds: number, brown: boolean): Generator<void, AudioBuffer> {
  const sampleRate = 48000;
  const n = Math.floor(seconds * sampleRate);
  const fade = Math.floor(0.5 * sampleRate);
  const buf = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate });
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(n + fade);
    let last = 0;
    for (let i = 0; i < raw.length; i++) {
      if (i % STRETCH === 0) yield;
      const w = Math.random() * 2 - 1;
      last = brown ? (last + 0.02 * w) / 1.02 : w;
      raw[i] = brown ? last * 3.5 : w;
    }
    // blend the end into the start, so the loop has no seam
    const out = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      if (i % STRETCH === 0) yield;
      const k = i / fade;
      out[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i];
    }
  }
  return buf;
}

let water: { deep: AudioBuffer; light: AudioBuffer } | null = null;
let pouring: Generator<void, void> | null = null;
function* fill(): Generator<void, void> {
  water = { deep: yield* noise(9, true), light: yield* noise(7, false) };
}
/** A few milliseconds of it at a time, so the page never stalls; the water is heard as soon as it is all there. */
function pour() {
  const t = performance.now();
  try {
    while (!pouring!.next().done) if (performance.now() - t > 6) return void setTimeout(pour);
  } catch {
    pouring = null; // no Web Audio: the music plays on its own
    return;
  }
  pouring = null;
  apply();
}
/** Works out the sound of the water ahead of time, for a visitor who has the sound on. */
export function prepareRiverSound() {
  if (water || pouring || !isMusicOn()) return;
  pouring = fill();
  setTimeout(pour);
}

function build() {
  const c = new AudioContext();
  master = new GainNode(c, { gain: 0 });
  tone = new BiquadFilterNode(c, { type: 'lowpass', frequency: 7000, Q: 0.4 });
  tone.connect(master).connect(c.destination);

  const loop = (buffer: AudioBuffer, rate = 1) => {
    const s = new AudioBufferSourceNode(c, { buffer, loop: true, playbackRate: rate });
    s.start();
    return s;
  };
  /** Lets a gain wander slowly, so the water never sounds like a machine. */
  const wander = (g: GainNode, hz: number, depth: number) => {
    const o = new OscillatorNode(c, { frequency: hz });
    o.connect(new GainNode(c, { gain: depth })).connect(g.gain);
    o.start();
  };
  const { deep, light } = water!;

  const current = new GainNode(c, { gain: 0.5 });
  loop(deep).connect(new BiquadFilterNode(c, { type: 'bandpass', frequency: 420, Q: 0.35 })).connect(current).connect(tone);
  wander(current, 0.11, 0.13);
  const shimmer = new GainNode(c, { gain: 0.022 });
  loop(light, 0.8).connect(new BiquadFilterNode(c, { type: 'bandpass', frequency: 2300, Q: 0.6 })).connect(shimmer).connect(tone);
  wander(shimmer, 0.17, 0.009);
  wander(shimmer, 0.43, 0.005);

  hull = new GainNode(c, { gain: 0 });
  loop(deep, 1.3).connect(new BiquadFilterNode(c, { type: 'lowpass', frequency: 620, Q: 1.1 })).connect(hull).connect(tone);
  return c;
}

/** One small bubble: a short note that slides upward. */
function bubble(c: AudioContext, at: number) {
  const f = 380 + Math.random() ** 2 * 1300;
  const len = 0.03 + Math.random() * 0.07;
  const o = new OscillatorNode(c, { frequency: f });
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.6), at + len);
  const g = new GainNode(c, { gain: 0 });
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.012 + Math.random() * 0.03, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(new StereoPannerNode(c, { pan: Math.random() * 1.6 - 0.8 })).connect(tone);
  o.start(at);
  o.stop(at + len + 0.02);
}

let nextLap = 0;
function schedule() {
  const c = ctx!;
  const now = c.currentTime;
  for (let i = 0; i < 4; i++) if (Math.random() < 0.6) bubble(c, now + 0.05 + Math.random() * 0.6);
  if (now > nextLap) {
    // the boat meets a ripple: a quick swell that runs off slowly, sometimes twice
    for (const [delay, size] of Math.random() < 0.5 ? [[0, 1]] : [[0, 0.8], [0.45, 0.5]]) {
      const t = now + 0.05 + delay;
      hull.gain.setTargetAtTime(0.55 * size * (0.6 + Math.random() * 0.4), t, 0.09);
      hull.gain.setTargetAtTime(0, t + 0.28, 0.32);
    }
    nextLap = now + 2.4 + Math.random() * 3;
  }
}

function apply() {
  const { level, inside } = shown;
  const on = isMusicOn() && level > 0.01;
  duckMusic(on ? 1 - 0.4 * level : 1);
  if (on && !ctx) {
    if (!water) return prepareRiverSound(); // it comes back here when the water is ready
    try {
      ctx = build();
    } catch {
      return; // no Web Audio: the music plays on its own
    }
  }
  if (!ctx) return;
  const now = ctx.currentTime;
  master.gain.setTargetAtTime(on ? level * LOUDNESS : 0, now, on ? 0.7 : 0.25);
  // stone walls swallow the bright part of the sound
  tone.frequency.setTargetAtTime(7000 - 5600 * inside, now, 0.5);
  if (on && !timer) {
    void ctx.resume();
    timer = window.setInterval(schedule, 600);
  } else if (!on && timer) {
    clearInterval(timer);
    timer = 0;
    window.setTimeout(() => !timer && void ctx?.suspend(), 1800);
  }
}

/**
 * How close the visitor is to the water, 0..1, as told by each scene; the loudest one counts.
 * @param inside 0 in the open, 1 within the stone hall
 */
export function setRiver(scene: 'river' | 'temple' | 'night', level: number, inside = 0) {
  const p = places.get(scene);
  if (p && Math.abs(p.level - level) < 0.02 && Math.abs(p.inside - inside) < 0.02 && level !== 0) return;
  if (p?.level === 0 && level === 0) return;
  places.set(scene, { level, inside });
  shown = [...places.values()].reduce((a, b) => (b.level > a.level ? b : a));
  apply();
}

if (typeof window !== 'undefined') {
  window.addEventListener('leadcs:audio', apply);
  // an iPhone may hold sound back that did not start within a touch: the next touch lets it go
  window.addEventListener('pointerup', () => timer && ctx?.state === 'suspended' && void ctx.resume(), { passive: true });
}
