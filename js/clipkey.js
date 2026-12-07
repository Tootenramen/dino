// clipkey.js: the same name for a recorded clip in the recorder and in the app.
export function clipKey(voice, text) {
  const t = String(text).toLowerCase().replace(/\s+/g, ' ').trim();
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 + c, 2246822519) >>> 0;
  }
  return voice + '/' + h1.toString(36) + h2.toString(36);
}
