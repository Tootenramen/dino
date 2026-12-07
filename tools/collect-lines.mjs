// collect-lines.mjs: lists every sentence DINO may say, per speaker, for recording.
// Output: audio/jobs.json (for tools/make_voices.py) and js/audio_hash.js is shared at runtime.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { render, sentences, setTables, setNames } from '../js/speech.js';
import { clipKey } from '../js/clipkey.js';

const rd = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const lines = rd('data/lines.json').en;
const acts = rd('data/activities.json');
const cur = rd('data/curriculum.json');
const stories = rd('data/stories.json');
setTables({ sounds: lines.sounds, letters: lines.letters, say: lines.say });
setNames('Friend', 'Friend');

const SKIP_KEYS = new Set(['id', 'skill', 'engine', 'mode', 'type', 'land', 'domain', 'pic', 'art', 'levels', 'lv', 'sfx', 'order', 'sets', 'from',
  'min', 'max', 'points', 'strokes', 'steps', 'gap', 'auto', 'topic', 'build', 'objective', 'about', 'examples', 'realWorld', 'title', 'tables']);
function strings(o, out = [], key = '') {
  if (typeof o === 'string') { if (!SKIP_KEYS.has(key) && /[A-Za-z]/.test(o) && !/^[a-z0-9_.:\-]+$/.test(o)) out.push(o); } else if (Array.isArray(o)) o.forEach((x) => strings(x, out, key));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) strings(v, out, k);
  return out;
}

const landOf = Object.fromEntries(cur.skills.map((s) => [s.id, s.land]));
const hostOf = Object.fromEntries(cur.lands.map((l) => [l.id, l.host]));
const ALL = ['dino', 'rexi', 'tri', 'ptera', 'stego', 'bronto'];
const jobs = new Map();   // key -> {voice, text}
function add(voice, text) {
  for (const sentence of sentences(text)) {
    // A name is spoken by the device voice; record the words around it.
    const pieces = sentence.split(/\{name\}/);
    for (const piece of pieces) {
      const r = render(piece).spoken.replace(/^[\s,!.?]+|[\s,]+$/g, '');
      if (!/[A-Za-z]/.test(r)) continue;
      const key = clipKey(voice, r);
      if (!jobs.has(key)) jobs.set(key, { key, voice, text: r });
    }
  }
}

// Global lines: any guide may say them (lines.json minus tables), so record for every voice.
const mentorKeys = Object.keys(lines).filter((k) => k.startsWith('mentor_'));
const base = { ...lines, sounds: undefined, letters: undefined, say: undefined };
for (const k of mentorKeys) delete base[k];
const globalStrs = strings(base);
for (const k of mentorKeys) for (const t of lines[k]) add(k.slice(7), t);
for (const s of globalStrs) for (const v of ALL) add(v, s);
// Land hellos and skill praise belong to the land's host.
for (const l of cur.lands) add(l.host, l.hello);
for (const s of cur.skills) for (const p of s.praise || []) add(hostOf[s.land], p);
// Activities: spoken by the skill's land host.
for (const a of acts.activities) {
  const host = hostOf[landOf[a.skill]] || 'dino';
  for (const s of strings(a)) add(host, s);
}
// Stories are read by the land host the story is told in (any host may tell it), so all voices.
for (const s of strings(stories)) for (const v of ALL) add(v, s);
// Fixed phrases from the code.
for (const p of ['You kept trying!', 'We did it together!']) for (const v of ALL) add(v, p);

mkdirSync(new URL('../audio', import.meta.url), { recursive: true });
writeFileSync(new URL('../audio/jobs.json', import.meta.url), JSON.stringify([...jobs.values()], null, 0));
const per = {};
for (const j of jobs.values()) per[j.voice] = (per[j.voice] || 0) + 1;
console.log('clips', jobs.size, per);
