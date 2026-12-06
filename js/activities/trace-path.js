// trace-path: forgiving finger tracing with checkpoint dots. Dragging or tapping
// the dots in order both work, and so do the Enter and Space keys.
import { el } from '../utils.js';
import { picInner } from '../art.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Points every `step` units along a polyline, always including corners and the end. */
export function resample(stroke, step = 8) {
  const out = [stroke[0]];
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1]; const b = stroke[i];
    const len = dist(a, b);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
const pts = (list) => list.map((p) => p.map((v) => +v.toFixed(1)).join(',')).join(' ');

export async function run(ctx, r, { demo = false } = {}) {
  const dotsMode = r.mode === 'dots';
  const tol = dotsMode ? 9 : 14;
  // One list of checkpoints per stroke.
  const strokes = dotsMode ? [r.points] : r.strokes.map((s) => resample(s));
  const wrap = el('div', { class: 'trace' });
  ctx.play.append(wrap);

  let deco = '';
  if (r.mode === 'maze') {
    const end = r.strokes[0][r.strokes[0].length - 1];
    const start = r.strokes[0][0];
    deco = `<polyline points="${pts(r.strokes[0])}" fill="none" stroke="#f0dfb0" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="12" cy="10" r="7" fill="#8fcf7a"/><circle cx="88" cy="92" r="6" fill="#8fcf7a"/><circle cx="90" cy="12" r="5" fill="#a8dd8f"/>
      <g transform="translate(${end[0] - 8} ${end[1] - 9}) scale(.16)">${picInner('berry')}</g>
      <g transform="translate(${start[0] - 7} ${start[1] - 7}) scale(.14)">${picInner('paw')}</g>`;
  } else if (r.mode === 'read') {
    const widths = [14, 20, 10, 18, 12];
    deco = r.strokes.map((s) => { let x = 10; return widths.map((w) => { const rect = `<rect x="${x}" y="${s[0][1] - 20}" width="${w}" height="11" rx="4" fill="#7a8794"/>`; x += w + 3.5; return rect; }).join(''); }).join('');
  } else if (!dotsMode) {
    deco = r.strokes.map((s) => `<polyline points="${pts(s)}" fill="none" stroke="#eadfc2" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  }
  const numbered = dotsMode
    ? r.points.map((p, i) => `<g class="dot" data-i="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="4.2" fill="#fff" stroke="#3b2f2f" stroke-width="1.2"/><text x="${p[0]}" y="${p[1] - 6}" font-size="7" font-weight="800" text-anchor="middle" fill="#3b2f2f">${i + 1}</text></g>`).join('')
    : strokes.map((s, i) => (strokes.length > 1 ? `<text x="${s[0][0] - 7}" y="${s[0][1] - 4}" font-size="7" font-weight="800" fill="#7a8794">${i + 1}</text>` : '')).join('');

  wrap.innerHTML = `<svg viewBox="0 0 100 100" tabindex="0" role="application" aria-label="Tracing area. Drag along the path, or press Enter to move to the next dot.">
    <g>${deco}</g>
    <g class="fill"></g>
    ${strokes.map(() => '<polyline class="prog" points="" fill="none" stroke="#2f7de1" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>').join('')}
    <g>${numbered}</g>
    <circle class="next-dot" r="5.5" fill="#3fae52" stroke="#fff" stroke-width="1.5"/>
    <circle class="demo-dot" r="4.5" fill="#f7c93b" stroke="#fff" stroke-width="1.2" visibility="hidden"/>
  </svg>`;
  const svg = wrap.querySelector('svg');
  const prog = [...svg.querySelectorAll('.prog')];
  const nextDot = svg.querySelector('.next-dot');
  const demoDot = svg.querySelector('.demo-dot');

  let si = 0; let ci = 0; let misses = 0; let drawing = false; let over = false; let demoing = false;
  const reached = strokes.map(() => []);
  let finish; const done = new Promise((res) => { finish = res; });
  const next = () => (si < strokes.length ? strokes[si][ci] : null);
  const placeNext = () => { const p = next(); if (p) { nextDot.setAttribute('cx', p[0]); nextDot.setAttribute('cy', p[1]); } else nextDot.setAttribute('visibility', 'hidden'); };

  function advance() {
    const p = next();
    if (!p || over || demoing) return;
    reached[si].push(p);
    prog[si].setAttribute('points', pts(reached[si]));
    if (dotsMode) { svg.querySelector(`.dot[data-i="${ci}"] circle`)?.setAttribute('fill', '#3fae52'); ctx.sfx('count', ci + 1); } else if (ci % 3 === 0) ctx.sfx('tap');
    nextDot.classList.remove('glow-dot');
    ci++;
    if (ci >= strokes[si].length) { si++; ci = 0; }
    placeNext();
    if (si >= strokes.length) {
      over = true;
      if (dotsMode) { svg.querySelector('.fill').innerHTML = `<polygon points="${pts(r.points)}" fill="#ffe9a8" stroke="#2f7de1" stroke-width="3" stroke-linejoin="round"/>`; prog[0].setAttribute('points', ''); }
      ctx.sfx('chime'); ctx.guide('happy');
      finish(misses === 0 && !ctx.usedHelp() ? 'independent' : misses <= 1 ? 'retry' : 'assisted');
    }
  }
  const toLocal = (e) => { const b = svg.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]; };
  function hit(e, isDown) {
    const p = toLocal(e);
    let moved = false;
    while (next() && dist(p, next()) <= tol) { advance(); moved = true; if (dotsMode) break; }
    if (!moved && dotsMode && isDown) {
      // Tapped a different numbered dot: a gentle miss, then show the right one.
      const wrong = r.points.findIndex((d, i) => i > ci && dist(p, d) <= 7);
      if (wrong >= 0) { misses++; nextDot.classList.add('glow-dot'); ctx.miss(misses >= 2 ? 2 : 1, `Find number ${ci + 1}.`); }
    }
  }
  svg.addEventListener('pointerdown', (e) => { if (!e.isPrimary || !ctx.alive()) return; drawing = true; try { svg.setPointerCapture(e.pointerId); } catch { /* fine */ } hit(e, true); });
  svg.addEventListener('pointermove', (e) => { if (drawing && e.isPrimary && ctx.alive()) hit(e, false); });
  for (const t of ['pointerup', 'pointercancel']) svg.addEventListener(t, () => { drawing = false; });
  svg.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && ctx.alive()) { e.preventDefault(); advance(); } });

  placeNext();
  ctx.onHelp(() => { nextDot.classList.add('glow-dot'); ctx.say(['Start at the green dot.', 'Go slow and steady.']); });
  await ctx.instruct(r.say);
  if (demo) {
    demoing = true;
    await ctx.say(ctx.line('watch'));
    demoDot.setAttribute('visibility', 'visible');
    for (const s of strokes) for (const p of s) { demoDot.setAttribute('cx', p[0]); demoDot.setAttribute('cy', p[1]); await ctx.sleep(ctx.reduced ? 15 : dotsMode ? 380 : 85); }
    demoDot.setAttribute('visibility', 'hidden');
    demoing = false;
    await ctx.say(ctx.line('yourTurn'));
  }
  ctx.idle(dotsMode ? 'Tap the next number.' : 'Follow the path. Start at the green dot.', () => nextDot.classList.add('glow-dot'));
  return done;
}
