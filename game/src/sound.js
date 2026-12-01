// Gentle synthesized sounds for SUNPATCH: no audio files, everything is a
// short WebAudio oscillator phrase, created on the first user gesture.

let ctx = null;
let muted = false;
let rainNodes = null;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from any user gesture so later sounds are allowed to play. */
export function unlockSound() {
  audio();
}

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  if (muted) stopRain();
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t0);
}

/** A seed dropping into soft soil. */
export function playPlant() {
  tone(320, 0.12, 'sine', 0.18, 0, 180);
  tone(520, 0.1, 'triangle', 0.1, 0.07);
}

/** Water pouring: a falling shimmer plus soft noise. */
export function playWater() {
  tone(880, 0.28, 'sine', 0.07, 0, 320);
  tone(660, 0.22, 'sine', 0.05, 0.08, 300);
  noiseBurst(0.3, 0.05, 2400);
}

/** Harvest pop: a happy two-note pluck. */
export function playHarvest() {
  tone(523, 0.1, 'triangle', 0.18);
  tone(784, 0.16, 'triangle', 0.18, 0.09);
}

/** Coins: a bright little arpeggio. */
export function playCoin() {
  tone(988, 0.09, 'sine', 0.14);
  tone(1319, 0.14, 'sine', 0.14, 0.08);
}

/** A pest shooed away: a quick descending buzz. */
export function playShoo() {
  tone(300, 0.16, 'sawtooth', 0.06, 0, 90);
}

/** A soft error blip when an action cannot happen. */
export function playDeny() {
  tone(160, 0.14, 'square', 0.07);
}

/** A soft descending lullaby when the gardener goes to sleep. */
export function playSleep() {
  tone(659, 0.22, 'sine', 0.1);
  tone(523, 0.22, 'sine', 0.1, 0.18);
  tone(392, 0.34, 'sine', 0.1, 0.36);
}

/** Morning chime when a new day begins. */
export function playMorning() {
  tone(392, 0.18, 'sine', 0.12);
  tone(523, 0.18, 'sine', 0.12, 0.14);
  tone(659, 0.26, 'sine', 0.12, 0.28);
}

/** A soft patter loop while it rains; call stopRain when the rain ends. */
export function startRain() {
  if (muted || rainNodes) return;
  const ac = audio();
  if (!ac) return;
  const len = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ac.createGain();
  gain.gain.value = 0.035;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start();
  rainNodes = { src, gain };
}

export function stopRain() {
  if (!rainNodes) return;
  try {
    rainNodes.src.stop();
  } catch {
    // Already stopped; nothing to do.
  }
  rainNodes = null;
}
