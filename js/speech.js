// speech.js: one cancellable narration queue with captions. If speech is missing,
// muted or broken, the caption bar and demonstrations carry the instructions.
import { wait } from './utils.js';
import { talkStart, talkStop } from './life.js';
import { clipKey } from './clipkey.js';

let synth = null;
let voices = [];
let token = 0;                 // increases on every say/cancel; stale work checks it
let getSettings = () => ({ narrationVol: 1, rate: 0.88, voiceURI: '', muted: false });
let onCaption = () => {};
let tables = { sounds: {}, letters: {}, say: {} };
let names = { display: 'Friend', spoken: 'Friend' };
let replayParts = null;
let unlocked = false;
let speaker = 'dino';           // which dinosaur is talking: picks the recorded voice
let manifest = null;            // recorded clips: key -> seconds (audio/manifest.json)
let player = null;              // one reused <audio> element (iOS unlocks it once)
let playing = null;             // finish() of the clip now playing
export const missed = [];       // test aid: sentences that fell back to the device voice
export function setSpeaker(id) { speaker = id || 'dino'; }
let fast = false;               // test mode: no reading pauses
export function setFast(on) { fast = !!on; }

export function initSpeech(opts) {
  getSettings = opts.getSettings;
  onCaption = opts.onCaption || onCaption;
  try {
    synth = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
  } catch { synth = null; }
  try {
    fetch('audio/manifest.json').then((r) => (r.ok ? r.json() : null)).then((m) => { manifest = m; }).catch(() => {});
  } catch { /* no recordings: device voice only */ }
  if (synth) {
    loadVoices();
    // Voices often arrive late in Chrome.
    try { synth.addEventListener('voiceschanged', loadVoices); } catch { /* older browsers */ }
  }
}

function loadVoices() {
  try { voices = synth.getVoices() || []; } catch { voices = []; }
}

export function setTables(t) { tables = { sounds: t.sounds || {}, letters: t.letters || {}, say: t.say || {} }; }
export function setNames(display, phonetic) { names = { display: display || 'Friend', spoken: phonetic || display || 'Friend' }; }

/** Call inside the wake-up tap so Chrome allows speech afterwards. */
export function unlockSpeech() {
  unlocked = true;
  try {
    if (!player) player = new Audio();
    player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    const p = player.play(); if (p && p.catch) p.catch(() => {});
  } catch { /* ignore */ }
  if (!synth) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  } catch (e) { console.warn('[DINO] speech unlock failed:', e); }
}

export const speechSupported = () => !!synth;
export const hasVoices = () => voices.length > 0;
export function listVoices() {
  return voices.filter((v) => /^en/i.test(v.lang)).map((v) => ({ uri: v.voiceURI, name: v.name, local: v.localService }));
}

/** Prefer the saved voice, then a local English voice (works offline), then any English. */
export function chooseVoice(list = voices, wanted = getSettings().voiceURI) {
  if (!list.length) return null;
  const saved = list.find((v) => v.voiceURI === wanted);
  if (saved) return saved;
  const en = list.filter((v) => /^en/i.test(v.lang));
  const local = en.filter((v) => v.localService);
  const score = (v) => (/natural|enhanced|premium/i.test(v.name) ? 3 : 0) + (/^en[-_]US/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0);
  const best = (arr) => arr.slice().sort((a, b) => score(b) - score(a))[0];
  return best(local) || best(en) || null;
}

/**
 * Turn content text into what is shown and what is spoken.
 * Tokens: {name}  {snd:m} (a letter SOUND)  {L:A} (a letter NAME).
 */
export function render(text) {
  let caption = String(text);
  let spoken = String(text);
  caption = caption.replace(/\{name\}/g, names.display).replace(/\{snd:(\w+)\}/g, '/$1/').replace(/\{L:(\w)\}/g, '$1');
  spoken = spoken.replace(/\{name\}/g, names.spoken)
    .replace(/\{snd:(\w+)\}/g, (_, s) => tables.sounds[s] || s)
    .replace(/\{L:(\w)\}/g, (_, l) => tables.letters[l.toUpperCase()] || l);
  for (const [word, how] of Object.entries(tables.say)) {
    spoken = spoken.replace(new RegExp(`\\b${word}\\b`, 'g'), how);
  }
  return { caption, spoken };
}

// Split into sentences without regex lookbehind, which older Safari does not support.
export const sentences = (text) => (String(text).match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim()).filter(Boolean);

function playClip(key, my) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => { if (!done) { done = true; clearTimeout(guard); playing = null; talkStop(); resolve(ok); } };
    const guard = setTimeout(() => finish(false), 1500 + (manifest[key] || 3) * 1000 + 1500);
    try {
      if (!player) player = new Audio();
      if (my !== token) return finish(true);
      playing = () => finish(true);
      talkStart(player);
      player.onended = () => finish(true);
      player.onerror = () => finish(false);
      player.volume = Math.min(1, Math.max(0, getSettings().narrationVol));
      player.src = key + '.mp3';
      const p = player.play(); if (p && p.catch) p.catch(() => finish(false));
    } catch { finish(false); }
  });
}

/** Say one sentence: recorded clips around the child's name, device voice for the name or any gap. */
async function speakSentence(raw, my) {
  const pieces = String(raw).split(/\{name\}/);
  for (let i = 0; i < pieces.length; i++) {
    if (my !== token) return;
    const text = render(pieces[i]).spoken.replace(/^[\s,!.?]+|[\s,]+$/g, '');
    if (/[A-Za-z]/.test(text)) {
      const key = clipKey(speaker, text);
      let ok = false;
      if (manifest && manifest[key] !== undefined) ok = await playClip(key, my);
      if (!ok && my === token) { missed.push(speaker + ': ' + text); if (synth) await speakOne(text, my); }
    }
    if (i < pieces.length - 1 && my === token && synth) await speakOne(names.spoken, my);
  }
}

function speakOne(spoken, my) {
  return new Promise((resolve) => {
    const s = getSettings();
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
    // Chrome sometimes never fires onend; never let the app wait forever.
    const guard = setTimeout(finish, 2500 + spoken.length * 130);
    try {
      const u = new SpeechSynthesisUtterance(spoken);
      const v = chooseVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = s.rate; u.pitch = 1.05; u.volume = s.narrationVol;
      u.onstart = () => talkStart(null);
      u.onend = () => { talkStop(); finish(); };
      u.onerror = () => { talkStop(); finish(); };      // interrupted or failed narration must not break the flow
      if (my !== token) return finish();
      synth.speak(u);
    } catch (e) {
      console.warn('[DINO] narration failed, captions only:', e);
      finish();
    }
  });
}

/**
 * Say one or more short lines. Cancels whatever was being said.
 * Resolves true when finished, false when interrupted. Never rejects.
 */
export async function say(parts, opts = {}) {
  const list = (Array.isArray(parts) ? parts : [parts]).filter(Boolean);
  cancel();
  const my = token;
  if (opts.replay) replayParts = list;
  const s = getSettings();
  const canSpeak = synth && unlocked && !s.muted && s.narrationVol > 0;
  if (canSpeak) await wait(60);          // Chrome drops speech queued right after cancel()
  for (const part of list) {
    for (const sentence of sentences(part)) {
      if (my !== token) return false;
      const r = render(sentence);
      if (!opts.noCaption) onCaption(r.caption);
      if (canSpeak) await speakSentence(sentence, my);
      else if (!fast) await wait(Math.min(2600, 500 + r.caption.length * 45));   // reading time for captions
      if (my !== token) return false;
      await wait(fast ? 0 : canSpeak ? 400 : 150);
    }
  }
  return my === token;
}

export function cancel() {
  token++;
  try { if (player) { player.pause(); if (playing) playing(); } } catch { /* ignore */ }
  if (synth) { try { synth.cancel(); } catch { /* ignore */ } }
}

export function setReplay(parts) { replayParts = Array.isArray(parts) ? parts : [parts]; }
export function replay() { return replayParts ? say(replayParts) : Promise.resolve(false); }
export const isSpeaking = () => { try { return !!synth && synth.speaking; } catch { return false; } };
