// sequence-sort: every matching, sorting, ordering, pattern, puzzle and building
// activity. Always Tap-to-Pick then Tap-to-Place. Dragging is never required.
import { el } from '../utils.js';
import { optionHTML, picInner, COLORS } from '../art.js';
import { render } from '../speech.js';

function pieceSVG(pic, piece, cols, rows) {
  const w = 100 / cols; const h = 100 / rows;
  const x = (piece % cols) * w; const y = Math.floor(piece / cols) * h;
  return `<svg viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="100" fill="#eaf6ff"/>${picInner(pic)}</svg>`;
}

export async function run(ctx, r, { demo = false } = {}) {
  const root = el('div', { class: `seq seq-${r.layout}` });
  ctx.play.append(root);
  const name = (spec) => render(ctx.label(spec, r.labels)).caption;
  const slots = new Map();           // id -> { el, into, def, count }
  const X = r.extra || {};
  let pz = 0;
  if (r.layout === 'puzzle') {
    const box = ctx.play.getBoundingClientRect();
    const side = box.height < 380;   // short screens put the tray beside the puzzle
    pz = Math.round(Math.max(150, Math.min(side ? box.height * 0.92 : box.height * 0.5, side ? box.width * 0.48 : box.width * 0.9, 340)));
  }

  // ---- slots, by layout
  const mkSlot = (def, cls = 'slot', label = 'empty spot') => {
    const b = el('button', { class: cls, type: 'button', 'aria-label': label });
    slots.set(def.id, { el: b, into: b, def, count: 0 });
    return b;
  };
  if (r.layout === 'pairs') {
    const row = el('div', { class: 'slots' });
    for (const s of r.slots) row.append(el('div', { class: 'pair' }, el('div', { class: 'tile static', html: optionHTML(s.show), 'aria-hidden': 'true' }), el('i', { class: 'link' }), mkSlot(s, 'slot', `match for ${name(s.show)}`)));
    root.append(row);
  } else if (r.layout === 'order') {
    const row = el('div', { class: 'slots' });
    for (const s of r.slots) { const b = mkSlot(s, 'slot', `spot ${s.num}`); b.append(el('span', { class: 'num', text: String(s.num) })); row.append(b); }
    root.append(row);
  } else if (r.layout === 'row') {
    const row = el('div', { class: 'slots' });
    row.style.setProperty('--tile', 'clamp(46px, 12.5vmin, 96px)'); row.style.gap = 'clamp(4px, 1.2vmin, 10px)';
    for (const s of r.slots) {
      if (s.fixed) row.append(el('div', { class: 'slot fixed', html: optionHTML(s.show), 'aria-label': name(s.show) }));
      else row.append(mkSlot(s));
    }
    root.append(row);
  } else if (r.layout === 'bins') {
    const row = el('div', { class: 'slots' });
    for (const s of r.slots) {
      const b = el('button', { class: 'bin', type: 'button', 'aria-label': name(s.show) }, el('div', { class: 'head', html: optionHTML(s.show) }), el('div', { class: 'in' }));
      slots.set(s.id, { el: b, into: b.querySelector('.in'), def: s, count: 0 });
      row.append(b);
    }
    root.append(row);
  } else if (r.layout === 'puzzle') {
    const grid = el('div', { class: 'puzzle' });
    grid.style.setProperty('--pz', `${pz}px`);
    grid.style.gridTemplateColumns = `repeat(${X.cols}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${X.rows}, 1fr)`;
    if (X.ghost) grid.append(el('div', { class: 'ghost', html: optionHTML(X.pic) }));
    for (const s of r.slots) grid.append(mkSlot(s, 'slot', `puzzle spot ${s.piece + 1}`));
    root.append(grid);
  } else if (r.layout === 'tower') {
    const room = ctx.play.getBoundingClientRect();
    const bh = Math.round(Math.max(24, Math.min(r.model.length > 4 ? 52 : 62, (room.height * (room.height < 380 ? 0.94 : 0.62) - 52) / r.model.length - 8)));
    const model = el('div', { class: 'tower', 'aria-label': `My tower, from the bottom: ${r.model.join(', ')}` });
    for (const c of r.model) { const blk = el('div', { class: 'blk' }); blk.style.background = COLORS[c]; model.append(blk); }
    const build = el('div', { class: 'tower' });
    for (const s of r.slots) build.append(mkSlot(s, 'slot', 'next block spot'));
    const wrap = el('div', { class: 'tower-wrap' }, el('div', {}, el('div', { class: 'tower-label', html: optionHTML('dino') }), model), el('div', {}, el('div', { class: 'tower-label', html: optionHTML('act:thumb') }), build));
    wrap.style.setProperty('--bh', `${bh}px`);
    root.append(wrap);
  } else if (r.layout === 'place') {
    const scene = el('div', { class: 'place-scene' }, el('div', { class: 'table', html: optionHTML('table') }));
    const words = { on: 'on the table', under: 'under the table', next: 'next to the table' };
    for (const s of r.slots) { const b = mkSlot(s, 'slot', words[s.pos]); b.dataset.pos = s.pos; scene.append(b); }
    root.append(scene);
  }

  // ---- tray
  const tray = el('div', { class: 'tray' });
  root.append(tray);
  const tiles = r.tray.map((t) => {
    const isPiece = r.layout === 'puzzle';
    const b = el('button', { class: `tile${isPiece ? ' piece' : ''}`, type: 'button', 'aria-label': isPiece ? `puzzle piece ${t.piece + 1}` : name(t.spec), html: isPiece ? pieceSVG(X.pic, t.piece, X.cols, X.rows) : optionHTML(t.spec) });
    if (isPiece) { b.style.width = `${Math.round((pz / X.cols) * 0.85)}px`; b.style.height = `${Math.round((pz / X.rows) * 0.85)}px`; }
    if (r.layout === 'tower') b.style.setProperty('--tile', 'clamp(62px, 14vmin, 100px)');
    tray.append(b);
    return { ...t, el: b, placed: false };
  });

  let selected = null; let step = 0; let misses = 0; let glowUsed = false; let over = false; let demoing = false;
  let finish; const done = new Promise((res) => { finish = res; });
  const select = (t) => { selected = t; tiles.forEach((x) => x.el.classList.toggle('sel', x === t)); };
  const canPlace = (t, id) => {
    const s = slots.get(id);
    if (!s || !s.def.accept.includes(t.key)) return false;
    if (r.ordered) return r.ordered[step] && r.ordered[step][0] === t.key && r.ordered[step][1] === id;
    return s.count < (s.def.cap || 1);
  };
  const need = (s) => (s.def.accept.length === 0 ? 0 : (s.def.cap || 1) > 1 ? s.def.accept.length : 1);
  const complete = () => (r.ordered ? step >= r.ordered.length : [...slots.values()].every((s) => s.count >= need(s)));
  const markNext = () => { if (r.layout === 'tower') [...slots.values()].forEach((s, i) => s.el.classList.toggle('next', i === step)); };
  const clearGlow = () => root.querySelectorAll('.glow').forEach((n) => n.classList.remove('glow'));
  const firstMove = () => {
    for (const t of tiles) if (!t.placed) for (const id of slots.keys()) if (canPlace(t, id)) return { t, s: slots.get(id) };
    return null;
  };

  function place(t, s) {
    clearGlow();
    t.placed = true; t.el.disabled = true; t.el.classList.remove('sel');
    t.el.style.width = ''; t.el.style.height = '';
    s.into.append(t.el); s.count++;
    if (s.into === s.el) s.el.classList.add('filled');
    if (r.ordered) step++;
    select(null); markNext();
    ctx.sfx('place');
    if (complete()) {
      over = true; ctx.sfx('chime'); ctx.guide('happy');
      finish(misses === 0 && !ctx.usedHelp() ? 'independent' : !glowUsed ? 'retry' : 'assisted');
    }
  }

  async function miss(t, slotEl) {
    misses++;
    slotEl.classList.add('shake'); setTimeout(() => slotEl.classList.remove('shake'), 400);
    if (misses === 1) { select(null); await ctx.miss(1, r.clue); return; }
    // Show the way so the turn ends in success.
    glowUsed = true;
    const move = [...slots.keys()].some((id) => canPlace(t, id)) ? { t, s: [...slots.values()].find((s) => canPlace(t, s.def.id)) } : firstMove();
    select(null);
    clearGlow();
    if (move) { move.t.el.classList.add('glow'); move.s.el.classList.add('glow'); }
    await ctx.miss(2);
  }

  for (const t of tiles) {
    ctx.tap(t.el, () => {
      if (over || demoing || t.placed) return;
      if (selected === t) { select(null); return; }
      select(t);
      if (r.quiet) ctx.sfx('pop'); else ctx.say(ctx.label(t.spec, r.labels));
    }, { answer: true, gap: 200 });
  }
  for (const s of slots.values()) {
    ctx.tap(s.el, () => {
      if (over || demoing) return;
      if (!selected) {
        if (s.def.show && !r.quiet) ctx.say(ctx.label(s.def.show, r.labels)); else { ctx.sfx('tap'); tray.classList.remove('pulse'); void tray.offsetWidth; tray.classList.add('pulse'); }
        return;
      }
      if (canPlace(selected, s.def.id)) place(selected, s); else miss(selected, s.el);
    }, { answer: true, gap: 200 });
  }
  ctx.onHelp(() => { const m = firstMove(); if (m) { m.t.el.classList.add('pulse'); } ctx.say(['Tap one to pick it up.', 'Then tap where it goes.', r.clue]); });

  markNext();
  await ctx.instruct(r.say);
  if (demo) {
    const m = firstMove();
    if (m) {
      demoing = true; select(null);
      await ctx.say(ctx.line('watch'));
      await ctx.point(m.t.el); m.t.el.classList.add('sel'); ctx.sfx('pop');
      await ctx.point(m.s.el); m.s.el.classList.add('glow');
      await ctx.sleep(400);
      m.t.el.classList.remove('sel'); clearGlow(); ctx.pointOff(); demoing = false;
      await ctx.say(ctx.line('yourTurn'));
    }
  }
  ctx.idle(r.say, () => { const m = firstMove(); if (m) { m.t.el.classList.remove('pulse'); void m.t.el.offsetWidth; m.t.el.classList.add('pulse'); } });
  return done;
}
