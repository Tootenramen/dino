// backup.js: save a backup file and restore one. A failed import never changes anything.
import { makeBackup, readBackup } from './storage.js';
import { getState, replaceState, update } from './state.js';
import { dayKey } from './utils.js';

export function downloadBackup() {
  const when = new Date().toISOString();
  update((s) => { s.meta.lastBackup = dayKey(); });
  const text = makeBackup(getState(), when);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `dino-backup-${dayKey()}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Validate a chosen file. Returns the parsed state, or throws with a readable reason. */
export async function readBackupFile(file) {
  if (!file) throw new Error('No file chosen.');
  if (file.size > 5 * 1024 * 1024) throw new Error('That file is too large to be a DINO backup.');
  return readBackup(await file.text());
}

export function applyBackup(state) { replaceState(state); }

export function backupAgeDays(meta, today = dayKey()) {
  if (!meta.lastBackup) return Infinity;
  const t = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(today) - t(meta.lastBackup)) / 86400000);
}
