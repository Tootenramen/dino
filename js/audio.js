// audio.js: every sound is synthesized with the Web Audio API. No audio files.
let ctx = null;
let master = null;
let getVol = () => 0.7;
let musicTimer = null;

export function initAudio(volumeGetter) { getVol = volumeGetter; }

/** Must be called from a user gesture (the wake-up tap). */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  } catch (e) {
    console.warn('[DINO] Web Audio is not available:', e);
    return false;
  }
}

export const audioReady = () => !!ctx && ctx.state !== 'closed';

/** One enveloped oscillator note. */
function tone({ f = 440, f2 = null, t = 0, d = 0.2, type = 'sine', g = 0.3, a = 0.01 }) {
  if (!ctx) return;
  try {
    master.gain.value = Math.max(0, Math.min(1, getVol()));
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator();
    const gn = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + d);
    gn.gain.setValueAtTime(0.0001, now);
    gn.gain.exponentialRampToValueAtTime(g, now + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(gn).connect(master);
    o.start(now);
    o.stop(now + d + 0.05);
  } catch (e) { console.warn('[DINO] sound failed:', e); }
}

function noise({ t = 0, d = 0.2, g = 0.15, hp = 800 }) {
  if (!ctx) return;
  try {
    const now = ctx.currentTime + t;
    const len = Math.max(1, Math.floor(ctx.sampleRate * d));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass'; filt.frequency.value = hp;
    const gn = ctx.createGain(); gn.gain.value = g;
    src.connect(filt).connect(gn).connect(master);
    src.start(now);
  } catch (e) { console.warn('[DINO] sound failed:', e); }
}

const SOUNDS = {
  tap: () => tone({ f: 520, f2: 640, d: 0.07, type: 'triangle', g: 0.18 }),
  pop: () => tone({ f: 380, f2: 760, d: 0.09, type: 'sine', g: 0.25 }),
  // Soft wooden "boop" for a miss. Never a buzzer.
  boop: () => { tone({ f: 330, f2: 220, d: 0.16, type: 'triangle', g: 0.22 }); tone({ f: 660, f2: 440, d: 0.05, type: 'sine', g: 0.06 }); },
  place: () => { tone({ f: 440, d: 0.08, type: 'triangle', g: 0.2 }); tone({ f: 660, t: 0.07, d: 0.12, type: 'triangle', g: 0.2 }); },
  chime: () => [523, 659, 784].forEach((f, i) => tone({ f, t: i * 0.09, d: 0.28, type: 'sine', g: 0.22 })),
  cheer: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, t: i * 0.1, d: 0.3, type: 'triangle', g: 0.2 })),
  pebble: () => { tone({ f: 900, f2: 500, d: 0.12, type: 'sine', g: 0.25 }); tone({ f: 300, t: 0.12, d: 0.1, type: 'triangle', g: 0.2 }); },
  crack: () => { noise({ d: 0.08, g: 0.2, hp: 1500 }); noise({ t: 0.15, d: 0.1, g: 0.22, hp: 1200 }); },
  count: (n = 1) => tone({ f: 392 * Math.pow(2, ((n - 1) % 10) / 12), d: 0.14, type: 'triangle', g: 0.2 }),
  inhale: () => noise({ d: 1.2, g: 0.04, hp: 600 }),
  exhale: () => noise({ d: 1.0, g: 0.05, hp: 300 }),
  sneeze: () => { tone({ f: 500, f2: 900, d: 0.35, type: 'sawtooth', g: 0.08 }); noise({ t: 0.38, d: 0.25, g: 0.25, hp: 900 }); },
  squeak: () => { tone({ f: 150, f2: 180, d: 0.25, type: 'sawtooth', g: 0.12 }); tone({ f: 1200, f2: 1700, t: 0.28, d: 0.12, type: 'sine', g: 0.18 }); },
  yawn: () => tone({ f: 520, f2: 200, d: 0.9, type: 'sine', g: 0.14, a: 0.2 }),
  stomp: () => tone({ f: 110, f2: 60, d: 0.2, type: 'sine', g: 0.4 }),
  drum: () => { tone({ f: 180, f2: 90, d: 0.16, type: 'sine', g: 0.4 }); noise({ d: 0.04, g: 0.08, hp: 2000 }); },
  // Character signature sounds.
  dino: () => { tone({ f: 660, f2: 990, d: 0.12, type: 'triangle', g: 0.2 }); tone({ f: 880, f2: 1320, t: 0.14, d: 0.14, type: 'triangle', g: 0.2 }); },
  rexi: () => { tone({ f: 200, f2: 300, d: 0.25, type: 'sawtooth', g: 0.1 }); tone({ f: 600, f2: 900, t: 0.25, d: 0.12, type: 'triangle', g: 0.16 }); },
  tri: () => { tone({ f: 294, d: 0.18, type: 'square', g: 0.07 }); tone({ f: 392, t: 0.18, d: 0.26, type: 'square', g: 0.07 }); },
  stego: () => [392, 494, 587].forEach((f, i) => tone({ f, t: i * 0.11, d: 0.3, type: 'sine', g: 0.2 })),
  ptera: () => { tone({ f: 1200, f2: 1800, d: 0.15, type: 'sine', g: 0.15 }); tone({ f: 1800, f2: 1300, t: 0.16, d: 0.18, type: 'sine', g: 0.15 }); },
  bronto: () => { tone({ f: 130, f2: 165, d: 0.5, type: 'sine', g: 0.3, a: 0.1 }); },
};

export function sfx(name, arg) {
  if (!ctx) return;
  const fn = SOUNDS[name];
  if (fn) fn(arg);
}

/** Baby dino chirp: each baby has its own pitch and shape. */
export function chirp(seed = 0) {
  const base = 700 + (seed * 137) % 700;
  const up = seed % 2 === 0;
  tone({ f: base, f2: up ? base * 1.5 : base * 0.7, d: 0.1, type: 'triangle', g: 0.2 });
  tone({ f: up ? base * 1.5 : base * 0.8, f2: base * 1.2, t: 0.13, d: 0.12, type: 'triangle', g: 0.2 });
  if (seed % 3 === 0) tone({ f: base * 1.3, t: 0.28, d: 0.08, type: 'sine', g: 0.16 });
}

// Freeze dance is the only music in v1: a short bouncy loop scheduled bar by bar.
const TUNE = [392, 440, 494, 392, 523, 494, 440, 392];
export function startMusic() {
  stopMusic();
  if (!ctx) return;
  let i = 0;
  const step = () => {
    tone({ f: TUNE[i % TUNE.length], d: 0.2, type: 'triangle', g: 0.16 });
    if (i % 2 === 0) tone({ f: TUNE[i % TUNE.length] / 2, d: 0.22, type: 'sine', g: 0.16 });
    i++;
  };
  step();
  musicTimer = setInterval(step, 260);
}
export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

/** The shared audio context (null until the wake-up tap). Used for mouth sync. */
export const getAudioContext = () => ctx;
