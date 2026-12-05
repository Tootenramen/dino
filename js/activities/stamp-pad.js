// stamp-pad: open-ended drawing with 6 big colors, 4 dino stamps and a big Undo.
// Drawings auto-save on this device only (IndexedDB), never anywhere else.
import { el } from '../utils.js';
import { ICONS, COLORS } from '../art.js';

const PAD_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
const STAMPS = {
  foot: (c, s) => { c.beginPath(); c.ellipse(0, 6 * s, 15 * s, 18 * s, 0, 0, 7); c.fill(); for (const [x, y] of [[-15, -16], [0, -24], [15, -16]]) { c.beginPath(); c.ellipse(x * s, y * s, 6 * s, 8 * s, 0, 0, 7); c.fill(); } },
  egg: (c, s) => { c.beginPath(); c.ellipse(0, 0, 18 * s, 24 * s, 0, 0, 7); c.fill(); c.fillStyle = '#ffffffaa'; for (const [x, y] of [[-6, -8], [7, 4], [-3, 12]]) { c.beginPath(); c.arc(x * s, y * s, 3.5 * s, 0, 7); c.fill(); } },
  dino: (c, s) => { c.beginPath(); c.ellipse(0, 6 * s, 20 * s, 16 * s, 0, 0, 7); c.fill(); c.beginPath(); c.arc(16 * s, -14 * s, 12 * s, 0, 7); c.fill(); c.beginPath(); c.moveTo(-18 * s, 6 * s); c.lineTo(-36 * s, -6 * s); c.lineTo(-20 * s, 16 * s); c.fill(); c.fillRect(-12 * s, 16 * s, 8 * s, 12 * s); c.fillRect(6 * s, 16 * s, 8 * s, 12 * s); c.fillStyle = '#fff'; c.beginPath(); c.arc(20 * s, -17 * s, 3 * s, 0, 7); c.fill(); },
  star: (c, s) => { c.beginPath(); for (let i = 0; i < 10; i++) { const rad = (i % 2 ? 10 : 24) * s; const a = (Math.PI / 5) * i - Math.PI / 2; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); c.fill(); },
};
const stampIcon = (name) => {
  const paths = {
    foot: '<ellipse cx="50" cy="62" rx="24" ry="28" fill="#4aa64c"/><ellipse cx="26" cy="28" rx="9" ry="12" fill="#4aa64c"/><ellipse cx="50" cy="18" rx="9" ry="12" fill="#4aa64c"/><ellipse cx="74" cy="28" rx="9" ry="12" fill="#4aa64c"/>',
    egg: '<ellipse cx="50" cy="52" rx="28" ry="36" fill="#ffe0a3" stroke="#e0b52e" stroke-width="3"/><circle cx="42" cy="42" r="5" fill="#fff"/><circle cx="60" cy="58" r="5" fill="#fff"/>',
    dino: '<ellipse cx="46" cy="60" rx="28" ry="22" fill="#6cc56b"/><circle cx="70" cy="32" r="17" fill="#6cc56b"/><path d="M22 60 l-18 -16 l20 30 z" fill="#6cc56b"/><rect x="30" y="74" width="11" height="16" fill="#6cc56b"/><rect x="54" y="74" width="11" height="16" fill="#6cc56b"/><circle cx="75" cy="28" r="4" fill="#fff"/>',
    star: '<path d="M50 8 l12 28 l30 3 l-23 20 l7 30 l-26 -16 l-26 16 l7 -30 l-23 -20 l30 -3 z" fill="#f7c93b"/>',
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${paths[name]}</svg>`;
};

// ---- tiny IndexedDB wrapper (drawings only). Falls back to memory if unavailable.
const memory = new Map();
function openDB() {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open('dino-drawings', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('pads');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) { reject(e); }
  });
}
export async function loadDrawing(id) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => { const q = db.transaction('pads').objectStore('pads').get(id); q.onsuccess = () => resolve(q.result || []); q.onerror = () => reject(q.error); });
  } catch { return memory.get(id) || []; }
}
export async function saveDrawing(id, ops) {
  memory.set(id, ops);
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => { const tx = db.transaction('pads', 'readwrite'); tx.objectStore('pads').put(ops, id); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  } catch (e) { console.warn('[DINO] drawing kept in memory only:', e); }
}

export async function run(ctx, r) {
  ctx.frame.classList.add('wide');
  ctx.play.classList.add('fill');
  const pad = el('div', { class: 'pad' });
  const canvas = el('canvas', { 'aria-label': 'Drawing pad' });
  const colors = el('div', { class: 'colors', role: 'group', 'aria-label': 'Colors' });
  const tools = el('div', { class: 'tools', role: 'group', 'aria-label': 'Stamps and tools' });
  pad.append(colors, canvas, tools);
  ctx.play.append(pad);

  const id = ctx.profileId;
  let ops = await loadDrawing(id);
  if (!Array.isArray(ops)) ops = [];
  let color = 'green'; let stamp = null; let current = null; let saveTimer = null;
  const g = canvas.getContext('2d');

  function fit() {
    const b = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(50, Math.round(b.width * dpr));
    canvas.height = Math.max(50, Math.round(b.height * dpr));
    redraw();
  }
  function drawOp(op) {
    const W = canvas.width; const H = canvas.height; const unit = Math.min(W, H) / 400;
    g.fillStyle = g.strokeStyle = COLORS[op.c] || '#333';
    if (op.t === 'line') {
      g.lineWidth = 12 * unit; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      op.p.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
      if (op.p.length === 1) g.lineTo(op.p[0][0] * W + 0.1, op.p[0][1] * H);
      g.stroke();
    } else if (STAMPS[op.s]) {
      g.save(); g.translate(op.x * W, op.y * H); STAMPS[op.s](g, 1.6 * unit); g.restore();
    }
  }
  function redraw() { g.clearRect(0, 0, canvas.width, canvas.height); ops.forEach(drawOp); }
  const queueSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveDrawing(id, ops), 400); };
  const at = (e) => { const b = canvas.getBoundingClientRect(); return [+((e.clientX - b.left) / b.width).toFixed(4), +((e.clientY - b.top) / b.height).toFixed(4)]; };

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || !ctx.alive()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const [x, y] = at(e);
    if (stamp) { const op = { t: 'stamp', s: stamp, c: color, x, y }; ops.push(op); drawOp(op); ctx.sfx('pop'); queueSave(); return; }
    current = { t: 'line', c: color, p: [[x, y]] };
    ops.push(current); drawOp(current);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current || !e.isPrimary) return;
    current.p.push(at(e));
    if (current.p.length > 1500) current = null; else drawOp({ ...current, p: current.p.slice(-2) });
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { if (current) { current = null; queueSave(); } });

  const colorBtns = PAD_COLORS.map((c) => {
    const b = el('button', { type: 'button', 'aria-label': c, 'aria-pressed': String(c === color) });
    b.style.background = COLORS[c];
    ctx.tap(b, () => { color = c; stamp = null; refresh(); ctx.say(c); });
    colors.append(b);
    return b;
  });
  const stampBtns = Object.keys(STAMPS).map((s) => {
    const b = el('button', { type: 'button', 'aria-label': `${s} stamp`, 'aria-pressed': 'false', html: stampIcon(s) });
    ctx.tap(b, () => { stamp = stamp === s ? null : s; refresh(); ctx.sfx('pop'); });
    tools.append(b);
    return [s, b];
  });
  const undo = el('button', { type: 'button', 'aria-label': 'Undo', html: ICONS.undo });
  ctx.tap(undo, () => { ops.pop(); redraw(); ctx.sfx('tap'); queueSave(); });
  const doneBtn = el('button', { type: 'button', class: 'done', 'aria-label': 'All done', html: ICONS.check });
  tools.append(undo, doneBtn);
  function refresh() {
    colorBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(PAD_COLORS[i] === color)));
    stampBtns.forEach(([s, b]) => b.setAttribute('aria-pressed', String(s === stamp)));
  }

  const onResize = () => fit();
  window.addEventListener('resize', onResize);
  ctx.cleanup(() => { window.removeEventListener('resize', onResize); clearTimeout(saveTimer); saveDrawing(id, ops); });
  fit();
  ctx.onHelp(() => ctx.say(['Pick a color. Then draw with your finger.', 'Tap the green check when you are done.']));
  await ctx.instruct(r.say);
  await new Promise((res) => ctx.tap(doneBtn, () => res(), { answer: true }));
  await saveDrawing(id, ops);
  return 'practiced';
}
