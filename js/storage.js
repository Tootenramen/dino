// storage.js: one versioned key, safe parsing, validation, migration, corruption
// recovery and an in-memory fallback. Pure logic: the backend is injected so the
// same code runs against localStorage, a broken backend, or a test double.
import { clone, fillDefaults, isObj } from './utils.js';

export const KEY = 'dino.app.v1';
export const SCHEMA = 1;
export const LAND_ORDER = ['ll', 'nn', 'ww', 'ff', 'bh'];

export function defaultProfile(id = 'p1') {
  return {
    id,
    name: 'Friend',          // the real name is typed by a parent at runtime, never in source
    phonetic: '',
    avatar: 'leaf',
    created: '',
    onboarded: false,
    lands: ['ll'],
    explored: {},            // landId -> activities finished there
    skills: {},              // skillId -> mastery record (see adaptive.js)
    history: [],             // recent activity log, capped
    rewards: { pebbles: 0, babies: [], treats: 0 },
    session: { date: '', plan: [], index: 0, done: false, bonus: 0, count: 0, lastDomains: [], lastLands: [] },
    checklist: {},           // readiness item id -> status
    missions: {},            // mission id -> day confirmed by a parent
    safety: { enabled: false, fullName: '', adult: '', phone: '' },
  };
}

export function defaultState() {
  return {
    schema: SCHEMA,
    active: 'p1',
    profiles: { p1: defaultProfile('p1') },
    settings: {
      narrationVol: 1, sfxVol: 0.7, rate: 0.88, voiceURI: '', muted: false, captions: true,
      dayLength: 5, ending: 'nap', setupDone: false,
    },
    meta: { created: '', lastBackup: '' },
  };
}

/** Returns a list of problems. Empty list means the state is usable. */
export function validate(s) {
  const errs = [];
  if (!isObj(s)) return ['state is not an object'];
  if (s.schema !== SCHEMA) errs.push(`schema ${s.schema} is not ${SCHEMA}`);
  if (!isObj(s.profiles) || !Object.keys(s.profiles).length) errs.push('no profiles');
  else {
    if (!s.profiles[s.active]) errs.push('active profile missing');
    for (const [id, p] of Object.entries(s.profiles)) {
      if (!isObj(p)) { errs.push(`profile ${id} invalid`); continue; }
      if (typeof p.name !== 'string') errs.push(`profile ${id} name`);
      if (!Array.isArray(p.lands)) errs.push(`profile ${id} lands`);
      if (!isObj(p.skills)) errs.push(`profile ${id} skills`);
      if (!isObj(p.rewards) || typeof p.rewards.pebbles !== 'number' || !Array.isArray(p.rewards.babies)) errs.push(`profile ${id} rewards`);
      if (!isObj(p.session) || !Array.isArray(p.session.plan)) errs.push(`profile ${id} session`);
      if (!Array.isArray(p.history)) errs.push(`profile ${id} history`);
    }
  }
  if (!isObj(s.settings)) errs.push('settings');
  else {
    for (const k of ['narrationVol', 'sfxVol', 'rate']) if (typeof s.settings[k] !== 'number') errs.push(`settings.${k}`);
  }
  if (!isObj(s.meta)) errs.push('meta');
  return errs;
}

// Migration ladder. Each step takes schema N and returns schema N + 1.
const MIGRATIONS = {
  // Schema 0 was the early prototype shape: { child: { name }, pebbles, settings }.
  0(old) {
    const s = defaultState();
    const p = s.profiles.p1;
    if (isObj(old.child) && typeof old.child.name === 'string') p.name = old.child.name;
    if (typeof old.pebbles === 'number') p.rewards.pebbles = old.pebbles;
    if (isObj(old.settings)) Object.assign(s.settings, old.settings);
    return s;
  },
};

export function migrate(raw) {
  let s = raw;
  let guard = 0;
  while (isObj(s) && (s.schema ?? 0) < SCHEMA && guard++ < 10) {
    const step = MIGRATIONS[s.schema ?? 0];
    if (!step) throw new Error(`no migration from schema ${s.schema}`);
    s = step(s);
  }
  if (isObj(s) && s.schema > SCHEMA) throw new Error('data is from a newer DINO version');
  return s;
}

/** Fill any missing fields with defaults so older saves keep working. */
export function repair(s) {
  if (!isObj(s)) return defaultState();
  fillDefaults(s, defaultState());
  for (const id of Object.keys(s.profiles)) {
    if (isObj(s.profiles[id])) fillDefaults(s.profiles[id], defaultProfile(id));
  }
  return s;
}

/** Parse + migrate + repair + validate. Throws with a readable message when unusable. */
export function parseState(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('not valid JSON'); }
  const s = repair(migrate(raw));
  const errs = validate(s);
  if (errs.length) throw new Error('invalid data: ' + errs.join('; '));
  return s;
}

function memoryBackend() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
}

/** Wrap a localStorage-like backend. Falls back to memory if it throws. */
export function createStore(backend) {
  const store = { mode: 'local', recovered: false, lastError: '' };
  let be = backend;
  try {
    if (!be) throw new Error('no storage');
    be.setItem(KEY + '.probe', '1');
    be.removeItem(KEY + '.probe');
  } catch (e) {
    be = memoryBackend();
    store.mode = 'memory';
    store.lastError = String(e && e.message || e);
  }

  store.load = function load() {
    let text = null;
    try { text = be.getItem(KEY); } catch (e) { store.lastError = String(e.message || e); }
    if (text === null || text === undefined) return defaultState();
    try {
      return parseState(text);
    } catch (e) {
      // Keep the damaged copy so nothing is silently destroyed, then start fresh.
      store.recovered = true;
      store.lastError = String(e.message || e);
      try { be.setItem(KEY + '.corrupt', text); } catch { /* best effort */ }
      return defaultState();
    }
  };

  store.save = function save(state) {
    try {
      be.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      // Quota or privacy mode: keep going in memory so the session still works.
      store.lastError = String(e.message || e);
      if (store.mode !== 'memory') {
        const mem = memoryBackend();
        be = mem;
        store.mode = 'memory';
        try { be.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
      }
      return false;
    }
  };

  store.clear = function clear() {
    try { be.removeItem(KEY); } catch { /* ignore */ }
  };
  return store;
}

/** Backup file content. */
export function makeBackup(state, when) {
  return JSON.stringify({ app: 'dino', schema: SCHEMA, exportedAt: when, data: clone(state) }, null, 1);
}

/** Read a backup file. Throws on any problem and never touches existing data. */
export function readBackup(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('This file is not a DINO backup (not JSON).'); }
  if (!isObj(file) || file.app !== 'dino' || !isObj(file.data)) throw new Error('This file is not a DINO backup.');
  if (typeof file.schema !== 'number' || file.schema > SCHEMA) throw new Error('This backup is from a newer DINO version.');
  if (!isObj(file.data.profiles) || !Object.keys(file.data.profiles).length) throw new Error('This backup has no saved progress in it.');
  return parseState(JSON.stringify(file.data));
}
