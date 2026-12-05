// state.js: the single in-memory copy of saved data. Every change goes through
// update(), which saves immediately so closing the tab never loses progress.
import { createStore, defaultState } from './storage.js';
import { dayKey } from './utils.js';

let store = null;
let state = defaultState();

export function initState() {
  let backend = null;
  try { backend = window.localStorage; } catch { backend = null; }
  store = createStore(backend);
  state = store.load();
  const today = dayKey();
  if (!state.meta.created) state.meta.created = today;
  if (!profile().created) profile().created = today;
  store.save(state);
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* optional, never assumed */ }
  return state;
}

export const getState = () => state;
export const profile = () => state.profiles[state.active];
export const settings = () => state.settings;
export const storeInfo = () => ({ mode: store?.mode ?? 'memory', recovered: !!store?.recovered, lastError: store?.lastError ?? '' });

/** Mutate state inside fn, then save right away. */
export function update(fn) {
  fn(state);
  store.save(state);
  return state;
}

export function replaceState(next) {
  state = next;
  store.save(state);
}

export function resetAll() {
  const keep = state.settings;
  state = defaultState();
  state.settings = { ...state.settings, narrationVol: keep.narrationVol, sfxVol: keep.sfxVol, rate: keep.rate, voiceURI: keep.voiceURI };
  state.meta.created = dayKey();
  state.profiles.p1.created = dayKey();
  store.save(state);
}
