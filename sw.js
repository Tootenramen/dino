// DINO service worker: offline-first, cache-first, subpath-safe.
// Bump VERSION whenever any file in PRECACHE changes.
const VERSION = 'dino-cache-v6';
const PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './theme.css',
  './life.css',
  './manifest.json',
  './toys.html',
  './js/toys3d.js',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './data/activities.json',
  './data/curriculum.json',
  './data/lines.json',
  './data/readiness.json',
  './data/rewards.json',
  './data/stories.json',
  './js/accessibility.js',
  './js/adaptive.js',
  './js/app.js',
  './js/art.js',
  './js/audio.js',
  './js/backup.js',
  './js/characters.js',
  './js/clipkey.js',
  './js/curriculum.js',
  './js/life.js',
  './js/lock.js',
  './js/onboarding.js',
  './js/parent.js',
  './js/rewards.js',
  './js/runner.js',
  './js/speech.js',
  './js/state.js',
  './js/storage.js',
  './js/utils.js',
  './js/activities/choice-tap.js',
  './js/activities/count-touch.js',
  './js/activities/guided-action.js',
  './js/activities/name-builder.js',
  './js/activities/sequence-sort.js',
  './js/activities/stamp-pad.js',
  './js/activities/trace-path.js',
];

// Every path is resolved against the registration scope, never the domain root,
// so the app works from a GitHub Pages project subpath (user.github.io/repo-name/).
const scope = self.registration.scope;
const abs = (path) => new URL(path, scope).toString();

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // 'reload' skips the HTTP cache so a new version is never built from stale files.
    await cache.addAll(PRECACHE.map((p) => new Request(abs(p), { cache: 'reload' })));
    // No skipWaiting(): a new version must never swap files in the middle of an activity.
    // It waits until every DINO tab is closed and takes over on the next launch.
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('dino-cache-') && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only our own files. External requests are never handled or cached.
  if (url.origin !== self.location.origin || !url.href.startsWith(scope)) return;
  event.respondWith((async () => {
    try {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      // Recorded voices are cached the first time they are heard, so they work offline later.
      if (res.ok && /\/audio\/.+\.(mp3|json)$/.test(url.pathname)) cache.put(req, res.clone());
      return res;
    } catch (err) {
      // Offline fallback: the app shell for page loads, a clear error otherwise.
      if (req.mode === 'navigate') {
        const shell = await caches.match(abs('./index.html'));
        if (shell) return shell;
      }
      return new Response('Offline and not cached.', { status: 504, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});

// The app asks once, while online, to keep every recorded voice for offline play.
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'warm-audio') return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(VERSION);
      const res = await fetch(abs('./audio/manifest.json'), { cache: 'no-cache' });
      if (!res.ok) return;
      await cache.put(abs('./audio/manifest.json'), res.clone());
      const keys = Object.keys(await res.json());
      for (let i = 0; i < keys.length; i += 6) {
        await Promise.all(keys.slice(i, i + 6).map(async (k) => {
          const u = abs('./audio/' + k + '.mp3');
          if (!(await cache.match(u))) { try { const r = await fetch(u); if (r.ok) await cache.put(u, r); } catch { /* offline: try next launch */ } }
        }));
      }
    } catch { /* never break the app */ }
  })());
});
